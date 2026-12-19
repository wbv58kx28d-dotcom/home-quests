// Admin > edit hero > Reset: ticked groups go back to a fresh save, everything else stays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, RESET_DEFAULT, RESET_GROUPS, resetState, settleAsks } from '../rules.js';

const played = () => ({
  ...fresh(),
  xp: 9000,
  skill: { ...fresh().skill, hearth: 7 },
  stars: 40,
  gold: 500,
  inv: ['sword'],
  prog: { q1: 3 },
  map: { ...fresh().map, at: 'whisper' },
  looks: ['hair:long'],
  prefs: { math: 'hard' },
  favs: ['dishes'],
  grantsDone: ['g1', 'g2'],
  thanked: ['t1'],
  helped: ['h1'],
  asksDone: ['a1'],
  pets: { have: ['dragon'] },
  attic: { rooms: ['bed'] },
  log: [{ t: 'x', xp: 10 }],
});

test('default reset: level 1, no gear, quests or Stars; looks, prefs, paid lists and unknown keys stay', () => {
  const old = played();
  const r = resetState(old);
  assert.equal(r.xp, 0);
  assert.equal(r.skill.hearth, 1);
  assert.equal(r.stars, 0);
  assert.equal(r.gold, 0);
  assert.deepEqual(r.inv, []);
  assert.deepEqual(r.prog, {});
  assert.equal(r.map.at, 'hearth');
  assert.deepEqual(r.log, []);
  assert.equal(r.pets, undefined, 'pets module not loaded here: dropped so mergeState gives the default');
  assert.deepEqual(r.looks, ['hair:long']);
  assert.deepEqual(r.prefs, { math: 'hard' });
  assert.deepEqual(r.favs, ['dishes']);
  assert.deepEqual(r.attic, { rooms: ['bed'] });
  assert.equal(r.home, undefined, 'the home (plan 23) resets by default: dropped so mergeState gives the default');
  assert.deepEqual(r.grantsDone, ['g1', 'g2']);
  assert.deepEqual(r.thanked, ['t1']);
  assert.deepEqual(r.helped, ['h1']);
  r.grantsDone.push('g3');
  assert.deepEqual(old.grantsDone, ['g1', 'g2'], 'a copy, not the old save');
});

test('only the ticked groups reset', () => {
  const r = resetState(played(), ['gear']);
  assert.equal(r.xp, 9000);
  assert.equal(r.stars, 40);
  assert.deepEqual(r.prog, { q1: 3 });
  assert.equal(r.gold, 0);
  assert.deepEqual(r.inv, []);
  const l = resetState(played(), ['looks']);
  assert.deepEqual(l.looks, []);
  assert.equal(l.xp, 9000);
});

test('groups are well formed and no key is in two groups', () => {
  const seen = new Set();
  for (const [id, label, , keys] of RESET_GROUPS) {
    assert.ok(id && label && keys.length);
    for (const k of keys) {
      assert.ok(!seen.has(k), k);
      seen.add(k);
    }
  }
  for (const k of ['grantsDone', 'thanked', 'helped', 'asksDone', 'prefs', 'favs', 'v']) assert.ok(!seen.has(k), k);
  assert.ok(!RESET_DEFAULT.includes('looks'));
});

test('reset of an empty or missing save is a fresh one', () => {
  assert.deepEqual(resetState(undefined), fresh());
  assert.deepEqual(resetState({}), fresh());
});

test('why Stars reset deletes asks: an approved check would pay again into a reset save', () => {
  const r = resetState({ ...played(), asksDone: [] });
  settleAsks(r, [{ id: 'a1', cid: 'k', kind: 'check', status: 'given', stars: 3 }], 'k');
  assert.equal(r.stars, 3);
});
