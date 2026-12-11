import type { Routes } from '@angular/router';

import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'levels',
        loadComponent: () => import('../levels/levels.page').then((m) => m.LevelsPage),
      },
      {
        path: 'leaderboard',
        loadComponent: () => import('../leaderboard/leaderboard.page').then((m) => m.LeaderboardPage),
      },
      {
        path: 'settings',
        loadComponent: () => import('../settings/settings.page').then((m) => m.SettingsPage),
      },
      { path: '', redirectTo: 'levels', pathMatch: 'full' },
    ],
  },
];
