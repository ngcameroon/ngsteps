import { Injectable, Injector, inject, runInInjectionContext } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  getDoc,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type FirestoreDataConverter,
} from '@angular/fire/firestore';
import { map, type Observable } from 'rxjs';
import type { Person } from '../account/account';
import {
  emptyContent,
  type Draft,
  type DraftContent,
  type DraftStatus,
  type DraftStep,
} from './draft';

export const draftConverter: FirestoreDataConverter<Draft> = {
  toFirestore: (draft) => draft as DocumentData,
  fromFirestore: (snapshot) => {
    const data = snapshot.data({ serverTimestamps: 'estimate' });
    return {
      ...data,
      id: snapshot.id,
      updatedAt: data['updatedAt'].toMillis(),
      comments: data['comments'] ?? [],
      // The security rules check everything except what is inside these lists.
      topics: data['topics'].filter((topic: unknown) => typeof topic === 'string'),
      steps: data['steps'].map((step: Partial<DraftStep> | null) => ({
        title: String(step?.title ?? ''),
        minutes: Number(step?.minutes ?? 0),
        body: String(step?.body ?? ''),
      })),
    } as Draft;
  },
};

/** The creators' unpublished codelabs, in Firestore. What is allowed is in `firestore.rules`. */
@Injectable()
export class Drafts {
  private readonly injector = inject(Injector);
  private readonly drafts = collection(inject(Firestore), 'drafts');

  /** Newest first. Keeps itself up to date. */
  ownedBy({ id }: Person): Observable<Draft[]> {
    const owned = query(this.drafts.withConverter(draftConverter), where('ownerId', '==', id));
    return this.run(() => collectionData(owned)).pipe(
      map((drafts) => [...drafts].sort((a, b) => b.updatedAt - a.updatedAt)),
    );
  }

  /** Undefined when it does not exist or belongs to someone else; the rules do not say which. */
  async load(id: string): Promise<Draft | undefined> {
    try {
      const snapshot = await this.run(() =>
        getDoc(doc(this.drafts, id).withConverter(draftConverter)),
      );
      return snapshot.data();
    } catch (error) {
      if ((error as { code?: string }).code === 'permission-denied') return undefined;
      throw error;
    }
  }

  /** Returns the ID of the new draft. */
  async create(owner: Person, content = emptyContent()): Promise<string> {
    const draft = {
      ...content,
      ownerId: owner.id,
      author: owner.name,
      status: 'draft',
      updatedAt: serverTimestamp(),
    };
    return (await this.run(() => addDoc(this.drafts, draft))).id;
  }

  async save(id: string, content: DraftContent): Promise<void> {
    await this.update(id, { ...content });
  }

  async setStatus(id: string, status: DraftStatus): Promise<void> {
    await this.update(id, { status });
  }

  async remove(id: string): Promise<void> {
    await this.run(() => deleteDoc(doc(this.drafts, id)));
  }

  private async update(id: string, changes: DocumentData): Promise<void> {
    await this.run(() =>
      updateDoc(doc(this.drafts, id), { ...changes, updatedAt: serverTimestamp() }),
    );
  }

  /** AngularFire wants its functions to be called in an injection context. */
  private run<T>(call: () => T): T {
    return runInInjectionContext(this.injector, call);
  }
}
