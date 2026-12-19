import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAT_TIER, SPOTS, keepStep, packAdd, packCap, packUsed, spotAt, unitsFor } from '../gather-rules.js';
import { enterCheck, placeLv } from '../travel-rules.js';
import { loadSite } from './load.js';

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
  const P = g('PLACE'),
    M = g('MATS');
  for (const [id, s] of Object.entries(SPOTS)) {
    assert.ok(P[id], `spot ${id} is not on the map`);
    assert.ok(MAT_TIER[s.mat], `${id}: ${s.mat} has no tier`);
    assert.ok(M[s.mat], `${id}: ${s.mat} has no name in MATS`);
  }
});

test('pack: size, use and Strength', () => {
  assert.equal(packCap(0, 1), 20);
  assert.equal(packCap(0, 4), 23);
  assert.equal(packCap(45, 2), 46);
  assert.equal(packCap(0, 1, 25), 25);
  assert.equal(packUsed({ wood: 3, fish: 2.7, ore: -1, x: 'a' }), 5);
  assert.equal(packUsed(undefined), 0);
});

test('unitsFor: AP compared in tenths, capped by room', () => {
  assert.equal(unitsFor(0.1 + 0.2, 0.3), 1);
  assert.equal(unitsFor(5.9, 2), 2);
  assert.equal(unitsFor(6, 2), 3);
  assert.equal(unitsFor(6, 2, 1), 1);
  assert.equal(unitsFor(6, 0), 0);
  assert.equal(unitsFor(-3, 2), 0);
});

test('keepStep: AP flow into units, leftovers carry, a full pack spills back', () => {
  assert.deepEqual(keepStep(0, 1.5, 2, 10), { units: 0, prog: 1.5, spill: 0, full: false });
  assert.deepEqual(keepStep(1.5, 2.7, 2, 10), { units: 2, prog: 0.2, spill: 0, full: false });
  assert.deepEqual(keepStep(0.1, 0.2, 0.3, 10), { units: 1, prog: 0, spill: 0, full: false });
  assert.deepEqual(keepStep(0, 9, 2, 3), { units: 3, prog: 0, spill: 3, full: true });
  assert.deepEqual(keepStep(0, 1, 2, 0), { units: 0, prog: 0, spill: 1, full: true });
});

test('packAdd: keeps what fits, never touches what is there', () => {
  const mats = { wood: 18 };
  assert.deepEqual(packAdd(mats, { fang: 1, hide: 2 }, 20), { kept: { fang: 1, hide: 1 }, left: { hide: 1 } });
  assert.deepEqual(mats, { wood: 18 });
  assert.deepEqual(packAdd({ wood: 25 }, { fang: 1 }, 20), { kept: {}, left: { fang: 1 } });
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
    assert.ok(I[id].pack > 20);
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
