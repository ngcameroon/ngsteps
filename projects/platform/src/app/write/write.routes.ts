import { inject } from '@angular/core';
import { Router, type CanActivateFn, type Routes } from '@angular/router';
import { SITE_NAME } from '../site';
import { Account } from './account/account';
import { SignInPage } from './account/sign-in-page';
import { Drafts } from './drafts/drafts';
import { MyCodelabsPage } from './my-codelabs/my-codelabs-page';
import type { EditorPage } from './editor/editor-page';
import { provideFirebase } from './firebase';
import { Notices } from './notices/notices';
import { ReviewListPage } from './review/review-list-page';
import type { ReviewPage } from './review/review-page';
import { Reviews } from './review/reviews';

const signedIn: CanActivateFn = async (_, { url }) => {
  const account = inject(Account);
  const router = inject(Router);
  await account.ready;
  return (
    !!account.person() || router.createUrlTree(['/write/sign-in'], { queryParams: { next: url } })
  );
};

const reviewer: CanActivateFn = async () => {
  const person = inject(Account).person();
  const reviews = inject(Reviews);
  const router = inject(Router);
  return (!!person && (await reviews.isReviewer(person))) || router.createUrlTree(['/write']);
};

export const writePages: Routes = [
  { path: 'sign-in', title: `Sign in to write | ${SITE_NAME}`, component: SignInPage },
  {
    path: '',
    pathMatch: 'full',
    title: `Your codelabs | ${SITE_NAME}`,
    component: MyCodelabsPage,
    canActivate: [signedIn],
  },
  {
    path: 'review',
    canActivate: [signedIn],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: `Waiting for review | ${SITE_NAME}`,
        component: ReviewListPage,
        canActivate: [reviewer],
      },
      {
        path: ':id',
        title: `Review | ${SITE_NAME}`,
        loadComponent: () => import('./review/review-page').then((m) => m.ReviewPage),
        canActivate: [reviewer],
        canDeactivate: [(page: ReviewPage) => page.canLeave()],
      },
    ],
  },
  {
    path: ':id',
    // Much larger than the other pages.
    loadComponent: () => import('./editor/editor-page').then((m) => m.EditorPage),
    canActivate: [signedIn],
    canDeactivate: [(editor: EditorPage) => editor.canLeave()],
  },
];

/** The pages with what they need. Provided here, so that learners do not download Firebase. */
export const writeRoutes: Routes = [
  {
    path: '',
    providers: [provideFirebase(), Account, Drafts, Notices, Reviews],
    children: writePages,
  },
];
