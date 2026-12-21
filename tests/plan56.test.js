import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { craftCheck, recipeShelf } from '../craft-rules.js';
import { loadSite } from './load.js';

const boots = {
  id: 'c-boots',
  tier: 1,
  mats: { leather: 2 },
  gold: 20,
  cnt: 1,
  item: 'boots',
  how: 'start',
  prof: 'hearth',
};
const winged = { ...boots, id: 'c-wingboots', tier: 2, item: 'wingboots', how: 'boss', skill: 20 };
const ctx = o => ({ known: [], mats: { leather: 5 }, gold: 99, skill: { hearth: 25 }, tierHere: 1, owned: [], ...o });
const shelf = (r, o) => recipeShelf(craftCheck(r, ctx(o)));

test('a recipe lands on the shelf that says what to do about it', () => {
  assert.equal(shelf(boots), 'ready');
  assert.equal(shelf(boots, { mats: {} }), 'need');
  assert.equal(shelf(boots, { gold: 0 }), 'need');
  assert.equal(shelf(winged), 'learn');
  assert.equal(shelf(winged, { known: ['c-wingboots'] }), 'away');
  assert.equal(shelf(winged, { known: ['c-wingboots'], tierHere: 3 }), 'ready');
  assert.equal(shelf(winged, { known: ['c-wingboots'], tierHere: 3, skill: {} }), 'need');
});
test('something she owns is never listed as short of materials', () => {
  assert.equal(shelf(boots, { owned: ['boots'] }), 'have');
  assert.equal(shelf(boots, { owned: ['boots'], mats: {}, gold: 0 }), 'have');
});
test('every shop is in one group, and every workshop has a sign with a picture in each of its towns', () => {
  const { g } = loadSite();
  const S = g('SHOPS'),
    AT = g('WORKSHOP_AT');
  const keys = [...g('SIGN_GROUPS')].flatMap(x => [...x[2]]);
  assert.equal(new Set(keys).size, keys.length);
  // the one Workshops sign is what the new signs replace
  assert.deepEqual(
    [...keys].sort(),
    Object.keys(S)
      .filter(k => k !== 'workshop')
      .sort(),
  );
  for (const ws in g('WORKSHOPS')) {
    const s = S['ws_' + ws];
    assert.ok(existsSync(new URL(`../art/icons/${s.ic}.png`, import.meta.url)), s.ic);
    assert.ok(existsSync(new URL(`../art/town/${s.scene}.png`, import.meta.url)), s.scene);
    for (const t in AT) assert.equal(s.at.includes(t), AT[t].includes(ws), `${ws} in ${t}`);
  }
  assert.deepEqual([...S.market.at], [g('MARKET_AT')]);
});
