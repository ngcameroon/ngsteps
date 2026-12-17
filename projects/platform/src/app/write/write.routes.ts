import { inject } from '@angular/core';
import { Router, type CanActivateFn, type Routes } from '@angular/router';
import { SITE_NAME } from '../site';
import { Account } from './account';
import { provideFirebase } from './firebase';
import { MyCodelabsPage } from './my-codelabs-page';
import { SignInPage } from './sign-in-page';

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
];

/** The pages with what they need. Provided here, so that learners do not download Firebase. */
export const writeRoutes: Routes = [
  { path: '', providers: [provideFirebase(), Account], children: writePages },
];
