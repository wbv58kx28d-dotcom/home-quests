import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QM_CAP, planRoute, qmLink, qmReward, routeNext } from '../travel-rules.js';
import { fresh, mergeState } from '../rules.js';
import { loadSite } from './load.js';

test('qmReward: old big values are clamped to the cap when read', () => {
  assert.deepEqual(qmReward({ xp: 2000, gold: 2000 }), { xp: QM_CAP.xp, gold: QM_CAP.gold });
  assert.deepEqual(qmReward({ xp: 50, gold: 10 }), { xp: 50, gold: 10 });
  assert.deepEqual(qmReward({ xp: 300, gold: 40 }, { xp: 200, gold: 0 }), { xp: 200, gold: 0 });
  assert.deepEqual(qmReward({ xp: -5, gold: 'x' }), { xp: 0, gold: 0 });
  assert.deepEqual(qmReward({}), { xp: 0, gold: 0 });
  assert.deepEqual(qmReward({ xp: 500 }, {}), { xp: QM_CAP.xp, gold: 0 }, 'a missing setting uses the default cap');
});

test('qmLink: where the linked real quest stands for this hero', () => {
  const chain = { id: 'c', type: 'chain', steps: [{}, {}] };
  const rep = { id: 'r', type: 'repeat', steps: [{}] };
  const off = { id: 'o', type: 'chain', steps: [{}] };
  const lists = { mine: [chain], house: [rep], offers: [off] };
  assert.equal(qmLink({}, lists).st, '');
  assert.equal(qmLink({ q: 'gone' }, lists).st, '', 'a removed or hidden quest shows no link');
  assert.equal(qmLink({ q: 'c' }, lists).st, 'board');
  assert.equal(qmLink({ q: 'c' }, lists, { c: [0] }).st, 'board');
  assert.equal(qmLink({ q: 'c' }, lists, { c: [0, 1] }).st, 'done');
  assert.equal(qmLink({ q: 'r' }, lists, { r: [0, 0, 0] }).st, 'board', 'a repeatable is never done');
  const o = qmLink({ q: 'o' }, lists);
  assert.equal(o.st, 'offer');
  assert.equal(o.quest, off);
});

// ---------- route planning (2.8) ----------
const G = [
  ['a', 'b', 3],
  ['b', 'c', 3],
  ['a', 'c', 8], // the road is dearer than going by b
  ['c', 'd', 2],
  ['a', 'e', 4],
  ['e', 'c', 2], // a second 6 AP way to c: a tie with a-b-c
  ['x', 'y', 1], // an island
];
test('planRoute: the cheapest way by AP, even when a direct road exists', () => {
  const r = planRoute('a', 'c', G);
  assert.equal(r.ap, 6);
  assert.deepEqual(r.path, ['b', 'c']); // tie with e: same stops, so the first road listed wins
  assert.deepEqual(r.legs, [3, 3]);
  assert.deepEqual(planRoute('a', 'd', G), { path: ['b', 'c', 'd'], ap: 8, legs: [3, 3, 2] });
  assert.deepEqual(planRoute('a', 'b', G), { path: ['b'], ap: 3, legs: [3] });
});
test('planRoute: a tie goes to fewer stops, and the answer is the same every time', () => {
  const T = [
    ['a', 'b', 2],
    ['b', 'c', 2],
    ['c', 'd', 2],
    ['a', 'd', 6],
  ];
  assert.deepEqual(planRoute('a', 'd', T).path, ['d']);
  for (let i = 0; i < 5; i++) assert.deepEqual(planRoute('a', 'c', G), planRoute('a', 'c', G));
});
test('planRoute: a place she may not enter is walked around, or there is no way', () => {
  assert.deepEqual(planRoute('a', 'c', G, id => id !== 'b').path, ['e', 'c']);
  assert.deepEqual(planRoute('a', 'c', G, id => id !== 'b' && id !== 'e').path, ['c']); // only the road is left
  assert.equal(
    planRoute('a', 'd', G, id => id !== 'c'),
    null,
  );
  assert.equal(
    planRoute('a', 'd', G, id => id !== 'd'),
    null,
  );
});
test('planRoute: no way, unknown places and going nowhere give null', () => {
  assert.equal(planRoute('a', 'x', G), null);
  assert.equal(planRoute('a', 'nope', G), null);
  assert.equal(planRoute('nope', 'a', G), null);
  assert.equal(planRoute('a', 'a', G), null);
  assert.equal(planRoute('a', 'b', null), null);
  assert.equal(planRoute('a', 'b', [['a', 'b', 0]]), null); // a road with no length is no road
});
test('planRoute: half AP roads add up without drift', () => {
  const H = [
    ['a', 'b', 2.5],
    ['b', 'c', 1.1],
    ['c', 'd', 0.2],
  ];
  assert.equal(planRoute('a', 'd', H).ap, 3.8);
});
test('planRoute: every place on the live map can be reached from Hearthstead', () => {
  const { g } = loadSite();
  const ROADS = g('ROADS'),
    PLACES = g('PLACES');
  for (const p of PLACES) {
    if (p.id === 'hearth') continue;
    const r = planRoute('hearth', p.id, ROADS);
    assert.ok(r, `no way to ${p.id}`);
    assert.equal(r.path[r.path.length - 1], p.id);
    // the legs are real roads and add up to the total
    let at = 'hearth',
      sum = 0;
    r.path.forEach((id, i) => {
      const road = ROADS.find(([a, b]) => (a === at && b === id) || (a === id && b === at));
      assert.ok(road, `${at} to ${id} is not a road`);
      assert.equal(road[2], r.legs[i]);
      sum += road[2];
      at = id;
    });
    assert.equal(Math.round(sum * 10) / 10, r.ap);
    // never dearer than the direct road, when there is one
    const direct = ROADS.find(([a, b]) => (a === 'hearth' && b === p.id) || (a === p.id && b === 'hearth'));
    if (direct) assert.ok(r.ap <= direct[2]);
  }
});
test('routeNext: go on, wait at a new place, or drop a route that no longer works', () => {
  const ok = { roadTo: () => 3, canEnter: () => true };
  assert.equal(routeNext([], ok), '');
  assert.equal(routeNext(undefined, ok), '');
  assert.equal(routeNext(['b'], ok), 'go');
  assert.equal(routeNext(['b'], { ...ok, first: true }), 'pause');
  assert.equal(routeNext(['b'], { ...ok, roadTo: () => 0 }), 'drop');
  assert.equal(routeNext(['b'], { ...ok, first: true, canEnter: () => false }), 'drop');
});
test('a planned route is saved, and places that are gone drop out of it', () => {
  assert.deepEqual(fresh().map.route, []);
  const W = {
    PLACE: { hearth: {}, mill: {}, moss: {} },
    roadLen: () => 3,
  };
  const s = mergeState({ map: { at: 'hearth', to: 'mill', prog: 1, route: ['gone', 'moss'], visited: ['hearth'] } }, W);
  assert.deepEqual(s.map.route, ['moss']);
  assert.equal(s.map.to, 'mill');
  assert.deepEqual(mergeState({ map: { at: 'hearth', visited: ['hearth'] } }, W).map.route, []);
  assert.deepEqual(mergeState({ map: { at: 'hearth', route: 'bad', visited: ['hearth'] } }, W).map.route, []);
});

