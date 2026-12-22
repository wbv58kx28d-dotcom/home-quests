// Plan 68: gathering tools, the ferry and stat gems (economy G5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MAT_TIER, SPOTS, spotAt } from '../gather-rules.js';
import { dropPool } from '../combat-rules.js';
import { craftApply, craftCheck } from '../craft-rules.js';
import { gearPoints, gemOf, newPiece, ownPieceFx, piece, piecePoints } from '../gear-rules.js';
import { improveApply, improveCost, setItems } from '../sets-rules.js';
import { planRoute } from '../travel-rules.js';
import { TOOL_KINDS, toolAP, toolFor, toolId, toolItems, toolNeed, toolRecipes, toolTier } from '../tools-rules.js';
import { GEM_IDS, canHold, gemId, gemName, gemRecipes, setGem } from '../gems-rules.js';
import { FERRY_HOPS, FERRY_STOPS, ferryFare, ferryOpen, ferryWhy, rounded } from '../ferry-rules.js';
import { loadSite } from './load.js';

const { g } = loadSite();
const WORKSHOPS = g('WORKSHOPS'),
  WORKSHOP_AT = g('WORKSHOP_AT'),
  CRAFT_SKILL = g('CRAFT_SKILL'),
  MATS = g('MATS');
const ITEMS = { ...g('ITEMS'), ...setItems(), ...toolItems() };
const icon = id => existsSync(new URL(`../art/icons/${id}.png`, import.meta.url));

// ---------- tools ----------
test('tools: one kind for every gathered material, every one with a picture', () => {
  for (const m of Object.keys(MAT_TIER))
    assert.equal(TOOL_KINDS.filter(T => T.mats.includes(m)).length, 1, `${m} has one tool`);
  assert.equal(Object.keys(toolItems()).length, 12);
  for (const x of Object.values(toolItems())) {
    assert.ok(icon(x.ic), x.ic);
    assert.equal(x.r, x.tt - 1);
    assert.equal(x.sw, 'tools');
    assert.ok(!g('ITEMS')[x.id], 'no clash with the catalogue');
  }
});
test('tools: the AP table of the plan', () => {
  const row = tier => [0, 1, 2, 3].map(have => toolAP(tier + 1, toolNeed({ tier }), have));
  assert.deepEqual(row(1), [2.5, 2, 1.5, 1]);
  assert.deepEqual(row(2).slice(1), [3, 2.5, 2]);
  assert.deepEqual(row(3).slice(2), [4, 3.5]);
  assert.equal(toolAP(1.2, 0, 3), 1, 'never below 1');
  assert.equal(toolAP(0.6, 0, 3), 0.6, 'a spot that is cheaper still is left alone');
  assert.equal(toolAP(2, 0, 3, 0), 2, 'step 0 switches it off');
});
test('tools: what a spot needs, and the Map editor wins', () => {
  assert.deepEqual(
    [1, 2, 3].map(tier => toolNeed({ tier })),
    [0, 1, 2],
  );
  assert.equal(toolNeed({ tier: 1, req: { tool: 2 } }), 2);
  assert.equal(toolNeed({ tier: 3, req: { tool: 0 } }), 0);
  assert.equal(toolNeed({ tier: 3, req: { st: { INT: 48 } } }), 2);
});
test('tools: the best one owned counts', () => {
  assert.equal(toolTier([], 'axe'), 0);
  assert.equal(toolTier(['axe1', 'pick2', 'sword', null, { uid: 'x', id: 'chain' }], 'axe'), 1);
  assert.equal(toolTier(['axe3', 'axe1'], 'axe'), 3);
  assert.equal(toolTier(undefined, 'rod'), 0);
});
test('tools: no tool needs something only that tool can gather', () => {
  // refine back to what is gathered
  const CRAFT = g('CRAFT');
  const raw = m => (CRAFT[m] ? Object.keys(CRAFT[m].mats).flatMap(raw) : [m]);
  for (const r of Object.values(toolRecipes(WORKSHOPS)))
    for (const m of Object.keys(r.mats).flatMap(raw)) {
      const spots = Object.keys(SPOTS).filter(id => SPOTS[id].mat === m);
      assert.ok(spots.length, m);
      const need = toolNeed(spotAt({ id: spots[0] }));
      assert.ok(need < ITEMS[r.item].tt, `${r.id} needs ${m}, which needs tier ${need}`);
    }
});
test('tools: the recipes fit the Forge, and only Anvilhold makes them', () => {
  for (const r of Object.values(toolRecipes(WORKSHOPS))) {
    assert.equal(r.skill, CRAFT_SKILL[r.tier]);
    for (const m in r.mats) assert.ok(MATS[m], m);
    const ctx = { known: [], mats: r.mats, gold: 999, skill: { tink: r.skill }, owned: [], room: 0 };
    assert.deepEqual(craftCheck(r, { ...ctx, tierHere: 3 }), []);
    assert.deepEqual(craftCheck(r, { ...ctx, tierHere: 1 }), [{ k: 'town' }]);
    assert.equal(craftApply(r, r.mats, 999).item, r.item);
  }
  assert.deepEqual(
    Object.keys(WORKSHOP_AT).filter(t => t !== 'hearth' && WORKSHOP_AT[t].includes('forge')),
    ['anvil'],
  );
});
test('tools: shops sell tiers 1 and 2, monsters never drop one', () => {
  const sold = tier =>
    Object.values(toolItems())
      .filter(x => x.tier <= tier)
      .map(x => x.tt);
  assert.deepEqual([...new Set(sold(1))], [1]);
  assert.deepEqual([...new Set(sold(3))], [1, 2]);
  assert.ok(Object.values(toolItems()).every(x => x.tt === 3 || x.price > 0));
  assert.equal(dropPool(ITEMS, { tier: 9, regionLv: 99 }).filter(x => x.tool).length, 0);
});
test('tools: the crystal spot asks for a pick a new hero can buy', () => {
  assert.equal(toolFor('crystal').k, 'pick');
  assert.equal(toolNeed(spotAt({ id: 'moon' })), 1);
  assert.ok(ITEMS[toolId('pick', 1)].price <= 30);
});

