// Main towns and villages (docs/plans/69-towns-villages.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyList, worldText } from '../editor-rules.js';
import { spotAt } from '../gather-rules.js';
import { elitePlace, ELITES } from '../rank-rules.js';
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
// the map as it is, and as docs/MAP-PLACES.md leaves it
const world = JSON.parse(JSON.stringify(g('WORLD')));
const list = readFileSync(new URL('../docs/MAP-PLACES.md', import.meta.url), 'utf8');
const after = applyList(list, world, g('REGIONS'));

test('villages are camps or landmarks on the map, each with a real workshop, one to three a region', () => {
  const n = {};
  for (const [id, list] of Object.entries(g('VILLAGES'))) {
    const p = after.world.places.find(p => p.id === id);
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

test('with the place list on the map every region has one main town and a village, and every material a spot', () => {
  assert.deepEqual(after.errors, []);
  const { places } = after.world,
    V = g('VILLAGES');
  for (const r of g('REGIONS')) {
    const mine = places.filter(p => p.r === r.id);
    assert.equal(mine.filter(p => p.k === 'town').length, 1, r.id);
    assert.ok(
      mine.some(p => V[p.id]),
      r.id,
    );
    assert.equal(elitePlace(r.id, places), ELITES[r.id].at, 'its Elite stays where it is said to be');
  }
  const at = id => spotAt(places.find(p => p.id === id))?.mat;
  assert.equal(at('timberholl'), 'wood');
  assert.equal(at('moss'), undefined);
  assert.equal(at('moon'), 'crystal');
});
test('the place list leaves every place in reach of Hearthstead, and running it again changes nothing', () => {
  const { places, roads } = after.world,
    seen = new Set(['hearth']);
  for (let n = 0; n !== seen.size;) {
    n = seen.size;
    for (const [a, b] of roads) if (seen.has(a) || seen.has(b)) seen.add(a).add(b);
  }
  assert.equal(seen.size, places.length);
  const again = applyList(list, after.world, g('REGIONS'));
  assert.deepEqual(again.errors, []);
  assert.deepEqual(again.changes, []);
  const t = worldText(after.world);
  assert.deepEqual(JSON.parse(t.slice(t.indexOf('{"v"')).replace(/;\s*$/, '')).places, places);
});
test('spot and town lines say what they cannot read', () => {
  const md = '```\n# none\n```\n```after\nspot Hearthstead, cheese\nspot Nowhere, wood\ntown Nowhere\n```';
  assert.equal(applyList(md, world, g('REGIONS')).errors.length, 3);
});
