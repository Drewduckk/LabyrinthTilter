import { Injectable, signal } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';

const DARK_KEY = 'lt.dark';
const NAME_KEY = 'lt.playerName';
const VIBRATION_KEY = 'lt.vibration';
const REMINDER_KEY = 'lt.reminder';

const REMINDER_HOUR = 18;
/** One message per weekday (Sunday = 1 ... Saturday = 7). */
const REMINDER_TEXTS = [
  'Sonntags-Challenge: Schaffst du heute eine neue Bestzeit?',
  'Neue Woche, neue Rekorde! Bring die Kugel ins Ziel.',
  'Kurze Pause? Eine Stage dauert nur Sekunden.',
  'Deine Bestzeit wartet darauf, geschlagen zu werden!',
  'Halbzeit der Woche: Ein Labyrinth geht immer.',
  'Fast Wochenende! Hol dir noch eine Bestzeit.',
  'Samstag ist Spielzeit. Welche Stage knackst du heute?',
];

/** Stores the simple settings (device storage via Preferences). */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly darkMode = signal(false);
  readonly playerName = signal('Spieler');
  readonly vibrationEnabled = signal(true);
  readonly reminderEnabled = signal(false);

  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this.load();
    return this.initPromise;
  }

  async setDarkMode(enabled: boolean): Promise<void> {
    this.darkMode.set(enabled);
    this.apply();
    await Preferences.set({ key: DARK_KEY, value: String(enabled) });
  }

  async setPlayerName(name: string): Promise<void> {
    const clean = name.trim() || 'Spieler';
    this.playerName.set(clean);
    await Preferences.set({ key: NAME_KEY, value: clean });
  }

  async setVibrationEnabled(enabled: boolean): Promise<void> {
    this.vibrationEnabled.set(enabled);
    await Preferences.set({ key: VIBRATION_KEY, value: String(enabled) });
  }

  /** Turns the daily reminder on (asks for permission first). Returns false if it was not allowed. */
  async setReminderEnabled(enabled: boolean): Promise<boolean> {
    try {
      if (enabled) {
        const permission = await LocalNotifications.requestPermissions();
        if (permission.display !== 'granted') {
          return false;
        }
        await LocalNotifications.cancel({ notifications: REMINDER_TEXTS.map((_, i) => ({ id: i + 1 })) });
        await LocalNotifications.schedule({
          notifications: REMINDER_TEXTS.map((body, i) => ({
            id: i + 1,
            title: 'LabyrinthTilter',
            body,
            schedule: { on: { weekday: i + 1, hour: REMINDER_HOUR, minute: 0 }, allowWhileIdle: true },
          })),
        });
      } else {
        await LocalNotifications.cancel({ notifications: REMINDER_TEXTS.map((_, i) => ({ id: i + 1 })) });
      }
    } catch {
      return false;
    }

    this.reminderEnabled.set(enabled);
    await Preferences.set({ key: REMINDER_KEY, value: String(enabled) });
    return true;
  }

  private async load(): Promise<void> {
    const [dark, name, vibration, reminder] = await Promise.all([
      Preferences.get({ key: DARK_KEY }),
      Preferences.get({ key: NAME_KEY }),
      Preferences.get({ key: VIBRATION_KEY }),
      Preferences.get({ key: REMINDER_KEY }),
    ]);
    this.reminderEnabled.set(reminder.value === 'true');

    this.darkMode.set(dark.value === 'true');
    if (name.value?.trim()) {
      this.playerName.set(name.value.trim());
    }
    this.vibrationEnabled.set(vibration.value !== 'false');
    this.apply();
  }

  private apply(): void {
    const dark = this.darkMode();
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }
}
