// The plant shelf (docs/plans/39-plant-nursery.md, N1): sizes, watering, dry days, sickness, shrinking, making
// up missed days, planting, and how the shelf sits in the home. N2: plant food, tonic, picking, wild seeds,
// what the workshops make, and the pictures.
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  MAKES,
  PLANTS,
  PLANT_DEFAULTS,
  POTS,
  SHELF,
  STARTERS,
  introDue,
  startWith,
  canPick,
  cure,
  daysToPick,
  feed,
  feedWhy,
  make,
  makeWhy,
  marketSeeds,
  pick,
  seedFrom,
  seedRoll,
  anyToWater,
  bookOf,
  catchUp,
  clearSlot,
  daysToNext,
  doCatchUp,
  dryDay,
  gift,
  health,
  nextDay,
  plOf,
  plant,
  plantWhy,
  playedDays,
  seedShop,
  settle,
  slotsOf,
  stageOf,
  stageStart,
  tidyPlants,
  waterAll,
} from '../plants-rules.js';
import {
  HOME_DEFAULTS,
  PIECES,
  addPiece,
  buyPieceWhy,
  buyStep,
  homeOf,
  maxOwn,
  place,
  shopPieces,
  takeAway,
  tidy,
} from '../home-rules.js';
import { STAR_DEFAULTS } from '../rules.js';
import { FEATURE_GROUPS } from '../feature-groups.js';

const D = n => `2026-12-${String(n).padStart(2, '0')}`;
// a home with the cottage and a plant shelf by the left wall, a pot and a seed in hand
function home(kind = 'daisy') {
  const h = HOME_DEFAULTS();
  buyStep(h);
  addPiece(h, SHELF);
  assert.ok(place(h, 'm.f2', SHELF));
  const pl = plOf(h);
  pl.pots.clay = 3;
  pl.seeds[kind] = 3;
  return { h, pl };
}
const grow = (pl, from, n) => {
  for (let i = 0; i < n; i++) waterAll(pl, D(from + i));
};

test('kinds: 23, seven common and nine uncommon for sale, days by rarity', () => {
  assert.equal(Object.keys(PLANTS).length, 23);
  const common = seedShop().filter(k => PLANTS[k].r === 1);
  assert.deepEqual(common.sort(), ['aloe', 'daisy', 'fern', 'mint', 'philodendron', 'snake', 'succulent']);
  for (const k of common) assert.deepEqual([PLANTS[k].days, PLANTS[k].gold], [7, 25]);
  const unc = seedShop().filter(k => PLANTS[k].r === 2);
  assert.equal(unc.length, 9);
  for (const k of unc) assert.deepEqual([PLANTS[k].days, PLANTS[k].gold, !!PLANTS[k].wild], [21, 100, true]);
  assert.equal(seedShop().length, 16);
  assert.deepEqual(marketSeeds().sort(), ['fiddle', 'monstera', 'paradise']);
  for (const k of marketSeeds()) assert.equal(PLANTS[k].mkt, 300);
  // every kind can be come by somehow, but for the one that waits for the garden planter
  for (const [k, x] of Object.entries(PLANTS)) assert.ok(x.later || x.gold || x.mkt || x.wild, k);
  assert.deepEqual(
    Object.keys(PLANTS).filter(k => PLANTS[k].later),
    ['heartwood'],
  );
  assert.equal(PLANTS.sunflower.days, 21);
  assert.equal(PLANTS.monstera.days, 42);
  assert.equal(PLANTS.starlily.days, 90);
  for (const k of [
    'succulent',
    'snake',
    'aloe',
    'monstera',
    'pearls',
    'scindapsus',
    'prayer',
    'paradise',
    'rubber',
    'fiddle',
    'philodendron',
    'peacelily',
    'sunflower',
  ])
    assert.ok(PLANTS[k], k);
});

