import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  lvlFrom,
  titleFor,
  color,
  quoteXP,
  turnRefund,
  questOk,
  fresh,
  mergeState,
  r1,
  STATE_V,
  tooNew,
  stateDefaults,
} from '../rules.js';
import * as R from '../rules.js';

test('levels: level n needs 100·n XP', () => {
  assert.deepEqual(lvlFrom(0), { l: 1, into: 0, need: 100 });
  assert.deepEqual(lvlFrom(99), { l: 1, into: 99, need: 100 });
  assert.deepEqual(lvlFrom(100), { l: 2, into: 0, need: 200 });
  // total XP to reach level n is 50·n·(n−1)
  for (const n of [2, 5, 8, 12, 18, 25]) assert.equal(lvlFrom(50 * n * (n - 1)).l, n);
});

test('titles tolerate missing or zero levels', () => {
  const T = [
    [1, 'Wanderer'],
    [5, 'Adventurer'],
  ];
  assert.equal(titleFor(undefined, T), 'Wanderer');
  assert.equal(titleFor(0, T), 'Wanderer');
  assert.equal(titleFor(7, T), 'Adventurer');
});

test('skill-up colours', () => {
  assert.deepEqual(color(10, 10), ['or', 3]);
  assert.deepEqual(color(5, 10), ['ye', 2]);
  assert.deepEqual(color(-5, 10), ['gr', 1]);
  assert.deepEqual(color(-15, 10), ['gy', 0]);
});

test('quest XP quotes', () => {
  assert.equal(quoteXP(20), 40);
  assert.equal(quoteXP(20, { allObj: true }), 50);
  // balance pass: a boss pays max(150, minutes × 2)
  assert.equal(quoteXP(30, { boss: true }), 150);
  assert.equal(quoteXP(200, { boss: true }), 400);
  assert.equal(quoteXP(200, { boss: true, bossMin: 100, bossPerMin: 0 }), 100);
  assert.equal(quoteXP(60, { boss: true, rested: true }), 300);
  assert.equal(quoteXP(20, { allObj: true, party: 'Sam', partyMul: 1.25 }), 63);
  assert.equal(quoteXP(20, { allObj: true, party: '', partyMul: 1.25 }), 50);
  assert.equal(quoteXP(20, { rested: true }), 80);
});

test('turn back refunds road AP less 1, never negative', () => {
  assert.equal(turnRefund(3), 2);
  assert.equal(turnRefund(0.5), 0);
  assert.equal(turnRefund(undefined), 0);
  assert.equal(turnRefund(4.3), 3.3);
});

test('quest documents are validated', () => {
  const P = { lore: {} };
  const ok = { n: 'Read', prof: 'lore', steps: [{ n: 'a', min: 10, diff: 3 }] };
  assert.ok(questOk(ok, P));
  assert.ok(!questOk({ ...ok, prof: 'nope' }, P));
  assert.ok(!questOk({ ...ok, steps: [] }, P));
  assert.ok(!questOk({ ...ok, steps: 'x' }, P));
  assert.ok(!questOk({ ...ok, steps: [{ n: 'a', min: '10', diff: 3 }] }, P));
  assert.ok(!questOk(null, P));
});

const WORLD = (() => {
  const PLACES = [{ id: 'hearth' }, { id: 'mill' }, { id: 'far' }];
  const ROADS = [['hearth', 'mill', 3]];
  return {
    PLACES,
    PLACE: Object.fromEntries(PLACES.map(p => [p.id, p])),
    GOLD_XP: 5,
    roadLen: (a, b) => (ROADS.find(r => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a)) || [0, 0, 0])[2],
  };
})();

test('merge: an empty or missing save becomes a fresh one', () => {
  assert.deepEqual(mergeState(undefined, WORLD), fresh());
  assert.deepEqual(mergeState({}, WORLD), fresh());
});

