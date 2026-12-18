// Run with `npm run test:rules`, which starts the emulator first.
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

// Set by `emulators:exec`.
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8085').split(':');
let env;
const as = (id) => env.authenticatedContext(id).firestore();
const draft = (changes = {}) => ({
  ownerId: 'ada',
  author: 'Ada',
  status: 'draft',
  updatedAt: serverTimestamp(),
  title: 'A lab',
  summary: '',
  level: 'beginner',
  topics: [],
  angularVersion: '22',
  steps: [{ title: 'One', minutes: 1, body: '' }],
  ...changes,
});
const copy = (changes = {}) => {
  const { ownerId, status, updatedAt, ...content } = draft();
  return {
    ...content,
    draftId: 'sent',
    stepMinutes: [1],
    publishedAt: serverTimestamp(),
    ...changes,
  };
};
/** What the app does when a reviewer approves, with one thing wrong if needed. */
function publish(person, { id = 'sent', address = 'a-lab', codelab = {}, draft = {} } = {}) {
  const firestore = as(person);
  const batch = writeBatch(firestore);
  const changes = { ...now, status: 'published', publishedAs: address, comments: [], ...draft };
  batch.set(doc(firestore, 'codelabs', address), copy({ draftId: id, ...codelab }));
  batch.update(doc(firestore, 'drafts', id), changes);
  return batch.commit();
}
/** What the app does to take a codelab off the site. */
function unpublish(person, changes = {}) {
  const firestore = as(person);
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, 'codelabs/live'));
  batch.update(doc(firestore, 'drafts/live'), {
    ...now,
    status: 'draft',
    publishedAs: deleteField(),
    ...changes,
  });
  return batch.commit();
}
const now = { updatedAt: serverTimestamp() };

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ngsteps',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'drafts/a'), draft());
    await setDoc(doc(context.firestore(), 'drafts/sent'), draft({ status: 'review' }));
    await setDoc(
      doc(context.firestore(), 'drafts/live'),
      draft({ status: 'published', publishedAs: 'live' }),
    );
    await setDoc(doc(context.firestore(), 'codelabs/live'), copy({ draftId: 'live' }));
    await setDoc(doc(context.firestore(), 'reviewers/rose'), {});
  });
});

test('creators read and list only their own drafts', async () => {
  await assertSucceeds(getDoc(doc(as('ada'), 'drafts/a')));
  await assertSucceeds(
    getDocs(query(collection(as('ada'), 'drafts'), where('ownerId', '==', 'ada'))),
  );
  await assertFails(getDoc(doc(as('eve'), 'drafts/a')));
  await assertFails(getDocs(collection(as('eve'), 'drafts')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'drafts/a')));
});

test('creators make drafts in their own name only', async () => {
  await assertSucceeds(addDoc(collection(as('ada'), 'drafts'), draft()));
  await assertFails(addDoc(collection(as('eve'), 'drafts'), draft()));
  await assertFails(addDoc(collection(as('ada'), 'drafts'), draft({ status: 'review' })));
  await assertFails(
    addDoc(collection(env.unauthenticatedContext().firestore(), 'drafts'), draft()),
  );
});

test('only the owner changes a draft, and cannot give it away or rename the author', async () => {
  await assertSucceeds(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, title: 'Better' }));
  await assertFails(updateDoc(doc(as('eve'), 'drafts/a'), { ...now, title: 'Mine' }));
  await assertFails(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, ownerId: 'eve' }));
  await assertFails(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, author: 'Someone famous' }));
});

test('drafts have the right shape', async () => {
  for (const wrong of [
    { title: 'x'.repeat(101) },
    { level: 'wizard' },
    { topics: ['1', '2', '3', '4'] },
    { steps: [] },
    { steps: 'text' },
    { extra: true },
    { updatedAt: new Date(0) },
  ]) {
    await assertFails(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, ...wrong }));
  }
});

