// Monster ranks, the regions' Elites and Legendary gear (docs/plans/64-ranks-legendary.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ARMOUR_SLOTS_HP,
  CLASS_ORDER,
  CRIT,
  ELEMENT_ORDER,
  GLANCE,
  MONSTER_ELEMENT,
  MONSTER_PART,
  SOLID,
  armourMul,
  canUse,
  damage,
  heroMax,
  landed,
  matchUp,
  monsterHit,
  pipsAfter,
  power,
  strongAgainst,
  tierOf,
  weaponMul,
  windsUp,
} from '../class-rules.js';
import { rankAtk } from '../rune-rules.js';
import {
  ELITES,
  ELITE_HP,
  GUARD,
  eliteBack,
  eliteFoe,
  eliteLoot,
  elitePlace,
  eliteReq,
  guardMul,
  rankSet,
  rankWindsUp,
} from '../rank-rules.js';
import {
  ARMS_UP,
  FEATS,
  featChoices,
  featCounts,
  featNum,
  featOf,
  featProgress,
  featUse,
  featWords,
  featsUsed,
} from '../feats-rules.js';
import { IMPROVE_MAX, LEGENDARY, SET_REGIONS, improveCheck, improveCost, setItems, upgradeFor } from '../sets-rules.js';
import { piece } from '../gear-rules.js';
import { mergeState, resetState } from '../rules.js';
import { TROPHY } from '../tower-rules.js';
import { loadSite } from './load.js';

const site = loadSite();
const MONSTERS = site.g('MONSTERS'),
  REGIONS = site.g('REGIONS'),
  PLACES = site.g('PLACES'),
  PLACE = site.g('PLACE'),
  MATS = site.g('MATS');
const ITEMS = { ...site.g('ITEMS'), ...setItems() };
const lvOf = r => REGIONS.find(x => x.id === r).lv;

// ---------- ranks ----------
test('a ranked monster winds up every second turn; only an Elite is on guard', () => {
  for (let t = 0; t < 10; t++) assert.equal(rankWindsUp('', t), windsUp(t));
  for (const r of ['tough', 'elite'])
    assert.deepEqual(
      [0, 1, 2, 3, 4].map(t => rankWindsUp(r, t)),
      [false, false, true, false, true],
    );
  assert.equal(guardMul('elite', 'fire', 'fire'), GUARD);
  assert.equal(guardMul('elite', 'fire', 'leaf'), 1);
  assert.equal(guardMul('elite', 'fire', undefined), 1);
  assert.equal(guardMul('tough', 'fire', 'fire'), 1);
  assert.equal(guardMul('', 'fire', 'fire'), 1);
});

test('one Elite a region, at a place outside a town she can reach in that region, each a different monster', () => {
  assert.deepEqual(Object.keys(ELITES).sort(), Array.from(REGIONS, r => r.id).sort());
  for (const [r, E] of Object.entries(ELITES)) {
    assert.equal(MONSTERS[E.m].r, r, E.n);
    assert.equal(PLACE[E.at]?.r, r, `${E.n} stands at ${E.at}`);
    assert.notEqual(PLACE[E.at].k, 'town');
    assert.equal(PLACE[E.at].req, undefined, `${E.n}: one door at a time, the place asks for nothing itself`);
    assert.equal(elitePlace(r, PLACES), E.at);
    // its place gone from the map: another in the region
    const other = elitePlace(
      r,
      PLACES.filter(p => p.id !== E.at),
    );
    assert.ok(!other || (other !== E.at && PLACE[other].r === r && PLACE[other].k !== 'town'), r);
    // the item level it asks for can be had: a bit under the region's own set
    const need = eliteReq(r)?.ilvl || 0;
    assert.ok(need < SET_REGIONS.find(s => s.id === r).ilvl, r);
    assert.ok(E.n !== MONSTERS[E.m].n);
  }
  assert.equal(elitePlace('vale', []), '');
  assert.equal(eliteReq('vale'), null);
  assert.equal(new Set(Object.values(ELITES).map(e => e.n)).size, 7);
});

test('raid bosses and Elites are made from different monsters', () => {
  const doc = readFileSync(new URL('../docs/ART-REQUESTS-COMBAT.md', import.meta.url), 'utf8');
  for (const r of Object.keys(ELITES)) {
    const row = doc.split('\n').find(l => l.includes(`art/mon/raid_${r}.png`));
    assert.ok(row && !row.includes(`\`${ELITES[r].m}.png\``), r);
  }
});

