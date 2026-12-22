// Plan 52, step R3: the family pot (pot-rules.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  POT_DEFAULTS,
  POT_STATE,
  gave,
  giveMax,
  lastPot,
  newPot,
  openPot,
  owed,
  potCheck,
  potFull,
  potLeft,
  potPct,
  potSet,
  potSettle,
  potTotal,
  potUnsent,
  raidKey,
  withMine,
} from '../pot-rules.js';
import { STATE_V } from '../rules.js';

const MON = '2026-12-21',
  DAY = '2026-12-23';
const pot = (o = {}) => ({ ...newPot(null, { name: 'Movie night', goal: 20, pic: 'movie' }), ...o });

test('a pot needs a name and a goal, and a picture that exists', () => {
  assert.ok(STATE_V >= 27);
  assert.equal(potCheck('  ', 20, 'movie').ok, false);
  assert.equal(potCheck('Movie night', 0, 'movie').ok, false);
  assert.equal(potCheck('Movie night', 1000, 'movie').ok, false);
  assert.equal(potCheck('Movie night', 'x', 'movie').ok, false);
  assert.deepEqual(potCheck(' Movie night ', '150', 'movie'), {
    ok: true,
    name: 'Movie night',
    goal: 150,
    pic: 'movie',
  });
  assert.equal(potCheck('Movie night', 150, '../x').pic, '');
});

test('gifts, raid wins and what was left over add up', () => {
  const p = pot({ start: 2, got: { a: 3, b: 4 }, raid: { [raidKey(MON, 'a')]: 5 } });
  assert.deepEqual([potTotal(p), potLeft(p), potPct(p), potFull(p)], [14, 6, 70, false]);
  const full = pot({ got: { a: 22 } });
  assert.deepEqual([potLeft(full), potPct(full), potFull(full)], [0, 100, true]);
  assert.equal(potFull({ ...full, done: true }), false);
  assert.equal(potFull(null), false);
});

test('one pot is open at a time, and what the last one held past its goal goes on', () => {
  const one = { ...pot({ got: { a: 23 } }), done: true },
    two = newPot(one, { name: 'Zoo', goal: 50, pic: 'park' });
  assert.deepEqual([two.id, two.no, two.start], ['p2', 2, 3]);
  assert.equal(openPot({ p1: one, p2: two }), two);
  assert.equal(openPot({ p1: one }), null);
  assert.equal(lastPot({ p2: two, p1: one }), two);
  assert.equal(newPot({ ...one, got: { a: 5 } }, { name: 'Zoo', goal: 5 }).start, 0);
});

test('a kid gives up to the daily amount; nobody gives more than they have or than fits', () => {
  const o = { stars: 9, kid: true, today: DAY };
  let rec = POT_STATE();
  assert.equal(POT_DEFAULTS.potDay, 3);
  assert.equal(giveMax(pot(), rec, o), 3);
  rec = gave(rec, pot(), 'k', 2, DAY);
  assert.deepEqual([rec.id, rec.n, rec.dn], ['p1', 2, 2]);
  assert.equal(giveMax(pot(), rec, o), 1);
  assert.equal(giveMax(pot(), rec, { ...o, today: '2026-12-24' }), 3, 'a new day');
  assert.equal(gave(rec, pot(), 'k', 1, '2026-12-24').dn, 1);
  assert.equal(giveMax(pot(), rec, { ...o, kid: false }), 9);
  assert.equal(giveMax(pot({ got: { a: 18 } }), POT_STATE(), { ...o, kid: false }), 2);
  assert.equal(giveMax(pot(), POT_STATE(), { ...o, stars: 0 }), 0);
  assert.equal(giveMax(pot({ done: true }), POT_STATE(), o), 0);
  assert.equal(giveMax(null, POT_STATE(), o), 0);
  assert.equal(potSet({ potDay: 0 }, 'potDay'), 0);
});

test('sending a gift twice counts it once, and a save that forgot it adds to what the pot knows', () => {
  const p = pot(),
    rec = gave(POT_STATE(), p, 'a', 4, DAY),
    pots = { p1: p };
  assert.ok(potUnsent(pots, p, 'a', rec));
  const sent = withMine(pots, p, 'a', rec);
  assert.equal(potTotal(sent), 4);
  assert.deepEqual(p.got, {}, 'the server’s copy is left alone');
  assert.ok(!potUnsent({ p1: sent }, sent, 'a', rec));
  assert.equal(potTotal(withMine({ p1: sent }, sent, 'a', rec)), 4);
  assert.equal(gave(POT_STATE(), sent, 'a', 1, DAY).n, 5);
});

test('raid Stars wait for a pot, go in once, and never into the next one as well', () => {
  const rec = { ...POT_STATE(), owe: { [MON]: 5 } },
    p = pot();
  assert.equal(withMine({}, null, 'a', rec), null);
  assert.ok(potUnsent({ p1: p }, p, 'a', rec));
  const got = withMine({ p1: p }, p, 'a', rec);
  assert.equal(potTotal(got), 5);
  assert.deepEqual(owed({ p1: got }, 'a', rec), {});
  assert.deepEqual(owed({ p1: got }, 'b', rec), { [MON]: 5 }, 'another hero’s own');
  // the pot was handed over before this phone heard that its Stars had arrived
  const done = { ...got, done: true },
    two = newPot(done, { name: 'Zoo', goal: 50 });
  assert.ok(!potUnsent({ p1: done, p2: two }, two, 'a', rec));
  assert.deepEqual(potSettle({ p1: done, p2: two }, 'a', rec), { rec: { ...rec, owe: {} }, back: 0 });
  assert.equal(potSettle({ p1: p }, 'a', rec), null, 'still on its way');
});

test('a gift that reaches a pot too late comes back, once', () => {
  const rec = gave(POT_STATE(), pot(), 'a', 6, DAY),
    done = pot({ got: { a: 4, b: 16 }, done: true });
  const s = potSettle({ p1: done }, 'a', rec);
  assert.equal(s.back, 2);
  assert.deepEqual([s.rec.id, s.rec.n], ['', 0]);
  assert.equal(potSettle({ p1: done }, 'a', s.rec), null);
  assert.equal(potSettle({ p1: pot({ got: { a: 6 }, done: true }) }, 'a', rec).back, 0);
  assert.equal(potSettle({}, 'a', rec), null, 'not heard of: nothing is given back on a guess');
});
