import type { ElementRef, OnDestroy } from '@angular/core';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { PluginListenerHandle } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';
import { Motion } from '@capacitor/motion';
import type { AccelListenerEvent } from '@capacitor/motion';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { nextStage } from '../core/game/level-group';
import { formatTime, isWall, parseMap } from '../core/game/map-parser';
import type { ParsedMap } from '../core/game/map-parser';
import type { Level } from '../core/models/level.model';
import { LevelService } from '../core/services/level.service';
import { ScoreService } from '../core/services/score.service';
import { SettingsService } from '../core/services/settings.service';

type GameState = 'loading' | 'ready' | 'running' | 'won' | 'error';
type Direction = 'up' | 'down' | 'left' | 'right';

const BALL_RADIUS = 0.3;
const CELL_PX = 64;
const ACCELERATION = 14;
const MAX_SPEED = 6;
/** Acceleration (m/s²) at which the tilt has its full effect. */
const TILT_RANGE = 7;
/** Small tilts are ignored so the ball does not drift. */
const TILT_DEADZONE = 0.6;

@Component({
  selector: 'app-play',
  templateUrl: 'play.page.html',
  styleUrls: ['play.page.scss'],
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonButton],
})
export class PlayPage implements OnDestroy {
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('gameCanvas');

  private readonly route = inject(ActivatedRoute);
  private readonly levelService = inject(LevelService);
  private readonly scoreService = inject(ScoreService);
  private readonly settings = inject(SettingsService);

  readonly level = signal<Level | null>(null);
  readonly state = signal<GameState>('loading');
  readonly elapsed = signal(0);
  readonly isNewRecord = signal(false);
  readonly formatTime = formatTime;

  readonly bestTime = computed(() => {
    const level = this.level();
    return level ? (this.scoreService.bestFor(level.id)?.time_ms ?? null) : null;
  });

  readonly nextLevel = computed(() => {
    const level = this.level();
    return level ? nextStage(this.levelService.levels(), level) : undefined;
  });

  private map: ParsedMap | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private ball = { x: 0, y: 0, vx: 0, vy: 0 };
  /** Direction from the on-screen buttons. It wins over the tilt while a button is pressed. */
  private buttons = { x: 0, y: 0 };
  private tilt = { x: 0, y: 0 };
  private raf = 0;
  private lastFrame = 0;
  private startedAt = 0;
  private destroyed = false;
  private motionListener: PluginListenerHandle | null = null;

