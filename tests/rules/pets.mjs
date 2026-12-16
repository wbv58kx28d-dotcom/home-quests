// Rules for pets (stream I): a kid asking a grown-up to let a pet go (asks kind 'release').
// Run by tests/rules/run.mjs (npm run test:rules).
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc } from 'firebase/firestore';

export default async ({ env, t }) => {
  const ctx = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const owner = ctx('o', 'owner@x.com'),
    kid = ctx('k', 'kid@x.com');
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'meta/allow'), { owner: 'owner@x.com', emails: ['owner@x.com', 'kid@x.com'] });
  });
  const ask = {
    uid: 'k',
    cid: 'c1',
    kind: 'release',
    ref: 'p2',
    name: 'to let Ember go',
    stars: 0,
    status: 'asked',
    at: 1,
  };
  await t('kid asks to let a pet go', assertSucceeds(setDoc(doc(kid, 'asks/r1'), ask)));
  await t('a release carries no Stars', assertFails(setDoc(doc(kid, 'asks/r2'), { ...ask, stars: 3 })));
  await t(
    'kid cannot file a release already given',
    assertFails(setDoc(doc(kid, 'asks/r3'), { ...ask, status: 'given' })),
  );
  await t('kid cannot answer it', assertFails(updateDoc(doc(kid, 'asks/r1'), { status: 'given' })));
  await t('grown-up answers it', assertSucceeds(updateDoc(doc(owner, 'asks/r1'), { status: 'given' })));
};