test('the shelf is a home piece: sold with the switch, one for each indoor room, three pots', () => {
  const { h } = home();
  assert.ok(PIECES[SHELF].gold > 0);
  assert.ok(!shopPieces(h, {}).includes(SHELF));
  assert.ok(shopPieces(h, { nursery: true }).includes(SHELF));
  assert.deepEqual(slotsOf(h.put), ['m.f2.p1', 'm.f2.p2', 'm.f2.p3']);
  assert.equal(maxOwn(h, SHELF), 1);
  assert.equal(buyPieceWhy(h, SHELF, 999, 40), 'max');
  buyStep(h); // the kitchen
  assert.equal(maxOwn(h, SHELF), 2);
  assert.equal(buyPieceWhy(h, SHELF, 999, 40), '');
  addPiece(h, SHELF);
  assert.equal(place(h, 'm.f3', SHELF), false, 'not a second one in the same room');
  assert.ok(place(h, 'k.f2', SHELF));
  assert.equal(slotsOf(h.put).length, 6);
  buyStep(h);
  buyStep(h); // the garden is not an indoor room
  assert.equal(maxOwn(h, SHELF), 3);
});

test('planting needs a slot, a seed and a pot; clearing gives the pot back', () => {
  const { h, pl } = home();
  assert.equal(plantWhy(pl, h.put, 'm.f9.p1', 'daisy', 'clay'), 'slot');
  assert.equal(plantWhy(pl, h.put, 'm.f2.p1', 'fern', 'clay'), 'seed');
  assert.equal(plantWhy(pl, h.put, 'm.f2.p1', 'daisy', 'painted'), 'pot');
  assert.ok(plant(pl, h.put, 'm.f2.p1', 'daisy', 'clay', D(1)));
  assert.equal(pl.seeds.daisy, 2);
  assert.equal(pl.pots.clay, 2);
  assert.equal(plantWhy(pl, h.put, 'm.f2.p1', 'daisy', 'clay'), 'full');
  assert.equal(stageOf(pl.at['m.f2.p1']), 1);
  assert.ok(clearSlot(pl, 'm.f2.p1'));
  assert.equal(pl.pots.clay, 3);
  assert.equal(pl.seeds.daisy, 2, 'the seed is used up');
});

test('a shelf with plants on it stays; tidy takes the plants with a shelf that lost its spot', () => {
  const { h, pl } = home();
  plant(pl, h.put, 'm.f2.p1', 'daisy', 'clay', D(1));
  assert.deepEqual(takeAway(h, 'm.f2'), []);
  assert.equal(h.put['m.f2'], SHELF);
  addPiece(h, 'chest_plain');
  assert.equal(place(h, 'm.f2', 'chest_plain'), false);
  clearSlot(pl, 'm.f2.p1');
  assert.deepEqual(takeAway(h, 'm.f2'), ['m.f2']);
  // cleared in the Test lab: the piece is gone from her things while placed with a plant on it
  place(h, 'm.f2', SHELF);
  plant(pl, h.put, 'm.f2.p2', 'daisy', 'clay', D(1));
  h.own[SHELF] = 0;
  assert.ok(tidy(h) > 0);
  assert.equal(tidy(h), 0, 'tidy settles');
  assert.equal(tidyPlants(pl, h.put), 0);
  assert.deepEqual(pl.at, {});
});

test('a watered day is a day grown: a common plant changes size on days 3, 5 and 7', () => {
  const { h, pl } = home();
  plant(pl, h.put, 'm.f2.p1', 'daisy', 'clay', D(1));
  const p = pl.at['m.f2.p1'];
  assert.equal(stageStart('daisy', 2), 3);
  assert.equal(stageStart('daisy', 3), 5);
  assert.equal(stageStart('daisy', 4), 7);
  assert.ok(anyToWater(pl, D(1)));
  let r = waterAll(pl, D(1));
  assert.equal(r.n, 1);
  assert.equal(p.g, 1);
  assert.equal(waterAll(pl, D(1)).n, 0, 'once a day');
  assert.equal(daysToNext(p), 2);
  waterAll(pl, D(2));
  r = waterAll(pl, D(3));
  assert.deepEqual(r.grew, ['m.f2.p1']);
  assert.equal(stageOf(p), 2);
  grow(pl, 4, 3);
  assert.equal(stageOf(p), 3);
  r = waterAll(pl, D(7));
  assert.deepEqual(r.best, ['m.f2.p1']);
  assert.equal(stageOf(p), 4);
  assert.equal(daysToNext(p), 0);
  assert.deepEqual(pl.book.daisy, { d: D(7), n: 1 });
  waterAll(pl, D(8));
  assert.equal(p.g, 7, 'no bigger than its best');
  assert.equal(pl.book.daisy.n, 1);
  assert.equal(bookOf(pl).find(b => b.k === 'daisy').got, true);
  assert.equal(bookOf(pl).filter(b => b.got).length, 1);
});

