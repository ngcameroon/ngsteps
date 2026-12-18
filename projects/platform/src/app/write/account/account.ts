import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FirebaseError } from '@angular/fire/app';
import {
  Auth,
  GithubAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  signInWithPopup,
  signOut,
  user,
  type AuthCredential,
  type User,
} from '@angular/fire/auth';

export type Provider = 'google' | 'github';

const PROVIDER_NAMES: Record<Provider, string> = { google: 'Google', github: 'GitHub' };

/** A sign-in that Firebase refused, because its email address already has an account. */
export interface PendingLink {
  readonly provider: Provider;
  readonly credential: AuthCredential;
  readonly email?: string;
}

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

  private pendingLink?: PendingLink;

  /**
   * Returns what went wrong, in words for the visitor, or undefined. Firebase keeps one account per
   * email address. When the other provider already has it, the refused sign-in is kept, and added to
   * that account once the visitor signs in with the other button.
   */
  async signIn(provider: Provider): Promise<string | undefined> {
    try {
      const { user } = await signInWithPopup(
        this.auth,
        provider === 'google' ? new GoogleAuthProvider() : new GithubAuthProvider(),
      );
      await this.linkPending(user, provider);
      return undefined;
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : '';
      if (
        error instanceof FirebaseError &&
        code === 'auth/account-exists-with-different-credential'
      ) {
        this.remember(error, provider);
      }
      return explainSignInError(code, provider);
    }
  }

  private remember(error: FirebaseError, provider: Provider): void {
    const credential =
      provider === 'google'
        ? GoogleAuthProvider.credentialFromError(error)
        : GithubAuthProvider.credentialFromError(error);
    const email = (error.customData as { email?: string } | undefined)?.email;
    this.pendingLink = credential ? { provider, credential, email } : undefined;
  }

  private async linkPending(user: User, provider: Provider): Promise<void> {
    const pending = this.pendingLink;
    this.pendingLink = undefined;
    if (!pending || !shouldLink(pending, provider, user.email)) return;
    try {
      await linkWithCredential(user, pending.credential);
    } catch {
      // The visitor is signed in all the same. Trying the other button again offers it again.
    }
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
  }
}

/**
 * Whether a refused sign-in may be added to the account that is now signed in: only from the other
 * provider, and only with the same email address, so that one person's accounts are never mixed up
 * with another's.
 */
export function shouldLink(
  pending: Pick<PendingLink, 'provider' | 'email'>,
  provider: Provider,
  email: string | null,
): boolean {
  if (pending.provider === provider) return false;
  return !pending.email || pending.email.toLowerCase() === email?.toLowerCase();
}

/** Undefined when the visitor closed the window themselves, which is not a problem to report. */
export function explainSignInError(
  code: string,
  provider: Provider = 'google',
): string | undefined {
  const tried = PROVIDER_NAMES[provider];
  const other = PROVIDER_NAMES[provider === 'google' ? 'github' : 'google'];
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return undefined;
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.';
    case 'auth/account-exists-with-different-credential':
      return `Your email address already has an account with ${other}. Continue with ${other} once, and ${tried} is added to it. After that, both buttons open the same account.`;
    case 'auth/network-request-failed':
      return 'We could not reach the sign-in service. Check your connection, then try again.';
    default:
      return 'Signing in did not work. Try again in a moment.';
  }
}
