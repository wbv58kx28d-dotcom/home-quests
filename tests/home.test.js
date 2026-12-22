// The home (docs/plans/23-home.md, H1 to H3): the catalogue, spots and fitting, placing and taking away, buying
// steps and pieces, the crafted pieces, and where pieces are drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  HOME_DEFAULTS,
  OWN_MAX,
  earn,
  keepsakes,
  nextFrame,
  PIECES,
  ROOMS,
  ROOM_ORDER,
  STEPS,
  TEASE_LV,
  levelKey,
  addPiece,
  anchor,
  buyPieceWhy,
  buyStep,
  canBuyStep,
  fits,
  freeCount,
  homeOf,
  homeRecipes,
  layout,
  petPlace,
  place,
  pt,
  roomSpots,
  visitHome,
  shopPieces,
  spotsOf,
  stepsWith,
  takeAway,
  tidy,
} from '../home-rules.js';
import { craftApply, craftCheck } from '../craft-rules.js';
import { fresh, mergeState, stateDefaults } from '../rules.js';
import { loadSite } from './load.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = loadSite();
const WORKSHOPS = site.g('WORKSHOPS'),
  MATS = site.g('MATS'),
  CRAFT_SKILL = site.g('CRAFT_SKILL');
const owned = (t = 1) => {
  const h = HOME_DEFAULTS();
  for (let i = 0; i < t; i++) buyStep(h);
  return h;
};

