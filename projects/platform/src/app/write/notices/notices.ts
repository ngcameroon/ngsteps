import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';

/** What the reviewer decided, which the creator hears about by email. */
export type Outcome = 'published' | 'changes' | 'unpublished';

/**
 * `no-address`: the codelab was sent for review without the creator's address, for example before
 * emails were set up. `failed`: the server's log says why.
 */
export type Notice = 'sent' | 'no-address' | 'failed';

const NOTICE_TEXTS: Record<Notice, string> = {
  sent: 'We told the creator by email.',
  'no-address':
    'No email went out, because this codelab was sent for review without an email address. It works again after the creator sends it once more.',
  failed: 'The email to the creator could not be sent, so tell them another way.',
};

export const describeNotice = (notice: Notice): string => NOTICE_TEXTS[notice];

/** Long enough for a server that has to start first. */
const TIMEOUT_MS = 15_000;

/** Same as in server/notify.ts, which does the work. */
const CONTACT_PATH = '/notify/contact';
const REVIEW_PATH = '/notify/review';

/**
 * Emails creators when a reviewer answers. The server keeps their address out of sight. Nothing
 * here ever throws: without email, reviews go on as before, and the reviewer is told.
 */
@Injectable()
export class Notices {
  private readonly auth = inject(Auth);

  /** The creator's address for this draft, encrypted by the server. Undefined if it cannot. */
  async contactFor(draftId: string): Promise<string | undefined> {
    try {
      const response = await this.post(CONTACT_PATH, { draftId });
      if (!response?.ok) return undefined;
      const { contact } = (await response.json()) as { contact?: unknown };
      return typeof contact === 'string' ? contact : undefined;
    } catch {
      return undefined;
    }
  }

  async tell(
    draft: { readonly id: string; readonly title: string; readonly contact?: string },
    outcome: Outcome,
    address?: string,
  ): Promise<Notice> {
    if (!draft.contact) return 'no-address';
    const { id: draftId, title, contact } = draft;
    const response = await this.post(REVIEW_PATH, { draftId, title, contact, outcome, address });
    return response?.ok ? 'sent' : 'failed';
  }

  private async post(path: string, body: object): Promise<Response | undefined> {
    try {
      const token = await this.auth.currentUser?.getIdToken();
      if (!token) return undefined;
      return await fetch(path, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
        // Goes on when the reviewer closes the page.
        keepalive: true,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      return undefined;
    }
  }
}
