import test from 'node:test';
import assert from 'node:assert/strict';
import { battleMul, dropPool, fightCost, regionTier, setting, windBoost } from '../combat-rules.js';
import { loadSite } from './load.js';

test('fightCost: 1 AP by default, a setting, never negative, to the tenth', () => {
  assert.equal(fightCost({}), 1);
  assert.equal(fightCost({ fightAP: 0 }), 0);
  assert.equal(fightCost({ fightAP: 1.26 }), 1.3);
  assert.equal(fightCost({ fightAP: -2 }), 0);
  assert.equal(fightCost({ fightAP: 'x' }), 1);
});

test('battleMul: ×0.75 / ×1 / ×1.25 by challenge, settings override', () => {
  assert.equal(battleMul('easy', {}), 0.75);
  assert.equal(battleMul('medium', {}), 1);
  assert.equal(battleMul('hard', {}), 1.25);
  assert.equal(battleMul(undefined, {}), 1);
  assert.equal(battleMul('hard', { battleHard: 2 }), 2);
  assert.equal(setting({ dropPct: 0 }, 'dropPct'), 0);
  assert.equal(setting({}, 'dropPct'), 8);
});

test('regionTier: highest town tier in the region, else from the region level', () => {
  const places = [
    { id: 'a', k: 'town', r: 'vale' },
    { id: 'b', k: 'town', r: 'crag' },
    { id: 'c', k: 'mark', r: 'peaks' },
  ];
  const towns = { a: { tier: 1 }, b: { tier: 3 } };
  assert.equal(regionTier({ id: 'vale', lv: 1 }, places, towns), 1);
  assert.equal(regionTier({ id: 'crag', lv: 12 }, places, towns), 3);
  assert.equal(regionTier({ id: 'coast', lv: 6 }, places, towns), 2);
  assert.equal(regionTier({ id: 'peaks', lv: 25 }, places, towns), 3);
});

test('dropPool: only unowned gear at or below the tier, never packs, slot filter', () => {
  const items = {
    s1: { id: 's1', tier: 1, lv: 1, slot: 'weapon' },
    s2: { id: 's2', tier: 2, lv: 6, slot: 'weapon' },
    h1: { id: 'h1', tier: 1, lv: 1, slot: 'head' },
    p1: { id: 'p1', tier: 1, lv: 1, slot: 'pack' },
    hi: { id: 'hi', tier: 1, lv: 9, slot: 'weapon' },
  };
  const ids = o => dropPool(items, o).map(x => x.id);
  assert.deepEqual(ids({ tier: 1, regionLv: 1 }), ['s1', 'h1']);
  assert.deepEqual(ids({ tier: 2, regionLv: 6, owned: ['s1'] }), ['s2', 'h1', 'hi']);
  assert.deepEqual(ids({ tier: 1, regionLv: 1, slotOk: sl => sl !== 'head' }), ['s1']);
  assert.deepEqual(ids({ tier: 1, regionLv: 1, owned: [{ id: 's1' }] }), ['h1']);
});

test('windBoost: only on the day it is cast, up to the count', () => {
  assert.equal(windBoost({ day: 'd1', id: 'wind' }, 'd1', true, 3), true);
  assert.equal(windBoost({ day: 'd1', id: 'wind', wind: 2 }, 'd1', true, 3), true);
  assert.equal(windBoost({ day: 'd1', id: 'wind', wind: 3 }, 'd1', true, 3), false);
  assert.equal(windBoost({ day: 'd0', id: 'wind' }, 'd1', true, 3), false);
  assert.equal(windBoost({ day: 'd1', id: 'muse' }, 'd1', false, 3), false);
  assert.equal(windBoost(null, 'd1', true, 3), false);
});

test('the live data: every region gets a shop tier and Vale drops are tier 1', () => {
  const { g } = loadSite();
  const towns = g('TOWNS'),
    places = g('PLACES'),
    regions = g('REGIONS'),
    items = g('ITEMS');
  for (const r of regions) assert.ok([1, 2, 3].includes(regionTier(r, places, towns)), r.id);
  const vale = regions.find(r => r.id === 'vale');
  const pool = dropPool(items, { tier: regionTier(vale, places, towns), regionLv: vale.lv });
  assert.ok(pool.length > 0);
  assert.ok(pool.every(x => x.tier === 1));
  assert.equal(g('SPELLS').wind.fx.wind, 3);
});