  constructor() {
    // Also runs again when the next stage is opened (same page, new id).
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => void this.init(Number(params.get('id'))));
    void this.startMotion();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    void this.motionListener?.remove();
  }

  start(): void {
    cancelAnimationFrame(this.raf);
    this.resetBall();
    this.buttons = { x: 0, y: 0 };
    this.elapsed.set(0);
    this.isNewRecord.set(false);
    this.state.set('running');

    this.startedAt = this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  move(direction: Direction): void {
    this.buttons = {
      x: direction === 'left' ? -1 : direction === 'right' ? 1 : 0,
      y: direction === 'up' ? -1 : direction === 'down' ? 1 : 0,
    };
  }

  stop(): void {
    this.buttons = { x: 0, y: 0 };
  }

  private async init(id: number): Promise<void> {
    cancelAnimationFrame(this.raf);
    this.state.set('loading');
    this.level.set(null);
    this.elapsed.set(0);
    this.isNewRecord.set(false);

    await Promise.all([this.settings.init(), this.levelService.load(), this.scoreService.load()]);

    const level = this.levelService.getById(id);
    const map = level ? parseMap(level.map) : null;
    if (!level || !map) {
      this.state.set('error');
      return;
    }

    const canvas = this.canvasRef().nativeElement;
    canvas.width = map.cols * CELL_PX;
    canvas.height = map.rows * CELL_PX;

    this.map = map;
    this.ctx = canvas.getContext('2d');
    this.level.set(level);
    this.resetBall();
    this.draw();
    this.state.set('ready');
  }

  private async startMotion(): Promise<void> {
    try {
      const listener = await Motion.addListener('accel', this.onAccel);
      if (this.destroyed) {
        void listener.remove();
      } else {
        this.motionListener = listener;
      }
    } catch {
      // No motion sensor (e.g. emulator): the buttons still work.
    }
  }

  private onAccel = (event: AccelListenerEvent): void => {
    const accel = event.accelerationIncludingGravity;
    if (accel) {
      this.tilt = { x: toTilt(-accel.x), y: toTilt(accel.y) };
    }
  };

  private resetBall(): void {
    if (this.map) {
      this.ball = { x: this.map.start.x + 0.5, y: this.map.start.y + 0.5, vx: 0, vy: 0 };
    }
    this.tilt = { x: 0, y: 0 };
  }

  private loop = (now: number): void => {
    if (this.state() !== 'running') {
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.elapsed.set(now - this.startedAt);
    this.step(dt);
    this.draw();

    if (this.state() === 'running') {
      this.raf = requestAnimationFrame(this.loop);
    }
  };

  private step(dt: number): void {
    const map = this.map;
    if (!map) {
      return;
    }

    const input = this.buttons.x !== 0 || this.buttons.y !== 0 ? this.buttons : this.tilt;
    const damping = Math.pow(0.3, dt);
    this.ball.vx = (this.ball.vx + input.x * ACCELERATION * dt) * damping;
    this.ball.vy = (this.ball.vy + input.y * ACCELERATION * dt) * damping;

    const speed = Math.hypot(this.ball.vx, this.ball.vy);
    if (speed > MAX_SPEED) {
      this.ball.vx = (this.ball.vx / speed) * MAX_SPEED;
      this.ball.vy = (this.ball.vy / speed) * MAX_SPEED;
    }

    // Move one axis after the other, so the ball slides along walls.
    this.ball.x += this.ball.vx * dt;
    if (hitsWall(map, this.ball.x, this.ball.y)) {
      this.ball.x -= this.ball.vx * dt;
      this.ball.vx *= -0.3;
    }

    this.ball.y += this.ball.vy * dt;
    if (hitsWall(map, this.ball.x, this.ball.y)) {
      this.ball.y -= this.ball.vy * dt;
      this.ball.vy *= -0.3;
    }

    if (Math.hypot(this.ball.x - (map.goal.x + 0.5), this.ball.y - (map.goal.y + 0.5)) < 0.42) {
      this.win();
    }
  }

  private win(): void {
    const level = this.level();
    if (!level) {
      return;
    }

    cancelAnimationFrame(this.raf);
    const time = performance.now() - this.startedAt;
    const best = this.bestTime();

    this.isNewRecord.set(best === null || time < best);
    this.elapsed.set(time);
    this.state.set('won');
    this.draw();

    void this.scoreService.saveBest(level.id, time, this.settings.playerName());
    if (this.settings.vibrationEnabled()) {
      void Haptics.vibrate().catch(() => undefined);
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const map = this.map;
    if (!ctx || !map) {
      return;
    }

    const cell = ctx.canvas.width / map.cols;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.fillStyle = '#ccc';
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (isWall(map, x, y)) {
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }

    ctx.fillStyle = '#888';
    ctx.beginPath();
    ctx.arc((map.goal.x + 0.5) * cell, (map.goal.y + 0.5) * cell, cell * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(this.ball.x * cell, this.ball.y * cell, BALL_RADIUS * cell, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Phone acceleration (m/s²) -> value between -1 and 1. */
function toTilt(accel: number): number {
  return Math.abs(accel) < TILT_DEADZONE ? 0 : Math.max(-1, Math.min(1, accel / TILT_RANGE));
}

/** Checks the walls around the ball (a circle) for a collision. */
function hitsWall(map: ParsedMap, x: number, y: number): boolean {
  for (let cy = Math.floor(y - BALL_RADIUS); cy <= Math.floor(y + BALL_RADIUS); cy++) {
    for (let cx = Math.floor(x - BALL_RADIUS); cx <= Math.floor(x + BALL_RADIUS); cx++) {
      if (!isWall(map, cx, cy)) {
        continue;
      }
      const dx = x - Math.max(cx, Math.min(x, cx + 1));
      const dy = y - Math.max(cy, Math.min(y, cy + 1));
      if (dx * dx + dy * dy < BALL_RADIUS * BALL_RADIUS) {
        return true;
      }
    }
  }
  return false;
}