test('a beaten Elite is back after its days, and a wrong clock never locks it for good', () => {
  assert.equal(eliteBack('vale', undefined, '2026-12-21', 7), 0);
  assert.equal(eliteBack('vale', {}, '2026-12-21', 7), 0);
  const b = { vale: '2026-12-28' };
  assert.equal(eliteBack('vale', b, '2026-12-28', 7), 7);
  assert.equal(eliteBack('vale', b, '2027-01-03', 7), 1);
  assert.equal(eliteBack('vale', b, '2027-01-04', 7), 0);
  assert.equal(eliteBack('vale', b, '2028-01-04', 7), 0);
  assert.equal(eliteBack('vale', { vale: '2030-01-01' }, '2026-12-28', 7), 7);
  assert.equal(eliteBack('vale', { vale: 'junk' }, '2026-12-28', 7), 0);
  assert.equal(rankSet({}, 'eliteDays'), 7);
  assert.equal(rankSet({ eliteDays: '3' }, 'eliteDays'), 3);
  assert.equal(rankSet({ eliteTrophies: 0 }, 'eliteTrophies'), 0);
  assert.equal(rankSet({ eliteTrophies: 'x' }, 'eliteTrophies'), 1);
});

test('its trophy is the one the Epic step needs, and its loot has names', () => {
  const got = eliteLoot(MONSTER_PART.wolf, TROPHY, 1);
  assert.deepEqual(got, { p_wolf: 2, trophy: 1 });
  for (const k in got) assert.ok(MATS[k], k);
  assert.deepEqual(eliteLoot('p_wolf', TROPHY, 0), { p_wolf: 2 });
  assert.equal(improveCost({ r: 2 }, ITEMS.set_vale_cloth_head).mats[TROPHY], 1);
  assert.equal(eliteFoe('vale', {}, 'mill'), null);
});

test('the day an Elite fell is kept by a load, and goes with the map in a reset', () => {
  const world = { PLACE, PLACES, roadLen: () => 1, GOLD_XP: 5 };
  const s = mergeState({ gold: 1, map: { at: 'mill', apv: 1, elite: { vale: '2026-12-28' } } }, world);
  assert.deepEqual(s.map.elite, { vale: '2026-12-28' });
  assert.equal(resetState(s, ['map']).map.elite, undefined);
});

// A fight in the mini-games against one monster of `rank`. gear: one rarity all round at her own level. She answers
// 7 in 10 right and a quarter of those fast, picks the strong element, and against an Elite takes turns with
// another when her strong one is on guard and nothing is gained by repeating it.
function fight({ cls, lv, foe, rank = '', gear = 0, n = 400 }) {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const roll = () => (rnd() < 0.7 ? (rnd() < 0.25 ? CRIT : SOLID) : GLANCE);
  const wt = lv >= 20 ? 3 : lv >= 10 ? 2 : 1,
    real = 1 + Math.round(lv / 2),
    stat = real + (gear > 0 ? Math.max(1, Math.floor(real / 2)) : 0),
    worn = Object.fromEntries(ARMOUR_SLOTS_HP.map(s => [s, { r: gear, ilvl: lv }]));
  const max = Math.round(heroMax(60 + 3 * lv + 2 * stat, cls) * armourMul(worn, lv)),
    pow = Math.round(power(lv, wt, stat) * weaponMul(gear)),
    mel = MONSTER_ELEMENT[foe.m],
    has = ELEMENT_ORDER.filter(e => tierOf(e, lv) > 0);
  let wins = 0,
    turns = 0,
    left = 0;
  for (let k = 0; k < n; k++) {
    let hp = max,
      mon = foe.hp,
      pips = 0,
      t = 0,
      last = '';
    while (hp > 0 && mon > 0 && t < 60) {
      t++;
      const worth = e =>
        damage({ pow: 100, cls, att: e, monEl: mel }) * guardMul(rank, e, last) * (e === strongAgainst(mel) ? 1.01 : 1);
      const att = has.reduce((a, b) => (worth(b) > worth(a) ? b : a));
      const tier = tierOf(att, lv) >= 2 && canUse(pips, 2) ? 2 : 1,
        g = roll();
      pips = pipsAfter(pips, tier, g);
      const d = Math.round(
        damage({ pow, tier, g, cls, att, monEl: mel, lv, monLv: foe.lv }) * guardMul(rank, att, last),
      );
      mon -= landed(d, mon, g, true);
      last = att;
      if (mon <= 0) break;
      const big = rankWindsUp(rank, t);
      hp -= monsterHit(rankAtk(foe.atk, rank), cls, big, big ? roll() : GLANCE);
    }
    turns += t;
    if (hp > 0) {
      wins++;
      left += hp / max;
    }
  }
  return { win: wins / n, turns: turns / n, left: wins ? left / wins : 0 };
}