// ---------- the ferry ----------
test('ferry: fares add up, both ways, and the Admin number scales only the gold', () => {
  assert.deepEqual(ferryFare('brine', 'tide'), { ap: 2, gold: 10 });
  assert.deepEqual(ferryFare('rift', 'brine'), { ap: 10, gold: 50 });
  assert.deepEqual(ferryFare('brine', 'rift', 0), { ap: 10, gold: 0 });
  assert.equal(ferryFare('brine', 'brine'), null);
  assert.equal(ferryFare('hearth', 'rift'), null);
});
test('ferry: only to a stop already reached, with the AP and the gold in hand', () => {
  const ok = { from: 'brine', to: 'rift', visited: ['brine', 'rift'], ap: 10, gold: 50 };
  assert.equal(ferryWhy(ok), '');
  assert.equal(ferryWhy({ ...ok, visited: ['brine'] }), 'new');
  assert.equal(ferryWhy({ ...ok, moving: true }), 'road');
  assert.equal(ferryWhy({ ...ok, ap: 9.9 }), 'ap');
  assert.equal(ferryWhy({ ...ok, ap: 0.1 + 0.2 + 9.7 }), '', 'tenths are compared as tenths');
  assert.equal(ferryWhy({ ...ok, gold: 49 }), 'gold');
  assert.equal(ferryWhy({ ...ok, from: 'hearth' }), 'fare');
});
test('ferry: its stops are on the map, it beats the road, and it is not one of the roads', () => {
  const P = g('PLACE'),
    ROADS = g('ROADS');
  for (const id of FERRY_STOPS) assert.ok(P[id], id);
  FERRY_HOPS.forEach((h, i) => {
    const [a, b] = [FERRY_STOPS[i], FERRY_STOPS[i + 1]];
    assert.ok(h.ap < planRoute(a, b, ROADS).ap, `${a} to ${b}`);
    // the line starts and ends near its stops
    const near = (p, id) => Math.hypot(p[0] - P[id].x, p[1] - P[id].y);
    assert.ok(near(h.sea[0], a) < 70 && near(h.sea[h.sea.length - 1], b) < 70);
  });
  assert.ok(!ROADS.some(r => r.includes('tide') && r.includes('rift')));
});
test('ferry: a hop is drawn once both its ends are found', () => {
  assert.equal(ferryOpen(['brine']).length, 0);
  assert.equal(ferryOpen(['brine', 'rift']).length, 0);
  assert.equal(ferryOpen(['brine', 'tide']).length, 1);
  assert.equal(ferryOpen(FERRY_STOPS).length, 2);
  const line = [
    [0, 0],
    [4, 0],
    [4, 4],
  ];
  const r = rounded(line);
  assert.deepEqual([r[0], r[r.length - 1]], [line[0], line[2]]);
  assert.ok(!r.some(p => p[0] === 4 && p[1] === 0), 'the corner is cut');
});

