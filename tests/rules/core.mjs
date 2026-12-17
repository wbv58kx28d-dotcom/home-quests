// Rules for chars, meta, quests, feed, shop and asks. Run by tests/rules/run.mjs (npm run test:rules).
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

export default async ({ env, t }) => {
  const ctx = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const owner = ctx('o', 'Owner@x.com'),
    kid = ctx('k', 'kid@x.com'),
    stranger = ctx('s', 's@x.com');
  // bootstrap
  await t(
    'stranger cannot claim allow list with someone else as owner',
    assertFails(setDoc(doc(stranger, 'meta/allow'), { owner: 'owner@x.com', emails: ['owner@x.com'] })),
  );
  await t('first sign-in reads missing allow', assertSucceeds(getDoc(doc(owner, 'meta/allow'))));
  await t(
    'first sign-in creates allow',
    assertSucceeds(setDoc(doc(owner, 'meta/allow'), { owner: 'owner@x.com', emails: ['owner@x.com'] })),
  );
  await t(
    'owner adds kid',
    assertSucceeds(updateDoc(doc(owner, 'meta/allow'), { emails: ['owner@x.com', 'kid@x.com'] })),
  );
  await t('stranger cannot read allow now', assertFails(getDoc(doc(stranger, 'meta/allow'))));
  await t('kid reads allow', assertSucceeds(getDoc(doc(kid, 'meta/allow'))));
  await t('kid cannot edit allow', assertFails(updateDoc(doc(kid, 'meta/allow'), { owner: 'kid@x.com' })));
  await t(
    'owner creates char',
    assertSucceeds(setDoc(doc(owner, 'chars/c1'), { email: 'kid@x.com', rev: 0, adminRev: 0, xp: 0 })),
  );
  await t('kid saves with rev+1', assertSucceeds(updateDoc(doc(kid, 'chars/c1'), { xp: 5, rev: 1 })));
  await t('kid stale save (rev same) refused', assertFails(updateDoc(doc(kid, 'chars/c1'), { xp: 6, rev: 1 })));
  await t('kid cannot touch stateRev', assertFails(updateDoc(doc(kid, 'chars/c1'), { rev: 2, stateRev: 1 })));
  await t('kid cannot touch adminRev', assertFails(updateDoc(doc(kid, 'chars/c1'), { rev: 2, adminRev: 1 })));
  await t('owner admin edit', assertSucceeds(updateDoc(doc(owner, 'chars/c1'), { adminRev: 1, stateRev: 1, rev: 2 })));
  await t('stranger cannot read chars', assertFails(getDoc(doc(stranger, 'chars/c1'))));
  // legacy doc without rev
  await t('owner creates legacy char', assertSucceeds(setDoc(doc(owner, 'chars/c2'), { email: '', xp: 0 })));
  await t(
    'kid saves legacy no-login char with rev 1',
    assertSucceeds(updateDoc(doc(kid, 'chars/c2'), { xp: 3, rev: 1 })),
  );
  await t('old client save without rev refused', assertFails(updateDoc(doc(kid, 'chars/c2'), { xp: 4 })));
  await t('owner grants XP', assertSucceeds(updateDoc(doc(owner, 'chars/c1'), { grants: [{ id: 'g1', xp: 100 }] })));
  await t('kid saves with grants untouched', assertSucceeds(updateDoc(doc(kid, 'chars/c1'), { xp: 9, rev: 3 })));
  await t('kid cannot remove grants', assertFails(updateDoc(doc(kid, 'chars/c1'), { rev: 4, grants: [] })));
  await t(
    'kid cannot add grants',
    assertFails(
      updateDoc(doc(kid, 'chars/c1'), {
        rev: 4,
        grants: [
          { id: 'g1', xp: 100 },
          { id: 'g2', xp: 9999 },
        ],
      }),
    ),
  );
  // Treasure Shop
  await t(
    'owner adds a reward',
    assertSucceeds(setDoc(doc(owner, 'shop/r1'), { name: 'Ice cream', cost: 15, limit: '', for: 'all', active: true })),
  );
  await t('kid reads rewards', assertSucceeds(getDoc(doc(kid, 'shop/r1'))));
  await t('kid cannot change prices', assertFails(updateDoc(doc(kid, 'shop/r1'), { cost: 1 })));
  await t('stranger cannot read rewards', assertFails(getDoc(doc(stranger, 'shop/r1'))));
  await t(
    'kid asks for a reward',
    assertSucceeds(
      setDoc(doc(kid, 'asks/a1'), { uid: 'k', cid: 'c1', kind: 'buy', ref: 'r1', stars: 15, status: 'asked', at: 1 }),
    ),
  );
  await t(
    'kid cannot ask as already given',
    assertFails(
      setDoc(doc(kid, 'asks/a2'), { uid: 'k', cid: 'c1', kind: 'buy', ref: 'r1', stars: 15, status: 'given', at: 1 }),
    ),
  );
  await t(
    'kid cannot ask as someone else',
    assertFails(
      setDoc(doc(kid, 'asks/a3'), { uid: 'o', cid: 'c1', kind: 'buy', ref: 'r1', stars: 15, status: 'asked', at: 1 }),
    ),
  );
  await t(
    'kid cannot ask with negative stars',
    assertFails(
      setDoc(doc(kid, 'asks/a4'), { uid: 'k', cid: 'c1', kind: 'buy', ref: 'r1', stars: -50, status: 'asked', at: 1 }),
    ),
  );
  await t(
    'kid files a chore check',
    assertSucceeds(
      setDoc(doc(kid, 'asks/c1'), { uid: 'k', cid: 'c1', kind: 'check', ref: '', stars: 2, status: 'asked', at: 1 }),
    ),
  );
  await t(
    'kid cannot file another kind',
    assertFails(
      setDoc(doc(kid, 'asks/c2'), { uid: 'k', cid: 'c1', kind: 'gift', ref: '', stars: 2, status: 'asked', at: 1 }),
    ),
  );
  await t('owner marks a character as a kid', assertSucceeds(updateDoc(doc(owner, 'chars/c1'), { kid: true })));
  await t(
    'kid cannot turn kid mode off with a save',
    assertFails(updateDoc(doc(kid, 'chars/c1'), { kid: false, rev: 4 })),
  );
  await t(
    'kid makes a wish (no Stars)',
    assertSucceeds(
      setDoc(doc(kid, 'asks/w1'), {
        uid: 'k',
        cid: 'c1',
        kind: 'wish',
        ref: '',
        name: 'A kite',
        stars: 0,
        status: 'asked',
        at: 1,
      }),
    ),
  );
  await t(
    'a wish cannot carry Stars',
    assertFails(
      setDoc(doc(kid, 'asks/w2'), {
        uid: 'k',
        cid: 'c1',
        kind: 'wish',
        ref: '',
        name: 'A kite',
        stars: 5,
        status: 'asked',
        at: 1,
      }),
    ),
  );
  await t(
    'kid proposes a goal (no Stars)',
    assertSucceeds(
      setDoc(doc(kid, 'asks/g1'), {
        uid: 'k',
        cid: 'c1',
        kind: 'goal',
        ref: '',
        name: 'Ride my bike',
        prof: 'iron',
        size: 'big',
        stars: 0,
        status: 'asked',
        at: 1,
      }),
    ),
  );
  await t(
    'a goal cannot carry Stars',
    assertFails(
      setDoc(doc(kid, 'asks/g2'), {
        uid: 'k',
        cid: 'c1',
        kind: 'goal',
        ref: '',
        name: 'Ride my bike',
        stars: 3,
        status: 'asked',
        at: 1,
      }),
    ),
  );
  await t(
    'kid adds a family recipe',
    assertSucceeds(
      setDoc(doc(kid, 'recipes/r1'), { uid: 'k', n: 'Pancakes', steps: [{ t: 'Mix' }], gone: false, at: 1 }),
    ),
  );
  await t(
    'kid cannot add a recipe as someone else',
    assertFails(setDoc(doc(kid, 'recipes/r2'), { uid: 'o', n: 'Pancakes', steps: [{ t: 'Mix' }], gone: false, at: 1 })),
  );
  await t('owner removes a recipe', assertSucceeds(updateDoc(doc(owner, 'recipes/r1'), { gone: true })));
  await t('kid cannot mark own request given', assertFails(updateDoc(doc(kid, 'asks/a1'), { status: 'given' })));
  await t('owner marks it given', assertSucceeds(updateDoc(doc(owner, 'asks/a1'), { status: 'given' })));
  await t('kid cannot delete requests', assertFails(deleteDoc(doc(kid, 'asks/a1'))));
  // feed reactions (2.7): the reactions map and nothing else
  await t(
    'owner posts a feed line',
    assertSucceeds(
      setDoc(doc(owner, 'feed/f1'), { uid: 'o', cid: 'c9', name: 'Owner', t: 'did a thing', xp: 10, ts: 1 }),
    ),
  );
  await t('kid reacts to it', assertSucceeds(updateDoc(doc(kid, 'feed/f1'), { 're.c1': 'cheer' })));
  await t('kid swaps the reaction', assertSucceeds(updateDoc(doc(kid, 'feed/f1'), { 're.c1': 'heart' })));
  await t('kid cannot change the text', assertFails(updateDoc(doc(kid, 'feed/f1'), { t: 'something else' })));
  await t(
    'kid cannot change the XP along with a reaction',
    assertFails(updateDoc(doc(kid, 'feed/f1'), { 're.c1': 'cheer', xp: 999 })),
  );
  await t('reactions must be a map', assertFails(updateDoc(doc(kid, 'feed/f1'), { re: 'cheer' })));
  await t('stranger cannot react', assertFails(updateDoc(doc(stranger, 'feed/f1'), { 're.s': 'cheer' })));
  await t('kid still cannot delete a feed line', assertFails(deleteDoc(doc(kid, 'feed/f1'))));
  // the shared household board (2.2, plan 22)
  const rec = {
    day: '2026-12-17',
    today: [{ cid: 'c1', name: 'Kid', ts: 1 }],
    last: { cid: 'c1', name: 'Kid', ts: 1 },
  };
  await t('kid records a house chore', assertSucceeds(setDoc(doc(kid, 'house/h1'), rec)));
  await t('kid cannot create one with a limit', assertFails(setDoc(doc(kid, 'house/h2'), { ...rec, limit: 9 })));
  await t('owner sets a daily limit', assertSucceeds(setDoc(doc(owner, 'house/h1'), { limit: 2 }, { merge: true })));
  await t(
    'kid records again and a chain step',
    assertSucceeds(updateDoc(doc(kid, 'house/h1'), { today: [], last: rec.last, steps: { 0: rec.last } })),
  );
  await t('kid cannot change the limit', assertFails(updateDoc(doc(kid, 'house/h1'), { limit: 0 })));
  await t('kid cannot delete a record', assertFails(deleteDoc(doc(kid, 'house/h1'))));
  await t('stranger cannot read the board', assertFails(getDoc(doc(stranger, 'house/h1'))));
  await t('owner removes a record', assertSucceeds(deleteDoc(doc(owner, 'house/h1'))));
  // owners list
  await t(
    'owner adds owners list',
    assertSucceeds(updateDoc(doc(owner, 'meta/allow'), { owners: ['owner@x.com', 'kid@x.com'] })),
  );
  await t('second grown-up can now edit settings', assertSucceeds(setDoc(doc(kid, 'meta/settings'), { a: 1 })));
};