test('merge: keeps progress and fills in new fields', () => {
  const m = mergeState({ xp: 500, skill: { lore: 30 }, books: [{ id: 'b' }] }, WORLD);
  assert.equal(m.xp, 500);
  assert.equal(m.skill.lore, 30);
  assert.equal(m.skill.bard, 1);
  assert.equal(m.books.length, 1);
  assert.deepEqual(m.qm, []);
});

test('merge migration: saves from before gold pay out 1 gold per 5 XP', () => {
  assert.equal(mergeState({ xp: 503 }, WORLD).gold, 100);
  assert.equal(mergeState({ xp: 503, gold: 7 }, WORLD).gold, 7);
});

test('merge migration: banked steps become Action Points', () => {
  const m = mergeState({ map: { at: 'hearth', to: 'mill', prog: 2400, bank: 35000 } }, WORLD).map;
  assert.equal(m.ap, 20); // capped at the old pool
  assert.equal(m.prog, 2.4);
  assert.equal(m.apv, 1);
  assert.equal(m.bank, undefined);
});

test('merge: heroes on removed places or roads are put back on the map', () => {
  assert.equal(mergeState({ map: { at: 'gone', apv: 1 } }, WORLD).map.at, 'hearth');
  const m = mergeState({ map: { at: 'hearth', to: 'far', prog: 1.5, ap: 2, apv: 1 } }, WORLD).map;
  assert.deepEqual([m.to, m.prog, m.ap], ['', 0, 3.5]);
  assert.deepEqual(mergeState({ enc: [{ at: 'gone' }, { at: 'mill' }] }, WORLD).enc, [{ at: 'mill' }]);
});

test('r1 rounds to one decimal', () => {
  assert.equal(r1(1.25), 1.3);
  assert.equal(r1(0.04), 0);
});

test('starsFor: defaults, parent overrides, clamped whole numbers', () => {
  assert.equal(R.starsFor('d-dish'), 1);
  assert.equal(R.starsFor('iron-boss'), 5);
  assert.equal(R.starsFor('custom-quest-id'), 1); // any real-life quest pays 1 until a parent changes it
  assert.equal(R.starsFor('d-dish', { 'd-dish': 3 }), 3);
  assert.equal(R.starsFor('d-dish', { 'd-dish': 0 }), 0); // 0 turns Stars off
  assert.equal(R.starsFor('x', { x: 999 }), R.STAR_MAX);
  assert.equal(R.starsFor('x', { x: -4 }), 0);
  assert.equal(R.starsFor('x', { x: 'abc' }), 0);
  assert.equal(R.starsFor('x', { x: 2.6 }), 3);
  assert.equal(R.starsFor('toString', {}), 1); // no prototype leaks
});

test('fresh saves start with no Stars, and old saves gain the field', () => {
  assert.equal(R.fresh().stars, 0);
  const old = mergeState(
    { xp: 50, gold: 10 },
    { PLACE: { hearth: {} }, PLACES: [{ id: 'hearth' }], roadLen: () => 0, GOLD_XP: 5 },
  );
  assert.equal(old.stars, 0);
});

test('Treasure Shop: canBuy checks price, sale and once-a-day/week limits', () => {
  const since = { day: 1000, week: 500 };
  const it = { id: 'r1', cost: 5, limit: 'day' };
  assert.deepEqual(R.canBuy(it, { stars: 5, asks: [], cid: 'k', since }), { ok: true });
  assert.equal(R.canBuy(it, { stars: 3, asks: [], cid: 'k', since }).why, 'Need 2 more ★');
  assert.equal(R.canBuy({ ...it, active: false }, { stars: 9, asks: [], cid: 'k', since }).ok, false);
  const today = [{ cid: 'k', ref: 'r1', status: 'asked', at: 1200 }];
  assert.equal(R.canBuy(it, { stars: 9, asks: today, cid: 'k', since }).why, 'Already got it today');
  assert.equal(R.canBuy(it, { stars: 9, asks: today, cid: 'other', since }).ok, true); // per child
  assert.equal(R.canBuy(it, { stars: 9, asks: [{ ...today[0], status: 'declined' }], cid: 'k', since }).ok, true);
  assert.equal(R.canBuy(it, { stars: 9, asks: [{ ...today[0], at: 900 }], cid: 'k', since }).ok, true); // yesterday
  assert.equal(
    R.canBuy({ ...it, limit: 'week' }, { stars: 9, asks: [{ ...today[0], at: 900 }], cid: 'k', since }).ok,
    false,
  );
  assert.equal(R.SHOP_STARTER.length, 8);
});

