import { Routes } from '@angular/router';
import { SITE_NAME } from './site';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: `${SITE_NAME}: learn Angular by building`,
    loadComponent: () => import('./landing/landing-page').then((m) => m.LandingPage),
  },
  {
    path: 'codelabs',
    title: `All codelabs | ${SITE_NAME}`,
    loadComponent: () => import('./catalogue/catalogue-page').then((m) => m.CataloguePage),
  },
  {
    path: 'codelabs/:id',
    loadComponent: () => import('./codelab/codelab-page').then((m) => m.CodelabPage),
  },
  {
    // Loaded on its own, because it brings Firebase with it.
    path: 'write',
    loadChildren: () => import('./write/write.routes').then((m) => m.writeRoutes),
  },
  {
    path: '**',
    title: `Page not found | ${SITE_NAME}`,
    loadComponent: () => import('./not-found').then((m) => m.NotFound),
  },
];
