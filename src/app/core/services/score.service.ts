import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

import type { Score } from '../models/score.model';
import { supabase } from '../supabase';

import { readCache, writeCache } from './local-cache';

const CACHE_KEY = 'lt.scores.v1';

/** One best time per stage (single player). */
@Injectable({ providedIn: 'root' })
export class ScoreService {
  readonly scores = signal<Score[]>([]);

  private loadPromise?: Promise<void>;

  /** Loads the scores once per app start. */
  load(): Promise<void> {
    this.loadPromise ??= this.fetchScores();
    return this.loadPromise;
  }

  bestFor(levelId: number): Score | undefined {
    return this.scores()
      .filter((score) => score.level_id === levelId)
      .sort((a, b) => a.time_ms - b.time_ms)[0];
  }

  /** Saves the time if it is the first one of the stage or faster than the best one. */
  async saveBest(levelId: number, timeMs: number, playerName: string): Promise<void> {
    const best = this.bestFor(levelId);
    if (best && best.time_ms <= timeMs) {
      return;
    }

    const data = {
      level_id: levelId,
      player_name: playerName,
      time_ms: Math.round(timeMs),
      device: Capacitor.getPlatform(),
    };

    let saved: Score;
    try {
      // UPDATE the old best time, or CREATE the first one
      const request =
        best && best.id > 0
          ? supabase.from('scores').update(data).eq('id', best.id)
          : supabase.from('scores').insert(data);
      const { data: row, error } = await request.select().single();
      if (error) {
        throw error;
      }
      saved = row as Score;
    } catch {
      // No connection: keep the time on the phone.
      saved = { ...data, id: best?.id ?? -Date.now() };
    }

    this.scores.update((scores) => [...scores.filter((score) => score.id !== best?.id), saved]);
    writeCache(CACHE_KEY, this.scores());
  }

  /** DELETE all times. Throws if Supabase could not be reached. */
  async deleteAll(): Promise<void> {
    const { error } = await supabase.from('scores').delete().gt('id', 0);
    if (error) {
      throw new Error(error.message);
    }
    this.scores.set([]);
    writeCache(CACHE_KEY, []);
  }

  private async fetchScores(): Promise<void> {
    const cached = readCache<Score>(CACHE_KEY);
    this.scores.set(cached);

    // READ
    const { data, error } = await supabase.from('scores').select('id, level_id, player_name, time_ms, device');
    if (error) {
      return;
    }

    // Times saved offline (negative id) are kept until they are uploaded with the next record.
    const offline = cached.filter((score) => score.id < 0);
    this.scores.set([...data, ...offline]);
    writeCache(CACHE_KEY, this.scores());
  }
}
