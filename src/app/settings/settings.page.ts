import { Component, inject, signal } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { Network } from '@capacitor/network';
import {
  IonAlert,
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';

import { ScoreService } from '../core/services/score.service';
import { SettingsService } from '../core/services/settings.service';

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  imports: [
    IonAlert,
    IonButton,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
})
export class SettingsPage {
  private readonly settings = inject(SettingsService);
  private readonly scoreService = inject(ScoreService);

  readonly darkMode = this.settings.darkMode;
  readonly playerName = this.settings.playerName;
  readonly vibrationEnabled = this.settings.vibrationEnabled;
  readonly reminderEnabled = this.settings.reminderEnabled;

  readonly connection = signal('–');
  readonly location = signal('–');
  readonly message = signal('');

  readonly resetButtons = [
    { text: 'Abbrechen', role: 'cancel' },
    {
      text: 'Löschen',
      role: 'destructive',
      handler: (): void => {
        void this.resetScores();
      },
    },
  ];

  async ionViewWillEnter(): Promise<void> {
    await this.settings.init();

    const status = await Network.getStatus();
    this.connection.set(status.connected ? `Online (${status.connectionType})` : 'Offline');
  }

  setPlayerName(event: CustomEvent): void {
    void this.settings.setPlayerName(String(event.detail.value ?? ''));
  }

  setDarkMode(event: CustomEvent): void {
    void this.settings.setDarkMode(Boolean(event.detail.checked));
  }

  setVibration(event: CustomEvent): void {
    void this.settings.setVibrationEnabled(Boolean(event.detail.checked));
  }

  async setReminder(event: CustomEvent): Promise<void> {
    const enabled = Boolean(event.detail.checked);
    if (enabled === this.reminderEnabled()) {
      return;
    }

    const done = await this.settings.setReminderEnabled(enabled);
    if (!done) {
      this.reminderEnabled.set(false);
      this.message.set('Erinnerungen sind nicht erlaubt. Bitte in den Handy-Einstellungen aktivieren.');
    }
  }

  async showLocation(): Promise<void> {
    try {
      const { coords } = await Geolocation.getCurrentPosition({ timeout: 10000 });
      this.location.set(`${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`);
    } catch {
      this.location.set('nicht verfügbar');
    }
  }

  private async resetScores(): Promise<void> {
    try {
      await this.scoreService.deleteAll();
      this.message.set('Alle Zeiten wurden gelöscht.');
    } catch {
      this.message.set('Löschen nicht möglich. Ist das Handy online?');
    }
  }
}