test('a Tough monster is harder than a plain one and still usually beaten in plain gear', () => {
  for (const M of Object.values(MONSTERS))
    for (const cls of CLASS_ORDER) {
      const lv = lvOf(M.r),
        foe = { m: M.id, hp: M.hp, atk: M.atk, lv };
      const base = fight({ cls, lv, foe }),
        tough = fight({ cls, lv, foe, rank: 'tough' });
      assert.ok(tough.left < base.left, `${cls} v ${M.id}`);
      assert.ok(tough.win >= 0.75, `${cls} v tough ${M.id}: wins ${tough.win}`);
    }
});

test('an Elite is a real fight at its level in Uncommon gear, and safe in Epic gear', () => {
  for (const [r, E] of Object.entries(ELITES))
    for (const cls of CLASS_ORDER) {
      const lv = lvOf(r),
        foe = { ...eliteFoe(r, MONSTERS, E.at), atk: MONSTERS[E.m].atk, lv };
      assert.equal(foe.hp, Math.round(MONSTERS[E.m].hp * ELITE_HP));
      const mid = fight({ cls, lv, foe, rank: 'elite', gear: 1 }),
        epic = fight({ cls, lv, foe, rank: 'elite', gear: 3 });
      assert.ok(mid.win >= 0.75, `${cls} v ${E.n}: wins ${mid.win}`);
      assert.ok(epic.win >= 0.95, `${cls} v ${E.n} in Epic: wins ${epic.win}`);
      assert.ok(mid.turns >= 3.5 && mid.turns <= 8, `${cls} v ${E.n}: ${mid.turns.toFixed(1)} turns`);
      const low = fight({ cls, lv: Math.max(1, lv - 8), foe, rank: 'elite' });
      if (lv > 9) assert.ok(low.win <= 0.3, `${cls} v ${E.n} eight levels under: wins ${low.win}`);
    }
  // no Elite's element is one a class is stuck repeating: two elements are open from level 1
  for (const E of Object.values(ELITES)) assert.ok(ELEMENT_ORDER.some(e => matchUp(e, MONSTER_ELEMENT[E.m]) === 0));
});

// ---------- the feat ----------
test('a feat: the hero’s own from Admin, or the starting one for a kid or a grown-up', () => {
  assert.deepEqual(featOf({ kid: true }), { k: 'days', n: 100 });
  assert.deepEqual(featOf({}), { k: 'days', n: 150 });
  assert.deepEqual(featOf(undefined), { k: 'days', n: 150 });
  assert.deepEqual(featOf({ feat: { k: 'books', n: 12 } }), { k: 'books', n: 12 });
  assert.deepEqual(featOf({ feat: { k: 'books', n: 0 } }), { k: 'books', n: 25 });
  assert.deepEqual(featOf({ kid: true, feat: { k: 'gone', n: 3 } }), { k: 'days', n: 100 });
  assert.equal(featNum('paths', 99), 3);
  assert.equal(featWords({ k: 'paths', n: 1 }), '1 finished class path');
  assert.equal(featWords({ k: 'steps', n: 1500000 }), '1,500,000 steps');
  for (const F of Object.values(FEATS)) assert.ok(F.def > 0 && F.def <= F.max);
});

test('a feat counts real life only: life.js’s tally, finished books and class paths', () => {
  const s = {
    days: { '2026-12-01': 9 }, // counts games too, so it is not used
    life: { days: { '2026-11': 14, '2026-12': 3 }, q: { lore: 5, cook: 2 }, steps: { '2026-12': 8000 } },
    books: [{ t: 'a', done: true }, { t: 'b' }, null],
  };
  assert.deepEqual(featCounts(s, 2), { days: 17, quests: 7, books: 1, steps: 8000, paths: 2 });
  assert.deepEqual(featCounts({}), { days: 0, quests: 0, books: 0, steps: 0, paths: 0 });
});

