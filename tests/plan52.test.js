// Plan 52: family boss raids, step R1 (raid-rules.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  BOSSES,
  RAID_DEFAULTS,
  RAID_STATE,
  beaten,
  bossMax,
  bossOf,
  bossOfWeek,
  daysLeft,
  hpLeft,
  inLine,
  newRaid,
  raidHit,
  raidHits,
  raidsDue,
  roomToday,
  unsent,
  withMine,
} from '../raid-rules.js';
import { dayAdd } from '../rules.js';

const MON = '2026-12-21';
const played = (...d) => Object.fromEntries(d.map(x => [x, 1]));

test('a new boss every Monday: all seven in turn, then the first again, across a clock change', () => {
  assert.deepEqual(
    BOSSES.map((b, i) => bossOfWeek(dayAdd(MON, 7 * i))),
    BOSSES.map(b => b.id),
  );
  assert.equal(bossOfWeek(dayAdd(MON, 49)), 'vale');
  assert.equal(bossOfWeek(dayAdd(MON, -7)), 'peaks');
  for (let w = 0; w < 60; w++) assert.equal(bossOfWeek(dayAdd(MON, 7 * w)), BOSSES[w % 7].id);
  for (const b of BOSSES) assert.ok(existsSync(new URL(`../art/mon/${b.pic || b.mon}.png`, import.meta.url)), b.id);
  assert.equal(inLine(bossOf('vale').n), 'the Bramble King');
  assert.equal(inLine(bossOf('wood').n), 'Old Mother Oak');
});

test('the boss is sized by who played last week, and smaller when it turns up late', () => {
  const last = played('2026-12-16'),
    before = played('2026-12-13'),
    now = played(MON);
  assert.equal(bossMax([last, last, before, now, undefined], MON), 2 * RAID_DEFAULTS.raidPer);
  assert.equal(bossMax([], MON), RAID_DEFAULTS.raidPer);
  assert.equal(bossMax([last], '2026-12-27', { raidPer: 700 }), 100);
  assert.equal(daysLeft(MON), 7);
  assert.equal(daysLeft('2026-12-27'), 1);
});

test('real life hits, the game does not', () => {
  assert.ok(raidHits({ prof: 'cook' }));
  assert.ok(raidHits({ prof: 'cook', quiet: true, real: true }));
  assert.ok(raidHits({ prof: 'lore', quiet: true, day: true }), 'a tick list that pays two skills');
  assert.ok(!raidHits({ prof: 'lore', quiet: true }), 'a landmark game');
  assert.ok(!raidHits({ prof: 'fellow', nohit: true }), 'a thank-you');
  assert.ok(!raidHits({ prof: null }), 'a bonus or a map quest');
});

test('hits add up to the daily amount, start over the next day, and stop at the boss’s last health', () => {
  let r = raidHit(RAID_STATE(), { today: MON, xp: 70 });
  assert.equal(r.dealt, 70);
  r = raidHit(r.rec, { today: MON, xp: 70 });
  assert.equal(r.dealt, 50);
  assert.equal(roomToday(r.rec, MON), 0);
  r = raidHit(r.rec, { today: MON, xp: 70 });
  assert.equal(r.dealt, 0);
  r = raidHit(r.rec, { today: dayAdd(MON, 1), xp: 70, hp: 30 });
  assert.deepEqual([r.dealt, r.rec.n, r.rec.dn], [30, 150, 30]);
  // a new week starts from nothing, but remembers the gold already taken
  r = raidHit({ ...r.rec, got: [MON] }, { today: dayAdd(MON, 7), xp: 10 });
  assert.deepEqual([r.rec.n, r.rec.got], [10, [MON]]);
});

test('a helper is marked and never hits; one paid the next week does nothing', () => {
  const r = raidHit(RAID_STATE(), { today: MON, xp: 90, joined: MON });
  assert.deepEqual([r.dealt, r.rec.in, r.rec.n], [0, true, 0]);
  const late = raidHit(RAID_STATE(), { today: MON, xp: 90, joined: '2026-12-20' });
  assert.deepEqual(late, { rec: RAID_STATE(), dealt: 0 });
});

test('sending the same total twice counts once, and last week’s never lands on this week’s boss', () => {
  const raid = newRaid(MON, 300),
    rec = { ...RAID_STATE(), wk: MON, n: 100, in: true };
  assert.ok(unsent(raid, 'a', rec));
  const once = withMine(raid, 'a', rec);
  assert.equal(hpLeft(once), 200);
  assert.ok(!unsent(once, 'a', rec));
  assert.equal(hpLeft(withMine(once, 'a', rec)), 200);
  assert.equal(raid.dmg.a, undefined, 'the server’s copy is left alone');
  const next = newRaid(dayAdd(MON, 7), 300);
  assert.ok(!unsent(next, 'a', rec));
  assert.equal(withMine(next, 'a', rec), next);
  assert.ok(unsent(raid, 'b', { ...RAID_STATE(), wk: MON, in: true }), 'a helper’s mark');
});

test('a beaten boss pays everyone who took part, once', () => {
  const down = { ...newRaid(MON, 100), dmg: { a: 90, b: 40 }, at: { a: 1, b: 1, c: 1 } };
  assert.equal(hpLeft(down), 0);
  assert.ok(beaten(down));
  assert.ok(!beaten(newRaid(MON, 100)) && !beaten(null));
  const due = (id, rec) => raidsDue({ [MON]: down }, id, rec).map(r => r.wk);
  assert.deepEqual(due('c', RAID_STATE()), [MON]);
  assert.deepEqual(due('c', { got: [MON] }), []);
  assert.deepEqual(due('d', RAID_STATE()), []);
});