test('every piece has a kind, a size where it needs one, and its picture at that size', () => {
  const brief = readFileSync(join(ROOT, 'docs/ART-REQUESTS-HOME.md'), 'utf8');
  const nursery = readFileSync(join(ROOT, 'docs/ART-REQUESTS-NURSERY.md'), 'utf8');
  for (const [id, p] of Object.entries(PIECES)) {
    assert.ok(['floor', 'rug', 'wall', 'top', 'garden', 'pond'].includes(p.k), id);
    if (p.k === 'floor' || p.k === 'garden') assert.ok(['small', 'side', 'mid', 'bed'].includes(p.sz), id);
    // a piece waiting for its art (the plant shelf, plan 39) is drawn with a delivered stand-in at that size
    const file = p.art || id;
    assert.ok(existsSync(join(ROOT, `art/home/${file}.png`)), `no art/home/${file}.png`);
    assert.ok((brief + nursery).includes(id + '.png`'), `${id} is not in the art request`);
    const png = readFileSync(join(ROOT, `art/home/${file}.png`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [p.w, p.h], `${id} size`);
    assert.ok(p.gold || p.craft || p.ks, `${id} is neither bought, crafted nor earned`);
  }
  for (const r of Object.values(ROOMS)) assert.ok(existsSync(join(ROOT, `art/home/${r.bg}.png`)), r.bg);
  for (const s of STEPS) assert.ok(existsSync(join(ROOT, `art/home/${s.pic}.png`)), s.pic);
});

test('the bought and crafted lists match the plan', () => {
  const bought = Object.keys(PIECES).filter(id => PIECES[id].gold);
  assert.equal(bought.length, 23); // 11 plain, 8 garden, 3 pet things, the plant shelf
  const recipes = homeRecipes(WORKSHOPS, CRAFT_SKILL);
  assert.equal(Object.keys(recipes).length, 26);
  for (const r of Object.values(recipes)) {
    assert.ok(WORKSHOPS[r.ws], `${r.id}: workshop ${r.ws}`);
    for (const m of Object.keys(r.mats)) assert.ok(MATS[m], `${r.id}: material ${m}`);
    assert.equal(r.kind, 'home');
    assert.equal(r.how, r.tier === 1 ? 'start' : 'boss');
    assert.equal(r.skill, CRAFT_SKILL[r.tier]);
    assert.equal(r.prof, WORKSHOPS[r.ws].prof);
  }
  assert.equal(recipes['h-bed_carved'].gold, 120);
  assert.deepEqual(recipes['h-window_stained'].mats, { crystal: 3, star: 1 });
});

test('a home recipe is made without pack room and goes to the home, not the pack', () => {
  const r = homeRecipes(WORKSHOPS, CRAFT_SKILL)['h-desk'];
  const ctx = { known: [], mats: { plank: 3 }, gold: 25, skill: {}, tierHere: 1, room: 0 };
  assert.deepEqual(craftCheck(r, ctx), []);
  assert.deepEqual(
    craftCheck(r, { ...ctx, homeFull: true }).map(m => m.k),
    ['owned'],
  );
  const out = craftApply(r, { plank: 4 }, 30);
  assert.deepEqual(out, { mats: { plank: 1 }, gold: 5, item: '', home: 'desk' });
  // an ordinary material recipe still fills the pack
  assert.equal(craftApply({ mats: { wood: 2 }, out: 'plank', cnt: 1, gold: 2 }, { wood: 2 }, 2).mats.plank, 1);
});

test('fits: each kind and size', () => {
  const h = owned(6);
  const spot = id => spotsOf(h).find(s => s.id === id);
  assert.ok(fits('bed_plain', spot('m.f1')));
  assert.ok(!fits('bed_plain', spot('m.f2')));
  assert.ok(fits('shelf_plain', spot('m.f2')));
  assert.ok(fits('shelf_plain', spot('m.f3')));
  assert.ok(!fits('table_plain', spot('m.f3')));
  assert.ok(fits('table_plain', spot('m.f4')));
  assert.ok(fits('chair_plain', spot('m.f5')));
  assert.ok(!fits('shelf_plain', spot('m.f5')));
  assert.ok(fits('stool', spot('m.f1')), 'a small piece fits a big spot');
  assert.ok(fits('rug_plain', spot('m.rug')) && !fits('rug_plain', spot('m.f1')));
  assert.ok(fits('wall_picture', spot('m.w3')) && !fits('candle', spot('m.w3')));
  assert.ok(fits('candle', spot('m.sill')) && !fits('wall_picture', spot('m.sill')));
  // the garden takes garden pieces and pet things, not furniture
  assert.ok(fits('g_tree', spot('g.f1')) && fits('pet_bowl', spot('g.f5')) && !fits('stool', spot('g.f5')));
  assert.ok(fits('g_pond', spot('g.pond')) && !fits('g_pond', spot('g.f1')));
  assert.ok(!fits('g_flowers', spot('m.f2')));
});

test('rooms and their spots', () => {
  assert.deepEqual(ROOM_ORDER, ['m', 'k', 'b', 'g', 's', 't']);
  assert.equal(roomSpots('m').length, 11);
  assert.equal(roomSpots('b').filter(s => s.k === 'wall').length, 2);
  assert.equal(roomSpots('t').filter(s => s.k === 'wall').length, 2);
  assert.equal(roomSpots('g').filter(s => s.k === 'wall' || s.k === 'rug' || s.sill).length, 0);
  assert.equal(spotsOf(HOME_DEFAULTS()).length, 0);
  assert.equal(spotsOf(owned(6)).length, 60); // the plan's 60 room spots
  const ids = spotsOf(owned(6)).map(s => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('the tile to screen sum, and mirrored spots', () => {
  assert.deepEqual(pt(0, 0), [192, 97]);
  assert.deepEqual(pt(6, 8), [224, 209]); // the floor's front corner, 8 px above the bottom
  assert.deepEqual(pt(6, 0), [96, 145]);
  assert.deepEqual(pt(0, 8), [320, 161]);
  const s = Object.fromEntries(roomSpots('m').map(x => [x.id, x]));
  assert.deepEqual(anchor(s['m.f1'], 'bed_plain'), [2, 4]);
  assert.deepEqual(anchor(s['m.f2'], 'shelf_plain'), [4.5, 1]);
  assert.deepEqual(anchor(s['m.f3'], 'shelf_plain'), [1, 6.5], 'against the right wall: along b, out along a');
  assert.deepEqual(anchor(s['m.f1'], 'stool'), [1.5, 1], 'a small piece stands against the wall, centred');
  assert.deepEqual(anchor(s['m.f4'], 'table_plain'), [4.5, 7]);
  const h = owned(1);
  addPiece(h, 'shelf_plain');
  place(h, 'm.f3', 'shelf_plain');
  const d = layout(h, 'm').list.find(x => x.spot === 'm.f3');
  assert.equal(d.m, 1);
  assert.deepEqual([d.x, d.y], [280 - 32, 157 - 96]);
});

test('the cottage comes with a bed and a candle in place', () => {
  const h = HOME_DEFAULTS();
  assert.equal(buyStep(h), 'm');
  assert.equal(h.t, 1);
  assert.equal(h.put['m.f1'], 'bed_plain');
  assert.equal(h.put['m.sill'], 'candle');
  assert.equal(freeCount(h, 'bed_plain'), 0);
});

test('holders add and remove their top spot and give back what was on them', () => {
  const h = owned(1);
  addPiece(h, 'table_plain');
  assert.ok(place(h, 'm.f4', 'table_plain'));
  assert.ok(spotsOf(h).some(s => s.id === 'm.f4.t'));
  takeAway(h, 'm.sill');
  assert.equal(freeCount(h, 'candle'), 1);
  assert.ok(place(h, 'm.f4.t', 'candle'));
  assert.equal(freeCount(h, 'candle'), 0);
  // the candle sits on the table's top, centred on it
  const L = layout(h, 'm');
  const t = L.list.find(x => x.spot === 'm.f4'),
    c = L.list.find(x => x.spot === 'm.f4.t');
  assert.equal(c.x + c.w / 2, t.x + t.w / 2);
  assert.equal(c.y + c.h, t.y + PIECES.table_plain.tp);
  assert.ok(L.list.indexOf(c) === L.list.indexOf(t) + 1, 'drawn right after its holder');
  assert.deepEqual(takeAway(h, 'm.f4').sort(), ['m.f4', 'm.f4.t']);
  assert.equal(freeCount(h, 'candle'), 1);
  assert.equal(freeCount(h, 'table_plain'), 1);
  assert.ok(!spotsOf(h).some(s => s.id === 'm.f4.t'));
  // a holder swapped for another keeps what is on top
  addPiece(h, 'table_oak');
  place(h, 'm.f4', 'table_plain');
  place(h, 'm.f4.t', 'candle');
  assert.ok(place(h, 'm.f4', 'table_oak'));
  assert.equal(h.put['m.f4.t'], 'candle');
  assert.equal(freeCount(h, 'table_plain'), 1);
  // a wall shelf holds a top piece too
  addPiece(h, 'wall_shelf');
  addPiece(h, 'plant_pot');
  place(h, 'm.w1', 'wall_shelf');
  assert.ok(place(h, 'm.w1.t', 'plant_pot'));
});

test('placing needs a free piece, a fitting spot and a room she has', () => {
  const h = owned(1);
  assert.ok(!place(h, 'm.f2', 'shelf_plain'), 'not owned');
  addPiece(h, 'shelf_plain');
  assert.ok(!place(h, 'm.f5', 'shelf_plain'), 'too big');
  assert.ok(!place(h, 'k.f2', 'shelf_plain'), 'no kitchen yet');
  assert.ok(place(h, 'm.f2', 'shelf_plain'));
  assert.ok(!place(h, 'm.f3', 'shelf_plain'), 'only one owned');
  assert.equal(freeCount(h, 'shelf_plain'), 0);
  // owned minus placed never goes below zero, and tidy() takes back what is no longer owned
  h.own.shelf_plain = 0;
  assert.equal(freeCount(h, 'shelf_plain'), 0);
  assert.equal(tidy(h), 1);
  assert.equal(h.put['m.f2'], undefined);
  h.put['k.f1'] = 'bed_plain';
  h.put['m.f6'] = 'nothing';
  tidy(h);
  assert.equal(h.put['k.f1'], undefined);
  assert.equal(h.put['m.f6'], undefined);
});

test('buying a step checks level, gold and order; the prices add up', () => {
  assert.equal(
    STEPS.reduce((a, s) => a + s.gold, 0),
    1850,
  );
  assert.deepEqual(
    STEPS.map(s => s.lv),
    [10, 28, 36, 42, 48, 54],
  );
  assert.ok(TEASE_LV < STEPS[0].lv, 'the for-sale card comes before the cottage');
  // a family's saved settings still hold the old cottage level under homeLv1: it must not be read
  assert.deepEqual(
    STEPS.map((_, i) => levelKey(i)),
    ['cottageLv', 'homeLv2', 'homeLv3', 'homeLv4', 'homeLv5', 'homeLv6'],
  );
  const h = HOME_DEFAULTS();
  assert.equal(canBuyStep(h, 9, 999).why, 'level');
  assert.equal(canBuyStep(h, 10, 149).why, 'gold');
  assert.ok(canBuyStep(h, 10, 150).ok);
  buyStep(h);
  assert.equal(canBuyStep(h, 27, 999).why, 'level');
  assert.equal(canBuyStep(h, 28, 200).step.room, 'k');
  for (let i = 1; i < 6; i++) buyStep(h);
  assert.equal(canBuyStep(h, 60, 1e6).why, 'done');
  assert.equal(buyStep(h), null);
  // settings move the levels and prices
  const cfg = { lv: [12, '', 30], gold: [99] };
  assert.equal(stepsWith(cfg)[0].lv, 12);
  assert.equal(stepsWith(cfg)[1].lv, 28);
  assert.equal(stepsWith(cfg)[0].gold, 99);
  assert.ok(canBuyStep(HOME_DEFAULTS(), 12, 99, cfg).ok);
});

test('buying a piece: the cottage first, the garden for garden things, at most four', () => {
  const h = HOME_DEFAULTS();
  assert.equal(buyPieceWhy(h, 'stool', 100, 10), 'cottage');
  buyStep(h);
  assert.equal(buyPieceWhy(h, 'stool', 5, 10), 'gold');
  assert.equal(buyPieceWhy(h, 'stool', 100, 10), '');
  assert.equal(buyPieceWhy(h, 'g_tree', 100, 50), 'step');
  assert.equal(buyPieceWhy(h, 'desk', 100, 25), 'unknown', 'crafted, not sold');
  for (let i = 0; i < OWN_MAX; i++) addPiece(h, 'stool');
  assert.equal(buyPieceWhy(h, 'stool', 100, 10), 'max');
  assert.ok(!shopPieces(h).includes('g_tree') && !shopPieces(h).includes('pet_bowl'));
  assert.ok(shopPieces(h, { pets: true }).includes('pet_bowl'));
  for (let i = 1; i < 4; i++) buyStep(h);
  assert.ok(shopPieces(h).includes('g_tree') && shopPieces(h).includes('g_pond'));
});

test('a save without a home loads with the defaults', () => {
  stateDefaults({ home: HOME_DEFAULTS() });
  assert.deepEqual(fresh().home, HOME_DEFAULTS());
  const s = { xp: 5 };
  assert.deepEqual(homeOf(s), HOME_DEFAULTS());
  assert.deepEqual(homeOf({ home: { t: 99, own: [], put: null } }).t, 6);
  const m = mergeState(
    { v: 3, xp: 10 },
    { PLACE: { hearth: {} }, PLACES: [{ id: 'hearth' }], roadLen: () => 1, GOLD_XP: 5 },
  );
  assert.deepEqual(m.home, HOME_DEFAULTS());
});

test('every delivered home picture is a piece, a room or an outside picture', () => {
  const used = new Set([...Object.keys(PIECES), ...Object.values(ROOMS).map(r => r.bg), ...STEPS.map(s => s.pic)]);
  for (const f of readdirSync(join(ROOT, 'art/home'))) assert.ok(used.has(f.replace('.png', '')), `${f} is not used`);
});

test('keepsakes at each threshold', () => {
  const h = owned(1);
  const k = (s, on = () => true, c, x) => keepsakes(s, h, on, c, x);
  const books = n => ({ books: Array.from({ length: n }, (_, i) => ({ id: 'b' + i, done: true })) });
  assert.deepEqual(k(books(0)), {});
  assert.deepEqual(k(books(1)), { books_1: 1 });
  assert.deepEqual(k(books(4)), { books_2: 1 });
  assert.deepEqual(k(books(10)), { books_3: 1 });
  assert.deepEqual(k({ books: [{ done: false }] }), {});
  const days = n => ({ days: Object.fromEntries(Array.from({ length: n }, (_, i) => ['d' + i, 1])) });
  assert.deepEqual(k(days(1)), { sill_plant_1: 1 });
  assert.deepEqual(k(days(29)), { sill_plant_2: 1 });
  assert.deepEqual(k(days(60)), { sill_plant_4: 1 });
  assert.deepEqual(k({ cooked: { pancakes: 0 } }), {});
  assert.deepEqual(k({ cooked: { pancakes: 2 } }), { family_dish: 1 });
  assert.deepEqual(k({ map: { story: { done: ['vale', 'ash', 'nowhere'] } } }), { deco_vale: 1, deco_ash: 1 });
  assert.deepEqual(k({ accepted: ['q1', 'q2', 'q3'], fin: ['q1', 'q3', 'x'] }), { ribbon_frame: 2 });
  assert.deepEqual(
    k({}, () => true, {}, { rungs: { math: 5, spelling: 4, reading: 9 } }),
    { lesson_medals_2: 1 },
  );
  assert.deepEqual(k({ paths: { knight: { ch: 1 }, mage: { ch: 0 }, hearth: { ch: 2 } } }), { path_banner_knight: 1 });
  assert.deepEqual(k({ songs: [{ t: 'a', st: 'can' }] }), {});
  assert.deepEqual(k({ songs: [{ t: 'a', st: 'perf' }] }), { music_stand: 1 });
  assert.deepEqual(k({ read: { bank: 5, all: 599 } }), {});
  assert.deepEqual(k({ read: { bank: 5, all: 600 } }), { reading_lamp: 1 });
  h.n = { win: 25, star: 24, rt: 20 };
  assert.deepEqual(k({}), { trophy_cup: 1, routine_chart: 1 });
  h.n.star = 25;
  assert.ok(k({}).star_shelf);
  // each needs its own switch on
  assert.deepEqual(
    k({ ...books(4), cooked: { a: 1 }, read: { all: 900 } }, f => f === 'recipes'),
    {
      family_dish: 1,
      trophy_cup: 1,
      star_shelf: 1,
    },
  );
  // settings move the thresholds
  assert.deepEqual(
    k(books(2), () => true, { homeBooks: [1, 2, 3] }),
    { books_2: 1, trophy_cup: 1, routine_chart: 1, star_shelf: 1 },
  );
});

test('earn: counts never shrink, a growing piece keeps its newest stage and upgrades in place', () => {
  const h = owned(1);
  assert.deepEqual(earn(h, { books_1: 1, family_dish: 1 }), ['books_1', 'family_dish']);
  assert.deepEqual(earn(h, { books_1: 1 }), []);
  assert.ok(place(h, 'm.f2', 'books_1'));
  assert.deepEqual(earn(h, { books_2: 1 }), ['books_2']);
  assert.equal(h.put['m.f2'], 'books_2');
  assert.equal(h.ks.books_1, undefined);
  assert.equal(freeCount(h, 'books_2'), 0);
  assert.deepEqual(earn(h, { books_1: 1 }), [], 'an older stage never comes back');
  assert.deepEqual(earn(h, {}), []);
  assert.equal(h.ks.family_dish, 1, 'nothing is taken back');
  earn(h, { ribbon_frame: 1 });
  assert.deepEqual(earn(h, { ribbon_frame: 3 }), ['ribbon_frame']);
  assert.equal(freeCount(h, 'ribbon_frame'), 3);
});

test('reward frames each show their own reward; plaques and stands carry their pick', () => {
  const h = owned(1);
  h.fr = [{ p: 'bake' }, { p: 'bike' }];
  earn(h, keepsakes({}, h));
  assert.equal(freeCount(h, 'reward_frame'), 2);
  assert.equal(nextFrame(h), 0);
  assert.ok(place(h, 'm.w1', 'reward_frame'));
  assert.equal(h.put['m.w1'], 'reward_frame:0');
  assert.ok(place(h, 'm.w2', 'reward_frame'));
  assert.equal(h.put['m.w2'], 'reward_frame:1');
  assert.equal(nextFrame(h), -1);
  takeAway(h, 'm.w1');
  assert.equal(nextFrame(h), 0);
  h.put['m.w3'] = 'plaque:wolf';
  h.own.plaque = 1;
  assert.equal(freeCount(h, 'plaque'), 0);
  assert.equal(tidy(h), 0, 'a plaque with its trophy is kept');
});

test('boss trophies: one for each different raid boss, each showing another until she picks', () => {
  const s = { raid: { won: { vale: 3, coast: 1 } } },
    h = owned(1);
  assert.equal(keepsakes(s, h, f => f !== 'raid').boss_plaque, undefined);
  assert.equal(keepsakes({}, h).boss_plaque, undefined);
  earn(h, keepsakes(s, h));
  assert.equal(freeCount(h, 'boss_plaque'), 2);
  assert.ok(place(h, 'm.w1', 'boss_plaque', ['vale', 'coast']));
  assert.ok(place(h, 'm.w2', 'boss_plaque', ['vale', 'coast']));
  assert.deepEqual([h.put['m.w1'], h.put['m.w2']], ['boss_plaque:vale', 'boss_plaque:coast']);
  assert.equal(place(h, 'm.w3', 'boss_plaque', ['vale', 'coast']), false, 'only two were earned');
  assert.equal(tidy(h), 0);
});

test('the companion is on its basket, or by the main room’s door without one', () => {
  const h = HOME_DEFAULTS();
  h.t = 3;
  assert.deepEqual([petPlace(h).room, petPlace(h).bed], ['m', '']);
  let d = layout(h, 'm', [5, 2], petPlace(h)).list.find(x => x.spot === 'pet');
  assert.deepEqual([d.x, d.y], pt(...petPlace(h).at));
  assert.ok(!layout(h, 'm', [5, 2]).list.some(x => x.spot === 'pet'), 'no pet, nothing drawn');
  h.own.pet_bed = 1;
  assert.ok(place(h, 'k.f6', 'pet_bed'));
  assert.deepEqual([petPlace(h).room, petPlace(h).bed], ['k', 'k.f6']);
  assert.ok(!layout(h, 'm', [5, 2], petPlace(h)).list.some(x => x.spot === 'pet'), 'in one room only');
  const l = layout(h, 'k', [5, 2], petPlace(h)).list,
    i = l.findIndex(x => x.spot === 'k.f6');
  d = l[i + 1];
  assert.equal(d.spot, 'pet', 'drawn right after its basket');
  assert.equal(d.x, l[i].x + l[i].w / 2);
  assert.ok(d.y > l[i].y && d.y < l[i].y + l[i].h, 'its feet are inside the basket');
});

test('a visit looks at a tidied copy and never changes the other hero’s save', () => {
  assert.equal(visitHome(undefined), null);
  assert.equal(visitHome(HOME_DEFAULTS()), null, 'no cottage, no visit');
  const theirs = {
      t: 1,
      own: { candle: 1 },
      put: { 'm.sill': 'candle', 'k.f4': 'table_plain', 'm.f4': 'no_such_piece' },
    },
    was = JSON.stringify(theirs);
  const h = visitHome(theirs);
  assert.deepEqual(h.put, { 'm.sill': 'candle' });
  assert.deepEqual(h.fr, []);
  assert.equal(JSON.stringify(theirs), was);
});
