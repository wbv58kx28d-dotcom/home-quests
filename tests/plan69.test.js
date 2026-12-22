// Main towns and villages (docs/plans/69-towns-villages.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withBasics, workshopsIn } from '../craft-rules.js';
import { TOWN_SHOPS } from '../map3d-shops.js';
import { loadSite } from './load.js';

const { g } = loadSite();

test('withBasics adds tier 1 workshops and never lowers one that is there', () => {
  assert.deepEqual(withBasics({ forge: 3 }, ['forge', 'kitchen']), { forge: 3, kitchen: 1 });
  assert.deepEqual(withBasics({}, []), {});
});
test('every main town makes everything at tier 1, and its speciality at every tier', () => {
  const all = Object.keys(g('WORKSHOPS')),
    AT = g('WORKSHOP_AT');
  for (const p of g('PLACES').filter(p => p.k === 'town')) {
    const has = withBasics(workshopsIn(p.id, AT), all);
    assert.deepEqual(Object.keys(has).sort(), [...all].sort(), p.id);
    if (p.id !== 'hearth') for (const w of AT[p.id] || []) assert.equal(has[w], 3, `${p.id} ${w}`);
  }
});
test('villages are camps or landmarks on the map, each with a real workshop, one to three a region', () => {
  const n = {};
  for (const [id, list] of Object.entries(g('VILLAGES'))) {
    const p = g('PLACE')[id];
    assert.ok(p && p.k !== 'town', id);
    assert.ok(list.length && list.every(w => g('WORKSHOPS')[w]), id);
    n[p.r] = (n[p.r] || 0) + 1;
  }
  for (const r in n) assert.ok(n[r] <= 3, r);
});
test('a village on the 3D map has the building of each of its workshops', () => {
  for (const [id, list] of Object.entries(TOWN_SHOPS)) {
    const V = g('VILLAGES')[id];
    if (V)
      assert.deepEqual(
        list,
        [...V].map(w => 'ws_' + w),
        id,
      );
    else assert.ok(g('TOWNS')[id], id);
  }
});