test('creators send their encrypted email address with a draft, and reviewers cannot change it', async () => {
  const contact = 'x'.repeat(300);
  await assertSucceeds(
    updateDoc(doc(as('ada'), 'drafts/a'), { ...now, status: 'review', contact }),
  );
  await assertFails(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, contact: 'x'.repeat(1001) }));
  await assertFails(
    updateDoc(doc(as('rose'), 'drafts/a'), { ...now, status: 'draft', comments, contact: 'mine' }),
  );
});

test('creators send drafts for review but cannot publish them', async () => {
  await assertFails(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, status: 'published' }));
  await assertSucceeds(updateDoc(doc(as('ada'), 'drafts/a'), { ...now, status: 'review' }));
});

test('a draft in review can be taken back, but not changed or deleted', async () => {
  const sent = doc(as('ada'), 'drafts/sent');
  await assertFails(updateDoc(sent, { ...now, title: 'Changed' }));
  await assertFails(updateDoc(sent, { ...now, status: 'draft', title: 'Changed' }));
  await assertFails(deleteDoc(sent));
  await assertSucceeds(updateDoc(sent, { ...now, status: 'draft' }));
});

test('only the owner deletes a draft', async () => {
  await assertFails(deleteDoc(doc(as('eve'), 'drafts/a')));
  await assertSucceeds(deleteDoc(doc(as('ada'), 'drafts/a')));
});

const comments = [{ step: 0, title: 'One', text: 'Say why.' }];

test('reviewers read what is in review or published, and nothing else', async () => {
  await assertSucceeds(getDoc(doc(as('rose'), 'drafts/sent')));
  await assertSucceeds(getDoc(doc(as('rose'), 'drafts/live')));
  await assertFails(getDoc(doc(as('eve'), 'drafts/live')));
  await assertSucceeds(
    getDocs(query(collection(as('rose'), 'drafts'), where('status', '==', 'review'))),
  );
  await assertFails(getDoc(doc(as('rose'), 'drafts/a')));
  await assertFails(getDocs(collection(as('rose'), 'drafts')));
  await assertFails(
    getDocs(query(collection(as('eve'), 'drafts'), where('status', '==', 'review'))),
  );
});

test('reviewers send drafts back with comments, without changing the text', async () => {
  const back = { ...now, status: 'draft', comments };
  await assertFails(updateDoc(doc(as('eve'), 'drafts/sent'), back));
  await assertFails(updateDoc(doc(as('ada'), 'drafts/sent'), back));
  await assertFails(updateDoc(doc(as('rose'), 'drafts/a'), back));
  await assertFails(updateDoc(doc(as('rose'), 'drafts/sent'), { ...back, title: 'Mine' }));
  await assertSucceeds(updateDoc(doc(as('rose'), 'drafts/sent'), back));
  // The creator can now write again, but not change what the reviewer said.
  await assertSucceeds(updateDoc(doc(as('ada'), 'drafts/sent'), { ...now, title: 'Better' }));
  await assertFails(updateDoc(doc(as('ada'), 'drafts/sent'), { ...now, comments: [] }));
});

test('only reviewers publish', async () => {
  await assertFails(publish('ada'));
  await assertFails(publish('eve'));
  await assertSucceeds(publish('rose'));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'codelabs/a-lab')));
});

test('only an exact copy of a draft in review is published', async () => {
  await assertFails(publish('rose', { id: 'a' }));
  await assertFails(publish('rose', { codelab: { title: 'Something else' } }));
  await assertFails(publish('rose', { codelab: { author: 'Rose' } }));
  await assertFails(publish('rose', { codelab: { steps: [] } }));
  await assertFails(publish('rose', { codelab: { stepMinutes: [] } }));
  await assertFails(publish('rose', { codelab: { extra: true } }));
  await assertFails(publish('rose', { draft: { title: 'Something else' } }));
});