// ---------- gems ----------
test('gems: twelve, named, with pictures, made only at Cinder Keep', () => {
  const R = gemRecipes(WORKSHOPS);
  assert.equal(GEM_IDS.length, 12);
  for (const id of GEM_IDS) {
    assert.ok(icon(id), id);
    assert.ok(gemOf(id) && gemName(id).endsWith(' gem'));
    const r = R['c-' + id];
    assert.equal(r.skill, CRAFT_SKILL[r.tier]);
    assert.ok(r.tier > 1, 'Hearthstead only makes tier 1');
    for (const m in r.mats) assert.ok(MATS[m] || GEM_IDS.includes(m), m);
  }
  assert.equal(gemName('gem_int2'), 'Bright Mind gem');
  assert.equal(gemOf('gem_xxx1'), null);
  assert.deepEqual(
    Object.keys(WORKSHOP_AT).filter(t => t !== 'hearth' && WORKSHOP_AT[t].includes('glassworks')),
    ['cinder'],
  );
});
test('gems: only Rare or better gear holds one', () => {
  assert.ok(canHold(piece('amulet', ITEMS)));
  assert.ok(!canHold(piece('longsword', ITEMS)));
  assert.ok(canHold(piece({ uid: 'a', id: 'longsword', r: 2 }, ITEMS)));
  assert.ok(!canHold(piece('axe3', ITEMS)) && !canHold(null));
});
test('gems: set, swap and take out, and no gem is ever lost', () => {
  const s = {
    inv: ['sword', 'amulet'],
    equip: { weapon: 'sword', trinket: 'amulet' },
    mats: { gem_str1: 1, gem_int2: 1, wood: 3 },
  };
  const before = JSON.stringify(s);
  const a = setGem('amulet', 'gem_str1', s, ITEMS, 'k');
  assert.equal(JSON.stringify(s), before, 'the inputs are left alone');
  assert.deepEqual(a.inv, ['sword', { uid: 'amulet#k', id: 'amulet', r: 2, ilvl: 12, gem: 'gem_str1' }]);
  assert.equal(a.equip.trinket, 'amulet#k', 'still worn');
  assert.deepEqual(a.mats, { gem_int2: 1, wood: 3 });
  // its bonus still counts, and the gem on top of the amulet's own points
  assert.deepEqual(ownPieceFx(a, ITEMS), { all: 5 });
  assert.deepEqual(gearPoints(a, ITEMS), { CHA: 3, STR: 2 });
  const b = setGem('amulet#k', 'gem_int2', { ...s, ...a }, ITEMS);
  assert.deepEqual(b.mats, { gem_str1: 1, wood: 3 });
  assert.deepEqual(gearPoints(b, ITEMS), { CHA: 3, INT: 4 });
  const c = setGem('amulet#k', '', { ...s, ...b }, ITEMS);
  assert.deepEqual(c.mats, { gem_str1: 1, gem_int2: 1, wood: 3 });
  assert.ok(!('gem' in c.inv[1]));
});
test('gems: refused without the gem, in plain gear, or when there is nothing to take out', () => {
  const s = { inv: ['sword', 'amulet'], equip: {}, mats: { gem_str1: 1 } };
  assert.equal(setGem('amulet', 'gem_str2', s, ITEMS), null);
  assert.equal(setGem('sword', 'gem_str1', s, ITEMS), null);
  assert.equal(setGem('amulet', '', s, ITEMS), null);
  assert.equal(setGem('nothing', 'gem_str1', s, ITEMS), null);
  assert.equal(setGem('amulet', 'wood', { ...s, mats: { wood: 5 } }, ITEMS), null);
});
test('gems: one stays in a piece that is improved', () => {
  const e = { ...newPiece('set_crag_metal_chest', 2, 12, 'q'), gem: 'gem_end1' };
  const s = { inv: [e], equip: { chest: e.uid }, mats: { ore: 9, ingot: 9, trophy: 1 }, gold: 999 };
  const p = piece(e, ITEMS),
    out = improveApply(e.uid, p, improveCost(p, ITEMS[p.id]), s, 'z');
  assert.equal(out.inv[0].r, 3);
  assert.equal(out.inv[0].gem, 'gem_end1');
});
test('gems: a wrong gem in a save is ignored, and points off means gems off', () => {
  assert.ok(!('gem' in piece({ uid: 'a', id: 'amulet', gem: 'gem_bad' }, ITEMS)));
  const p = piece({ uid: 'a', id: 'amulet', gem: gemId('STR', 1) }, ITEMS);
  assert.deepEqual(piecePoints(p, 0), {});
});

test('nothing here reaches a real-life quest', () => {
  for (const f of ['rules.js', 'board.js', 'kid.js'])
    assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /(tools|gems|ferry)(-rules)?\.js/);
});
