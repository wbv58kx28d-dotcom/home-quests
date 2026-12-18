// Rules for the thank-you notes (`thanks`, docs/plans/24-real-life-bridges.md).
// Run by tests/rules/run.mjs (npm run test:rules).
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

export default async ({ env, t }) => {
  const ctx = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const owner = ctx('o', 'owner@x.com'),
    kid = ctx('k', 'kid@x.com'),
    stranger = ctx('s', 's@x.com');
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'meta/allow'), { owner: 'owner@x.com', emails: ['owner@x.com', 'kid@x.com'] });
  });
  const note = { uid: 'o', from: 'c1', by: 'Dad', to: 'c2', why: 'kind', note: '', day: '2026-12-18', ts: 1 };
  await t('a grown-up leaves a thank-you', assertSucceeds(setDoc(doc(owner, 'thanks/h1'), note)));
  await t('a kid leaves one too', assertSucceeds(setDoc(doc(kid, 'thanks/h2'), { ...note, uid: 'k' })));
  await t('not as someone else', assertFails(setDoc(doc(kid, 'thanks/h3'), note)));
  await t('the family reads the notes', assertSucceeds(getDoc(doc(kid, 'thanks/h1'))));
  await t('a stranger cannot read them', assertFails(getDoc(doc(stranger, 'thanks/h1'))));
  await t('a stranger cannot leave one', assertFails(setDoc(doc(stranger, 'thanks/h4'), { ...note, uid: 's' })));
  await t('nobody edits a note', assertFails(updateDoc(doc(kid, 'thanks/h2'), { why: 'work' })));
  await t('not even a grown-up', assertFails(updateDoc(doc(owner, 'thanks/h1'), { why: 'work' })));
  await t('a kid cannot remove one', assertFails(deleteDoc(doc(kid, 'thanks/h2'))));
  await t('a grown-up removes one', assertSucceeds(deleteDoc(doc(owner, 'thanks/h2'))));
};
