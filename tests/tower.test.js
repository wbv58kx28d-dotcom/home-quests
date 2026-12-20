// Cloudclimb Tower (docs/plans/40-tower.md): the floors, the daily cap, the rewards and a fight simulation
// that holds the climb's difficulty.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRIT,
  ELEMENT_ORDER,
  GLANCE,
  MONSTER_ELEMENT,
  SOLID,
  canUse,
  classXpWin,
  damage,
  heroMax,
  landed,
  monsterHit,
  packAtk,
  pipsAfter,
  power,
  strongAgainst,
  tierOf,
  windsUp,
  CLASS_CAP,
  CLASS_ORDER,
} from '../class-rules.js';
import {
  TOWER_DEFAULTS,
  TOWER_MONSTERS,
  TOWER_TOP,
  afterWin,
  chestGold,
  chestLoot,
  chestParts,
  chestRecipeTier,
  floorAtk,
  floorFoes,
  floorHp,
  floorLock,
  floorPack,
  freshTower,
  isGuardian,
  nextFloor,
  paidLeft,
  pickRecipe,
  replayGold,
  replayRecipeTier,
  towerBest,
  towerSet,
  towerXp,
  winKind,
} from '../tower-rules.js';
import { FEATURE_GROUPS } from '../feature-groups.js';
import { STATE_V } from '../rules.js';

const DAY = '2026-12-20';

test('the tower has a floor for every class level, and every floor has known monsters', () => {
  assert.equal(TOWER_TOP, CLASS_CAP);
  assert.equal(new Set(TOWER_MONSTERS).size, 16);
  for (const m of TOWER_MONSTERS) assert.ok(MONSTER_ELEMENT[m], m);
  for (let n = 1; n <= TOWER_TOP; n++) {
    const foes = floorFoes(n);
    assert.equal(foes.length, floorPack(n));
    for (const f of foes) {
      assert.ok(TOWER_MONSTERS.includes(f.m), `floor ${n}: ${f.m}`);
      assert.equal(f.lv, n);
      assert.equal(f.hp, f.max);
      assert.ok(f.hp > 0 && f.atk > 0);
    }
    assert.deepEqual(floorFoes(n), foes, 'the same every time');
  }
  // low floors meet the valley's monsters and the top meets the peaks'
  assert.ok(TOWER_MONSTERS.indexOf(floorFoes(1)[0].m) < 3);
  assert.ok(TOWER_MONSTERS.indexOf(floorFoes(30)[0].m) > 12);
});

test('every floor is harder than the one below it of its kind, and Guardians stand on every fifth', () => {
  for (let n = 2; n <= TOWER_TOP; n++) {
    assert.ok(floorHp(n) > floorHp(n - 1));
    assert.ok(floorAtk(n) >= floorAtk(n - 1));
  }
  assert.deepEqual([5, 10, 15, 20, 25, 30].map(isGuardian), [true, true, true, true, true, true]);
  assert.equal(isGuardian(4), false);
  assert.ok(floorFoes(5)[0].hp > floorHp(5));
  assert.deepEqual([3, 13, 18, 24, 29, 30].map(floorPack), [1, 2, 2, 3, 3, 1]);
  // two floors in a row rarely share a lead monster
  let same = 0;
  for (let n = 2; n <= TOWER_TOP; n++) if (floorFoes(n)[0].m === floorFoes(n - 1)[0].m) same++;
  assert.ok(same <= 2, `${same} repeats`);
});

test('the highest floor is kept, and only the next floor up can be climbed', () => {
  const t = freshTower();
  assert.equal(towerBest(t), 0);
  assert.equal(nextFloor(t), 1);
  assert.equal(floorLock(1, t, DAY, 5), '');
  assert.match(floorLock(2, t, DAY, 5), /floor 1 first/);
  assert.ok(floorLock(0, t, DAY, 5));
  assert.ok(floorLock(31, { best: 30 }, DAY, 5));
  assert.equal(nextFloor({ best: 30 }), 0);
  const a = afterWin(1, t, DAY, true);
  assert.deepEqual(a, { best: 1, day: DAY, paid: 1 });
  // fighting a lower floor again never takes the best floor away
  assert.equal(afterWin(1, { best: 7, day: DAY, paid: 2 }, DAY, true).best, 7);
  assert.equal(towerBest({ best: 99 }), TOWER_TOP);
  assert.equal(towerBest(null), 0);
});

