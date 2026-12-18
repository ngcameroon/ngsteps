import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';

/** What the reviewer decided, which the creator hears about by email. */
export type Outcome = 'published' | 'changes' | 'unpublished';

/** Same as in server/notify.ts, which does the work. */
const CONTACT_PATH = '/notify/contact';
const REVIEW_PATH = '/notify/review';

/**
 * Emails creators when a reviewer answers. The server keeps their address out of sight. Nothing
 * here ever stops the work it follows: without email, reviews go on as before.
 */
@Injectable()
export class Notices {
  private readonly auth = inject(Auth);

  /** The creator's address for this draft, encrypted by the server. Undefined if it cannot. */
  async contactFor(draftId: string): Promise<string | undefined> {
    const answer = await this.post(CONTACT_PATH, { draftId });
    const contact = (answer as { contact?: unknown } | undefined)?.contact;
    return typeof contact === 'string' ? contact : undefined;
  }

  async tell(
    draft: { readonly id: string; readonly title: string; readonly contact?: string },
    outcome: Outcome,
    address?: string,
  ): Promise<void> {
    if (!draft.contact) return;
    await this.post(REVIEW_PATH, {
      draftId: draft.id,
      title: draft.title,
      contact: draft.contact,
      outcome,
      address,
    });
  }

  private async post(path: string, body: object): Promise<unknown> {
    try {
      const token = await this.auth.currentUser?.getIdToken();
      if (!token) return undefined;
      const response = await fetch(path, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const type = response.headers.get('content-type') ?? '';
      return response.ok && type.includes('json') ? await response.json() : undefined;
    } catch {
      return undefined;
    }
  }
}