test('a reached feat opens one told set and Epic weapons; the next counts from there', () => {
  const counts = { days: 104, quests: 300, books: 4, steps: 9, paths: 0 },
    feat = { k: 'days', n: 100 };
  const p = featProgress(feat, counts, []);
  assert.deepEqual(p, { k: 'days', n: 100, have: 100, done: true });
  const ctx = { progress: p, counts, told: ['vale', 'wood'], day: '2027-06-01' };
  assert.equal(featUse({ known: [] }, 'peaks', ctx), null, 'its story is not told');
  assert.equal(featUse({ known: [] }, 'vale', { ...ctx, progress: { ...p, done: false } }), null);
  const before = { known: ['x'], other: 1 };
  const c = featUse(before, 'vale', ctx);
  assert.deepEqual(before, { known: ['x'], other: 1 });
  assert.deepEqual(c.known, ['x', 'up-vale-4', ARMS_UP]);
  assert.equal(c.other, 1);
  assert.equal(c.feats[0].set, 'vale');
  // straight after, the same feat starts from nothing, and another kind counts from that day too
  const used = featsUsed({ craft: c });
  assert.deepEqual(featProgress(feat, counts, used), { ...feat, have: 0, done: false });
  assert.equal(featProgress({ k: 'books', n: 25 }, { ...counts, books: 9 }, used).have, 5);
  assert.deepEqual(
    featChoices(['vale', 'wood'], c.known).map(s => s.id),
    ['wood'],
  );
  const again = featUse(c, 'wood', ctx);
  assert.equal(again.known.filter(k => k === ARMS_UP).length, 1);
  assert.equal(again.feats.length, 2);
  assert.equal(featUse(c, 'vale', ctx), null, 'already open');
});

// ---------- the Legendary step ----------
test('Legendary needs the switch, the feat’s step, skill 70 and materials, and no trophy', () => {
  const epic = piece({ uid: 'a#1', id: 'set_peaks_metal_chest', r: 3, ilvl: 25 }, ITEMS),
    item = ITEMS[epic.id];
  assert.equal(improveCost(epic, item), null);
  const c = improveCost(epic, item, LEGENDARY);
  assert.equal(c.to, 4);
  assert.equal(c.up, 'up-peaks-4');
  assert.equal(c.mats[TROPHY], undefined);
  const ctx = { known: [], mats: { ...c.mats }, gold: c.gold, skill: c.skill, tierHere: 3 };
  assert.deepEqual(improveCheck(c, ctx), [{ k: 'recipe' }]);
  assert.deepEqual(improveCheck(c, { ...ctx, known: ['up-peaks-4'] }), []);
  assert.equal(improveCost({ ...epic, r: 4 }, item, LEGENDARY), null);
  // it fits in the biggest pack
  assert.ok(Object.values(c.mats).reduce((a, b) => a + b, 0) <= ITEMS.explorerpack.pack);
});

test('Epic weapons of the top tier can be made Legendary, others can not', () => {
  for (const [id, ws] of [
    ['greatsword', 'forge'],
    ['starbow', 'sawmill'],
    ['runestaff', 'sawmill'],
  ]) {
    const c = improveCost({ r: 3 }, ITEMS[id], LEGENDARY);
    assert.equal(c.ws, ws);
    assert.equal(c.up, ARMS_UP);
    assert.equal(improveCost({ r: 3 }, ITEMS[id]), null);
    assert.equal(improveCost({ r: 2 }, ITEMS[id], LEGENDARY), null);
    for (const k in c.mats) assert.ok(MATS[k], k);
  }
  assert.equal(improveCost({ r: 3 }, ITEMS.longsword, LEGENDARY), null);
  assert.equal(improveCost({ r: 3 }, ITEMS.amulet, LEGENDARY), null);
});

test('no boss step teaches Legendary', () => {
  const known = SET_REGIONS.flatMap(s => [`up-${s.id}-2`, `up-${s.id}-3`]);
  for (const R of REGIONS) assert.equal(upgradeFor(R.bonus, REGIONS, [R.id], known), null);
  assert.equal(IMPROVE_MAX, 3);
});

test('the feat never touches a real-life quest, and every picture is there', () => {
  for (const f of ['core.js', 'board.js', 'rules.js'])
    assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /feats(-rules)?\.js/);
  for (const f of ['icons/rank_tough', 'icons/rank_elite', 'icons/laurel', 'icons/frame_legendary'])
    assert.ok(existsSync(new URL(`../art/${f}.png`, import.meta.url)), f);
});