test('the first wins of a day pay, then cleared floors are practice and the stairs up wait for tomorrow', () => {
  let t = freshTower();
  for (let n = 1; n <= 5; n++) {
    const k = winKind(n, t, DAY, 5);
    assert.deepEqual(k, { first: true, paid: true });
    t = afterWin(n, t, DAY, k.paid);
  }
  assert.equal(paidLeft(t, DAY, 5), 0);
  assert.match(floorLock(6, t, DAY, 5), /tomorrow/);
  assert.equal(floorLock(3, t, DAY, 5), '', 'a cleared floor stays open for practice');
  const k = winKind(3, t, DAY, 5);
  assert.deepEqual(k, { first: false, paid: false });
  t = afterWin(3, t, DAY, k.paid);
  assert.deepEqual(t, { best: 5, day: DAY, paid: 5 });
  // a new day pays again
  const next = '2026-12-21';
  assert.equal(paidLeft(t, next, 5), 5);
  assert.equal(floorLock(6, t, next, 5), '');
  assert.deepEqual(afterWin(6, t, next, true), { best: 6, day: next, paid: 1 });
  // a cap of 0 makes the whole tower practice: nothing pays and nothing new opens
  assert.equal(winKind(1, freshTower(), DAY, 0).paid, false);
  assert.ok(floorLock(1, freshTower(), DAY, 0));
});

test('chests grow with the floor, Guardians pay more, and floors 10, 20 and 30 teach a recipe', () => {
  for (let n = 2; n <= TOWER_TOP; n++)
    if (!isGuardian(n) && !isGuardian(n - 1)) assert.ok(chestGold(n) > chestGold(n - 1));
  assert.equal(chestGold(1), 5);
  assert.equal(chestGold(5), 26);
  assert.equal(chestGold(30), 126);
  assert.equal(chestGold(10, 50), 23);
  assert.deepEqual([4, 5].map(chestLoot), [2, 3]);
  assert.deepEqual([4, 5].map(chestParts), [0, 2]);
  assert.deepEqual([5, 9, 10, 15, 20, 30].map(chestRecipeTier), [0, 0, 2, 0, 3, 3]);
  // every chest in the tower together: a modest part of a year's gold
  let all = 0;
  for (let n = 1; n <= TOWER_TOP; n++) all += chestGold(n);
  assert.ok(all >= 900 && all <= 1500, `${all} gold`);
});

test('a cleared floor pays little: half a hunt in gold and class XP, and nothing once the day is spent', () => {
  const foes = floorFoes(10);
  assert.equal(replayGold(foes), Math.round(foes[0].max / 40));
  assert.equal(replayGold(foes, 1, 0), 0);
  const hunt = classXpWin(10, 10);
  assert.equal(towerXp(hunt, true, TOWER_DEFAULTS.towerXpPct), hunt / 2);
  assert.equal(towerXp(hunt, true, 100), hunt);
  assert.equal(towerXp(hunt, false, 100), 0);
  assert.deepEqual([9, 10, 20].map(replayRecipeTier), [0, 2, 3]);
  // five paid replays of her own level's floor are under a fifth of a class level, at every level
  for (let lv = 5; lv < CLASS_CAP; lv++) {
    const day = 5 * towerXp(classXpWin(lv, lv), true, 50);
    assert.ok(day <= 5 * (10 + 2 * lv));
  }
});

test('a tower recipe is one she does not know, boss-taught, the best tier allowed', () => {
  const R = [
    { id: 'a', tier: 1, how: 'start' },
    { id: 'b', tier: 2, how: 'boss' },
    { id: 'c', tier: 3, how: 'boss' },
    { id: 'd', tier: 2, how: 'story' },
    { id: 'e', tier: 2, how: 'boss' },
  ];
  assert.equal(
    pickRecipe(R, [], 0, () => 0),
    '',
  );
  assert.equal(
    pickRecipe(R, [], 2, () => 0),
    'b',
  );
  assert.equal(
    pickRecipe(R, [], 2, () => 0.99),
    'e',
  );
  assert.equal(
    pickRecipe(R, ['b', 'e'], 2, () => 0),
    '',
  );
  assert.equal(
    pickRecipe(R, [], 3, () => 0.5),
    'c',
  );
  assert.equal(
    pickRecipe(R, ['c'], 3, () => 0),
    'b',
  );
});