test('dry days: nothing at 1, thirsty at 2, sick at 4, a size smaller at 10 and 17, never below a sprout', () => {
  const p = { k: 'daisy', p: 'clay', g: 7, w: D(1), b: D(1), d: 0 };
  assert.equal(dryDay(p), '');
  assert.equal(health(p), 'ok');
  dryDay(p);
  assert.equal(health(p), 'thirsty');
  dryDay(p);
  assert.equal(dryDay(p), 'sick');
  assert.equal(health(p), 'sick');
  for (let i = 5; i < 10; i++) assert.equal(dryDay(p), '');
  assert.equal(stageOf(p), 4);
  assert.equal(dryDay(p), 'shrunk'); // day 10
  assert.equal(stageOf(p), 3);
  assert.equal(p.g, stageStart('daisy', 3));
  for (let i = 11; i < 17; i++) dryDay(p);
  assert.equal(stageOf(p), 3);
  assert.equal(dryDay(p), 'shrunk'); // day 17
  assert.equal(stageOf(p), 2);
  for (let i = 0; i < 40; i++) dryDay(p);
  assert.equal(stageOf(p), 1);
  assert.equal(p.g, 0);
  assert.equal(p.k, 'daisy', 'never lost');
});

test('a sick plant mends after five watered days in a row, and does not grow meanwhile', () => {
  const { h, pl } = home();
  plant(pl, h.put, 'm.f2.p1', 'daisy', 'clay', D(1));
  const p = pl.at['m.f2.p1'];
  grow(pl, 1, 3);
  for (let i = 0; i < 4; i++) dryDay(p);
  assert.equal(p.s, 1);
  grow(pl, 10, 2);
  assert.equal(p.g, 3);
  assert.equal(p.s, 1);
  dryDay(p); // a dry day breaks the run
  assert.equal(p.m, 0);
  grow(pl, 13, 4);
  assert.equal(p.s, 1);
  const r = waterAll(pl, D(17));
  assert.deepEqual(r.mended, ['m.f2.p1']);
  assert.equal(health(p), 'ok');
  waterAll(pl, D(18));
  assert.equal(p.g, 4);
});

test('settle: only days somebody played count as dry, and never today or the day it was planted', () => {
  const { h, pl } = home();
  pl.day = D(1);
  plant(pl, h.put, 'm.f2.p1', 'daisy', 'clay', D(1));
  const p = pl.at['m.f2.p1'];
  waterAll(pl, D(1));
  // nobody played on the 2nd to the 8th: a week away costs nothing
  settle(pl, D(9), new Set([D(1)]));
  assert.equal(p.d, 0);
  assert.equal(pl.day, D(9));
  // the family played on the 9th and 10th and she didn't water
  settle(pl, D(11), new Set([D(9), D(10), D(11)]));
  assert.equal(p.d, 2);
  assert.equal(health(p), 'thirsty');
  settle(pl, D(11), new Set([D(9), D(10), D(11)]));
  assert.equal(p.d, 2, 'counted once');
  // watered on a played day: that day is not dry
  waterAll(pl, D(11));
  const r = settle(pl, D(13), new Set([D(11), D(12)]));
  assert.equal(p.d, 1);
  assert.deepEqual(r, { sick: [], shrunk: [] });
  // planted today, family played today: not dry tomorrow morning for the day it was planted
  plant(pl, h.put, 'm.f2.p2', 'daisy', 'clay', D(13));
  settle(pl, D(14), new Set([D(13)]));
  assert.equal(pl.at['m.f2.p2'].d, 0);
  // a long neglect on played days: sick is reported
  const all = new Set(Array.from({ length: 20 }, (_, i) => D(i + 1)));
  const r2 = settle(pl, D(18), all);
  assert.ok(r2.sick.includes('m.f2.p1'));
  // the played days of the whole family
  assert.deepEqual([...playedDays([{ days: { a: 1 } }, undefined, { days: { b: 2, a: 1 } }])].sort(), ['a', 'b']);
  assert.equal(nextDay('2026-12-31'), '2027-01-01');
  assert.equal(nextDay('2028-02-28'), '2028-02-29');
});

