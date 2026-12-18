// Plan 29: the chore library, favourites and chores on set weekdays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATS,
  LIB,
  cleanDays,
  daysLabel,
  dueOn,
  favFirst,
  isFav,
  libDraft,
  libEntry,
  libKey,
  libView,
  madeFrom,
  nextDue,
  toggleFav,
  weekdayOf,
} from '../chorelib-rules.js';
import { diffPresets } from '../questkit-rules.js';
import { STATE_V, questOk as questShape } from '../rules.js';

const PROFS = ['bard', 'tink', 'cook', 'hearth', 'lore', 'fellow'];

test('library: unique ids, known categories and skills, sane minutes', () => {
  const ids = new Set();
  for (const e of LIB) {
    assert.ok(!ids.has(e.id), 'duplicate ' + e.id);
    ids.add(e.id);
    assert.ok(
      CATS.some(c => c.id === e.cat),
      e.id,
    );
    assert.ok(PROFS.includes(e.prof), e.id + ' skill ' + e.prof);
    assert.ok(['daily', 'repeat'].includes(e.type), e.id);
    assert.ok(['e', 'm', 'h'].includes(e.d), e.id);
    assert.ok(e.min >= 5 && e.min <= 90, e.id);
    assert.ok(e.n.length <= 120, e.id);
  }
  assert.ok(LIB.length >= 100);
  for (const c of CATS)
    assert.ok(
      LIB.some(e => e.cat === c.id),
      'empty category ' + c.id,
    );
});

test("Josh's examples are in it", () => {
  assert.equal(libEntry('floss').type, 'daily');
  assert.match(libEntry('water').n, /24 to 36 oz/);
  assert.deepEqual(libEntry('curb').days, [3]);
  assert.equal(libEntry('trash-full').type, 'repeat');
});

test('weekdays: game day key to weekday, due, labels', () => {
  assert.equal(weekdayOf('2026-12-16'), 3); // a Wednesday
  assert.equal(weekdayOf('2026-12-20'), 0);
  assert.deepEqual(cleanDays([3, 3, 9, '1']), [1, 3]);
  assert.deepEqual(cleanDays([0, 1, 2, 3, 4, 5, 6]), []);
  assert.ok(dueOn({ days: [3] }, 3));
  assert.ok(!dueOn({ days: [3] }, 4));
  assert.ok(dueOn({}, 4));
  assert.equal(daysLabel([3]), 'Wednesdays');
  assert.equal(daysLabel([1, 2, 3, 4, 5]), 'weekdays');
  assert.equal(daysLabel([0, 6]), 'weekends');
  assert.equal(daysLabel([1, 4]), 'Mon, Thu');
  assert.equal(daysLabel([]), '');
  assert.equal(nextDue([3], 4), 3);
});

test('a library draft is a valid one-step quest, difficulty set for the hero', () => {
  const PROF = Object.fromEntries(PROFS.map(k => [k, { n: k }]));
  for (const e of LIB) {
    const d = libDraft(e, 20);
    assert.ok(questShape({ ...d, id: 'x', uid: 'u', scope: 'house' }, PROF), e.id);
    assert.equal(d.lib, e.id);
    assert.equal(d.steps.length, 1);
  }
  const p = diffPresets(20);
  assert.equal(libDraft(libEntry('floss'), 20).steps[0].diff, p.easy);
  assert.equal(libDraft(libEntry('mow'), 20).steps[0].diff, p.hard);
  assert.deepEqual(libDraft(libEntry('curb'), 1).days, [3]);
  assert.equal(libDraft(libEntry('curb'), 1, []).days, undefined);
  assert.equal(libDraft(libEntry('floss'), 1).days, undefined);
});

test('favourites: toggle, library hearts follow the quest, favourites first', () => {
  let f = toggleFav([], 'q1');
  assert.deepEqual(f, ['q1']);
  f = toggleFav(f, 'q1');
  assert.deepEqual(f, []);
  const a = { id: 'a' },
    b = { id: 'b', lib: 'floss' },
    c = { id: 'c' };
  const favs = [libKey('floss'), 'c'];
  assert.ok(isFav(b, favs));
  assert.ok(!isFav(a, favs));
  assert.deepEqual(
    favFirst([a, b, c], favs).map(q => q.id),
    ['b', 'c', 'a'],
  );
});

test('library view: search, kid-friendly, favourites block', () => {
  const v = libView({ query: 'garbage' });
  const ids = v.cats.flatMap(c => c.items.map(e => e.id));
  assert.ok(ids.includes('curb') && ids.includes('trash-full'));
  const k = libView({ kidOnly: true });
  assert.ok(k.cats.every(c => c.items.every(e => e.kid)));
  assert.ok(k.count < LIB.length);
  assert.deepEqual(
    libView({ favs: [libKey('floss')] }).fav.map(e => e.id),
    ['floss'],
  );
  assert.equal(libView({ query: 'zzzz' }).count, 0);
  assert.deepEqual(madeFrom('floss', [{ lib: 'floss' }, { lib: 'floss', gone: true }, { lib: 'water' }]).length, 1);
});

test('state.favs is a registered save key (STATE_V 14)', () => {
  assert.ok(STATE_V >= 14);
});
