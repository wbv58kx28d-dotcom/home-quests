// Rules for the kitchen helper notes (`helps`, docs/plans/L3-recipe-helper.md).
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
  const note = { uid: 'o', from: 'c1', by: 'Dad', to: 'c2', rid: 'r1', n: 'Pancakes', min: 12, diff: 4, ts: 1 };
  await t('the cook leaves a helper note', assertSucceeds(setDoc(doc(owner, 'helps/h1'), note)));
  await t('a kid who cooked leaves one too', assertSucceeds(setDoc(doc(kid, 'helps/h2'), { ...note, uid: 'k' })));
  await t('not as someone else', assertFails(setDoc(doc(kid, 'helps/h3'), note)));
  await t('the family reads the notes', assertSucceeds(getDoc(doc(kid, 'helps/h1'))));
  await t('a stranger cannot read them', assertFails(getDoc(doc(stranger, 'helps/h1'))));
  await t('a stranger cannot leave one', assertFails(setDoc(doc(stranger, 'helps/h4'), { ...note, uid: 's' })));
  await t('nobody edits a note', assertFails(updateDoc(doc(kid, 'helps/h2'), { min: 240 })));
  await t('not even a grown-up', assertFails(updateDoc(doc(owner, 'helps/h1'), { min: 240 })));
  await t('a kid cannot remove one', assertFails(deleteDoc(doc(kid, 'helps/h2'))));
  await t('a grown-up removes one', assertSucceeds(deleteDoc(doc(owner, 'helps/h2'))));
};
