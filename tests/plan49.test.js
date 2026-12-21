// Plan 49: the daily Star cap on dailies and repeatables.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAR_CAP, capAward, capCfg, capUsed } from '../rules.js';

test('the numbers: 10 Stars a day, 20 XP and 10 gold for each Star over, all set in Admin', () => {
  assert.deepEqual(capCfg({}), { cap: 10, xp: 20, gold: 10 });
  assert.deepEqual(capCfg(undefined), { cap: STAR_CAP.cap, xp: STAR_CAP.xp, gold: STAR_CAP.gold });
  assert.deepEqual(capCfg({ starCap: 6, starCapXP: 0, starCapGold: 35 }), { cap: 6, xp: 0, gold: 35 });
  assert.equal(capCfg({ starCap: 999 }).cap, 50);
  assert.equal(capCfg({ starCap: -3 }).cap, 0);
});
test('Stars pay up to the cap, and each Star over becomes XP and gold', () => {
  const cfg = capCfg({});
  assert.deepEqual(capAward(1, 0, cfg), { stars: 1, over: 0, xp: 0, gold: 0 });
  assert.deepEqual(capAward(2, 9, cfg), { stars: 1, over: 1, xp: 20, gold: 10 }); // straddles the line
  assert.deepEqual(capAward(1, 10, cfg), { stars: 0, over: 1, xp: 20, gold: 10 });
  assert.deepEqual(capAward(3, 14, cfg), { stars: 0, over: 3, xp: 60, gold: 30 });
  assert.deepEqual(capAward(0, 12, cfg), { stars: 0, over: 0, xp: 0, gold: 0 }); // a quest that pays no Stars gets no bonus
  assert.deepEqual(capAward(4, 2, { cap: 0, xp: 20, gold: 10 }), { stars: 4, over: 0, xp: 0, gold: 0 }); // 0 = no cap
});
test("the day's count: capped entries at their worth, since the reset hour", () => {
  const log = [
    { ts: 100, cs: 2, stars: 2 },
    { ts: 90, cs: 1 }, // worth 1, held for a grown-up's check: still counts
    { ts: 80, stars: 5 }, // a boss: never counted
    { ts: 70, d: 1, ds: 1, stars: 1 }, // a reading session: counts for the kid pace, not for this cap
    { ts: 10, cs: 4 }, // yesterday
  ];
  assert.equal(capUsed(log, 50), 3);
  assert.equal(capUsed(log, 0), 7);
  assert.equal(capUsed(null, 0), 0);
});
