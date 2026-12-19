import { Injectable, Injector, inject, runInInjectionContext } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  getDoc,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Transaction,
} from '@angular/fire/firestore';
import { map, type Observable } from 'rxjs';
import type { Person } from '../account/account';
import { toPublished, type Draft, type ReviewComment } from '../drafts/draft';
import { Drafts, draftConverter } from '../drafts/drafts';
import { Notices, type Notice } from '../notices/notices';
import { findFreeAddress } from './address';

/** The creator took it back, or someone else reviewed it, since it was opened. */
export class ChangedSince extends Error {}

/** What reviewers do. The security rules only let people in the `reviewers` collection do it. */
@Injectable()
export class Reviews {
  private readonly injector = inject(Injector);
  private readonly firestore = inject(Firestore);
  private readonly store = inject(Drafts);
  private readonly notices = inject(Notices);
  private readonly drafts = collection(this.firestore, 'drafts').withConverter(draftConverter);

  async isReviewer({ id }: Person): Promise<boolean> {
    return (await this.run(() => getDoc(doc(this.firestore, 'reviewers', id)))).exists();
  }

  /** The one that has waited longest comes first. Keeps itself up to date. */
  waiting(): Observable<Draft[]> {
    const waiting = query(this.drafts, where('status', '==', 'review'));
    return this.run(() => collectionData(waiting)).pipe(
      map((drafts) => [...drafts].sort((a, b) => a.updatedAt - b.updatedAt)),
    );
  }

  /** Returns whether the creator was told, like the other two decisions. */
  async sendBack(draft: Draft, comments: readonly ReviewComment[]): Promise<Notice> {
    await this.decide(draft, async (transaction) => {
      transaction.update(doc(this.firestore, 'drafts', draft.id), {
        status: 'draft',
        comments,
        updatedAt: serverTimestamp(),
      });
    });
    return this.notices.tell(draft, 'changes');
  }

  async publish(draft: Draft): Promise<{ address: string; notice: Notice }> {
    const published = await this.decide(draft, async (transaction) => {
      const codelab = (address: string) => doc(this.firestore, 'codelabs', address);
      const address =
        draft.publishedAs ??
        (await findFreeAddress(draft.title, async (candidate) =>
          (await transaction.get(codelab(candidate))).exists(),
        ));
      transaction.set(codelab(address), { ...toPublished(draft), publishedAt: serverTimestamp() });
      transaction.update(doc(this.firestore, 'drafts', draft.id), {
        status: 'published',
        publishedAs: address,
        comments: [],
        updatedAt: serverTimestamp(),
      });
      return address;
    });
    return { address: published, notice: await this.notices.tell(draft, 'published', published) };
  }

  async unpublish(address: string, reason: string): Promise<Notice> {
    const codelab = await this.run(() => getDoc(doc(this.firestore, 'codelabs', address)));
    const draftId: string = codelab.get('draftId');
    // Read before, because reviewers cannot read it once it is a draft again.
    const draft = await this.store.load(draftId);
    const text = `A reviewer took this codelab off the site. ${reason}`;
    await this.store.unpublish(draftId, address, [{ step: -1, title: '', text }]);
    return draft ? this.notices.tell(draft, 'unpublished') : 'no-address';
  }

  /** Makes sure that the decision is about the text that the reviewer has read. */
  private async decide<T>(
    draft: Draft,
    change: (transaction: Transaction) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.run(() =>
        runTransaction(this.firestore, async (transaction) => {
          const now = (await transaction.get(doc(this.drafts, draft.id))).data();
          if (now?.status !== 'review' || now.updatedAt !== draft.updatedAt) {
            throw new ChangedSince();
          }
          return change(transaction);
        }),
      );
    } catch (error) {
      // Reviewers cannot even read a draft that is no longer in review.
      if ((error as { code?: string }).code === 'permission-denied') throw new ChangedSince();
      throw error;
    }
  }

  /** AngularFire wants its functions to be called in an injection context. */
  private run<T>(call: () => T): T {
    return runInInjectionContext(this.injector, call);
  }
}
