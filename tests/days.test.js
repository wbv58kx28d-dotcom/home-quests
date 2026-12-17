import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MEDALS, activeDays, dayAdd, dayGrid, weekOf } from '../rules.js';

// 2026-12-17 is a Thursday; its week starts Monday 2026-12-14
const TODAY = '2026-12-17';

test('day maths crosses months and years, and weeks start on Monday', () => {
  assert.equal(dayAdd('2026-12-31', 1), '2027-01-01');
  assert.equal(dayAdd('2026-03-01', -1), '2026-02-28');
  assert.equal(weekOf(TODAY), '2026-12-14');
  assert.equal(weekOf('2026-12-14'), '2026-12-14');
  assert.equal(weekOf('2026-12-20'), '2026-12-14'); // Sunday belongs to the week before it
});

test('an empty save shows a week of nothing lost', () => {
  const a = activeDays({}, TODAY);
  assert.equal(a.total, 0);
  assert.deepEqual(
    a.week.map(x => x.st),
    ['off', 'off', 'off', 'today', 'later', 'later', 'later'],
  );
  assert.deepEqual([a.best.n, a.bestNow, a.medal, a.next, a.run, a.longest], [0, false, 0, DAY_MEDALS[0], 0, 0]);
});

test('this week, the best week and the total', () => {
  const days = {
    '2026-12-01': 2, // Tue, week of 11-30
    '2026-12-02': 1,
    '2026-12-03': 4,
    '2026-12-14': 1,
    '2026-12-17': 3,
    '2026-12-25': 1, // a day after today is ignored
    junk: 5,
    '2026-12-09': 0,
  };
  const a = activeDays(days, TODAY);
  assert.equal(a.total, 5);
  assert.deepEqual(
    a.week.map(x => x.st),
    ['on', 'off', 'off', 'on', 'later', 'later', 'later'],
  );
  assert.equal(a.thisWeek, 2);
  assert.equal(a.lastWeek, 0);
  assert.deepEqual(a.best, { n: 3, ws: '2026-11-30' });
  assert.equal(a.bestNow, false);
  assert.equal(a.medal, 5);
  assert.equal(a.next, 10);
});

test('a week only becomes the best by beating the old one', () => {
  const days = { '2026-12-07': 1, '2026-12-08': 1, '2026-12-14': 1, '2026-12-15': 1 };
  assert.equal(activeDays(days, TODAY).bestNow, false);
  days['2026-12-16'] = 1;
  const a = activeDays(days, TODAY);
  assert.equal(a.bestNow, true);
  assert.equal(a.best.n, 3);
});

test('days in a row: still going while today is open, gone the day after', () => {
  const days = { '2026-12-10': 1, '2026-12-11': 1, '2026-12-12': 1, '2026-12-15': 1, '2026-12-16': 1 };
  let a = activeDays(days, TODAY);
  assert.deepEqual([a.run, a.longest], [2, 3]);
  a = activeDays({ ...days, [TODAY]: 1 }, TODAY);
  assert.deepEqual([a.run, a.longest], [3, 3]);
  a = activeDays(days, '2026-12-18');
  assert.deepEqual([a.run, a.longest], [0, 3]);
});

test('medals step up and stop at the top', () => {
  const many = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [dayAdd(TODAY, -i), 1]));
  assert.deepEqual([activeDays(many(25), TODAY).medal, activeDays(many(25), TODAY).next], [25, 50]);
  assert.deepEqual([activeDays(many(400), TODAY).medal, activeDays(many(400), TODAY).next], [365, 0]);
});

test('the grid is whole weeks ending with this one, later days marked', () => {
  const g = dayGrid({ '2026-12-14': 2, '2026-11-30': 1 }, TODAY, 3);
  assert.equal(g.length, 3);
  assert.equal(g[0][0].d, '2026-11-30');
  assert.equal(g[0][0].n, 1);
  assert.equal(g[2][0].n, 2);
  assert.equal(g[2][3].d, TODAY);
  assert.equal(g[2][4].n, -1);
});
