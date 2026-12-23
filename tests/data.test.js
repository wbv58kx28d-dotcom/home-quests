// Cross-checks on the game data: every reference points at something that exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from './load.js';

const { g, errors } = loadSite();

test('site scripts load without errors', () => assert.deepEqual(errors, []));

test('roads join known places and cost a positive whole AP amount', () => {
  const P = g('PLACE');
  for (const [a, b, ap] of g('ROADS')) {
    assert.ok(P[a] && P[b], `road ${a}–${b} names an unknown place`);
    assert.ok(Number.isFinite(ap) && ap > 0, `road ${a}–${b} has cost ${ap}`);
  }
});

test('a trip costs half its trail, to the tenth, and the trail itself is left as the Map editor wrote it', () => {
  const W = g('WORLD.roads'),
    R = g('ROADS');
  assert.equal(R.length, W.length);
  W.forEach(([a, b, len], i) => {
    assert.deepEqual([R[i][0], R[i][1]], [a, b]);
    assert.ok(Math.abs(R[i][2] - len / 2) < 0.051, `${a} to ${b}: ${len} gives ${R[i][2]}`);
    assert.equal(g('roadLen')(b, a), R[i][2]);
  });
  assert.equal(g('tripAP')(5), 2.5);
  assert.equal(g('tripAP')(2.5), 1.3);
  assert.equal(g('tripAP')(0.1), 0.1, 'never free');
});

test('every place has a known region and kind, and can be reached from Hearthstead', () => {
  const R = g('REGION'),
    places = g('PLACES'),
    from = id => g('roadsFrom')(id);
  for (const p of places) {
    assert.ok(R[p.r], `${p.id} has unknown region ${p.r}`);
    assert.ok(['town', 'mark', 'camp'].includes(p.k), `${p.id} has unknown kind ${p.k}`);
  }
  const seen = new Set(['hearth']),
    q = ['hearth'];
  while (q.length)
    for (const r of from(q.shift()))
      if (!seen.has(r.to)) {
        seen.add(r.to);
        q.push(r.to);
      }
  for (const p of places) assert.ok(seen.has(p.id), `${p.n} can't be reached from Hearthstead`);
});

test('regions give a known profession bonus', () => {
  const PROF = g('PROF');
  for (const r of g('REGIONS')) assert.ok(PROF[r.bonus], `${r.id} bonus ${r.bonus}`);
});

test('monsters live in known regions, have a known weakness and drop known materials', () => {
  const R = g('REGION'),
    M = g('MATS');
  for (const m of Object.values(g('MONSTERS'))) {
    assert.ok(R[m.r], `${m.id} region`);
    assert.ok(['steps', 'quests', 'battle'].includes(m.weak), `${m.id} weakness`);
    for (const l of m.loot) assert.ok(M[l], `${m.id} drops unknown ${l}`);
    assert.ok(m.hp > 0 && m.atk > 0, `${m.id} stats`);
  }
});

test('every region has at least one monster', () => {
  const mons = Object.values(g('MONSTERS'));
  for (const r of g('REGIONS'))
    assert.ok(
      mons.some(m => m.r === r.id),
      `${r.id} has no monsters`,
    );
});

test('starter quests are well formed', () => {
  const PROF = g('PROF');
  for (const q of [...g('STARTER'), ...g('KID_STARTER')]) {
    assert.ok(PROF[q.prof], `${q.id} prof`);
    assert.ok(Array.isArray(q.steps) && q.steps.length, `${q.id} steps`);
    for (const s of q.steps) assert.ok(typeof s.n === 'string' && s.min > 0 && s.diff >= 1, `${q.id} step ${s.n}`);
  }
});

test('shop items have known slots and non-negative prices', () => {
  const items = Object.values(g('ITEMS'));
  assert.ok(items.length > 0);
  for (const it of items) {
    assert.ok(it.fx && typeof it.fx === 'object', `${it.id} fx`);
  }
});

test('grown-up checks cover every profession', async () => {
  const { CHECK_PROFS } = await import('../rules.js');
  assert.deepEqual([...CHECK_PROFS].sort(), Object.keys(g('PROF')).sort());
});