test('making up missed days: 1 to 3 dry days, not the sick ones; costs AP or gold a plant a day', () => {
  const { h, pl } = home();
  for (const s of ['m.f2.p1', 'm.f2.p2', 'm.f2.p3']) plant(pl, h.put, s, 'daisy', 'clay', D(1));
  const [a, b, c] = Object.values(pl.at);
  assert.equal(catchUp(pl).days, 0);
  dryDay(a);
  dryDay(b);
  dryDay(b);
  for (let i = 0; i < 4; i++) dryDay(c); // sick
  const cu = catchUp(pl);
  assert.equal(cu.n, 2);
  assert.equal(cu.days, 3);
  assert.equal(cu.ap, 1.5);
  assert.equal(cu.gold, 9);
  assert.equal(catchUp(pl, { plantCatchAP: 1, plantCatchGold: 5 }).gold, 15);
  const r = doCatchUp(pl, D(6));
  assert.equal(r.n, 2);
  assert.equal(a.g, 1);
  assert.equal(b.g, 2);
  assert.equal(a.d + b.d, 0);
  assert.equal(c.d, 4);
  assert.equal(catchUp(pl).days, 0);
});

test('the save: inside state.home, loads without it, the first shelf brings a pot and a daisy seed once', () => {
  const s = { home: homeOf({ home: { t: 1, own: {}, put: {} } }) };
  const pl = plOf(s.home);
  assert.deepEqual(pl.at, {});
  assert.ok(gift(pl));
  assert.equal(gift(pl), false);
  assert.equal(pl.pots.clay, 1);
  assert.equal(pl.seeds.daisy, 1);
  pl.at.x = { k: 'nope' };
  assert.deepEqual(plOf(s.home).at, {}, 'an unknown kind is dropped');
  assert.ok(POTS.clay.gold > 0);
  assert.equal(PLANT_DEFAULTS.plantSickDays, 4);
});

test('no Stars from the game tick; the switch has a group', () => {
  assert.equal(STAR_DEFAULTS['d-plants'], 0);
  assert.equal(STAR_DEFAULTS['d-plants-real'], 1);
  assert.ok(FEATURE_GROUPS.some(g => g.flags.includes('nursery')));
});

// ---------- N2 ----------
test('plant food: a watered day counts double, once a day, not for a dry, sick or full-grown plant', () => {
  const { h, pl } = home('sunflower');
  plant(pl, h.put, 'm.f2.p1', 'sunflower', 'clay', D(1));
  assert.equal(feedWhy(pl, 'm.f2.p1', D(1)), 'none');
  pl.sup.food = 2;
  assert.equal(feedWhy(pl, 'm.f2.p1', D(1)), 'dry');
  waterAll(pl, D(1));
  assert.equal(feed(pl, 'm.f2.p1', D(1)), '');
  assert.equal(pl.at['m.f2.p1'].g, 2);
  assert.equal(feedWhy(pl, 'm.f2.p1', D(1)), 'fed');
  assert.equal(feed(pl, 'm.f2.p1', D(1)), false);
  assert.equal(pl.sup.food, 1);
  pl.at['m.f2.p1'].s = 1;
  waterAll(pl, D(2));
  assert.equal(feedWhy(pl, 'm.f2.p1', D(2)), 'sick');
  pl.at['m.f2.p1'].s = 0;
  pl.at['m.f2.p1'].g = 21;
  assert.equal(feedWhy(pl, 'm.f2.p1', D(2)), 'best');
});

test('tonic cures a sick plant at once; it does nothing for a well one', () => {
  const { h, pl } = home();
  plant(pl, h.put, 'm.f2.p1', 'daisy', 'clay', D(1));
  pl.sup.tonic = 1;
  assert.equal(cure(pl, 'm.f2.p1'), false);
  for (let i = 0; i < 4; i++) dryDay(pl.at['m.f2.p1']);
  assert.equal(health(pl.at['m.f2.p1']), 'sick');
  assert.equal(cure(pl, 'm.f2.p1'), true);
  assert.equal(health(pl.at['m.f2.p1']), 'ok');
  assert.equal(pl.at['m.f2.p1'].d, 0);
  assert.equal(pl.sup.tonic, undefined);
  for (let i = 0; i < 4; i++) dryDay(pl.at['m.f2.p1']);
  assert.equal(cure(pl, 'm.f2.p1'), false);
});