test('Treasure Shop: settleAsks refunds "not now" once, and records "given" once', () => {
  const s = { stars: 2, asksDone: [] };
  const asks = [
    { id: 'a', cid: 'k', status: 'declined', stars: 10, name: 'Ice cream' },
    { id: 'b', cid: 'k', status: 'given', stars: 5 },
    { id: 'c', cid: 'k', status: 'asked', stars: 3 },
    { id: 'd', cid: 'x', status: 'declined', stars: 99 },
  ];
  const out = R.settleAsks(s, asks, 'k');
  assert.deepEqual(
    out.map(a => a.id),
    ['a', 'b'],
  );
  assert.equal(s.stars, 12);
  assert.deepEqual(R.settleAsks(s, asks, 'k'), []); // second pass changes nothing
  assert.equal(s.stars, 12);
});

test('savings goal progress', () => {
  assert.deepEqual(R.goalProgress(5, 20), { pct: 25, left: 15, ready: false });
  assert.deepEqual(R.goalProgress(25, 20), { pct: 100, left: 0, ready: true });
  assert.equal(R.fresh().goal, '');
});

test('chore checks: only Hearthkeeping by a kid needs one; approved pays, not done pays nothing', () => {
  assert.equal(R.needsCheck('hearth', true), true);
  assert.equal(R.needsCheck('hearth', false), false);
  assert.equal(R.needsCheck('lore', true), false);
  const s = { stars: 0, asksDone: [] };
  R.settleAsks(
    s,
    [
      { id: 'c1', cid: 'k', kind: 'check', status: 'given', stars: 2 },
      { id: 'c2', cid: 'k', kind: 'check', status: 'declined', stars: 5 },
    ],
    'k',
  );
  assert.equal(s.stars, 2);
});

test('mergeState keeps keys it does not know, so an older tab never drops a newer feature', () => {
  const m = mergeState({ xp: 10, craft: { recipes: ['steel'] }, map: { at: 'hearth', extra: 1 } }, WORLD);
  assert.deepEqual(m.craft, { recipes: ['steel'] });
  assert.equal(m.map.extra, 1);
  assert.equal(mergeState(JSON.parse(JSON.stringify(m)), WORLD).craft.recipes[0], 'steel');
});

test('save version: a newer save is flagged, and loading never lowers the version', () => {
  assert.equal(tooNew({ v: STATE_V }), false);
  assert.equal(tooNew({}), false);
  assert.equal(tooNew(undefined), false);
  assert.equal(tooNew({ v: STATE_V + 1 }), true);
  assert.equal(mergeState({ v: STATE_V + 1 }, WORLD).v, STATE_V + 1);
  assert.equal(mergeState({}, WORLD).v, STATE_V);
});

test('stateDefaults adds a feature key to fresh saves and to older saves on load', () => {
  stateDefaults({ zzTest: { n: 1 } });
  assert.deepEqual(fresh().zzTest, { n: 1 });
  assert.notEqual(fresh().zzTest, fresh().zzTest); // each save gets its own copy
  assert.deepEqual(mergeState({ xp: 3 }, WORLD).zzTest, { n: 1 });
  assert.deepEqual(mergeState({ zzTest: { n: 5 } }, WORLD).zzTest, { n: 5 });
});
