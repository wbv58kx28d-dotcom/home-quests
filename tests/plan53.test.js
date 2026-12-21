import { test } from 'node:test';
import assert from 'node:assert/strict';
import { andList, heroesIn, joinNames, notePay, plainXP, questNote, questsDue } from '../together-rules.js';
import { helpsDue } from '../recipes-rules.js';

const chars = { a: { name: 'Dad' }, b: { name: 'Mia' }, c: { name: 'Sam, Jr' }, d: { name: 'Mi' } };

test('every hero named in the party line is found, never the finisher or a part of a name', () => {
  assert.deepEqual(heroesIn(joinNames(['Mia', 'Sam, Jr']), chars, 'a'), ['b', 'c']);
  assert.deepEqual(heroesIn('Dad, Mia', chars, 'a'), ['b']);
  assert.deepEqual(heroesIn('Someone else', chars, 'a'), []);
  assert.deepEqual(heroesIn('', chars, 'a'), []);
  assert.equal(andList(['Mia', 'Sam', 'Jo']), 'Mia, Sam and Jo');
});
test('the helper is paid the quest, not the finisher’s own bonuses', () => {
  assert.equal(plainXP(175, { partyMul: 1.25, rested: true }), 70);
  assert.equal(plainXP(70), 70);
});
const ctx = { txt: 'Build a snowman', plain: 70, rawStars: 2, prof: 'fellow', diff: 2, day: true, capped: true };
const note = to =>
  questNote(
    { ...ctx, src: { kind: 'step', id: 'q1', step: 0 } },
    { from: 'a', by: 'Dad', to, toName: chars[to].name, names: ['Mia', 'Mi'], day: '2026-12-21', ts: 1000 },
  );
test('a note says what it pays, who with, and which quest it was', () => {
  const n = note('b');
  assert.deepEqual([n.xp, n.stars, n.with, n.src], [70, 2, 'Dad, Mi', { kind: 'step', id: 'q1', step: 0 }]);
  assert.deepEqual(notePay({ xp: 1e9, stars: -4, ap: 99, prof: 'nope' }, { fellow: 1 }), {
    n: 'A quest together',
    xp: 5000,
    stars: 0,
    ap: 20,
    prof: null,
    st: undefined,
    diff: undefined,
  });
});
test('a note is paid once, to its own hero, and the kitchen helper never pays it', () => {
  const notes = [
    { ...note('b'), id: 'n1' },
    { ...note('d'), id: 'n2' },
    { id: 'k', to: 'b', from: 'a', ts: 1000 },
  ];
  assert.deepEqual(
    questsDue(notes, { to: 'b', done: [], now: 2000 }).map(x => x.id),
    ['n1'],
  );
  assert.deepEqual(questsDue(notes, { to: 'b', done: ['n1'], now: 2000 }), []);
  assert.deepEqual(questsDue(notes, { to: 'b', done: [], now: 1000 + 31 * 864e5 }), []);
  assert.deepEqual(
    helpsDue(notes, { to: 'b', done: [], now: 2000 }).map(x => x.id),
    ['k'],
  );
});
