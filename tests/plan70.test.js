import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aroundToday, feedWith, palsLeft, sameTown } from '../pal-rules.js';
import { reactTap } from '../feed-rules.js';

const at = (name, at, to = '', days = {}) => ({ name, state: { map: { at, to }, days } });
const TOWNS = { hearth: {}, mill: {} };
const chars = {
  a: at('Dad', 'hearth'),
  b: at('Mia', 'hearth', '', { '2026-12-22': 2 }),
  c: at('Sam', 'hearth', 'mill'),
  d: at('Jo', 'mill'),
  e: { name: 'New' },
};

test('only heroes standing in the same town are offered', () => {
  assert.deepEqual(sameTown(chars, 'a', { at: 'hearth', to: '' }, TOWNS), { town: 'hearth', ids: ['b'] }); // Sam is on the road
  assert.equal(sameTown(chars, 'a', { at: 'hearth', to: 'mill' }, TOWNS), null);
  assert.equal(sameTown(chars, 'a', { at: 'cave', to: '' }, TOWNS), null);
});
test('around today means something done in the game today', () => {
  assert.equal(aroundToday(chars.b, '2026-12-22'), true);
  assert.equal(aroundToday(chars.b, '2026-12-23'), false);
  assert.equal(aroundToday(chars.e, '2026-12-22'), false);
});
test('a pick lasts for one quest with them, and Undo brings it back', () => {
  const pick = { who: 'a', day: '2026-12-22', ts: 100, ids: ['b', 'd'] },
    left = (log, o = {}) => palsLeft(pick, { who: 'a', day: '2026-12-22', log, chars, ...o });
  assert.deepEqual(left([]), ['b', 'd']);
  assert.deepEqual(left([{ ts: 99, party: 'Mia' }]), ['b', 'd']); // before the pick
  assert.deepEqual(left([{ ts: 120, party: '' }]), ['b', 'd']); // a quest alone
  assert.deepEqual(left([{ ts: 120, party: 'Mia' }]), ['d']);
  assert.deepEqual(left([{ ts: 120, party: 'Mia, Jo' }]), []);
  assert.deepEqual(left([], { day: '2026-12-23' }), []);
  assert.deepEqual(left([], { who: 'b' }), []); // another hero on the same device
  assert.deepEqual(palsLeft(null, { who: 'a', day: '', log: [], chars }), []);
});
test('a joint feed line names heroes who exist, and none of them reacts to it', () => {
  const line = { cid: 'a', with: ['b', 'a', 'gone', 'b'] };
  assert.deepEqual(feedWith(line, chars), ['b']);
  assert.deepEqual(feedWith({ cid: 'a' }, chars), []);
  assert.equal(reactTap(line, 'b', 'cheer'), '');
  assert.equal(reactTap(line, 'd', 'cheer'), 'set');
});
