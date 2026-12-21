import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextAfter, nextOrder, nextPick, readWords, tileKey } from '../kidnext-rules.js';

const T = (kind, id, o = {}) => ({ kind, id, n: id, ...o });
const rows = [
  T('daily', 'd-morning'),
  T('daily', 'd-evening'),
  T('daily', 'd-body'),
  T('rep', 'k-dish'),
  T('step', 'q:0'),
];
const ids = (h, ticked) => nextOrder(rows, h, ticked).map(t => t.id);

test('next quest: the routine that fits the hour leads, the other waits behind the dailies', () => {
  assert.deepEqual(ids(7), ['d-morning', 'd-body', 'd-evening', 'k-dish', 'q:0']);
  assert.deepEqual(ids(14), ['d-body', 'd-morning', 'd-evening', 'k-dish', 'q:0']);
  assert.deepEqual(ids(18), ['d-evening', 'd-body', 'd-morning', 'k-dish', 'q:0']);
  assert.equal(ids(1)[0], 'd-evening'); // past midnight, before the 4 AM reset
});

test('next quest: a started list comes first, except a routine out of its hours', () => {
  assert.equal(ids(18, t => (t.id === 'd-body' ? 1 : 0))[0], 'd-body');
  assert.equal(ids(18, t => (t.id === 'd-morning' ? 2 : 0))[0], 'd-evening');
});

test('next quest: every open quest is in the order once, and an empty board gives none', () => {
  for (let h = 0; h < 24; h++) assert.deepEqual(ids(h).sort(), rows.map(r => r.id).sort());
  assert.deepEqual(nextOrder([], 9), []);
  assert.equal(nextPick([], 'x'), null);
  assert.equal(nextAfter([], 'x'), null);
});

test('something else goes through them all and back to the start; a finished pick falls back to the first', () => {
  const o = nextOrder(rows, 7);
  let t = nextPick(o, '');
  const seen = [];
  for (let i = 0; i < o.length; i++) {
    seen.push(t.id);
    t = nextAfter(o, tileKey(t));
  }
  assert.deepEqual(
    seen,
    o.map(x => x.id),
  );
  assert.equal(t.id, o[0].id);
  assert.equal(nextPick(o, 'daily:gone').id, 'd-morning');
});

test('read to me: the quest, what is left in a list, and the Stars', () => {
  const routine = [
    ['bed', 'Make your bed', '🛏️'],
    ['teeth', 'Brush your teeth', '🪥'],
    ['dress', 'Get dressed', '👕'],
  ];
  const m = T('daily', 'd-morning', { n: 'Morning routine', stars: 2, check: true, routine, note: '1 of 3 done' });
  assert.equal(
    readWords(m, ['bed']),
    'Morning routine. Still to do: Brush your teeth and Get dressed. When it is all done, you get 2 Stars after a grown-up checks.',
  );
  assert.equal(readWords(T('rep', 'x', { n: '🐶 Walk the dog!', stars: 1 })), 'Walk the dog! You get 1 Star.');
  assert.equal(
    readWords(T('step', 'q:0', { n: 'Buy seeds', of: 'Grow a garden' })),
    'Buy seeds. This is part of Grow a garden.',
  );
  assert.match(readWords(T('rep', 'r', { n: 'Reading', note: '4 of 15 minutes to your next ★' })), /next Star\.$/);
});
