import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FirebaseError } from '@angular/fire/app';
import {
  Auth,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  user,
} from '@angular/fire/auth';

export type Provider = 'google' | 'github';

export interface Person {
  readonly id: string;
  readonly name: string;
}

/** Who is signed in. Provided with the writing area, like Firebase itself. */
@Injectable()
export class Account {
  private readonly auth = inject(Auth);
  private readonly user = toSignal(user(this.auth), { initialValue: null });

  /** Null when nobody is signed in. Wait for `ready` before relying on it. */
  readonly person = computed<Person | null>(() => {
    const user = this.user();
    // GitHub accounts do not need to have a name.
    return user && { id: user.uid, name: user.displayName || 'New creator' };
  });
  /** Resolves when Firebase knows whether the visitor was already signed in. */
  readonly ready: Promise<void> = this.auth.authStateReady();

  /** Returns what went wrong, in words for the visitor, or undefined. */
  async signIn(provider: Provider): Promise<string | undefined> {
    try {
      await signInWithPopup(
        this.auth,
        provider === 'google' ? new GoogleAuthProvider() : new GithubAuthProvider(),
      );
      return undefined;
    } catch (error) {
      return explainSignInError(error instanceof FirebaseError ? error.code : '');
    }
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
  }
}

/** Undefined when the visitor closed the window themselves, which is not a problem to report. */
export function explainSignInError(code: string): string | undefined {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return undefined;
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.';
    case 'auth/account-exists-with-different-credential':
      return 'You already have an account with this email address. Sign in with the other button.';
    case 'auth/network-request-failed':
      return 'We could not reach the sign-in service. Check your connection, then try again.';
    default:
      return 'Signing in did not work. Try again in a moment.';
  }
}
