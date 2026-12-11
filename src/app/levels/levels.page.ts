import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar } from '@ionic/angular';

import { groupLevels, stageNumber } from '../core/game/level-group';
import { LevelService } from '../core/services/level.service';

@Component({
  selector: 'app-levels',
  templateUrl: 'levels.page.html',
  styleUrls: ['levels.page.scss'],
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonButton],
})
export class LevelsPage {
  private readonly levelService = inject(LevelService);

  readonly groups = computed(() => groupLevels(this.levelService.levels()));
  readonly stageNumber = stageNumber;

  ionViewWillEnter(): Promise<void> {
    return this.levelService.load();
  }
}
