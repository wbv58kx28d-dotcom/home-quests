// Plan 52: family boss raids, steps R1 and R2 (raid-rules.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  BOSSES,
  RAID_DEFAULTS,
  RAID_STATE,
  RAID_TITLES,
  bossTotal,
  bossWins,
  titleAt,
  beaten,
  bossMax,
  bossOf,
  bossOfWeek,
  daysLeft,
  finUnsent,
  hpLeft,
  inLine,
  markLine,
  markPast,
  newRaid,
  raidFoe,
  raidHit,
  raidHits,
  raidLoot,
  raidsDue,
  roomToday,
  unsent,
  withMine,
} from '../raid-rules.js';
import { dayAdd } from '../rules.js';
import {
  CLASS_ORDER,
  CRIT,
  ELEMENT_ORDER,
  GLANCE,
  MONSTER_ELEMENT,
  MONSTER_PART,
  SOLID,
  baseHealth,
  damage,
  heroMax,
  landed,
  matchUp,
  monsterHit,
  power,
  tierOf,
} from '../class-rules.js';
import { guardMul, rankWindsUp } from '../rank-rules.js';
import { REGION_MAT } from '../craft-rules.js';
import { bestiaryFound, bossKey, bossRows, countWin } from '../bestiary-rules.js';
import { loadSite } from './load.js';

const MATS = loadSite().g('MATS');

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

test('a beaten boss leaves everyone who took part one battle, once', () => {
  const down = { ...newRaid(MON, 100), dmg: { a: 90, b: 40 }, at: { a: 1, b: 1, c: 1 } };
  assert.equal(hpLeft(down), 0);
  assert.ok(beaten(down));
  assert.ok(!beaten(newRaid(MON, 100)) && !beaten(null));
  const due = (id, rec) => raidsDue({ [MON]: down }, id, rec).map(r => r.wk);
  assert.deepEqual(due('c', RAID_STATE()), [MON]);
  assert.deepEqual(due('c', { got: [MON] }), []);
  assert.deepEqual(due('d', RAID_STATE()), []);
});

// ---------- R2: the finishing battle ----------
test('each mark of the bar is one feed line, and one big hit writes only the lowest', () => {
  assert.equal(markPast(400, 400, 350), '');
  assert.equal(markPast(400, 310, 300), 'three quarters');
  assert.equal(markPast(400, 300, 290), '', 'already past');
  assert.equal(markPast(400, 310, 150), 'half');
  assert.equal(markPast(400, 210, 90), 'a quarter');
  assert.equal(markPast(400, 400, 0), 'none');
  assert.equal(markPast(400, 0, 0), '');
  assert.match(markLine(newRaid(MON, 400), 'half'), /^hit .+: half of its health is left$/);
});

test('a won battle is told to the shared record once', () => {
  const down = { ...newRaid(MON, 100), dmg: { a: 100 }, at: { a: 1 } },
    raids = { [MON]: down };
  assert.equal(finUnsent(raids, 'a', { got: [] }), null);
  assert.equal(finUnsent(raids, 'a', { got: [MON] }), down);
  assert.equal(finUnsent({ [MON]: { ...down, fin: { a: true } } }, 'a', { got: [MON] }), null);
  assert.equal(finUnsent(raids, 'b', { got: [MON] }), null);
});

test('the loot has names, comes from the boss’s region, and can be set to nothing', () => {
  for (const b of BOSSES) {
    const got = raidLoot(REGION_MAT[b.id], MONSTER_PART[b.mon], {});
    assert.equal(got[REGION_MAT[b.id]], 3);
    for (const k in got) assert.ok(MATS[k], k);
  }
  assert.deepEqual(raidLoot('herb', '', { raidMats: 0 }), {});
});

