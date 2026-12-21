// Plan 47: Stars by size, and short repeatables that pay their Stars once a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHORT_MIN, questMin, sizeStars, starOnce, starsFor, starsSized, tickStars } from '../rules.js';

const S = (min, boss) => ({ n: 'x', min, diff: 1, ...(boss ? { boss: true } : {}) });

test('about a Star per 15 minutes, from 1 to 4', () => {
  assert.deepEqual([0, 5, 10, 15, 20, 25, 30, 45, 60, 240].map(sizeStars), [1, 1, 1, 1, 1, 2, 2, 3, 4, 4]);
});
test('a tick list pays by what is in it', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(tickStars), [0, 1, 1, 1, 2, 2, 2]);
});
test('a number a grown-up set always wins; the built-in table wins for everything but tick lists', () => {
  assert.equal(starsSized('q1', { q1: 0 }, { min: 60 }), 0);
  assert.equal(starsSized('q1', { q1: 7 }, { min: 5 }), 7);
  assert.equal(starsSized('d-morning', { 'd-morning': 3 }, { ticks: 6 }), 3);
  assert.equal(starsSized('q1', {}, { min: 45 }), 3);
  assert.equal(starsSized('q1', {}, { min: 5 }), 1);
  assert.equal(starsSized('d-morning', {}, { ticks: 5 }), 2); // the table says 1; the ticks decide
  assert.equal(starsSized('d-mind', {}, { ticks: 2 }), 1);
  assert.equal(starsSized('d-evening', {}, { ticks: 0 }), 0);
  assert.equal(starsSized('k-dinner', {}, { min: 20 }), 2); // Josh's own number for Help make dinner stays
  // nothing to size by: as before
  assert.equal(starsSized('iron', {}, null), starsFor('iron', {}));
  assert.equal(starsSized('q1', {}, { min: 0 }), 1);
  assert.equal(starsSized('book-done', {}, undefined), 5);
});
test('the minutes a quest is sized by', () => {
  assert.equal(questMin({ type: 'repeat', steps: [S(20)] }), 20);
  assert.equal(questMin({ type: 'chain', steps: [S(10), S(20), S(30), S(90, true)] }), 20); // the boss is left out
  assert.equal(questMin({ type: 'chain', steps: [S(45, true)] }), 45);
  assert.equal(questMin({ type: 'chain', steps: [S(10), { ...S(60), gone: true }, S(30)] }), 10);
  assert.equal(questMin({}), 0);
  assert.equal(questMin(null), 0);
});
test('only a repeatable of ten minutes or less pays its Stars once a day', () => {
  assert.equal(SHORT_MIN, 10);
  assert.equal(starOnce({ type: 'repeat', steps: [S(5)] }), true);
  assert.equal(starOnce({ type: 'repeat', steps: [S(10)] }), true);
  assert.equal(starOnce({ type: 'repeat', steps: [S(15)] }), false);
  assert.equal(starOnce({ type: 'daily', steps: [S(5)] }), false); // a daily is once a day already
  assert.equal(starOnce({ type: 'once', steps: [S(5)] }), false);
  assert.equal(starOnce({ type: 'repeat', steps: [] }), false);
});
