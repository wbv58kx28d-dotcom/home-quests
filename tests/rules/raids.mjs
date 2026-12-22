// Rules for the family raids (`raids`, docs/plans/52-family-raids.md).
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
  const raid = { wk: '2026-12-21', boss: 'vale', max: 1500, dmg: {}, at: {} },
    at = 'raids/2026-12-21';
  await t('a stranger cannot bring a boss', assertFails(setDoc(doc(stranger, at), raid)));
  await t('not under another week', assertFails(setDoc(doc(kid, 'raids/2026-12-28'), raid)));
  await t('not one with no health', assertFails(setDoc(doc(kid, at), { ...raid, max: 0 })));
  await t('a kid opens the game first on Monday', assertSucceeds(setDoc(doc(kid, at), raid)));
  await t('the family reads it', assertSucceeds(getDoc(doc(owner, at))));
  await t('a stranger cannot', assertFails(getDoc(doc(stranger, at))));
  await t('a quest hits it', assertSucceeds(updateDoc(doc(kid, at), { 'dmg.c2': 40, 'at.c2': 1 })));
  await t('and a grown-up’s', assertSucceeds(updateDoc(doc(owner, at), { 'dmg.c1': 70, 'at.c1': 2 })));
  await t('a finishing battle is won', assertSucceeds(updateDoc(doc(kid, at), { 'fin.c2': true })));
  await t('nobody shrinks it', assertFails(updateDoc(doc(kid, at), { max: 1 })));
  await t('nobody swaps it', assertFails(updateDoc(doc(kid, at), { boss: 'ash' })));
  await t('a kid cannot remove it', assertFails(deleteDoc(doc(kid, at))));
  await t('a grown-up can', assertSucceeds(deleteDoc(doc(owner, at))));
};