// She answers `right` of her games, a quarter of those fast, in plain gear, and doesn't look at elements beyond
// picking one the boss isn't on guard against.
function finishFight(cls, lv, boss, right) {
  let seed = 11;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const roll = () => (rnd() < right ? (rnd() < 0.25 ? CRIT : SOLID) : GLANCE);
  const foe = raidFoe({ boss: boss.id }, lv),
    stat = 1 + Math.round(lv / 2),
    pow = power(lv, lv >= 20 ? 3 : lv >= 10 ? 2 : 1, stat),
    max = heroMax(baseHealth(lv, stat), cls),
    mel = MONSTER_ELEMENT[foe.m],
    open = ELEMENT_ORDER.filter(e => tierOf(e, lv) > 0);
  let wins = 0,
    turns = 0;
  for (let k = 0; k < 400; k++) {
    let hp = max,
      mon = foe.hp,
      last = '';
    for (let t = 1; hp > 0 && mon > 0; t++) {
      turns++;
      const att = open.find(e => e !== last && matchUp(e, mel) >= 0) || open[0],
        g = roll();
      const d = Math.round(damage({ pow, g, cls, att, monEl: mel, lv, monLv: foe.lv }) * guardMul('elite', att, last));
      mon -= landed(d, mon, g, true);
      last = att;
      if (mon <= 0) break;
      const big = rankWindsUp('elite', t);
      hp -= monsterHit(foe.atk, cls, big, big ? roll() : GLANCE);
    }
    if (hp > 0) wins++;
  }
  return { win: wins / 400, turns: turns / 400 };
}
test('whoever helped can win: any boss, any class, any level, in plain gear', () => {
  const worst = {};
  for (const boss of BOSSES)
    for (const cls of CLASS_ORDER)
      for (const lv of [1, 3, 6, 10, 15, 20, 25, 30]) {
        const r = finishFight(cls, lv, boss, 0.7);
        if (!(r.win >= (worst.win ?? 1))) Object.assign(worst, r, { cls, lv, boss: boss.id });
        if (process.env.SHOW) console.log(boss.id, cls, lv, r.win.toFixed(2), r.turns.toFixed(1));
        assert.ok(r.win >= 0.7, `${cls} ${lv} v ${boss.n}: wins ${r.win}`);
        assert.ok(r.turns >= 2.5 && r.turns <= 9, `${cls} ${lv} v ${boss.n}: ${r.turns} turns`);
      }
  assert.equal(raidFoe({ boss: 'peaks' }, 99).lv, 30);
  assert.equal(raidFoe({ boss: 'vale' }, undefined).lv, 1);
});

test('the bestiary keeps a page for each boss, apart from the kinds she can find', () => {
  let b = countWin({ boar: 2 }, bossKey('vale'));
  b = countWin(b, bossKey('vale'));
  assert.deepEqual(b, { boar: 2, raid_vale: 2 });
  assert.equal(bestiaryFound(b, { boar: {}, wolf: {} }), 1);
  const rows = bossRows(b, BOSSES);
  assert.equal(rows.length, 7);
  assert.deepEqual([rows[0].n, rows[0].wins, rows[1].n], ['The Bramble King', 2, '???']);
});

test('boss wins are kept for good, and the 5th and 20th bring a title', () => {
  assert.deepEqual(bossWins({}), {});
  // a win from before the count was kept is read from the bestiary, and never counted twice
  const s = { raid: { won: { vale: 2, coast: 1 } }, bestiary: { raid_vale: 1, raid_wood: 1, boar: 9 } };
  assert.deepEqual(bossWins(s), { vale: 2, wood: 1, coast: 1 });
  assert.equal(bossTotal(s), 4);
  const next = raidHit({ ...RAID_STATE(), wk: MON, won: { vale: 2 } }, { today: '2026-12-28', xp: 10 }).rec;
  assert.deepEqual(next.won, { vale: 2 }, 'a new week keeps them');
  assert.deepEqual([4, 5, 6, 20].map(titleAt), ['', 'Boss Buster', '', 'Shield of Hearthstead']);
  assert.deepEqual(
    RAID_TITLES.map(t => t[0]),
    [5, 20],
  );
});