test('settings fall back to their defaults, the switch has a group and the save key its version', () => {
  assert.equal(towerSet({}, 'towerDaily'), 5);
  assert.equal(towerSet({ towerDaily: '3' }, 'towerDaily'), 3);
  assert.equal(towerSet({ towerDaily: -2 }, 'towerDaily'), 0);
  assert.equal(towerSet({ towerDaily: 'x' }, 'towerDaily'), 5);
  assert.ok(FEATURE_GROUPS.some(g => g.flags.includes('tower')));
  assert.ok(STATE_V >= 21);
});

// ---------- the climb's difficulty ----------
// The same player as tests/class.test.js: 70% right answers, a quarter of them fast, the strong element when
// she has it. A class at a floor's level has the gear of that level.
function climb({ cls, lv, floor, n = 300 }) {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const roll = () => (rnd() < 0.7 ? (rnd() < 0.25 ? CRIT : SOLID) : GLANCE);
  const wt = lv >= 20 ? 3 : lv >= 10 ? 2 : 1,
    stat = 1 + Math.round(lv / 2);
  let wins = 0,
    turns = 0;
  for (let k = 0; k < n; k++) {
    let hp = heroMax(60 + 3 * lv + 2 * stat, cls),
      pips = 0,
      t = 0;
    const foes = floorFoes(floor).map(f => ({ ...f }));
    const pow = power(lv, wt, stat);
    while (hp > 0 && foes.some(f => f.hp > 0) && t < 60) {
      t++;
      const live = foes.filter(f => f.hp > 0),
        f = live[0],
        mel = MONSTER_ELEMENT[f.m];
      const att = tierOf(strongAgainst(mel), lv) ? strongAgainst(mel) : ELEMENT_ORDER.find(e => e !== mel);
      const top = tierOf(att, lv);
      const tier = top >= 3 && live.length > 1 && canUse(pips, 3) ? 3 : top >= 2 && canUse(pips, 2) ? 2 : 1;
      const g = roll();
      pips = pipsAfter(pips, tier, g);
      for (const x of tier === 3 ? live : [f]) {
        const d = damage({ pow, tier, g, cls, att, monEl: MONSTER_ELEMENT[x.m], lv, monLv: x.lv });
        x.hp -= landed(d, x.hp, g, foes.filter(y => y.hp > 0).length === 1);
      }
      foes
        .filter(x => x.hp > 0)
        .forEach((x, i) => {
          const big = windsUp(t) && i === 0;
          hp -= monsterHit(packAtk(x.atk, foes.length), cls, big, big ? roll() : GLANCE);
        });
    }
    turns += t;
    if (hp > 0) wins++;
  }
  return { win: wins / n, turns: turns / n };
}

test('a class at a floor’s level usually clears it, in 3 to 8 turns', () => {
  for (const cls of CLASS_ORDER)
    for (let n = 1; n <= TOWER_TOP; n++) {
      const r = climb({ cls, lv: n, floor: n });
      assert.ok(r.win >= 0.75, `${cls} floor ${n}: wins ${r.win}`);
      assert.ok(r.turns >= 3 && r.turns <= 8, `${cls} floor ${n}: ${r.turns.toFixed(1)} turns`);
    }
});

test('a class eight levels under a floor almost never clears it: the climb asks her to grow', () => {
  for (const cls of CLASS_ORDER)
    for (let n = 9; n <= TOWER_TOP; n++) {
      const r = climb({ cls, lv: n - 8, floor: n });
      assert.ok(r.win <= 0.15, `${cls} floor ${n} at level ${n - 8}: wins ${r.win}`);
    }
});

test('a brand new hero clears the first two floors and meets a wall at the first Guardian', () => {
  for (const cls of CLASS_ORDER) {
    assert.ok(climb({ cls, lv: 1, floor: 1 }).win >= 0.9);
    assert.ok(climb({ cls, lv: 1, floor: 2 }).win >= 0.9);
    assert.ok(climb({ cls, lv: 1, floor: 5 }).win <= 0.1);
    assert.ok(climb({ cls, lv: 4, floor: 5 }).win >= 0.6);
  }
});
