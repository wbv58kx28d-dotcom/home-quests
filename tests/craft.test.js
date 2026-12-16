import test from 'node:test';
import assert from 'node:assert/strict';
import {
  craftApply,
  craftCheck,
  knows,
  marketPrice,
  monsterLoot,
  nextRecipe,
  PROF_WORKSHOPS,
  REGION_MAT,
  workshopsIn,
} from '../craft-rules.js';
import { MAT_TIER } from '../gather-rules.js';
import { loadSite } from './load.js';

const plank = {
  id: 'plank',
  ws: 'sawmill',
  tier: 1,
  out: 'plank',
  cnt: 1,
  mats: { wood: 2 },
  gold: 2,
  how: 'start',
  prof: 'hearth',
  skill: 0,
};
const sword = {
  id: 'c-ls',
  ws: 'forge',
  tier: 2,
  out: 'longsword',
  item: 'longsword',
  cnt: 1,
  mats: { ingot: 4 },
  gold: 90,
  how: 'boss',
  prof: 'tink',
  skill: 20,
};
const ok = {
  known: [],
  mats: { wood: 4, ingot: 5 },
  gold: 100,
  skill: { tink: 25, hearth: 1 },
  tierHere: 3,
  owned: [],
  room: 10,
};
const kinds = m => m.map(x => x.k);

test('workshopsIn: Hearthstead makes tier 1 of everything, speciality towns every tier', () => {
  const at = { hearth: ['forge', 'kitchen'], anvil: ['forge'] };
  assert.deepEqual(workshopsIn('hearth', at), { forge: 1, kitchen: 1 });
  assert.deepEqual(workshopsIn('anvil', at), { forge: 3 });
  assert.deepEqual(workshopsIn('nowhere', at), {});
});

test('craftCheck: says what is missing', () => {
  assert.deepEqual(craftCheck(plank, ok), []);
  assert.deepEqual(kinds(craftCheck(sword, ok)), ['recipe']);
  assert.deepEqual(craftCheck(sword, { ...ok, known: ['c-ls'] }), []);
  assert.deepEqual(kinds(craftCheck(sword, { ...ok, known: ['c-ls'], tierHere: 1 })), ['town']);
  assert.deepEqual(kinds(craftCheck(sword, { ...ok, known: ['c-ls'], tierHere: 0 })), ['workshop']);
  assert.deepEqual(craftCheck(sword, { ...ok, known: ['c-ls'], skill: { tink: 7 } }), [
    { k: 'skill', need: 20, have: 7 },
  ]);
  assert.deepEqual(craftCheck(plank, { ...ok, mats: { wood: 1 } }), [{ k: 'mat', mat: 'wood', need: 2, have: 1 }]);
  assert.deepEqual(kinds(craftCheck(plank, { ...ok, gold: 1 })), ['gold']);
  assert.deepEqual(kinds(craftCheck(sword, { ...ok, known: ['c-ls'], owned: ['longsword'] })), ['owned']);
  assert.deepEqual(kinds(craftCheck(sword, { ...ok, known: ['c-ls'], itemOk: () => false })), ['off']);
  // refining shrinks the pack (2 wood -> 1 plank), so it works with a full pack; a 1 -> 2 recipe would not
  assert.deepEqual(craftCheck(plank, { ...ok, room: 0 }), []);
  assert.deepEqual(kinds(craftCheck({ ...plank, cnt: 3 }, { ...ok, room: 0 })), ['room']);
});

test('craftApply: takes materials and gold, gives the result, leaves the inputs alone', () => {
  const mats = { wood: 2, fish: 1 };
  assert.deepEqual(craftApply(plank, mats, 10), { mats: { fish: 1, plank: 1 }, gold: 8, item: '' });
  assert.deepEqual(mats, { wood: 2, fish: 1 });
  assert.deepEqual(craftApply(sword, { ingot: 5 }, 100), { mats: { ingot: 1 }, gold: 10, item: 'longsword' });
});

test('knows and nextRecipe: starting recipes are known; a boss step teaches the lowest tier first', () => {
  const craft = {
    a: { id: 'a', ws: 'forge', tier: 3, how: 'boss' },
    b: { id: 'b', ws: 'forge', tier: 2, how: 'boss' },
    c: { id: 'c', ws: 'kitchen', tier: 2, how: 'boss' },
    d: { id: 'd', ws: 'forge', tier: 1, how: 'start' },
  };
  assert.equal(knows(craft.d, []), true);
  assert.equal(knows(craft.b, []), false);
  assert.equal(nextRecipe('tink', craft, []).id, 'b');
  assert.equal(nextRecipe('iron', craft, ['b']).id, 'a');
  assert.equal(nextRecipe('tink', craft, ['a', 'b']), null);
  assert.equal(nextRecipe('cook', craft, []).id, 'c');
  assert.equal(nextRecipe('nope', craft, []), null);
});

test('marketPrice: sells everything, buys only tiers 1 and 2', () => {
  assert.deepEqual(marketPrice(1), { sell: 2, buy: 10 });
  assert.deepEqual(marketPrice(2), { sell: 4, buy: 20 });
  assert.deepEqual(marketPrice(3), { sell: 8, buy: 0 });
  assert.deepEqual(marketPrice(0), { sell: 2, buy: 0 });
  assert.deepEqual(marketPrice('r'), { sell: 5, buy: 0 });
});

test('monsterLoot: parts only, plus the region material on the chance', () => {
  const seq = xs => () => xs.shift();
  assert.deepEqual(monsterLoot('crag', seq([0.9, 0.1, 0.99])), { fang: 1 });
  assert.deepEqual(monsterLoot('crag', seq([0.1, 0.1, 0.9, 0.05])), { fang: 1, hide: 1, ore: 1 });
  for (const m of Object.values(REGION_MAT)) assert.ok(MAT_TIER[m], m);
});

test('the live data: every recipe is well formed and can be made somewhere', () => {
  const { g } = loadSite();
  const CRAFT = g('CRAFT'),
    WS = g('WORKSHOPS'),
    AT = g('WORKSHOP_AT'),
    ITEMS = g('ITEMS'),
    MATS = g('MATS'),
    PROF = g('PROF'),
    MEALS = g('MEALS'),
    PLACE = g('PLACE');
  for (const r of Object.values(CRAFT)) {
    assert.ok(WS[r.ws], r.id + ' workshop');
    assert.ok(PROF[r.prof], r.id + ' profession');
    assert.ok(ITEMS[r.out] || MATS[r.out], r.id + ' output');
    assert.ok(r.cnt >= 1 && r.gold >= 0 && [1, 2, 3].includes(r.tier), r.id);
    assert.ok(['start', 'boss'].includes(r.how), r.id + ' how');
    for (const m in r.mats) assert.ok(MATS[m], `${r.id} material ${m}`);
    // a speciality town for every workshop, on the map
    assert.ok(
      Object.keys(AT).some(t => t !== 'hearth' && AT[t].includes(r.ws) && PLACE[t]),
      r.id + ' speciality town',
    );
    if (r.item) assert.ok(ITEMS[r.item].price > r.gold, r.id + ' cheaper than the shop');
  }
  // every profession that has boss steps has something to learn, and each workshop is reachable
  for (const p of Object.keys(PROF_WORKSHOPS)) assert.ok(PROF[p], p);
  for (const k in MEALS) assert.ok(MATS[k] && CRAFT[k], k);
  for (const k of g('REFINED')) assert.ok(MATS[k], k);
  assert.ok(g('SHOPS').workshop.flag === 'craft');
  for (const t in g('TOWNS')) assert.ok(g('TOWNS')[t].keep.workshop, t);
});
