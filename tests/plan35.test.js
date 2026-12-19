// Quest types (docs/plans/35-quest-types.md): the fixed order, the fold memory and the header's status line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES,
  TYPE_ORDER,
  countLine,
  foldAll,
  foldRead,
  foldSet,
  isOpen,
  leftLine,
  subGroups,
  typeList,
} from '../questtypes-rules.js';

test('the eleven types, in the order the board shows them', () => {
  assert.deepEqual(TYPE_ORDER, [
    'daily',
    'fest',
    'rep',
    'read',
    'lesson',
    'song',
    'cook',
    'chain',
    'path',
    'pet',
    'offer',
  ]);
  assert.deepEqual(
    TYPE_ORDER.map(k => TYPES[k][0]),
    [
      'Dailies',
      'Festival quests',
      'Repeatables',
      'Reading',
      'Lessons',
      'Songbook',
      'Recipes',
      'Quest chains',
      'Paths',
      'Pet quest',
      'Offers',
    ],
  );
  for (const k of TYPE_ORDER) assert.ok(TYPES[k][1] && TYPES[k][2], k + ' has a meaning and a picture');
});

test('a type she never touched is open when something is due, folded otherwise', () => {
  assert.equal(isOpen({}, 'daily', true), true);
  assert.equal(isOpen({}, 'rep', false), false);
  assert.equal(isOpen(null, 'daily', true), true);
});

test('the device remembers what she folded and opened', () => {
  let s = foldSet({}, 'daily', false);
  assert.equal(isOpen(s, 'daily', true), false, 'folded stays folded even when due');
  s = foldSet(s, 'rep', true);
  assert.equal(isOpen(s, 'rep', false), true);
  assert.deepEqual(foldSet(s, 'nope', true), s, 'an unknown type is not kept');
  assert.deepEqual(foldRead(JSON.stringify(s)), { daily: false, rep: true });
});

test('a broken or strange fold store reads as empty', () => {
  assert.deepEqual(foldRead('not json'), {});
  assert.deepEqual(foldRead(null), {});
  assert.deepEqual(foldRead('[1,2]'), {});
  assert.deepEqual(foldRead('{"daily":"yes","zzz":true,"rep":false}'), { rep: false });
});

test('Open all and Fold all set every type', () => {
  const o = foldAll(true);
  assert.equal(Object.keys(o).length, TYPE_ORDER.length);
  assert.ok(TYPE_ORDER.every(k => isOpen(o, k, false)));
  assert.ok(TYPE_ORDER.every(k => !isOpen(foldAll(false), k, true)));
});

test('the status line on a header', () => {
  assert.equal(leftLine(2, 5), '2 of 5 left');
  assert.equal(leftLine(0, 5), 'All done');
  assert.equal(leftLine(0, 0), '');
  assert.equal(countLine(1, 'quest'), '1 quest');
  assert.equal(countLine(3, 'quest'), '3 quests');
  assert.equal(countLine(2, 'open', 'open'), '2 open');
  assert.equal(countLine(0, 'quest'), '');
});

test('only types with something in them are drawn, in order', () => {
  const l = typeList({
    offer: { body: '<p>x</p>', status: '1 new', due: true },
    daily: { body: '<p>d</p>', status: '1 of 2 left', due: true },
    rep: { body: '' },
    song: {},
  });
  assert.deepEqual(
    l.map(t => t.id),
    ['daily', 'offer'],
  );
  assert.equal(l[0].name, 'Dailies');
  assert.equal(l[1].due, true);
  assert.deepEqual(typeList(null), []);
});

test('sub-categories keep the given order, unknown keys last', () => {
  const g = subGroups(
    [
      { p: 'fellow', n: 1 },
      { p: 'hearth', n: 2 },
      { p: 'zzz', n: 3 },
      { p: 'hearth', n: 4 },
    ],
    x => x.p,
    ['hearth', 'fellow'],
  );
  assert.deepEqual(
    g.map(([k, l]) => [k, l.map(x => x.n)]),
    [
      ['hearth', [2, 4]],
      ['fellow', [1]],
      ['zzz', [3]],
    ],
  );
  assert.deepEqual(
    subGroups(null, x => x),
    [],
  );
});
