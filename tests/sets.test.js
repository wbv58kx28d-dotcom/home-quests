// Armour sets (docs/plans/16-armour-sets.md): the generated catalogue, costs, the set bonus, improving.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { piece, piecePoints, wornPieces } from '../gear-rules.js';
import { craftCheck } from '../craft-rules.js';
import { dropPool } from '../combat-rules.js';
import {
  IMPROVE_MAX,
  SET_REGIONS,
  improveApply,
  improveCheck,
  improveCost,
  setBonus,
  setCost,
  setCount,
  setFx,
  setItems,
  setRecipes,
  storyTeaches,
  upgradeFor,
} from '../sets-rules.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WS = { tailor: { prof: 'fellow' }, tannery: { prof: 'hearth' }, forge: { prof: 'tink' } };
const ITEMS = setItems();
const CRAFT = setRecipes(WS);
const REGIONS = [
  { id: 'vale', bonus: 'hearth' },
  { id: 'wood', bonus: 'lore' },
  { id: 'crag', bonus: 'tink' },
];

test('84 items, each with its icon file, a slot, stats and a set', () => {
  const all = Object.values(ITEMS);
  assert.equal(all.length, 84);
  for (const x of all) {
    assert.ok(existsSync(join(ROOT, 'art/icons', x.ic + '.png')), `no icon ${x.ic}`);
    assert.ok(['head', 'chest', 'hands', 'feet'].includes(x.slot));
    assert.ok(x.st.length >= 1 && x.set && x.r === 1);
  }
  assert.equal(ITEMS.set_vale_cloth_head.n, 'Hearthguard hood');
  assert.equal(ITEMS.set_peaks_metal_feet.lv, 25);
});

test('set pieces are never monster drops', () => {
  assert.equal(dropPool(ITEMS, { tier: 3, regionLv: 30 }).length, 0);
});

test('an Uncommon piece carries stat points from its level', () => {
  const p = piece('set_crag_metal_chest', ITEMS);
  assert.deepEqual(piecePoints(p), { END: 1, STR: 1 });
  assert.deepEqual(piecePoints(piece('set_vale_cloth_head', ITEMS)), { INT: 1 });
});

test('84 recipes: region material, type base, taught by the story', () => {
  assert.equal(Object.keys(CRAFT).length, 84);
  assert.deepEqual(setCost('vale', 'metal', 'chest'), { mats: { herb: 3, ingot: 3 }, gold: 39 });
  assert.deepEqual(setCost('vale', 'cloth', 'chest').mats, { herb: 3, leather: 1 });
  assert.deepEqual(setCost('crag', 'metal', 'head'), { mats: { ore: 2, ingot: 2 }, gold: 92 });
  const r = CRAFT['c-set_vale_leather_feet'];
  assert.equal(r.how, 'story');
  assert.equal(r.prof, 'hearth');
  assert.equal(r.item, 'set_vale_leather_feet');
  const ids = storyTeaches('vale');
  assert.equal(ids.length, 12);
  assert.ok(ids.every(id => CRAFT[id]?.set === 'vale'));
  assert.deepEqual(storyTeaches('nowhere'), []);
});

test('a set piece can be made at a basic workshop once the recipe is known', () => {
  const r = CRAFT['c-set_vale_leather_feet'];
  const ctx = { known: [], mats: { herb: 2, leather: 2 }, gold: 100, skill: {}, tierHere: 1, owned: [] };
  assert.deepEqual(
    craftCheck(r, ctx).map(m => m.k),
    ['recipe'],
  );
  assert.deepEqual(craftCheck(r, { ...ctx, known: [r.id] }), []);
  // later regions ask for skill in the workshop's profession
  const c = CRAFT['c-set_crag_metal_head'];
  const miss = craftCheck(c, { known: [c.id], mats: { ore: 2, ingot: 2 }, gold: 500, skill: { tink: 5 }, tierHere: 1 });
  assert.deepEqual(miss, [{ k: 'skill', need: 20, have: 5 }]);
});

