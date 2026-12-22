// Rules for chore monsters (`chmons`, docs/plans/67-chore-monsters.md). Run by tests/rules/run.mjs (npm run test:rules).
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

export default async ({ env, t }) => {
  const ctx = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const owner = ctx('o', 'owner@x.com'),
    kid = ctx('k', 'kid@x.com'),
    stranger = ctx('s', 's@x.com');
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'meta/allow'), { owner: 'owner@x.com', emails: ['owner@x.com', 'kid@x.com'] });
  });
  const mon = { no: 1, name: 'The Toy Troll', pic: 'toys', hits: 3, stars: 5, jobs: [], prof: 'hearth', gone: false },
    at = 'chmons/k';
  await t('a kid cannot make a chore monster', assertFails(setDoc(doc(kid, at), mon)));
  await t('a grown-up can', assertSucceeds(setDoc(doc(owner, at), mon)));
  await t('the family reads it', assertSucceeds(getDoc(doc(kid, at))));
  await t('a stranger cannot', assertFails(getDoc(doc(stranger, at))));
  await t('a kid cannot raise its Stars', assertFails(updateDoc(doc(kid, at), { stars: 50 })));
  await t('a grown-up sends it away', assertSucceeds(updateDoc(doc(owner, at), { gone: true })));
};
