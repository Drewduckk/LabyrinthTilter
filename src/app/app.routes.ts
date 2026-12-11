import type { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tabs/levels' },
  { path: 'tabs', loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes) },
  { path: 'play/:id', loadComponent: () => import('./play/play.page').then((m) => m.PlayPage) },
  { path: '**', redirectTo: 'tabs/levels' },
];
