import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyBest, familyWeek, heroWeek } from '../week-rules.js';

// 2026-12-17 is a Thursday; its week starts Monday 2026-12-14
const TODAY = '2026-12-17',
  WS = '2026-12-14',
  LAST = '2026-12-07';
// rewards are stamped in UTC here; a 4-hour reset moves the small hours to the day before
const at = (day, hour = 12) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
const dayOf = ts => new Date(ts - 4 * 3600e3).toISOString().slice(0, 10);
const log = (day, xp, o = {}) => ({
  t: o.t || 'A quest',
  xp,
  prof: 'prof' in o ? o.prof : 'read',
  ts: at(day, o.h),
  ...o,
});

test("a hero's week: stamps, things done, XP, Stars and quests together", () => {
  const save = {
    days: { '2026-12-14': 2, '2026-12-16': 1, '2026-12-08': 5, '2026-12-19': 3 },
    log: [
      log('2026-12-14', 40, { stars: 2 }),
      log('2026-12-14', 60, { prof: 'cook', party: 'Mum', stars: 3 }),
      log('2026-12-16', 30, { prof: 'cook' }),
      log('2026-12-08', 500), // last week
    ],
  };
  const w = heroWeek(save, WS, TODAY, dayOf);
  assert.deepEqual(
    w.week.map(x => x.st),
    ['on', 'off', 'on', 'today', 'later', 'later', 'later'],
  );
  assert.deepEqual([w.active, w.done, w.xp, w.stars, w.together, w.top], [2, 3, 130, 5, 1, 'cook']);
  // a day after today is still to come, even if the save somehow has a count for it
  assert.equal(w.week[5].st, 'later');
  const l = heroWeek(save, LAST, TODAY, dayOf);
  assert.deepEqual([l.active, l.done, l.xp], [1, 5, 500]);
  assert.ok(l.week.every(x => x.st !== 'later'));
});

test('the reset hour decides which week a late-night reward is in', () => {
  // 02:00 on Monday is still Sunday's game day with a 4-hour reset
  const save = { days: {}, log: [log(WS, 50, { h: 2 })] };
  assert.equal(heroWeek(save, WS, TODAY, dayOf).xp, 0);
  assert.equal(heroWeek(save, LAST, TODAY, dayOf).xp, 50);
});

test("an admin's correction is left out, and a real-life moment beats a game one", () => {
  const save = {
    days: { '2026-12-15': 3 },
    log: [
      log('2026-12-15', -200, { t: 'Adjusted by the admin', prof: null }),
      log('2026-12-15', 90, { t: 'Defeated a troll', prof: null }),
      log('2026-12-15', 35, { t: 'Read a chapter' }),
      log('2026-12-15', 20, { t: 'Dishes', prof: 'hearth' }),
    ],
  };
  const w = heroWeek(save, WS, TODAY, dayOf);
  assert.equal(w.xp, 145);
  assert.deepEqual(w.moment, { t: 'Read a chapter', xp: 35, real: 1 });
  assert.equal(w.top, 'read');
  // only game rewards: the biggest of those
  const g = heroWeek(
    { days: {}, log: [log('2026-12-15', 90, { t: 'Defeated a troll', prof: null })] },
    WS,
    TODAY,
    dayOf,
  );
  assert.equal(g.moment.t, 'Defeated a troll');
  assert.equal(g.top, '');
});

test('an empty or broken save is a resting hero, not an error', () => {
  for (const save of [undefined, null, {}, { days: null, log: 'x' }, { days: { junk: 4 }, log: [null, { xp: 5 }] }]) {
    const w = heroWeek(save, WS, TODAY, dayOf);
    assert.deepEqual([w.active, w.done, w.xp, w.stars, w.together, w.top, w.moment], [0, 0, 0, 0, 0, '', null]);
  }
});

test('the family is added up and the heroes keep their order', () => {
  const heroes = [
    {
      id: 'a',
      name: 'Ada',
      save: { days: { '2026-12-14': 1, '2026-12-15': 1 }, log: [log('2026-12-14', 10, { stars: 1 })] },
    },
    { id: 'b', name: 'Bo', save: { days: {}, log: [] } },
    { id: 'c', name: 'Cy', save: { days: { '2026-12-15': 4 }, log: [log('2026-12-15', 300, { party: 'Ada' })] } },
  ];
  const w = familyWeek(heroes, WS, TODAY, dayOf);
  assert.deepEqual(
    w.rows.map(r => r.id),
    ['a', 'b', 'c'],
  ); // never sorted by score
  assert.deepEqual([w.stamps, w.done, w.xp, w.stars, w.together, w.playing], [3, 6, 310, 1, 1, 2]);
  assert.equal(w.bestNow, true); // the only week there has been
  assert.deepEqual(familyWeek([], WS, TODAY, dayOf).rows, []);
});

test("the family's best week: a tie is not a new best, and days to come are ignored", () => {
  const a = { '2026-12-07': 1, '2026-12-08': 1, '2026-12-14': 1, '2026-12-19': 1 },
    b = { '2026-12-09': 1, '2026-12-15': 1, '2026-12-16': 1 };
  assert.deepEqual(familyBest([a, b], TODAY), { n: 3, ws: LAST });
  const heroes = [
    { id: 'a', save: { days: a } },
    { id: 'b', save: { days: b } },
  ];
  const tie = familyWeek(heroes, WS, TODAY, dayOf);
  assert.deepEqual([tie.stamps, tie.bestNow, tie.best.n], [3, false, 3]);
  b[TODAY] = 2;
  const beat = familyWeek(heroes, WS, TODAY, dayOf);
  assert.deepEqual([beat.stamps, beat.bestNow], [4, true]);
  assert.deepEqual(familyBest([], TODAY), { n: 0, ws: '' });
  assert.deepEqual(familyBest([null, { x: 3 }], TODAY), { n: 0, ws: '' });
});