test('picking: every 7 watered days at its best (10 rare, 21 showpiece), a unit and sometimes a seed', () => {
  const { h, pl } = home('mint');
  plant(pl, h.put, 'm.f2.p1', 'mint', 'clay', D(1));
  grow(pl, 1, 7);
  const p = pl.at['m.f2.p1'];
  assert.equal(stageOf(p), 4);
  assert.equal(canPick(p), false);
  assert.equal(daysToPick(p), 7);
  grow(pl, 8, 6);
  assert.equal(pick(pl, 'm.f2.p1'), null);
  grow(pl, 14, 1);
  assert.equal(canPick(p), true);
  const before = pl.seeds.mint;
  assert.deepEqual(pick(pl, 'm.f2.p1', 0.5), { mat: PLANTS.mint.give, n: 1, seed: false });
  assert.equal(canPick(p), false);
  assert.equal(pl.seeds.mint, before);
  p.h = 7;
  assert.equal(pick(pl, 'm.f2.p1', 0.05).seed, true);
  assert.equal(pl.seeds.mint, before + 1);
  // a sick plant gives nothing
  p.h = 7;
  p.s = 1;
  assert.equal(canPick(p), false);
  assert.equal(daysToPick({ k: 'monstera', g: 42, h: 3 }), 7);
  assert.equal(daysToPick({ k: 'starlily', g: 90, h: 0 }), 21);
  // what a plant gives is a real material
  for (const [k, x] of Object.entries(PLANTS)) assert.ok(typeof x.give === 'string' && x.give, k);
});

test('wild seeds: 6% a unit of herbs, 4% elsewhere, new kinds first, never past nine of a kind', () => {
  const { pl } = home();
  const seq = list => {
    let i = 0;
    return () => list[i++ % list.length];
  };
  assert.deepEqual(seedRoll(pl, 'herb', 3, seq([0.5])), []);
  assert.deepEqual(seedRoll(pl, 'herb', 1, seq([0.059, 0])), ['peacelily']);
  assert.deepEqual(seedRoll(pl, 'herb', 1, seq([0.061, 0])), []);
  assert.deepEqual(seedRoll(pl, 'grain', 1, seq([0.039, 0])), ['sunflower']);
  assert.deepEqual(seedRoll(pl, 'grain', 1, seq([0.041, 0])), []);
  assert.deepEqual(seedRoll(pl, 'iron', 5, seq([0])), []);
  assert.deepEqual(seedRoll(pl, 'star', 1, seq([0, 0])), ['starlily']);
  // a peace lily is in hand now, so the other two herb kinds fill 6 of the pool's 7 places
  assert.deepEqual(seedRoll(pl, 'herb', 1, seq([0, 0.2])), ['scindapsus']);
  pl.seeds.sunflower = 9;
  assert.deepEqual(seedRoll(pl, 'grain', 1, seq([0, 0])), []);
  assert.equal(pl.seeds.sunflower, 9);
  assert.match(seedFrom('lavender', { herb: 'Bramble Crossing' }), /Bramble Crossing/);
});

test('the workshops make plant food, tonic and two pots from what she gathers', () => {
  const { pl } = home();
  const by = Object.fromEntries(MAKES.map(m => [m.id, m]));
  assert.deepEqual(Object.keys(by).sort(), ['carved', 'food', 'glazed', 'tonic']);
  assert.deepEqual([by.food.mats, by.food.gold, by.food.cnt], [{ herb: 1, grain: 1 }, 1, 3]);
  assert.deepEqual([by.tonic.mats, by.tonic.gold], [{ herb: 2 }, 2]);
  const mats = { herb: 3, grain: 1 };
  assert.equal(makeWhy(pl, by.food, { herb: 1 }, 50), 'mat:grain');
  assert.equal(makeWhy(pl, by.food, mats, 0), 'gold');
  assert.equal(makeWhy(pl, by.food, mats, 50), '');
  assert.equal(make(pl, by.food, mats), 1);
  assert.deepEqual(mats, { herb: 2 });
  assert.equal(pl.sup.food, 3);
  assert.equal(make(pl, by.tonic, mats), 2);
  assert.deepEqual([mats, pl.sup.tonic], [{}, 1]);
  pl.sup.food = 28;
  assert.equal(makeWhy(pl, by.food, { herb: 1, grain: 1 }, 50), 'max');
  const m2 = { ...by.carved.mats };
  assert.equal(makeWhy(pl, by.carved, m2, 50), '');
  make(pl, by.carved, m2);
  assert.equal(pl.pots.carved, 1);
  for (const id of ['carved', 'glazed']) assert.ok(!POTS[id].gold, 'a made pot is not sold');
});

