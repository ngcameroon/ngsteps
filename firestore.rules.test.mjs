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
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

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
const now = { updatedAt: serverTimestamp() };

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ngsteps',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'drafts/a'), draft());
    await setDoc(doc(context.firestore(), 'drafts/sent'), draft({ status: 'review' }));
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

test('everything else is closed', async () => {
  await assertFails(setDoc(doc(as('ada'), 'reviewers/ada'), { yes: true }));
  await assertFails(getDoc(doc(as('ada'), 'anything/else')));
});
