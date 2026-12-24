import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAT_TIER, SPOTS, keepStep, nearestSpot, spotAt, spotsFor, unitsFor } from '../gather-rules.js';
import { enterCheck, placeLv } from '../travel-rules.js';
import { readFileSync } from 'node:fs';
import { applyList } from '../editor-rules.js';
import { toolAP, toolNeed } from '../tools-rules.js';
import { loadSite } from './load.js';

// the map as docs/MAP-PLACES.md leaves it: a new place is in the list before the "Build map" run puts it on the map
const withList = g => {
  const r = applyList(
    readFileSync(new URL('../docs/MAP-PLACES.md', import.meta.url), 'utf8'),
    JSON.parse(JSON.stringify(g('WORLD'))),
    g('REGIONS'),
  );
  assert.deepEqual(r.errors, []);
  return r.world;
};

test('spotAt: default spots, costs by tier, the Map editor wins', () => {
  assert.deepEqual(spotAt({ id: 'mill' }), { mat: 'grain', ap: 2, tier: 1, own: false });
  assert.equal(spotAt({ id: 'deepveinmi' }).ap, 3);
  assert.equal(spotAt({ id: 'glasswalk' }, [2, 3, 4.5]).ap, 4.5);
  assert.equal(spotAt({ id: 'hearth' }), null);
  assert.equal(spotAt(null), null);
  // set in the editor: a new spot, a cheaper unit, a spot turned off, an unknown material
  assert.deepEqual(spotAt({ id: 'hearth', gather: { mat: 'fish', ap: 1.5 } }), {
    mat: 'fish',
    ap: 1.5,
    tier: 1,
    own: true,
  });
  assert.equal(spotAt({ id: 'mill', gather: { mat: '' } }), null);
  assert.equal(spotAt({ id: 'mill', gather: { mat: 'mithril' } }), null);
  assert.equal(spotAt({ id: 'mill', gather: { mat: 'grain', ap: 1.23 } }).ap, 1.2);
});

test('every default spot names a material with a tier, at a place on the map', () => {
  const { g } = loadSite();
  const P = Object.fromEntries(withList(g).places.map(p => [p.id, p])),
    M = g('MATS');
  for (const [id, s] of Object.entries(SPOTS)) {
    assert.ok(P[id], `spot ${id} is not on the map`);
    assert.ok(MAT_TIER[s.mat], `${id}: ${s.mat} has no tier`);
    assert.ok(M[s.mat], `${id}: ${s.mat} has no name in MATS`);
  }
});

test('unitsFor: AP compared in tenths, any amount', () => {
  assert.equal(unitsFor(0.1 + 0.2, 0.3), 1);
  assert.equal(unitsFor(5.9, 2), 2);
  assert.equal(unitsFor(6, 2), 3);
  assert.equal(unitsFor(600, 2), 300);
  assert.equal(unitsFor(6, 0), 0);
  assert.equal(unitsFor(-3, 2), 0);
});

test('keepStep: AP flow into units, leftovers carry', () => {
  assert.deepEqual(keepStep(0, 1.5, 2), { units: 0, prog: 1.5 });
  assert.deepEqual(keepStep(1.5, 2.7, 2), { units: 2, prog: 0.2 });
  assert.deepEqual(keepStep(0.1, 0.2, 0.3), { units: 1, prog: 0 });
  assert.deepEqual(keepStep(0, 201, 2), { units: 100, prog: 1 });
});

test('placeLv: the higher of place and region; enterCheck uses meets()', () => {
  assert.equal(placeLv({ id: 'a' }, 4), 4);
  assert.equal(placeLv({ id: 'a', lv: 6 }, 4), 6);
  assert.equal(placeLv({ id: 'a', lv: 2 }, 4), 4);
  assert.equal(placeLv({ id: 'a', lv: 'x' }, 4), 4);
  assert.equal(enterCheck({ lv: 5 }, { lv: 6 }, 4).ok, false);
  assert.equal(enterCheck({ lv: 6 }, { lv: 6 }, 4).ok, true);
});

test('packs: sold at the Outfitter, never dropped as plain gear', () => {
  const { g } = loadSite();
  const I = g('ITEMS'),
    S = g('SHOPS');
  for (const id of ['trailpack', 'explorerpack']) {
    assert.equal(I[id].slot, 'pack');
    assert.ok(I[id].fx.apcap > 0, 'a pack is worth wearing: more room in the AP pool');
    assert.match(g('fxText')(I[id].fx), /room in your AP pool/);
  }
  assert.ok(S.outfit.gather.includes('pack'));
  assert.ok(g('GATHER_SLOTS').pack);
  assert.ok(!g('SLOTS').pack, 'packs stay out of the old gear view');
});

