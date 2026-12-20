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
  ARMOUR_SLOTS_HP,
  CLASS_CAP,
  CLASS_ORDER,
  GEAR_DMG,
  GEAR_HP,
  armourMul,
  gearFit,
  weaponMul,
} from '../class-rules.js';
import {
  FLOOR_AT,
  LEVEL_FLOORS,
  TOWER_DEFAULTS,
  TOWER_MONSTERS,
  TOWER_TOP,
  TROPHY,
  chestTrophies,
  floorGrade,
  floorLv,
  replayTrophyPct,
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
import { CONTENT_AT, LEVEL_CAP, STATE_V } from '../rules.js';
import { IMPROVE, IMPROVE_MAX } from '../sets-rules.js';

const DAY = '2026-12-20';

test('100 floors: a hero level each up to 60 on the map’s own level scale, then 40 more at the top level', () => {
  assert.equal(TOWER_TOP, 100);
  assert.equal(LEVEL_FLOORS, LEVEL_CAP);
  assert.deepEqual(FLOOR_AT, CONTENT_AT);
  assert.equal(floorLv(1), 1);
  assert.equal(floorLv(34), 12); // Ironcrag opens at hero level 34
  assert.equal(floorLv(60), CLASS_CAP);
  assert.equal(floorLv(100), CLASS_CAP);
  for (let n = 2; n <= TOWER_TOP; n++) {
    assert.ok(floorLv(n) >= floorLv(n - 1));
    assert.ok(floorGrade(n) >= floorGrade(n - 1));
  }
  assert.equal(new Set(TOWER_MONSTERS).size, 16);
  for (const m of TOWER_MONSTERS) assert.ok(MONSTER_ELEMENT[m], m);
  for (let n = 1; n <= TOWER_TOP; n++) {
    const foes = floorFoes(n);
    assert.equal(foes.length, floorPack(n));
    for (const f of foes) {
      assert.ok(TOWER_MONSTERS.includes(f.m), `floor ${n}: ${f.m}`);
      assert.equal(f.lv, floorLv(n));
      assert.equal(f.hp, f.max);
      assert.ok(f.hp > 0 && f.atk > 0);
    }
    assert.deepEqual(floorFoes(n), foes, 'the same every time');
  }
  // low floors meet the valley's monsters and the top meets the last regions'
  assert.ok(TOWER_MONSTERS.indexOf(floorFoes(1)[0].m) < 3);
  for (let n = 61; n <= 100; n++) assert.ok(TOWER_MONSTERS.indexOf(floorFoes(n)[0].m) >= 10);
});

test('every floor is tougher than the one below, with Guardians, pairs and trios on their floors', () => {
  for (let n = 2; n <= TOWER_TOP; n++) {
    assert.ok(floorHp(n) > floorHp(n - 1), `floor ${n}`);
    assert.ok(floorAtk(n) >= floorAtk(n - 1), `floor ${n}`);
  }
  for (let n = 5; n <= TOWER_TOP; n += 5) assert.ok(isGuardian(n));
  assert.equal(isGuardian(4), false);
  assert.ok(floorFoes(5)[0].hp > floorHp(5));
  assert.deepEqual(
    [3, 18, 23, 39, 44, 58, 59, 62, 63, 64, 99, 100].map(floorPack),
    [1, 1, 2, 1, 3, 2, 3, 2, 2, 3, 3, 1],
  );
  // two floors in a row rarely share a lead monster
  let same = 0;
  for (let n = 2; n <= TOWER_TOP; n++) if (floorFoes(n)[0].m === floorFoes(n - 1)[0].m) same++;
  assert.ok(same <= 12, `${same} repeats`);
});

test('the highest floor is kept, and only the next floor up can be climbed', () => {
  const t = freshTower();
  assert.equal(towerBest(t), 0);
  assert.equal(nextFloor(t), 1);
  assert.equal(floorLock(1, t, DAY, 5), '');
  assert.match(floorLock(2, t, DAY, 5), /floor 1 first/);
  assert.ok(floorLock(0, t, DAY, 5));
  assert.ok(floorLock(TOWER_TOP + 1, { best: TOWER_TOP }, DAY, 5));
  assert.equal(nextFloor({ best: TOWER_TOP }), 0);
  const a = afterWin(1, t, DAY, true);
  assert.deepEqual(a, { best: 1, day: DAY, paid: 1 });
  // fighting a lower floor again never takes the best floor away
  assert.equal(afterWin(1, { best: 7, day: DAY, paid: 2 }, DAY, true).best, 7);
  assert.equal(towerBest({ best: 999 }), TOWER_TOP);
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

test('chests grow with the floor, Guardians pay more, every twentieth floor teaches a recipe', () => {
  for (let n = 3; n <= TOWER_TOP; n++)
    if (!isGuardian(n) && !isGuardian(n - 1) && !isGuardian(n - 2)) assert.ok(chestGold(n) >= chestGold(n - 2));
  assert.equal(chestGold(1), 4);
  assert.equal(chestGold(5), 11);
  assert.equal(chestGold(60), 66);
  assert.equal(chestGold(100), 106);
  assert.equal(chestGold(10, 50), 8);
  assert.deepEqual([4, 5].map(chestLoot), [2, 3]);
  assert.deepEqual([4, 5].map(chestParts), [0, 2]);
  assert.deepEqual([10, 20, 30, 40, 60, 80, 100].map(chestRecipeTier), [0, 2, 0, 3, 3, 3, 3]);
  // every chest up to her level cap together is a modest part of a year's gold; the 40 above it add as much again
  const sum = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => chestGold(a + i)).reduce((x, y) => x + y, 0);
  assert.ok(sum(1, 60) >= 900 && sum(1, 60) <= 1500, `${sum(1, 60)} gold`);
  assert.ok(sum(61, 100) <= 2200, `${sum(61, 100)} gold`);
});

test('Guardians from floor 30 up hold the trophy the Epic step of improving armour needs', () => {
  assert.equal(TROPHY, 'trophy');
  assert.deepEqual([25, 29, 30, 31, 60, 65, 100].map(chestTrophies), [0, 0, 1, 0, 1, 2, 2]);
  assert.deepEqual([25, 30, 31, 100].map(replayTrophyPct), [0, 10, 0, 10]);
  assert.equal(IMPROVE_MAX, 3);
  assert.equal(IMPROVE[3].extra[TROPHY], 1);
  // the climb to her level cap pays enough trophies for a full Epic armour set, and one to spare
  let n = 0;
  for (let f = 1; f <= LEVEL_FLOORS; f++) n += chestTrophies(f);
  assert.ok(n >= ARMOUR_SLOTS_HP.length);
});

test('a cleared floor pays little: half a hunt in gold and class XP, and nothing once the day is spent', () => {
  assert.equal(replayGold(1), 2);
  assert.equal(replayGold(60), 9);
  assert.ok(replayGold(100) <= 3 * replayGold(60));
  assert.equal(replayGold(60, 1, 0), 0);
  const hunt = classXpWin(10, 10);
  assert.equal(towerXp(hunt, true, TOWER_DEFAULTS.towerXpPct), hunt / 2);
  assert.equal(towerXp(hunt, true, 100), hunt);
  assert.equal(towerXp(hunt, false, 100), 0);
  assert.deepEqual([19, 20, 40].map(replayRecipeTier), [0, 2, 3]);
});

test('gear counts in a class battle: weapon rarity scales hits, armour adds health, plain gear adds nothing', () => {
  assert.equal(weaponMul(0), 1);
  assert.equal(weaponMul(undefined), 1);
  assert.equal(weaponMul(3), 1 + GEAR_DMG[3]);
  assert.equal(weaponMul(9), 1 + GEAR_DMG[4]);
  for (let r = 1; r < GEAR_DMG.length; r++) {
    assert.ok(GEAR_DMG[r] > GEAR_DMG[r - 1]);
    assert.ok(GEAR_HP[r] > GEAR_HP[r - 1]);
  }
  const full = r => Object.fromEntries(ARMOUR_SLOTS_HP.map(s => [s, { r, ilvl: 30 }]));
  assert.equal(armourMul({}, 30), 1);
  assert.equal(armourMul(full(0), 30), 1);
  assert.equal(armourMul(full(3), 30), 1.45);
  assert.equal(armourMul(full(4), 30), 1.6);
  // a trinket, pack or tool is not armour
  assert.equal(armourMul({ trinket: { r: 4, ilvl: 30 }, pack: { r: 4, ilvl: 30 } }, 30), 1);
  // an old piece protects less, down to a quarter
  assert.equal(gearFit(25, 30), 1);
  assert.equal(gearFit(12, 30), 0.5);
  assert.equal(gearFit(1, 30), 0.25);
  assert.ok(armourMul({ chest: { r: 3, ilvl: 6 } }, 30) < armourMul({ chest: { r: 2, ilvl: 25 } }, 30));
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
// A simulated player. play: [share of right answers, share of those that are fast]. gear: one rarity for the
// weapon and every armour piece, at her own level. She has the stats and weapon tier of her level, picks the
// strong element when she has it and spends Focus on the harder abilities. No pet, meal or Mend, so a real
// player has a little more in hand than this.
const MODERATE = [0.7, 0.25],
  PERFECT = [0.95, 0.6];
const [NORMAL, UNCOMMON, , EPIC, LEGENDARY] = [0, 1, 2, 3, 4];
function climb({ cls, floor, lv = floorLv(floor), gear = NORMAL, play = MODERATE, n = 300 }) {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const roll = () => (rnd() < play[0] ? (rnd() < play[1] ? CRIT : SOLID) : GLANCE);
  const wt = lv >= 20 ? 3 : lv >= 10 ? 2 : 1,
    real = 1 + Math.round(lv / 2),
    stat = real + (gear > 0 ? Math.max(1, Math.floor(real / 2)) : 0);
  const worn = Object.fromEntries(ARMOUR_SLOTS_HP.map(s => [s, { r: gear, ilvl: lv }]));
  let wins = 0,
    turns = 0;
  for (let k = 0; k < n; k++) {
    let hp = Math.round(heroMax(60 + 3 * lv + 2 * stat, cls) * armourMul(worn, lv)),
      pips = 0,
      t = 0;
    const foes = floorFoes(floor).map(f => ({ ...f }));
    const pow = Math.round(power(lv, wt, stat) * weaponMul(gear));
    while (hp > 0 && foes.some(f => f.hp > 0) && t < 80) {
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

test('her own level’s floor falls to moderate gear and moderate play, on every floor up to 60', () => {
  for (const cls of CLASS_ORDER)
    for (let n = 1; n <= LEVEL_FLOORS; n++) {
      const r = climb({ cls, floor: n, gear: UNCOMMON });
      assert.ok(r.win >= 0.65, `${cls} floor ${n}: wins ${r.win}`);
      assert.ok(r.turns >= 2.5 && r.turns <= 8, `${cls} floor ${n}: ${r.turns.toFixed(1)} turns`);
    }
});

test('a brand new hero in plain gear clears the first floors', () => {
  for (const cls of CLASS_ORDER)
    for (const n of [1, 2, 3]) assert.ok(climb({ cls, floor: n }).win >= 0.8, `${cls} ${n}`);
});

test('a level 60 hero in Epic gear clears floor 60 easily, and plain gear stops soon after', () => {
  for (const cls of CLASS_ORDER) {
    assert.ok(climb({ cls, floor: 60, gear: EPIC }).win >= 0.93, cls);
    assert.ok(climb({ cls, floor: 59, gear: EPIC }).win >= 0.93, cls);
    assert.ok(climb({ cls, floor: 70 }).win <= 0.25, cls);
    assert.ok(climb({ cls, floor: 75 }).win <= 0.05, cls);
  }
});

test('floors 90 to 100 take the best gear and near perfect play', () => {
  for (const cls of CLASS_ORDER)
    for (let n = 90; n <= TOWER_TOP; n++) {
      // the best gear with near perfect play can win every one of them
      assert.ok(climb({ cls, floor: n, gear: LEGENDARY, play: PERFECT }).win >= 0.2, `${cls} ${n} best`);
      // the best gear with moderate play, or Epic gear with moderate play, mostly can't
      assert.ok(climb({ cls, floor: n, gear: LEGENDARY }).win <= 0.4, `${cls} ${n} legendary, moderate play`);
      assert.ok(climb({ cls, floor: n, gear: EPIC }).win <= 0.3, `${cls} ${n} epic, moderate play`);
    }
  // and the very top is out of Epic gear's reach for two of the three classes even with near perfect play
  assert.ok(climb({ cls: 'ranger', floor: 99, gear: EPIC, play: PERFECT }).win <= 0.1);
});

test('a class far under a floor’s level almost never clears it: the climb asks her to grow', () => {
  for (const cls of CLASS_ORDER)
    for (const n of [34, 44, 54, 60]) {
      const r = climb({ cls, floor: n, lv: floorLv(n) - 8, gear: UNCOMMON });
      assert.ok(r.win <= 0.15, `${cls} floor ${n}: wins ${r.win}`);
    }
});

test('every floor has a battle backdrop, and the tower art is on disk', async () => {
  const { existsSync } = await import('node:fs');
  const { towerBackdrop } = await import('../tower-rules.js');
  const at = f => existsSync(new URL(`../${f}`, import.meta.url));
  assert.equal(towerBackdrop(1), 'tower_1');
  assert.equal(towerBackdrop(30), 'tower_1');
  assert.equal(towerBackdrop(31), 'tower_2');
  assert.equal(towerBackdrop(60), 'tower_2');
  assert.equal(towerBackdrop(61), 'tower_3');
  assert.equal(towerBackdrop(100), 'tower_3');
  for (let n = 1; n <= 100; n++) assert.ok(at(`art/battle/${towerBackdrop(n)}.png`), `floor ${n}`);
  for (const f of ['cloudclimb', 'tower_chest', 'tower_chest_guard', 'tower_guard', 'tower_stairs', 'trophy'])
    assert.ok(at(`art/icons/${f}.png`), f);
  assert.ok(at('art/kid/tower.png'));
  const { towerSecArt } = await import('../tower-rules.js');
  assert.equal(towerSecArt(1), 'art/tower/z0_b.png');
  assert.equal(towerSecArt(5), 'art/tower/z0_guard.png');
  assert.equal(towerSecArt(10), 'art/tower/z0_ten.png');
  assert.equal(towerSecArt(11), 'art/tower/z1_c.png');
  assert.equal(towerSecArt(100), 'art/tower/z9_ten.png');
  for (let n = 1; n <= 100; n++) assert.ok(at(towerSecArt(n)), `floor ${n} section`);
  for (const f of ['roof', 'base', 'plate_guard', 'banner_ten', 'stud', 'stud_lit', 'stud_guard', 'stud_guard_lit'])
    assert.ok(at(`art/tower/${f}.png`), f);
  for (let i = 1; i <= 4; i++) assert.ok(at(`art/tower/sky_${i}.png`), `sky ${i}`);
});
