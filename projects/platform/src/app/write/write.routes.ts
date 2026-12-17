import { inject } from '@angular/core';
import { Router, type CanActivateFn, type Routes } from '@angular/router';
import { SITE_NAME } from '../site';
import { Account } from './account/account';
import { SignInPage } from './account/sign-in-page';
import { Drafts } from './drafts/drafts';
import { MyCodelabsPage } from './drafts/my-codelabs-page';
import type { EditorPage } from './editor/editor-page';
import { provideFirebase } from './firebase';

const signedIn: CanActivateFn = async (_, { url }) => {
  const account = inject(Account);
  const router = inject(Router);
  await account.ready;
  return (
    !!account.person() || router.createUrlTree(['/write/sign-in'], { queryParams: { next: url } })
  );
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
    path: ':id',
    // Much larger than the other pages.
    loadComponent: () => import('./editor/editor-page').then((m) => m.EditorPage),
    canActivate: [signedIn],
    canDeactivate: [(editor: EditorPage) => editor.canLeave()],
  },
];

/** The pages with what they need. Provided here, so that learners do not download Firebase. */
export const writeRoutes: Routes = [
  { path: '', providers: [provideFirebase(), Account, Drafts], children: writePages },
];
