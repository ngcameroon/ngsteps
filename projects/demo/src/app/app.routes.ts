import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'codelabs/:id',
    loadComponent: () => import('./codelab-page').then((m) => m.CodelabPage),
  },
  { path: '**', redirectTo: 'codelabs/tour' },
];