test('M7 fog by place: holes at visited places, along walked trails and where she stands', async () => {
  const { fogHoles, FOG_R } = await import('../travel-rules.js');
  const place = { a: { x: 10, y: 10 }, b: { x: 110, y: 10 }, c: { x: 300, y: 300 } };
  const pts = (p, q) => [
    [place[p].x, place[p].y],
    [(place[p].x + place[q].x) / 2, 10],
    [place[q].x, place[q].y],
  ];
  const roads = [
    ['a', 'b', 5],
    ['b', 'c', 9],
  ];
  const h = fogHoles({ visited: ['a', 'b', 'gone'], roads, place, here: [60, 10], pts });
  assert.deepEqual(h.slice(0, 2), [
    [10, 10, FOG_R.place],
    [110, 10, FOG_R.place],
  ]);
  assert.ok(
    h.some(([x, , r]) => x === 60 && r === FOG_R.road),
    'the walked trail clears',
  );
  assert.ok(!h.some(([x]) => x === 205), 'a trail to an unvisited place stays misty');
  assert.deepEqual(h.at(-1), [60, 10, FOG_R.here]);
  assert.deepEqual(fogHoles({}), []);
});

test('the "I need" resources: every material has a place, and the nearest open one is shown', () => {
  const { g } = loadSite();
  const PLACES = g('PLACES'),
    P = g('PLACE'),
    roads = g('ROADS');
  for (const mat of Object.keys(MAT_TIER)) assert.ok(spotsFor(mat, PLACES).length, `${mat} is nowhere on the map`);
  assert.deepEqual([...spotsFor('wood', PLACES)], ['timberholl'], 'a spot turned off in the Map editor is left out');
  const grain = spotsFor('grain', PLACES);
  assert.deepEqual([...grain].sort(), ['mill', 'windmillro']);
  const all = () => true;
  assert.equal(nearestSpot(grain, 'hearth', roads, all), 'mill');
  assert.equal(nearestSpot(grain, 'cross', roads, all), 'windmillro');
  assert.equal(
    nearestSpot(grain, 'cross', roads, id => P[id].r !== 'plains'),
    'mill',
    'a place she can enter comes before a nearer one she cannot',
  );
  assert.equal(nearestSpot(grain, 'windmillro', roads, all), 'windmillro', 'where she stands');
  assert.equal(
    nearestSpot(['deepveinmi'], 'hearth', roads, id => P[id].r === 'vale'),
    'deepveinmi',
    'shut to her: still shown',
  );
  assert.equal(nearestSpot([], 'hearth', roads, all), '');
});

test('iron ore: a small spot in each of the first four regions, open to a new hero, and Deepvein Mine stays the best', () => {
  const { g } = loadSite();
  const { places, roads } = withList(g),
    P = Object.fromEntries(places.map(p => [p.id, p])),
    ore = spotsFor('ore', places);
  assert.deepEqual(ore.map(id => P[id].r).sort(), ['coast', 'crag', 'plains', 'vale', 'wood']);
  const best = spotAt(P.deepveinmi).ap;
  for (const id of ore.filter(id => id !== 'deepveinmi')) {
    const s = spotAt(P[id]);
    assert.ok(!P[id].req && !s.req.st, `${id} asks for a stat`);
    assert.equal(toolNeed(s), 0, `${id} asks for a tool`);
    // the same pick always gets it cheaper at the mine
    for (const pick of [1, 2, 3])
      assert.ok(toolAP(s.ap, 0, pick) > toolAP(best, toolNeed(spotAt(P.deepveinmi)), pick), `${id}, pick ${pick}`);
  }
  assert.equal(spotAt(P.rustrockqu, [2, 5, 9]).ap, 6, 'it follows the Admin price of its tier');
  assert.equal(spotAt({ id: 'tide', gather: { mat: 'ore', ap: 2 } }).ap, 2, 'the Map editor wins');
  // the "I need" filter: a new hero is sent to the quarry, and one in a later region to that region's own
  const vale = id => P[id].r === 'vale',
    all = () => true;
  assert.equal(nearestSpot(ore, 'hearth', roads, vale), 'rustrockqu');
  assert.equal(nearestSpot(ore, 'moss', roads, all), 'glimmercov');
  assert.equal(nearestSpot(ore, 'brine', roads, all), 'tide');
  assert.equal(nearestSpot(ore, 'cross', roads, all), 'wayfarersr');
});
