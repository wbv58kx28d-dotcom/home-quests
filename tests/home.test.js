// The home (docs/plans/23-home.md, H1 to H3): the catalogue, spots and fitting, placing and taking away, buying
// steps and pieces, the crafted pieces, and where pieces are drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  HOME_DEFAULTS,
  OWN_MAX,
  PIECES,
  ROOMS,
  ROOM_ORDER,
  STEPS,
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
  place,
  pt,
  roomSpots,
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
  for (const [id, p] of Object.entries(PIECES)) {
    assert.ok(['floor', 'rug', 'wall', 'top', 'garden', 'pond'].includes(p.k), id);
    if (p.k === 'floor' || p.k === 'garden') assert.ok(['small', 'side', 'mid', 'bed'].includes(p.sz), id);
    assert.ok(existsSync(join(ROOT, `art/home/${id}.png`)), `no art/home/${id}.png`);
    assert.ok(brief.includes('`' + id + '.png`'), `${id} is not in the art request`);
    const png = readFileSync(join(ROOT, `art/home/${id}.png`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [p.w, p.h], `${id} size`);
    assert.ok(p.gold || p.craft, `${id} is neither bought nor crafted`);
  }
  for (const r of Object.values(ROOMS)) assert.ok(existsSync(join(ROOT, `art/home/${r.bg}.png`)), r.bg);
  for (const s of STEPS) assert.ok(existsSync(join(ROOT, `art/home/${s.pic}.png`)), s.pic);
});

test('the bought and crafted lists match the plan', () => {
  const bought = Object.keys(PIECES).filter(id => PIECES[id].gold);
  assert.equal(bought.length, 22); // 11 plain, 8 garden, 3 pet things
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
    [20, 28, 36, 42, 48, 54],
  );
  const h = HOME_DEFAULTS();
  assert.equal(canBuyStep(h, 19, 999).why, 'level');
  assert.equal(canBuyStep(h, 20, 149).why, 'gold');
  assert.ok(canBuyStep(h, 20, 150).ok);
  buyStep(h);
  assert.equal(canBuyStep(h, 27, 999).why, 'level');
  assert.equal(canBuyStep(h, 28, 200).step.room, 'k');
  for (let i = 1; i < 6; i++) buyStep(h);
  assert.equal(canBuyStep(h, 60, 1e6).why, 'done');
  assert.equal(buyStep(h), null);
  // settings move the levels and prices
  const cfg = { lv: [10, '', 30], gold: [99] };
  assert.equal(stepsWith(cfg)[0].lv, 10);
  assert.equal(stepsWith(cfg)[1].lv, 28);
  assert.equal(stepsWith(cfg)[0].gold, 99);
  assert.ok(canBuyStep(HOME_DEFAULTS(), 10, 99, cfg).ok);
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
