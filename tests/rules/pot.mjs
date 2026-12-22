// Rules for the family pot (`pot`, docs/plans/52-family-raids.md). Run by tests/rules/run.mjs (npm run test:rules).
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
  const pot = { no: 1, name: 'Movie night', pic: 'movie', goal: 20, start: 0, got: {}, raid: {}, done: false },
    at = 'pot/p1';
  await t('a kid cannot start a pot', assertFails(setDoc(doc(kid, at), pot)));
  await t('a grown-up can', assertSucceeds(setDoc(doc(owner, at), pot)));
  await t('the family reads it', assertSucceeds(getDoc(doc(kid, at))));
  await t('a stranger cannot', assertFails(getDoc(doc(stranger, at))));
  await t('a kid gives Stars', assertSucceeds(updateDoc(doc(kid, at), { 'got.k': 3 })));
  await t('a raid win goes in', assertSucceeds(updateDoc(doc(kid, at), { 'raid.2026-12-21_k': 5 })));
  await t('a stranger gives none', assertFails(updateDoc(doc(stranger, at), { 'got.s': 3 })));
  await t('a kid cannot lower the goal', assertFails(updateDoc(doc(kid, at), { goal: 1 })));
  await t('or change the reward', assertFails(updateDoc(doc(kid, at), { name: 'A pony' })));
  await t('or hand it over', assertFails(updateDoc(doc(kid, at), { done: true })));
  await t('a grown-up changes it', assertSucceeds(updateDoc(doc(owner, at), { goal: 30 })));
  await t('and hands it over', assertSucceeds(updateDoc(doc(owner, at), { done: true })));
  await t('then nothing more goes in', assertFails(updateDoc(doc(kid, at), { 'got.k': 4 })));
  await t('a kid cannot remove it', assertFails(deleteDoc(doc(kid, at))));
  await t('a grown-up can', assertSucceeds(deleteDoc(doc(owner, at))));
};
