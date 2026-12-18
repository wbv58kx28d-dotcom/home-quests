// Plan 25: reading by the minute. Minutes, pages by kind of book, and the bank that pays a Star.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOK_KINDS,
  READ_MAX,
  READ_STAR_MIN,
  bankLine,
  bankRead,
  bookKind,
  pagesToMin,
  readCfg,
  readSession,
  timerMin,
} from '../reading-rules.js';
import { STATE_V } from '../rules.js';

const cfg = readCfg({});

test('the starting numbers: a Star for 15 minutes, 8 chapter pages or 22 graphic novel pages', () => {
  assert.equal(READ_STAR_MIN, 15);
  assert.deepEqual(cfg, { starMin: 15, pages: { chapter: 8, graphic: 22 } });
  assert.ok(STATE_V >= 11);
});
test('Admin numbers are cleaned', () => {
  assert.deepEqual(readCfg({ readStarMin: 30, readPages: { chapter: 15, graphic: 45 } }), {
    starMin: 30,
    pages: { chapter: 15, graphic: 45 },
  });
  assert.equal(readCfg({ readStarMin: 0 }).starMin, 15);
  assert.equal(readCfg({ readStarMin: 999 }).starMin, 120);
  assert.equal(readCfg({ readPages: { chapter: -3 } }).pages.chapter, 1);
});
test('pages count as minutes by the kind of book', () => {
  assert.equal(pagesToMin(8, 'chapter', cfg), 15);
  assert.equal(pagesToMin(22, 'graphic', cfg), 15);
  assert.equal(pagesToMin(4, 'chapter', cfg), 7.5);
  assert.ok(pagesToMin(10, 'graphic', cfg) < pagesToMin(10, 'chapter', cfg));
  assert.equal(pagesToMin(8, 'nope', cfg), 15); // an unknown kind reads as a chapter book
  assert.equal(bookKind({ kind: 'graphic' }), 'graphic');
  assert.equal(bookKind({}), 'chapter');
  assert.deepEqual(Object.keys(BOOK_KINDS), ['chapter', 'graphic']);
});
test('a session: minutes win, pages stand in when there are none', () => {
  assert.deepEqual(readSession({ min: 20, pages: 3, kind: 'chapter' }, cfg), { min: 20, by: 'min' });
  assert.deepEqual(readSession({ min: 0, pages: 16, kind: 'chapter' }, cfg), { min: 30, by: 'pages' });
  assert.deepEqual(readSession({ min: 0, pages: 0, kind: 'chapter' }, cfg), { min: 0, by: 'pages' });
  assert.equal(readSession({ min: 999 }, cfg).min, READ_MAX);
  assert.equal(readSession({ pages: 5000, kind: 'chapter' }, cfg).min, READ_MAX);
});
test('the bank pays a Star for every 15 minutes and keeps the rest', () => {
  assert.deepEqual(bankRead(0, 10, cfg), { stars: 0, bank: 10 });
  assert.deepEqual(bankRead(10, 5, cfg), { stars: 1, bank: 0 });
  assert.deepEqual(bankRead(12, 40, cfg), { stars: 3, bank: 7 });
  assert.deepEqual(bankRead(7.5, 7.5, cfg), { stars: 1, bank: 0 });
  assert.deepEqual(bankRead(undefined, 0, cfg), { stars: 0, bank: 0 });
  assert.equal(bankLine(7.5, cfg), '7 of 15 minutes to your next ★');
});
test('the timer counts whole minutes, at least one', () => {
  assert.equal(timerMin(0, 20 * 1000), 1);
  assert.equal(timerMin(0, 12 * 60000 + 20000), 12);
  assert.equal(timerMin(0, 10 * 3600 * 1000), READ_MAX);
});