test('the set bonus counts a region across types', () => {
  const state = {
    inv: ['set_vale_cloth_head', 'set_vale_metal_chest', 'set_wood_leather_feet'],
    equip: { head: 'set_vale_cloth_head', chest: 'set_vale_metal_chest', feet: 'set_wood_leather_feet' },
  };
  const c = setCount(wornPieces(state, ITEMS), ITEMS);
  assert.deepEqual(c, { vale: 2, wood: 1 });
  assert.deepEqual(setFx(c, REGIONS), { hearth: 5 });
  assert.deepEqual(setBonus('vale', 1, 'hearth'), {});
  assert.deepEqual(setBonus('vale', 3, 'hearth'), { hearth: 5 });
  assert.deepEqual(setBonus('vale', 4, 'hearth'), { hearth: 10, 'trip:vale': 1 });
});

test('improving to Rare: needs the step, the speciality town, skill, materials and gold', () => {
  const p = piece('set_vale_metal_chest', ITEMS);
  const cost = improveCost(p, ITEMS[p.id]);
  assert.deepEqual(cost, { to: 2, mats: { herb: 4, ingot: 2 }, gold: 80, skill: 20, ws: 'forge', up: 'up-vale-2' });
  const full = { known: ['up-vale-2'], mats: { herb: 4, ingot: 2 }, gold: 80, skill: 20, tierHere: 3 };
  assert.deepEqual(improveCheck(cost, full), []);
  assert.deepEqual(
    improveCheck(cost, { ...full, known: [], tierHere: 1, skill: 3, mats: { herb: 1 }, gold: 0 }).map(m => m.k),
    ['recipe', 'town', 'skill', 'mat', 'mat', 'gold'],
  );
});

test('an improved piece keeps its place and stays worn; Rare is the top for now', () => {
  const s = {
    inv: ['sword', 'set_vale_metal_chest'],
    equip: { chest: 'set_vale_metal_chest', weapon: 'sword' },
    mats: { herb: 5, ingot: 2 },
    gold: 100,
  };
  const p = piece('set_vale_metal_chest', ITEMS);
  const out = improveApply(p.key, p, improveCost(p, ITEMS[p.id]), s, 'abc');
  assert.deepEqual(out.inv, ['sword', { uid: 'set_vale_metal_chest#abc', id: 'set_vale_metal_chest', r: 2, ilvl: 1 }]);
  assert.equal(out.equip.chest, 'set_vale_metal_chest#abc');
  assert.equal(out.equip.weapon, 'sword');
  assert.deepEqual(out.mats, { herb: 1 });
  assert.equal(out.gold, 20);
  assert.equal(s.inv[1], 'set_vale_metal_chest'); // the input is untouched
  const rare = piece(out.inv[1], ITEMS);
  // Rare to Epic is live too and needs a Guardian trophy from Cloudclimb Tower; Legendary is not reachable yet
  assert.equal(IMPROVE_MAX, 3);
  const toEpic = improveCost(rare, ITEMS[rare.id]);
  assert.equal(toEpic.to, 3);
  assert.equal(toEpic.mats.trophy, 1);
  assert.equal(toEpic.up, 'up-vale-3');
  const epic = { ...rare, r: 3 };
  assert.equal(improveCost(epic, ITEMS[epic.id]), null);
  assert.deepEqual(improveCheck(null, {}), [{ k: 'max' }]);
});

test('a boss step teaches the Rare step of a told region in that skill', () => {
  assert.equal(upgradeFor('hearth', REGIONS, [], []), null); // story not told
  assert.deepEqual(upgradeFor('hearth', REGIONS, ['vale'], []), { region: 'vale', r: 2, id: 'up-vale-2' });
  assert.deepEqual(upgradeFor('hearth', REGIONS, ['vale'], ['up-vale-2']), { region: 'vale', r: 3, id: 'up-vale-3' });
  assert.equal(upgradeFor('hearth', REGIONS, ['vale'], ['up-vale-2', 'up-vale-3']), null);
  assert.equal(upgradeFor('bard', REGIONS, ['vale'], []), null);
});

test('every region has a set and a colour', () => {
  assert.equal(SET_REGIONS.length, 7);
  for (const s of SET_REGIONS) assert.match(s.c, /^#[0-9a-f]{6}$/);
});
