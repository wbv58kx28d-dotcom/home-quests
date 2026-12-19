// The plant shelf (docs/plans/39-plant-nursery.md, N1): sizes, watering, dry days, sickness, shrinking, making
// up missed days, planting, and how the shelf sits in the home.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANTS,
  PLANT_DEFAULTS,
  POTS,
  SHELF,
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

test('kinds: 23, seven common ones for sale, days by rarity', () => {
  assert.equal(Object.keys(PLANTS).length, 23);
  assert.deepEqual(seedShop().sort(), ['aloe', 'daisy', 'fern', 'mint', 'philodendron', 'snake', 'succulent']);
  for (const k of seedShop()) assert.equal(PLANTS[k].days, 7);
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
