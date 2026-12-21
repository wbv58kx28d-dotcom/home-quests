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
  liveSteps,
  firstStep,
  stepsLeft,
  chainDone,
  applyEdit,
  STEP_LIVE_MAX,
  STEP_STORE_MAX,
  LEVEL_XP,
  LEVEL_CAP,
  lvlYear,
  setLevelCurve,
  showLv,
  CONTENT_AT,
  showLvTop,
  contentLv,
  xpForLevel,
  lvlLine,
  quoteXP as quote,
} from '../rules.js';
import * as R from '../rules.js';

test('levels: level n needs 100·n XP', () => {
  assert.deepEqual(lvlFrom(0), { l: 1, c: 1, into: 0, need: 100 });
  assert.deepEqual(lvlFrom(99), { l: 1, c: 1, into: 99, need: 100 });
  assert.deepEqual(lvlFrom(100), { l: 2, c: 2, into: 0, need: 200 });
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
  assert.equal(R.SHOP_STARTER.length, 11);
});

test('Treasure Shop: starters priced by how often, repeat bump cools off on schedule', () => {
  const ice = R.SHOP_STARTER.find(i => i.key === 'icecream');
  assert.equal(ice.cost, 70); // 10 Stars a day x 14 days / 2
  assert.equal(ice.every, 14);
  for (const i of R.SHOP_STARTER) assert.ok(i.key && i.cost > 0 && i.every > 0, i.name);
  const D = 864e5,
    it = { ...ice, id: 'x' };
  const buy = (d, extra) => ({ cid: 'k', ref: 'x', kind: 'buy', status: 'given', at: d * D, ...extra });
  assert.deepEqual(R.priceNow(it, [], 'k', 0), { base: 70, heat: 0, cost: 70 });
  assert.equal(R.priceNow(it, [buy(0)], 'k', 3 * D).cost, 88); // a week early: +25%
  assert.equal(R.priceNow(it, [buy(0)], 'k', 14 * D).cost, 70); // on schedule: back to base
  assert.equal(R.priceNow(it, [buy(0), buy(3)], 'k', 5 * D).cost, 109); // two quick ones: 70 x 1.25^2
  assert.equal(R.priceNow(it, [buy(0), buy(3)], 'k', 17 * D).heat, 1); // one gap cools one step
  assert.equal(R.priceNow(it, [buy(0, { status: 'declined' })], 'k', D).cost, 70); // a "not now" doesn't count
  assert.equal(R.priceNow(it, [buy(0)], 'other', D).cost, 70); // per child
  assert.equal(R.priceNow({ ...it, every: 0 }, [buy(0)], 'k', D).cost, 70); // no gap set: no bump
  // a daily treat bought a bit earlier the next day is still on schedule
  const story = { ...R.SHOP_STARTER[0], id: 'x' };
  assert.equal(R.priceNow(story, [buy(0.8)], 'k', 1.7 * D).heat, 0);
  // canBuy charges the bumped price when told the time
  const since = { day: 0, week: 0 };
  assert.equal(R.canBuy(it, { stars: 75, asks: [buy(0)], cid: 'k', since, at: 3 * D }).ok, false);
  assert.equal(R.canBuy(it, { stars: 75, asks: [buy(0)], cid: 'k', since }).ok, true);
});

