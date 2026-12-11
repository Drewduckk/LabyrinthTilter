import { Component, computed, inject } from '@angular/core';
import {
  IonAccordion,
  IonAccordionGroup,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { groupLevels, stageNumber } from '../core/game/level-group';
import { formatTime } from '../core/game/map-parser';
import { LevelService } from '../core/services/level.service';
import { ScoreService } from '../core/services/score.service';

@Component({
  selector: 'app-leaderboard',
  templateUrl: 'leaderboard.page.html',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonAccordionGroup, IonAccordion, IonList, IonItem, IonLabel],
})
export class LeaderboardPage {
  private readonly levelService = inject(LevelService);
  private readonly scoreService = inject(ScoreService);

  /** Every level with the best time of each of its stages. */
  readonly groups = computed(() =>
    groupLevels(this.levelService.levels()).map((group) => ({
      name: group.name,
      difficulty: group.difficulty,
      stages: group.levels.map((level) => {
        const best = this.scoreService.bestFor(level.id);
        return { number: stageNumber(level), time: best ? formatTime(best.time_ms) : '–' };
      }),
    })),
  );

  async ionViewWillEnter(): Promise<void> {
    await Promise.all([this.levelService.load(), this.scoreService.load()]);
  }
}