test('the draft and the published codelab change together', async () => {
  const published = { ...now, status: 'published', publishedAs: 'a-lab' };
  await assertFails(updateDoc(doc(as('rose'), 'drafts/sent'), published));
  await assertFails(setDoc(doc(as('rose'), 'codelabs/a-lab'), copy()));
  await assertFails(publish('rose', { draft: { publishedAs: 'elsewhere' } }));
});

test('a published codelab is not replaced by another one, or moved', async () => {
  await assertFails(publish('rose', { address: 'live' }));
  await assertSucceeds(updateDoc(doc(as('ada'), 'drafts/live'), { ...now, status: 'draft' }));
  await assertSucceeds(updateDoc(doc(as('ada'), 'drafts/live'), { ...now, status: 'review' }));
  await assertFails(publish('rose', { id: 'live', address: 'new-address' }));
  await assertSucceeds(publish('rose', { id: 'live', address: 'live' }));
});

test('creators change a published codelab as a draft, and cannot delete it', async () => {
  const live = doc(as('ada'), 'drafts/live');
  await assertFails(updateDoc(live, { ...now, title: 'Changed' }));
  await assertFails(updateDoc(live, { ...now, status: 'draft', title: 'Changed' }));
  await assertFails(deleteDoc(live));
  await assertSucceeds(updateDoc(live, { ...now, status: 'draft' }));
  await assertFails(deleteDoc(live));
  await assertFails(updateDoc(live, { ...now, publishedAs: 'other' }));
});

test('creators unpublish their own codelab, and can then delete it', async () => {
  await assertFails(unpublish('eve'));
  await assertFails(unpublish('ada', { title: 'Changed' }));
  await assertFails(unpublish('ada', { comments }));
  await assertSucceeds(unpublish('ada'));
  await assertSucceeds(deleteDoc(doc(as('ada'), 'drafts/live')));
});

test('reviewers unpublish any codelab, also while its creator is changing it', async () => {
  await assertFails(unpublish('rose', { comments, title: 'Changed' }));
  await updateDoc(doc(as('ada'), 'drafts/live'), { ...now, status: 'draft' });
  await assertSucceeds(unpublish('rose', { comments }));
});

test('a codelab in review is unpublished by a reviewer only', async () => {
  await updateDoc(doc(as('ada'), 'drafts/live'), { ...now, status: 'draft' });
  await updateDoc(doc(as('ada'), 'drafts/live'), { ...now, status: 'review' });
  await assertFails(unpublish('ada'));
  await assertSucceeds(unpublish('rose', { comments }));
});

test('unpublishing changes the draft and the public codelab together', async () => {
  for (const person of ['ada', 'rose']) {
    await assertFails(deleteDoc(doc(as(person), 'codelabs/live')));
    await assertFails(
      updateDoc(doc(as(person), 'drafts/live'), {
        ...now,
        status: 'draft',
        publishedAs: deleteField(),
      }),
    );
  }
});

test('everyone reads published codelabs, and nobody changes them directly', async () => {
  const visitor = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDocs(collection(visitor, 'codelabs')));
  for (const person of ['ada', 'rose']) {
    await assertFails(updateDoc(doc(as(person), 'codelabs/live'), { title: 'Changed' }));
    await assertFails(deleteDoc(doc(as(person), 'codelabs/live')));
  }
});

test('people see whether they are a reviewer, but cannot become one', async () => {
  await assertSucceeds(getDoc(doc(as('ada'), 'reviewers/ada')));
  await assertFails(getDoc(doc(as('ada'), 'reviewers/rose')));
  await assertFails(setDoc(doc(as('ada'), 'reviewers/ada'), { yes: true }));
  await assertFails(setDoc(doc(as('rose'), 'reviewers/ada'), { yes: true }));
  await assertFails(addDoc(collection(as('ada'), 'drafts'), draft({ publishedAs: 'live' })));
});

test('everything else is closed', async () => {
  await assertFails(getDoc(doc(as('ada'), 'anything/else')));
});
