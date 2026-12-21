import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIFE_DEFAULTS, isReal, lifeAward, lifeSeed, lifeSteps, lifeView } from '../life-rules.js';

const at = day => Date.parse(`${day}T12:00:00Z`);
const dayOf = ts => new Date(ts).toISOString().slice(0, 10);

test('real-life rewards count by profession, once a day, with the best week', () => {
  const L = LIFE_DEFAULTS();
  lifeAward(L, { prof: 'hearth', xp: 20, stars: 1 }, '2026-12-14');
  lifeAward(L, { prof: 'hearth', xp: 10 }, '2026-12-14');
  lifeAward(L, { prof: 'lore', xp: 30, stars: 2 }, '2026-12-16');
  lifeAward(L, { prof: null, xp: 50 }, '2026-12-17'); // a game reward
  lifeAward(L, { prof: 'cook', xp: 0 }, '2026-12-17'); // an admin's correction
  assert.deepEqual(L.q, { hearth: 2, lore: 1 });
  assert.equal(L.xp, 60);
  assert.equal(L.stars, 3);
  assert.deepEqual(L.days, { '2026-12': 2 });
  assert.deepEqual(L.topWk, { ws: '2026-12-14', n: 2 });
  lifeAward(L, { prof: 'lore', xp: 5 }, '2026-12-21'); // next week starts at one
  assert.deepEqual(L.wk, { ws: '2026-12-21', n: 1 });
  assert.deepEqual(L.topWk, { ws: '2026-12-14', n: 2 });
});

test('steps add only the new part, by month, and keep the best day', () => {
  const L = LIFE_DEFAULTS();
  lifeSteps(L, [{ day: '2026-11-30', prev: 0, total: 9000 }]);
  lifeSteps(L, [
    { day: '2026-12-01', prev: 0, total: 3000 },
    { day: '2026-12-01', prev: 3000, total: 5000 },
  ]);
  lifeSteps(L, [{ day: '2026-12-02', prev: 4000, total: 4000 }, null, { day: 'bad' }]);
  assert.deepEqual(L.steps, { '2026-11': 9000, '2026-12': 5000 });
  assert.deepEqual(L.best, { d: '2026-11-30', n: 9000 });
});

test('the first time, the tally is seeded from the save', () => {
  const save = {
    log: [
      { t: 'Dishes', xp: 20, prof: 'hearth', ts: at('2026-12-10'), stars: 1 },
      { t: 'Defeated a slime', xp: 40, prof: null, ts: at('2026-12-11') },
      { t: 'Checked: Bed made', xp: 0, prof: 'hearth', ts: at('2026-12-12'), stars: 2 },
    ],
    map: { steps: { '2026-12-08': 7000, '2026-12-12': 2000 } },
  };
  const L = lifeSeed(save, '2026-12-20', dayOf);
  assert.equal(L.since, '2026-12-08');
  assert.deepEqual(L.q, { hearth: 1 });
  assert.equal(L.stars, 3);
  assert.deepEqual(L.steps, { '2026-12': 9000 });
  assert.equal(lifeSeed({}, '2026-12-20', dayOf).since, '2026-12-20');
  assert.ok(isReal(save.log[0]) && !isReal(save.log[1]) && !isReal(save.log[2]));
});

test('the page view: today, this week, the last two weeks and six months', () => {
  const L = LIFE_DEFAULTS();
  L.since = '2026-07-01';
  lifeSteps(L, [{ day: '2026-07-04', prev: 0, total: 1000 }]);
  const steps = { '2026-12-14': 4000, '2026-12-16': 6000, '2026-12-17': 500, '2026-12-01': 9000 };
  lifeSteps(
    L,
    Object.entries(steps).map(([day, total]) => ({ day, prev: 0, total })),
  );
  lifeAward(L, { prof: 'lore', xp: 10 }, '2026-12-17');
  const v = lifeView(
    { map: { steps }, stars: 4, books: [{ done: true }, {}], cooked: { a: 2, b: 1 } },
    L,
    '2026-12-17',
  );
  assert.equal(v.steps.today, 500);
  assert.equal(v.steps.week, 10500);
  assert.equal(v.steps.last14.length, 14);
  assert.equal(v.steps.last14[13].d, '2026-12-17');
  assert.deepEqual(
    v.steps.months.map(m => m.mo),
    ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
  );
  assert.equal(v.steps.months[5].steps, 19500);
  assert.equal(v.steps.all, 20500);
  assert.equal(v.steps.avg, Math.round(19500 / 4));
  assert.equal(v.quests, 1);
  assert.equal(v.days.week, 1);
  assert.equal(v.stars.have, 4);
  assert.equal(v.books, 1);
  assert.equal(v.cooked, 3);
});
