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
    data: {
      description:
        'Find a free Angular codelab by level and topic. Follow the steps and finish with something that works.',
    },
    loadComponent: () => import('./catalogue/catalogue-page').then((m) => m.CataloguePage),
  },
  {
    path: 'codelabs/:id',
    loadComponent: () => import('./codelab/codelab-page').then((m) => m.CodelabPage),
  },
  {
    path: 'privacy',
    title: `Privacy policy | ${SITE_NAME}`,
    data: { description: `What ${SITE_NAME} collects, why, and how to have it deleted.` },
    loadComponent: () => import('./legal/privacy-page').then((m) => m.PrivacyPage),
  },
  {
    path: 'terms',
    title: `Terms of use | ${SITE_NAME}`,
    data: { description: `The rules for reading and writing codelabs on ${SITE_NAME}.` },
    loadComponent: () => import('./legal/terms-page').then((m) => m.TermsPage),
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