test('Treasure Shop: starterUpdate reprices old starters by name and adds missing ones', () => {
  const shop = [
    { id: 'a', name: 'Ice cream trip', cost: 15, limit: '', pic: 'icecream' },
    { id: 'b', name: 'Lego set', cost: 60 },
    { id: 'c', key: 'toy', name: 'A little toy', cost: 30, limit: '' },
  ];
  const { updates, adds } = R.starterUpdate(shop);
  assert.deepEqual(updates.find(u => u.id === 'a').patch, { key: 'icecream', cost: 70, every: 14 });
  assert.deepEqual(updates.find(u => u.id === 'c').patch, { cost: 150, every: 30 });
  assert.ok(!updates.some(u => u.id === 'b'));
  assert.equal(adds.length, 9);
  const again = R.starterUpdate([
    ...shop.map(i => ({ ...i, ...(updates.find(u => u.id === i.id)?.patch || {}) })),
    ...adds.map((s, n) => ({ ...s, id: 'n' + n })),
  ]);
  assert.deepEqual(again, { updates: [], adds: [] });
  // a grown-up's shelf: the old 'A night off cooking' (30, week) gets its gap and new price; the rest come in
  const g = R.starterUpdate([{ id: 'n', name: 'A night off cooking', cost: 30, limit: 'week' }], R.GROWN_STARTER);
  assert.deepEqual(g.updates, [{ id: 'n', patch: { key: 'g-nocook', cost: 35, every: 7 } }]);
  assert.equal(g.adds.length, R.GROWN_STARTER.length - 1);
  for (const i of R.GROWN_STARTER) assert.ok(i.key && i.cost > 0 && i.every > 0, i.name);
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

test('grown-up checks: a kid real-life Stars wait by skill (all skills unless Admin picks); approved pays, not done pays nothing', () => {
  assert.equal(R.needsCheck('hearth', true), true);
  assert.equal(R.needsCheck('hearth', false), false);
  assert.equal(R.needsCheck('lore', true), true);
  assert.equal(R.needsCheck('lore', true, ['hearth']), false);
  assert.equal(R.needsCheck('bard', true, ['hearth', 'bard']), true);
  assert.equal(R.needsCheck('lore', true, []), false);
  assert.equal(R.needsCheck(null, true), true);
  assert.equal(R.needsCheck(null, true, []), false);
  assert.equal(R.needsCheck('cook', false, R.CHECK_PROFS), false);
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

// ---------- editing a quest: steps keep their stored position ----------
const Q5 = () => ({
  id: 'q',
  type: 'chain',
  steps: ['a', 'b', 'c', 'd', 'boss'].map((n, i) => ({ n, min: 20, diff: 5, boss: i === 4 })),
});
const rowsOf = q => liveSteps(q).map(({ s, i }) => ({ ...s, i }));
const names = q => liveSteps(q).map(x => x.s.n);

test('liveSteps: an old quest (no x, no o) reads as it always did', () => {
  const q = Q5();
  assert.deepEqual(
    liveSteps(q).map(x => x.i),
    [0, 1, 2, 3, 4],
  );
  assert.equal(firstStep(q).n, 'a');
  assert.equal(chainDone(q, [0, 1, 2, 3]), false);
  assert.equal(chainDone(q, [0, 1, 2, 3, 4]), true);
  assert.deepEqual(liveSteps({}), []);
  assert.equal(firstStep(null), null);
});

test('applyEdit: removing a step keeps every other step at its stored position', () => {
  const q = Q5();
  const rows = rowsOf(q).filter(r => r.n !== 'b');
  q.steps = applyEdit(q.steps, rows).steps;
  assert.equal(q.steps.length, 5);
  assert.equal(q.steps[1].x, true);
  assert.deepEqual(names(q), ['a', 'c', 'd', 'boss']);
  // a hero who had done a and c (positions 0 and 2) still has exactly those done
  assert.deepEqual(
    stepsLeft(q, [0, 2]).map(x => x.s.n),
    ['d', 'boss'],
  );
});

test('applyEdit: removing a step she already did, or the last one she had left', () => {
  const q = Q5();
  q.steps = applyEdit(
    q.steps,
    rowsOf(q).filter(r => r.n !== 'a'),
  ).steps;
  assert.deepEqual(
    stepsLeft(q, [0, 2]).map(x => x.s.n),
    ['b', 'd', 'boss'],
  );
  const q2 = Q5();
  q2.steps = applyEdit(
    q2.steps,
    rowsOf(q2).filter(r => r.n !== 'boss'),
  ).steps;
  assert.equal(chainDone(q2, [0, 1, 2, 3]), true); // the boss went: the chain is finished on its last normal step
});

test('applyEdit: a new step in the middle is stored at the end and shown in its place', () => {
  const q = Q5();
  const rows = rowsOf(q);
  rows.splice(2, 0, { n: 'new', min: 30, diff: 9, boss: false });
  q.steps = applyEdit(q.steps, rows).steps;
  assert.equal(q.steps[5].n, 'new');
  assert.deepEqual(names(q), ['a', 'b', 'new', 'c', 'd', 'boss']);
  assert.deepEqual(
    stepsLeft(q, [0, 2]).map(x => x.s.n),
    ['b', 'new', 'd', 'boss'],
  );
});

test('applyEdit: moving and renaming steps changes nothing about what is done', () => {
  const q = Q5();
  const rows = rowsOf(q).reverse();
  rows[0].n = 'boss!';
  rows[0].min = 999;
  q.steps = applyEdit(q.steps, rows).steps;
  assert.deepEqual(names(q), ['boss!', 'd', 'c', 'b', 'a']);
  assert.equal(q.steps[4].min, 240);
  assert.deepEqual(
    stepsLeft(q, [0, 2]).map(x => x.i),
    [4, 3, 1],
  );
});

test('applyEdit: limits, and a quest is never left with no steps', () => {
  const q = Q5();
  assert.ok(applyEdit(q.steps, []).error);
  assert.ok(applyEdit(q.steps, [{ i: 0, n: '   ' }]).error);
  const many = Array.from({ length: STEP_LIVE_MAX + 1 }, (_, k) => ({ n: 's' + k }));
  assert.ok(applyEdit([], many).error);
  // a position used twice, or one that isn't there, makes a new step and never overwrites another
  const r = applyEdit(q.steps, [
    { i: 0, n: 'a' },
    { i: 0, n: 'again' },
    { i: 77, n: 'far' },
  ]).steps;
  assert.equal(r.length, 7);
  assert.equal(r[0].n, 'a');
  // edits pile up stored steps; past the limit the edit is refused
  let steps = q.steps;
  let err = '';
  for (let k = 0; k < 60 && !err; k++) {
    const out = applyEdit(steps, [{ n: 'fresh ' + k }]);
    err = out.error || '';
    if (!err) steps = out.steps;
  }
  assert.ok(err);
  assert.ok(steps.length <= STEP_STORE_MAX);
});

test('chainDone: a finished chain stays finished when a step is added later', () => {
  const q = Q5();
  const prog = [0, 1, 2, 3, 4];
  const rows = [...rowsOf(q), { n: 'extra' }];
  q.steps = applyEdit(q.steps, rows).steps;
  assert.equal(chainDone(q, prog), false);
  assert.equal(chainDone(q, prog, ['q']), true);
  assert.equal(chainDone(q, [0], []), false);
});

test('state.fin: fresh saves have it and old saves gain it', () => {
  assert.deepEqual(fresh().fin, []);
  assert.deepEqual(mergeState({ v: 4, xp: 10 }, WORLD).fin, []);
  assert.deepEqual(mergeState({ v: 5, fin: ['q'] }, WORLD).fin, ['q']);
});

// ---------- the one-year level curve (docs/plans/00-leveling.md, slowed in 41-slower-leveling.md) ----------
const YEAR_XP = 105000;
// a regular kid's week (1,350 XP as measured) on Easy, 150% (docs/plans/43-difficulty.md)
const EASY_WEEK = 1350 * 1.5;
test('level table: 60 levels, a year of XP, always rising, each level a little longer than the last', () => {
  assert.equal(LEVEL_CAP, 60);
  assert.equal(LEVEL_XP[0], 0);
  assert.equal(LEVEL_XP[LEVEL_CAP - 1], YEAR_XP);
  const steps = LEVEL_XP.slice(1).map((v, i) => v - LEVEL_XP[i]);
  assert.ok(steps[0] >= 200, 'level 2 takes about a day of regular play');
  for (let i = 1; i < steps.length; i++)
    assert.ok(steps[i] >= steps[i - 1] - 10, `level ${i + 2} is shorter than the one before`);
  // the table is 260·(n−1) + k·Σ m^1.5 rounded to tens
  const S = n => Array.from({ length: Math.max(0, n - 1) }, (_, m) => m ** 1.5).reduce((a, b) => a + b, 0);
  const k = (YEAR_XP - 390 * 59) / S(60);
  LEVEL_XP.forEach((v, i) => assert.ok(Math.abs(v - (390 * i + k * S(i + 1))) <= 10, `level ${i + 1}`));
});

test('level table: a regular kid on Easy reaches level 10 in about two weeks and 20 in about six', () => {
  const wk = n => LEVEL_XP[n - 1] / EASY_WEEK;
  assert.ok(wk(10) >= 1.8 && wk(10) <= 2.5, `level 10 in week ${wk(10).toFixed(1)}`);
  assert.ok(wk(20) >= 5 && wk(20) <= 7, `level 20 in week ${wk(20).toFixed(1)}`);
  assert.ok(wk(60) >= 48 && wk(60) <= 56, `level 60 in week ${wk(60).toFixed(1)}`);
});

test('level table: level 45 of 60 is about half of all the XP', () => {
  const f = LEVEL_XP[45 - 1] / YEAR_XP;
  assert.ok(f > 0.48 && f < 0.56, `level 45 is at ${Math.round(100 * f)}%`);
});

test('lvlYear: every level edge, the content level, and the top', () => {
  assert.deepEqual(lvlYear(0), { l: 1, c: 1, into: 0, need: 390 });
  assert.deepEqual(lvlYear(389), { l: 1, c: 1, into: 389, need: 390 });
  for (let n = 2; n < LEVEL_CAP; n++) {
    assert.equal(lvlYear(LEVEL_XP[n - 1]).l, n);
    assert.equal(lvlYear(LEVEL_XP[n - 1] - 1).l, n - 1);
    assert.equal(lvlYear(LEVEL_XP[n - 1]).c, CONTENT_AT.filter(h => h <= n).length);
  }
  const top = lvlYear(YEAR_XP);
  assert.deepEqual(top, { l: 60, c: 30, into: 1, need: 1, cap: true });
  assert.equal(lvlYear(10 * YEAR_XP).l, 60);
  assert.equal(lvlYear(-5).l, 1);
  assert.equal(lvlYear(undefined).l, 1);
});

test('the live curve: off is the first curve unchanged, on is the year curve with paced level numbers', () => {
  setLevelCurve(false);
  for (const n of [2, 5, 8, 12, 18, 25, 40]) {
    assert.equal(lvlFrom(50 * n * (n - 1)).l, n);
    assert.equal(lvlFrom(50 * n * (n - 1)).c, n);
    assert.equal(xpForLevel(n), 50 * n * (n - 1));
  }
  assert.equal(showLv(4), 4);
  assert.equal(showLvTop(8), 8);
  assert.equal(contentLv(7), 7);
  assert.equal(lvlLine(lvlFrom(40)), '60 XP to level 2');
  setLevelCurve(true);
  try {
    assert.equal(lvlFrom(YEAR_XP).l, 60);
    assert.equal(showLv(1), 1);
    assert.equal(showLv(4), 10);
    assert.equal(showLv(25), 54);
    assert.equal(showLv(99), 60);
    assert.equal(showLvTop(8), 26);
    assert.equal(showLvTop(30), 60);
    assert.equal(showLvTop(99), 60);
    assert.equal(contentLv(8), 3);
    assert.equal(contentLv(34), 12);
    assert.equal(contentLv(1), 1);
    // a hero at the level a thing shows has the content level it needs
    for (let c = 1; c <= 30; c++) assert.ok(lvlFrom(xpForLevel(showLv(c))).c >= c, `content level ${c}`);
    for (let c = 2; c <= 30; c++) assert.ok(lvlFrom(xpForLevel(showLv(c)) - 1).c < c, `content level ${c} opens early`);
    assert.equal(xpForLevel(60), YEAR_XP);
    assert.equal(xpForLevel(999), YEAR_XP);
    assert.equal(lvlLine(lvlFrom(YEAR_XP)), 'Top level for now');
  } finally {
    setLevelCurve(false);
  }
});

test('a year of regular play on Easy reaches the top: the four daily lists, a chore and reading, 5 days a week', () => {
  // measured in the playthrough sim (docs/plans/41-slower-leveling.md): 260 days; the game half adds about 27%;
  // a kid plays on Easy, 150% (docs/plans/43-difficulty.md)
  const realDay = 4 * quote(10, { allObj: 1 }) + quote(14, { allObj: 1 }) + quote(15) + 12; // + chain steps, averaged
  const real = 260 * realDay;
  const total = (1.5 * real) / 0.73;
  assert.ok(Math.abs(total - YEAR_XP) / YEAR_XP < 0.1, `a regular year earns ${Math.round(total)} XP`);
});

// ---------- 1.7: draw only the screen showing; once-a-day work on a tick ----------
test('drawDue: everything is drawn unless the fast switch is on and a screen is known', async () => {
  const { drawDue } = await import('../rules.js');
  assert.equal(drawDue(['map'], 'board', false), true);
  assert.equal(drawDue(['map'], '', true), true);
  assert.equal(drawDue(null, 'board', true), true); // a renderer with no screen of its own always draws
  assert.equal(drawDue(['map'], 'map', true), true);
  assert.equal(drawDue(['map'], 'board', true), false);
  assert.equal(drawDue(['family', 'log'], 'log', true), true);
});
test('tickKey: the once-a-day work is due again for a new day, another hero or test mode', async () => {
  const { tickKey } = await import('../rules.js');
  const k = tickKey('u1', '2026-12-17', false);
  assert.equal(k, tickKey('u1', '2026-12-17', false));
  assert.notEqual(k, tickKey('u1', '2026-12-18', false));
  assert.notEqual(k, tickKey('u2', '2026-12-17', false));
  assert.notEqual(k, tickKey('u1', '2026-12-17', true));
});
test('every screen named by a renderer exists', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const root = new URL('..', import.meta.url);
  const html = readFileSync(new URL('index.html', root), 'utf8');
  const known = new Set([...html.matchAll(/id="v-([a-z]+)"/g)].map(m => m[1]));
  for (const f of readdirSync(root).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(new URL(f, root), 'utf8');
    for (const m of src.matchAll(/addView\('([a-z]+)'/g)) known.add(m[1]);
  }
  let n = 0;
  for (const f of readdirSync(root).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(new URL(f, root), 'utf8');
    for (const m of src.matchAll(/onRender\([^)]*\{ view: (\[[^\]]*\]|'[a-z]+') \}/g))
      for (const v of m[1].matchAll(/'([a-z]+)'/g)) {
        assert.ok(known.has(v[1]), `${f}: no screen "${v[1]}"`);
        n++;
      }
  }
  assert.ok(n >= 12);
});

// ---------- grown-up rewards (wave 3) ----------
test('grown-up rewards: a starter shelf for each grown-up hero, once', () => {
  assert.ok(R.GROWN_STARTER.length >= 4);
  for (const i of R.GROWN_STARTER) {
    assert.ok(i.name && i.icon && i.cost > 0, i.name);
    assert.ok(i.limit in R.LIMIT_TEXT, i.name);
  }
  const chars = { dad: {}, mum: { kid: false }, mia: { kid: true }, gone: null };
  assert.deepEqual(R.grownToSeed(chars, undefined), ['dad', 'mum']);
  assert.deepEqual(R.grownToSeed(chars, { dad: true }), ['mum']);
  assert.deepEqual(R.grownToSeed(chars, { dad: true, mum: true }), []);
  assert.deepEqual(R.grownToSeed(undefined, {}), []);
});
test('grown-up rewards: a self-claimed reward counts as given, never waits and never refunds', () => {
  const self = { id: 'a1', cid: 'dad', kind: 'buy', ref: 'r1', stars: 20, status: 'asked', self: true, at: 100 };
  const kid = { id: 'a2', cid: 'mia', kind: 'buy', ref: 'r1', stars: 5, status: 'asked', at: 100 };
  assert.equal(R.askStatus(self), 'given');
  assert.equal(R.askStatus(kid), 'asked');
  assert.equal(R.askStatus({ ...kid, status: 'declined' }), 'declined');
  assert.equal(R.askStatus(null), '');
  // the Stars were spent at the till: settling changes nothing
  const st = { stars: 7, asksDone: [] };
  assert.deepEqual(R.settleAsks(st, [self], 'dad'), []);
  assert.equal(st.stars, 7);
  // it still counts toward a once-a-week limit
  const it = { id: 'r1', cost: 5, limit: 'week' };
  assert.equal(R.canBuy(it, { stars: 9, asks: [self], cid: 'dad', since: { day: 0, week: 0 } }).ok, false);
});

// ---------- wish list (wave 3) ----------
test('wish list: what she typed is tidied and three wishes can wait at once', () => {
  assert.deepEqual(R.wishCheck('  a   red kite ', '🎨', [], 'mia'), { ok: true, name: 'a red kite', icon: '🎨' });
  assert.equal(R.wishCheck('x', '🎁', [], 'mia').ok, false);
  assert.equal(R.wishCheck('', '🎁', [], 'mia').ok, false);
  assert.equal(R.wishCheck('a kite', '<img>', [], 'mia').icon, R.WISH_ICONS[0]); // only pictures from the list
  assert.equal(R.wishCheck('k'.repeat(90), '🎁', [], 'mia').name.length, 60);
  const w = n => ({ cid: 'mia', kind: 'wish', status: 'asked', name: n });
  assert.equal(R.wishCheck('A Kite', '🎁', [w('a kite')], 'mia').why, 'You already wished for that');
  assert.equal(R.wishCheck('a ball', '🎁', [w('a'), w('b'), w('c')], 'mia').ok, false);
  // answered wishes, other heroes' wishes and other requests don't count
  const others = [
    { ...w('a'), status: 'given' },
    { ...w('b'), cid: 'dad' },
    { ...w('c'), kind: 'buy' },
    w('d'),
    w('e'),
  ];
  assert.equal(R.wishCheck('a ball', '🎁', others, 'mia').ok, true);
});
test('wish list: a priced wish becomes a reward on that hero’s shelf only', () => {
  const ask = { id: 'w1', cid: 'mia', kind: 'wish', name: 'A kite', icon: '🎨' };
  assert.deepEqual(R.wishItem(ask, '25', 99), {
    icon: '🎨',
    name: 'A kite',
    cost: 25,
    limit: '',
    for: 'mia',
    active: true,
    at: 99,
    wish: 'w1',
  });
  for (const bad of [0, -3, 1000, '', 'abc', undefined]) assert.equal(R.wishItem(ask, bad, 1), null, String(bad));
  assert.equal(R.wishItem({ ...ask, kind: 'buy' }, 5, 1), null);
  // settling a wish never moves Stars, whatever the answer
  const st = { stars: 4, asksDone: [] };
  R.settleAsks(
    st,
    [
      { ...ask, stars: 0, status: 'given' },
      { ...ask, id: 'w2', stars: 0, status: 'declined' },
    ],
    'mia',
  );
  assert.equal(st.stars, 4);
  assert.deepEqual(Object.keys(st.asked.done), ['w1', 'w2']); // the lasting record (plan 56)
});

// ---------- goals she proposes (wave 3) ----------
test('my goal: checked, two can wait, and the Creator starts from it', () => {
  const P = { lore: {}, fellow: {}, iron: {} };
  assert.deepEqual(R.goalCheck('  ride   my bike ', 'fellow', 'big', [], 'mia', P), {
    ok: true,
    name: 'ride my bike',
    prof: 'fellow',
    size: 'big',
  });
  assert.equal(R.goalCheck('ab', 'fellow', 'big', [], 'mia', P).ok, false);
  assert.equal(R.goalCheck('ride my bike', '', 'big', [], 'mia', P).why, 'Pick what kind of goal it is');
  assert.equal(R.goalCheck('ride my bike', 'nope', 'big', [], 'mia', P).ok, false);
  assert.equal(R.goalCheck('ride my bike', 'lore', 'huge', [], 'mia', P).size, 'small');
  const g = n => ({ cid: 'mia', kind: 'goal', status: 'asked', name: n });
  assert.equal(
    R.goalCheck('Ride my bike', 'fellow', 'big', [g('ride my bike')], 'mia', P).why,
    'You already sent that goal',
  );
  assert.equal(R.goalCheck('swim', 'fellow', 'big', [g('a'), g('b')], 'mia', P).ok, false);
  assert.equal(R.goalCheck('swim', 'fellow', 'big', [g('a'), { ...g('b'), status: 'given' }], 'mia', P).ok, true);
  assert.deepEqual(R.goalDraft({ name: 'ride my bike', prof: 'fellow', size: 'big' }), {
    n: 'ride my bike',
    prof: 'fellow',
    type: 'chain',
    scope: 'offer',
  });
  assert.equal(R.goalDraft({ name: 'x', prof: 'lore', size: 'small' }).type, 'once');
  // the Quest Creator makes no Iron Path quests
  assert.equal(R.goalCheck('lift a car', 'iron', 'big', [], 'mia', P).ok, false);
  assert.equal(R.goalDraft({ name: 'x', prof: 'iron' }).prof, 'hearth');
});
test('my goal: the quest a grown-up makes lands on her board once', () => {
  const st = { accepted: ['q0'] };
  const ask = { kind: 'goal', status: 'given', questId: 'q9' };
  assert.equal(R.goalAccept(st, ask), true);
  assert.deepEqual(st.accepted, ['q0', 'q9']);
  assert.equal(R.goalAccept(st, ask), false);
  assert.equal(R.goalAccept(st, { ...ask, status: 'declined', questId: 'q8' }), false);
  assert.equal(R.goalAccept(st, { kind: 'wish', status: 'given', questId: 'q7' }), false);
  assert.equal(R.goalAccept(st, { kind: 'goal', status: 'given' }), false);
  assert.deepEqual(st.accepted, ['q0', 'q9']);
});

// ---------- the library card (wave 3) ----------
test('library card: a book can be easy, just right or a stretch for this reader', () => {
  assert.equal(R.bookDiff({ pages: 300 }, 40), 60); // no level: pages / 5, as before
  assert.equal(R.bookDiff({ pages: 24 }, 40), 5);
  assert.equal(R.bookDiff({ pages: 24, lvl: 'right' }, 40), 43);
  assert.equal(R.bookDiff({ pages: 24, lvl: 'stretch' }, 40), 52);
  assert.equal(R.bookDiff({ pages: 24, lvl: 'stretch' }, 95), 100);
  assert.equal(R.bookDiff({ pages: 2 }, 1), 1);
  // a just-right picture book still teaches a strong reader; an easy one is grey
  assert.equal(R.color(R.bookDiff({ pages: 24, lvl: 'right' }, 40), 40)[0], 'or');
  assert.equal(R.color(R.bookDiff({ pages: 24 }, 40), 40)[0], 'gy');
});
test('library card: stamps, pages and the shelf', () => {
  const books = [
    { id: 'a', t: 'Owl Moon', pages: 32, read: 32, done: true, fin: 200 },
    { id: 'b', t: 'Frog and Toad', pages: 64, read: 64, done: true, fin: 100 },
    { id: 'c', t: 'Matilda', pages: 240, read: 50 },
    null,
  ];
  const L = R.libraryCard(books);
  assert.deepEqual(
    L.done.map(b => b.id),
    ['b', 'a'],
  );
  assert.deepEqual(
    L.reading.map(b => b.id),
    ['c'],
  );
  assert.equal(L.pages, 146);
  assert.equal(L.slots, 5);
  assert.equal(R.libraryCard(Array.from({ length: 5 }, (_, i) => ({ t: 'b' + i, pages: 10, done: true }))).slots, 10);
  assert.deepEqual(R.libraryCard(undefined), { done: [], reading: [], pages: 0, slots: 5 });
  const sp = R.bookSpine('Owl Moon', 32);
  assert.deepEqual(sp, R.bookSpine('Owl Moon', 32));
  assert.ok(sp.hue >= 0 && sp.hue < 360 && sp.h >= 34 && sp.h <= 56);
});
test('library card: her review of a finished book', () => {
  const b = { t: 'Owl Moon', done: true };
  assert.equal(R.bookReview(b, 0, 'x'), false);
  assert.equal(R.bookReview(b, 6, 'x'), false);
  assert.equal(R.bookReview(b, undefined, 'x'), false);
  assert.equal(R.bookReview({ t: 'x' }, 4, ''), false); // not finished yet
  assert.equal(R.bookReview(b, '4', '  so   quiet and snowy '), true);
  assert.equal(b.rate, 4);
  assert.equal(b.note, 'so quiet and snowy');
  assert.equal(R.bookReview(b, 5, 'n'.repeat(300)), true);
  assert.equal(b.note.length, 100);
});

// ---- pictures (docs/plans/12-wire-delivered-art.md) ----
test('level badges: a new rank every ten levels, six in all', () => {
  assert.deepEqual([1, 9, 10, 19, 20, 29, 30, 39, 40, 49, 50, 60].map(R.rankOf), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  for (const odd of [0, -4, undefined, 'x', 99]) assert.ok(R.rankOf(odd) >= 1 && R.rankOf(odd) <= 6, String(odd));
  assert.deepEqual([1, 9, 10, 19, 20, 30, 40, 50, 60].map(R.levelColour), [
    '#f2f0f5',
    '#f2f0f5',
    '#4fc85a',
    '#4fc85a',
    '#4a9bf0',
    '#b77cf2',
    '#ff8a2a',
    '#ff4b4b',
    '#ff4b4b',
  ]);
  assert.deepEqual([1, 59, 60].map(R.levelTop), [false, false, true]);
});
test('the star jar fills in four steps and is only full at the price', () => {
  assert.deepEqual([0, 16, 17, 49, 50, 99, 100].map(R.jarFor), [0, 0, 1, 1, 2, 2, 3]);
});
test('wish list: a picked picture rides on the wish and onto the shelf', () => {
  const c = R.wishCheck('a red kite', 'bike', [], 'mia');
  assert.deepEqual(c, { ok: true, name: 'a red kite', icon: R.WISH_ICONS[0], pic: 'bike' });
  assert.ok(R.WISH_PICS.every(R.rewardPicOk), 'wish pictures are reward pictures');
  const ask = { id: 'w1', cid: 'mia', kind: 'wish', name: 'A kite', icon: '🎁', pic: 'bike' };
  assert.equal(R.wishItem(ask, 25, 99).pic, 'bike');
  assert.equal('pic' in R.wishItem({ ...ask, pic: '../x' }, 25, 99), false); // only pictures from the list
  assert.equal('pic' in R.wishItem({ ...ask, pic: undefined }, 25, 99), false); // an old wish keeps its emoji
});
test('my goal: a picked picture rides on the goal; every picture names a kind she can pick', () => {
  const P = { fellow: {}, lore: {}, bard: {}, tink: {}, hearth: {}, cook: {}, iron: {} };
  assert.equal(R.goalCheck('Ride my bike', 'fellow', 'big', [], 'mia', P, 'bike').pic, 'bike');
  assert.equal('pic' in R.goalCheck('Ride my bike', 'fellow', 'big', [], 'mia', P, 'nope'), false);
  assert.equal('pic' in R.goalCheck('Ride my bike', 'fellow', 'big', [], 'mia', P), false);
  assert.equal(R.GOAL_PICS.length, 12);
  for (const [id, words, prof] of R.GOAL_PICS) {
    assert.ok(P[prof] && prof !== 'iron', `${id}: ${prof}`);
    assert.equal(R.goalCheck(words, prof, 'small', [], 'mia', P, id).ok, true, id);
  }
  assert.equal(R.goalPicFile('bike'), 'g-bike');
  assert.equal(R.goalPicFile(''), 'mygoal');
  assert.equal(R.goalPicFile('<x>'), 'mygoal');
});

test('a chain boss pays its own Stars when a number is set for it', () => {
  assert.equal(R.stepStarKey('k-book', true, {}), 'k-book-boss');
  assert.equal(R.starsFor(R.stepStarKey('k-book', true, {}), {}), 10);
  assert.equal(R.stepStarKey('k-book', false, {}), 'k-book');
  assert.equal(R.stepStarKey('s-oca', true, {}), 's-oca'); // no boss number: what the other steps pay
  assert.equal(R.stepStarKey('s-oca', true, { 's-oca-boss': 4 }), 's-oca-boss');
});

test('daily pace: full pay up to the daily amount, then half', () => {
  const cfg = R.paceCfg({});
  assert.deepEqual(cfg, { xp: 200, stars: 8, pct: 50 });
  assert.deepEqual(R.paceAward(40, 1, { xp: 0, stars: 0 }, cfg), { xp: 40, stars: 1, slowed: false, starsCut: false });
  // straddles the line: 20 in full, 20 at half
  assert.deepEqual(R.paceAward(40, 1, { xp: 180, stars: 7 }, cfg), { xp: 30, stars: 1, slowed: true, starsCut: false });
  assert.equal(R.paceAward(40, 0, { xp: 200, stars: 0 }, cfg).xp, 20);
  assert.equal(R.paceAward(1, 0, { xp: 900, stars: 0 }, cfg).xp, 1);
  // Stars over the line: every second one pays
  assert.deepEqual(
    [8, 9, 10, 11, 12].map(u => R.paceAward(10, 1, { xp: 0, stars: u }, cfg).stars),
    [0, 1, 0, 1, 0],
  );
  assert.equal(R.paceAward(10, 3, { xp: 0, stars: 7 }, cfg).stars, 2); // 1 in full, 2 over = 1 more
  // 0 switches a side off; the percent comes from Admin
  const off = R.paceCfg({ paceXP: 0, paceStars: 0, pacePct: 10 });
  assert.deepEqual(R.paceAward(40, 3, { xp: 900, stars: 90 }, off), {
    xp: 40,
    stars: 3,
    slowed: false,
    starsCut: false,
  });
  assert.equal(R.paceAward(40, 0, { xp: 500, stars: 0 }, R.paceCfg({ pacePct: 10 })).xp, 4);
});
test('daily pace: only marked log entries from today count, at what they were worth', () => {
  const log = [
    { xp: 30, dx: 30, ds: 1, d: 1, ts: 2000 }, // its Star waits for a check: ds only
    { xp: 90, stars: 3, ts: 2000 }, // a chain step: not marked
    { xp: 10, dx: 20, d: 1, ts: 1500 }, // paid half
    { xp: 50, dx: 50, stars: 2, ds: 2, d: 1, ts: 500 }, // yesterday
  ];
  assert.deepEqual(R.paceUsed(log, 1000), { xp: 50, stars: 1 });
  assert.deepEqual(R.paceUsed(undefined, 0), { xp: 0, stars: 0 });
});

test('feed words: a quest is "finished", a line that says what happened stands alone', () => {
  assert.equal(R.feedWords('Dishes', 20), 'finished Dishes');
  assert.equal(R.feedWords('Defeated Gray Wolf', 22), 'defeated Gray Wolf');
  assert.equal(R.feedWords('Boss defeated: Deep clean', 150), 'boss defeated: Deep clean');
  assert.equal(R.feedWords('Reading', 30), 'finished Reading', 'a quest name that only starts like a verb');
  assert.equal(R.feedWords('reached level 4', 0), 'reached level 4');
});

test('grown-up treasure: a treat goes straight on their own shelf, a goal is a quest for them', () => {
  const c = R.grownWishItem('  Concert   tickets ', 'music', '45', 'u1', 7);
  assert.deepEqual(c, {
    ok: true,
    item: { icon: '🎁', name: 'Concert tickets', cost: 45, limit: '', for: 'u1', active: true, at: 7, pic: 'music' },
  });
  assert.equal(R.grownWishItem('Spa day', 'plush', 30, 'u1', 1).item.pic, undefined);
  assert.equal(R.grownWishItem('x', 'music', 30, 'u1', 1).ok, false);
  for (const bad of [0, 1000, '', 'abc']) assert.equal(R.grownWishItem('Spa day', '', bad, 'u1', 1).ok, false);
  assert.equal(R.goalDraft({ name: 'Run a 5K', prof: 'fellow', self: true }).scope, 'me');
  assert.equal(R.goalDraft({ name: 'Run a 5K', prof: 'fellow' }).scope, 'offer');
  for (const [id, , prof] of R.GROWN_GOAL_PICS) {
    assert.ok(R.goalPicOk(id), id);
    assert.ok(['lore', 'fellow', 'bard', 'hearth', 'tink'].includes(prof));
  }
  for (const p of R.GROWN_WISH_PICS) assert.ok(R.rewardPicOk(p), p);
});

// ---------- difficulty (docs/plans/43-difficulty.md) ----------
test('difficulty: Easy 150 / Normal 100 / Hard 75 by default, Admin numbers, kids start on Easy and grown-ups on Hard', async () => {
  const { DIFS, DIF_PCT, difPct, difOf, difDefault, difAmt } = await import('../rules.js');
  assert.deepEqual(DIFS, ['easy', 'normal', 'hard']);
  assert.deepEqual(DIF_PCT, { easy: 150, normal: 100, hard: 75 });
  assert.equal(difPct({}, 'easy'), 150);
  assert.equal(difPct(undefined, 'hard'), 75);
  assert.equal(difPct({}, 'bogus'), 100);
  assert.equal(difPct({ difPct: { easy: 125 } }, 'easy'), 125);
  assert.equal(difPct({ difPct: { easy: 125 } }, 'normal'), 100);
  assert.equal(difPct({ difPct: { hard: 999 } }, 'hard'), 300);
  assert.equal(difPct({ difPct: { hard: -5 } }, 'hard'), 0);
  assert.equal(difPct({ difPct: { hard: 'x' } }, 'hard'), 75);
  // the hero's own pick wins; otherwise the default for their kind
  assert.equal(difOf({ kid: true }, {}), 'easy');
  assert.equal(difOf({}, {}), 'hard');
  assert.equal(difOf({ kid: true, dif: 'hard' }, {}), 'hard');
  assert.equal(difOf({ dif: '' }, {}), 'hard');
  assert.equal(difOf({ dif: 'nope', kid: true }, {}), 'easy');
  assert.equal(difOf(undefined, {}), 'hard');
  assert.equal(difOf({}, { difGrown: 'normal' }), 'normal');
  assert.equal(difOf({ kid: true }, { difKid: 'normal' }), 'normal');
  assert.equal(difDefault(false, { difGrown: 'junk' }), 'hard');
  // amounts: never round an earned amount down to nothing, 0% pays nothing
  assert.equal(difAmt(20, 150), 30);
  assert.equal(difAmt(20, 75), 15);
  assert.equal(difAmt(1, 75), 1);
  assert.equal(difAmt(1, 0), 0);
  assert.equal(difAmt(20, 100), 20);
  assert.equal(difAmt(0, 150), 0);
  assert.equal(difAmt(-10, 150), -10);
});

test('difficulty: a grown-up on Hard levels as fast as plan 41 had them at 50% on the old curve', () => {
  // 2,250 a week (3,000 at 75%) on 105,000 is the same share of the year as 1,500 on 70,000
  const wk = n => LEVEL_XP[n - 1] / (3000 * 0.75);
  assert.ok(wk(60) >= 44 && wk(60) <= 50, `level 60 in week ${wk(60).toFixed(1)}`);
});