test('parseStepWeek: reads the Shortcut week list whatever the separators', async () => {
  const { parseStepWeek } = await import('../travel-rules.js');
  assert.deepEqual(parseStepWeek('2026-12-20=2500,2026-12-19=8,012.4\n2026-12-18: 0'), {
    '2026-12-20': 2500,
    '2026-12-19': 8012,
    '2026-12-18': 0,
  });
  assert.deepEqual(
    parseStepWeek('2026-12-20=10,2026-12-20=900'),
    { '2026-12-20': 900 },
    'a repeated day keeps the higher',
  );
  assert.deepEqual(parseStepWeek(''), {});
  assert.deepEqual(parseStepWeek('2026-12-20=999999'), {}, 'silly totals are dropped');
});

test('stepsToCredit: only new steps, only recent days, never before the hero started', async () => {
  const { stepsToCredit, stepXp } = await import('../travel-rules.js');
  const stored = { '2026-12-10': 4000, '2026-12-18': 3000, '2026-12-20': 500 };
  const report = {
    '2026-12-21': 50,
    '2026-12-20': 2500,
    '2026-12-19': 6000,
    '2026-12-18': 3000,
    '2026-12-17': 7000,
    '2026-12-13': 9000,
  };
  assert.deepEqual(stepsToCredit(stored, report, '2026-12-20'), [
    { day: '2026-12-17', prev: 0, total: 7000 },
    { day: '2026-12-19', prev: 0, total: 6000 },
    { day: '2026-12-20', prev: 500, total: 2500 },
  ]);
  // the same report again brings nothing new
  const after = { ...stored, '2026-12-17': 7000, '2026-12-19': 6000, '2026-12-20': 2500 };
  assert.deepEqual(stepsToCredit(after, report, '2026-12-20'), []);
  // a hero with no steps yet only gets today
  assert.deepEqual(stepsToCredit({}, report, '2026-12-20'), [{ day: '2026-12-20', prev: 0, total: 2500 }]);
  assert.equal(stepXp(500, 2500), 10);
  assert.equal(stepXp(19000, 30000), 5, 'the 100 a day cap holds per day');
});

test('parseStepWeek: plain Health counts, oldest first, the last is today', async () => {
  const { parseStepWeek } = await import('../travel-rules.js');
  const txt = '1170 count;2216 count;2735 count;0 count;2827 count;5273 count;5433 count;6539 count';
  assert.deepEqual(parseStepWeek(txt, '2026-12-20'), {
    '2026-12-13': 1170,
    '2026-12-14': 2216,
    '2026-12-15': 2735,
    '2026-12-16': 0,
    '2026-12-17': 2827,
    '2026-12-18': 5273,
    '2026-12-19': 5433,
    '2026-12-20': 6539,
  });
  assert.deepEqual(parseStepWeek('1,170 count\n6,539.4 count', '2026-03-01'), {
    '2026-02-28': 1170,
    '2026-03-01': 6539,
  });
  assert.deepEqual(parseStepWeek('1170 count, 6539 count', '2026-12-20'), { '2026-12-19': 1170, '2026-12-20': 6539 });
  assert.deepEqual(parseStepWeek('500', '2026-12-20'), { '2026-12-20': 500 });
  assert.deepEqual(parseStepWeek('500'), {}, 'counts need to know today');
});
