// The Star follow-ups (docs/plans/49-star-cap.md, "Paid once"): a finished book, the same real thing in two places,
// and the words for a daily the cap has turned into XP and gold.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookStars, tellDone, tellStars } from '../reading-rules.js';
import { starDouble, starMark } from '../questboards-rules.js';
import { paySay, payWords } from '../rules.js';
import { readWords } from '../kidnext-rules.js';

const DAY = 864e5,
  T = 1.8e12;

test('a book logged and then told pays the larger number once', () => {
  const read = {},
    b = { t: 'Matilda', done: true, fin: T };
  assert.equal(bookStars(read, b, 5, T), 5);
  const tell = tellStars([b], 10, 5, T + 2 * DAY);
  assert.deepEqual([tell.stars, tell.paid, tell.book], [5, 5, b]);
  tellDone(read, [b], 10, T + 2 * DAY);
  assert.ok(b.told && !read.told);
  assert.equal(tellStars([b], 10, 5, T + 3 * DAY).stars, 10, 'one book, one telling');
});

test('told first, then the last pages logged: the same total', () => {
  const read = { bank: 3 },
    b = { t: 'Matilda', done: true, fin: T + DAY };
  assert.equal(tellStars([], 10, 5, T).stars, 10);
  tellDone(read, [], 10, T);
  assert.equal(bookStars(read, b, 5, T + DAY), 0);
  assert.deepEqual(read, { bank: 3 }, 'used up');
  assert.equal(bookStars(read, { t: 'Next', done: true }, 5, T + 2 * DAY), 5, 'the next book pays in full');
});

test('a book from long ago, or none, takes nothing off; numbers a grown-up set still work', () => {
  const old = { done: true, fin: T - 30 * DAY, paid: 5 };
  assert.equal(tellStars([old], 10, 5, T).stars, 10);
  assert.equal(tellStars(undefined, 10, 5, T).stars, 10);
  assert.equal(tellStars([{ done: true, fin: T }], 10, 5, T).stars, 5, 'finished before paid was kept');
  assert.equal(tellStars([{ done: true, fin: T, paid: 12 }], 10, 5, T).stars, 0);
  const read = { told: { at: T - 30 * DAY, paid: 10 } };
  assert.equal(bookStars(read, {}, 5, T), 5);
});

const list = (k, n, ...items) => ({ k, n, routine: items.map(i => [i]) });
test('a chore that is in a tick list pays with the list', () => {
  const morning = list('morning', 'Morning routine', 'bed', 'teeth'),
    evening = list('evening', 'Evening routine', 'teeth', 'pet');
  assert.equal(starDouble({ id: 'x1', lib: 'bed' }, [morning]), 'with your Morning routine');
  assert.equal(starDouble({ id: 'x1', n: 'Make your bed' }, [morning]), 'with your Morning routine', 'by its name');
  assert.equal(starDouble({ id: 'x1', lib: 'bed' }, [evening]), '');
  assert.equal(starDouble({ id: 'x2', n: 'Rake leaves' }, [morning, evening]), '');
  // brushing at bedtime is not the morning routine's brushing
  assert.equal(starDouble({ id: 'pm', lib: 'teeth-pm' }, [morning]), '');
  assert.equal(starDouble({ id: 'pm', lib: 'teeth-pm' }, [morning, evening]), 'with your Evening routine');
  assert.equal(starDouble({ id: 'am', lib: 'teeth-am' }, [evening]), '');
});

test('a built-in quest and its library copy pay once a day, two real chores both pay', () => {
  const room = { id: 'k-room' },
    copy = { id: 'q9', lib: 'room' };
  assert.equal(starDouble(copy, [], [starMark(room)]), 'already earned today');
  assert.equal(starDouble(room, [], [starMark(copy)]), 'already earned today');
  assert.equal(starDouble(room, [], [starMark(room)]), '', 'a repeatable never blocks itself');
  assert.equal(starDouble({ id: 'q8', lib: 'room' }, [], [starMark(copy)]), 'already earned today', 'added twice');
  assert.equal(starDouble({ id: 'a', lib: 'hand-wash' }, [], [starMark({ id: 'b', lib: 'dw-load' })]), '');
  assert.equal(starDouble({ id: 'a', lib: 'teeth-pm' }, [], [starMark({ id: 'b', lib: 'teeth-am' })]), '');
  assert.equal(starMark({ id: 'zz', n: 'Something of our own' }), '');
  assert.equal(starDouble({ id: 'zz', n: 'Something of our own' }, undefined, undefined), '');
});

test('the words for a double and for a full cap', () => {
  assert.equal(payWords({ stars: 2, same: '', over: 0 }), '');
  assert.equal(payWords({ stars: 0, same: 'with your Morning routine', over: 0 }), '★ with your Morning routine');
  assert.equal(payWords({ stars: 0, over: 1, xp: 30, gold: 15 }), '★ full: +30 XP, +15 gold');
  assert.equal(payWords({ stars: 1, over: 1, xp: 30, gold: 15 }), '★ 1, +30 XP, +15 gold');
  const say = p => readWords({ n: 'Tidy your room', stars: p.stars, say: paySay(p) });
  assert.equal(say({ stars: 0, over: 1, xp: 30, gold: 15 }), 'Tidy your room. You get 30 XP and 15 gold.');
  assert.equal(say({ stars: 1, over: 1, xp: 30, gold: 15 }), 'Tidy your room. You get 1 Star, 30 XP and 15 gold.');
  assert.equal(
    say({ stars: 0, same: 'with your Morning routine' }),
    'Tidy your room. Its Stars are with your Morning routine.',
  );
  assert.equal(say({ stars: 1 }), 'Tidy your room. You get 1 Star.');
});