test('the pictures: every kind has its three sizes, each with a thirsty and a sick copy and its fallen leaves', () => {
  const has = f => assert.ok(existsSync(new URL('../art/' + f, import.meta.url)), f);
  for (const k of Object.keys(PLANTS)) {
    for (const s of [2, 3, 4])
      for (const f of [`plants/${k}_${s}.png`, `plants/dry/${k}_${s}_t.png`, `plants/dry/${k}_${s}_s.png`]) has(f);
    has(`plants/dry/${k}_leaves.png`);
  }
  for (const f of ['sprout', 'dry/sprout_t', 'dry/sprout_s', 'thirsty', 'sick']) has(`plants/${f}.png`);
  for (const id of Object.keys(POTS)) has(`plants/pot_${id}.png`);
  has('home/plant_shelf.png');
  for (const f of ['watering_can', 'seed_packet', 'plant_food', 'plant_tonic', 'plant_book']) has(`icons/${f}.png`);
});

test('windowsill: sky by the hour, places on the sill, every kind has lo-fi art', async () => {
  const { skyAt, sillPlaces, SILL_SOIL, PLANTS, POTS } = await import('../plants-rules.js');
  const { existsSync } = await import('node:fs');
  assert.equal(skyAt(5), 'night');
  assert.equal(skyAt(6), 'morning');
  assert.equal(skyAt(12), 'day');
  assert.equal(skyAt(17), 'sunset');
  assert.equal(skyAt(20), 'night');
  assert.deepEqual(sillPlaces(3), [80, 160, 240]);
  assert.deepEqual(sillPlaces(1), [80]);
  assert.equal(sillPlaces(5).length, 5);
  for (const k of Object.keys(PLANTS))
    for (const n of [2, 3, 4]) {
      assert.ok(existsSync(`art/lofi/${k}_${n}.png`), `no art/lofi/${k}_${n}.png`);
      assert.ok(existsSync(`art/lofi/dry/${k}_${n}_t.png`), `no thirsty copy of ${k}_${n}`);
    }
  for (const p of Object.keys(POTS)) {
    assert.ok(SILL_SOIL[p], `no soil point for pot ${p}`);
    assert.ok(existsSync(`art/lofi/pot_${p}.png`), `no art/lofi/pot_${p}.png`);
  }
  for (const s of ['morning', 'day', 'sunset', 'night']) assert.ok(existsSync(`art/lofi/sky_${s}.png`));
});

test('the intro: one of three first seeds with a pot, once, and not for a hero who already has the gift', () => {
  assert.deepEqual(STARTERS, ['succulent', 'snake', 'sunflower']);
  for (const k of STARTERS) assert.ok(PLANTS[k], k);
  const pl = plOf(HOME_DEFAULTS());
  assert.equal(introDue(pl), true);
  assert.equal(startWith(pl, 'daisy'), false);
  assert.equal(startWith(pl, 'snake'), true);
  assert.deepEqual([pl.seeds, pl.pots, pl.intro, pl.gift], [{ snake: 1 }, { clay: 1 }, 1, 1]);
  assert.equal(introDue(pl), false);
  assert.equal(startWith(pl, 'sunflower'), false);
  assert.equal(gift(pl), false, 'no daisy on top of her pick');
  // a hero from before the intro: her first shelf gave the daisy, so there is nothing to pick
  const old = plOf(HOME_DEFAULTS());
  assert.equal(gift(old), true);
  assert.equal(introDue(old), false);
});
