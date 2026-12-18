// Plan 24: more real-life bridges (routines, songbook, thank-you tokens, printables). Pure rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAR_DEFAULTS, STATE_V, starsFor } from '../rules.js';
import { ROUTINE_ITEMS, ROUTINE_MAX, routineClean, routineIds, routineSave, routinesFor } from '../routines-rules.js';
import { SONG_MAX, songDiff, songLog, songMinutes, songNew, songNext, songStar, songbook } from '../songbook-rules.js';
import { THANK_XP, thankNote, thankReward, thankWords, thanksDue, thanksLeft } from '../thanks-rules.js';
import { certDeed, certPicks, certificate, coupons, questCard, routineChart } from '../print-rules.js';

test('the new Star prices and the save version', () => {
  assert.equal(STATE_V, 10);
  for (const [k, n] of [
    ['d-morning', 1],
    ['d-evening', 1],
    ['song', 1],
    ['song-done', 3],
    ['thanks', 1],
  ]) {
    assert.equal(STAR_DEFAULTS[k], n);
    assert.equal(starsFor(k, {}), n);
  }
  assert.equal(starsFor('thanks', { thanks: 0 }), 0); // a grown-up can price it at nothing
});

// ---------- routines ----------
test("a kid's hero starts with both routines, a grown-up's with none", () => {
  const kid = routinesFor({ kid: true });
  assert.deepEqual(
    kid.map(r => r.id),
    ['d-morning', 'd-evening'],
  );
  assert.deepEqual(
    kid[0].routine.map(i => i[0]),
    ['bed', 'teeth', 'dress', 'bag', 'pet'],
  );
  assert.ok(kid.every(r => r.prof === 'hearth' && r.min === 10 && r.emoji));
  assert.deepEqual(routinesFor({}), []);
  assert.deepEqual(routinesFor(undefined), []);
});
test('a saved list wins, an empty one switches the routine off, junk is dropped', () => {
  const c = { kid: true, routines: { morning: ['shoes', 'nope', 'shoes', 'hair'], evening: [] } };
  const r = routinesFor(c);
  assert.equal(r.length, 1);
  assert.deepEqual(
    r[0].routine.map(i => i[0]),
    ['shoes', 'hair'],
  );
  assert.deepEqual(routineIds({ routines: { morning: 'bed' } }, 'morning'), []); // not a list: the default, and a grown-up has none
  assert.equal(routineClean(ROUTINE_ITEMS.map(i => i[0])).length, ROUTINE_MAX);
  // a grown-up's hero with a list of its own
  assert.equal(routinesFor({ routines: { evening: ['plate'] } })[0].id, 'd-evening');
});
test('ticking a box saves the whole map, in the catalogue order, six at most', () => {
  const kid = { kid: true };
  const a = routineSave(kid, 'morning', 'hair', true);
  assert.deepEqual(a.morning, ['bed', 'teeth', 'dress', 'hair', 'bag', 'pet']);
  assert.deepEqual(a.evening, ['toys', 'table', 'pj', 'teeth', 'pet']); // the routine not touched keeps its order
  assert.deepEqual(routineSave(kid, 'morning', 'bed', false).morning, ['teeth', 'dress', 'bag', 'pet']);
  assert.deepEqual(routineSave(kid, 'morning', 'nope', true).morning, ['bed', 'teeth', 'dress', 'bag', 'pet']);
  let c = { routines: { morning: [] } };
  for (const [id] of ROUTINE_ITEMS) c = { routines: routineSave(c, 'morning', id, true) };
  assert.equal(c.routines.morning.length, ROUTINE_MAX);
  // unticking everything leaves an empty list: off, not back to the starter list
  let k = { kid: true };
  for (const id of ['bed', 'teeth', 'dress', 'bag', 'pet'])
    k = { kid: true, routines: routineSave(k, 'morning', id, false) };
  assert.deepEqual(routineIds(k, 'morning'), []);
  assert.equal(routinesFor(k).length, 1);
});

// ---------- songbook ----------
test('a new song is cleaned and starts as learning', () => {
  assert.equal(songNew({ t: '   ' }), null);
  const s = songNew({ t: '  Ode   to Joy ', inst: '', lvl: 'nope', id: 's1' });
  assert.deepEqual(s, { id: 's1', t: 'Ode to Joy', inst: 'Voice', lvl: 'right', st: 'learn', min: 0, n: 0 });
  assert.equal(songNew({ t: 'x'.repeat(200) }).t.length, 60);
  assert.equal(songNew({ t: 'A', lvl: '' }).lvl, '');
});
test('difficulty follows how hard it is for her, and minutes are clamped', () => {
  assert.equal(songDiff({ lvl: '' }, 10), 10);
  assert.equal(songDiff({ lvl: 'right' }, 10), 13);
  assert.equal(songDiff({ lvl: 'stretch' }, 10), 22);
  assert.equal(songDiff({ lvl: 'stretch' }, 99), 100);
  assert.equal(songDiff({}, 0), 1);
  assert.deepEqual([songMinutes(1), songMinutes(500), songMinutes('x'), songMinutes(22.4)], [5, 120, 15, 22]);
});
test('practice adds up, the Star comes once a day, and the steps go in order', () => {
  const s = songNew({ t: 'Twinkle', inst: 'Piano', id: 's1' });
  assert.equal(songNext(s), ''); // not before a first practice
  songLog(s, 20);
  songLog(s, 1);
  assert.deepEqual([s.min, s.n], [25, 2]);
  assert.equal(songNext(s), 'can');
  s.st = 'can';
  assert.equal(songNext(s), 'perf');
  s.st = 'perf';
  assert.equal(songNext(s), '');
  assert.equal(songStar(1, '', '2026-12-18'), 1);
  assert.equal(songStar(1, '2026-12-18', '2026-12-18'), 0);
  assert.equal(songStar(2, '2026-12-17', '2026-12-18'), 2);
  assert.equal(songStar(0, '', '2026-12-18'), 0);
});
test('the songbook sorts what is open and counts the minutes', () => {
  const B = songbook([
    { id: 'a', t: 'A', st: 'perf', min: 60 },
    { id: 'b', t: 'B', st: 'can', min: 30 },
    { id: 'c', t: 'C', st: 'learn', min: 5 },
    null,
    { id: 'd' },
  ]);
  assert.deepEqual(
    B.open.map(s => s.id),
    ['c', 'b'],
  );
  assert.deepEqual(
    B.done.map(s => s.id),
    ['a'],
  );
  assert.equal(B.minutes, 95);
  assert.equal(B.full, false);
  assert.equal(songbook(Array.from({ length: SONG_MAX }, (_, i) => ({ id: i, t: 'x' }))).full, true);
  assert.deepEqual(songbook(undefined).open, []);
});

// ---------- thank-you tokens ----------
const NOW = Date.UTC(2026, 11, 18, 12);
const DAY = 864e5;
const note = o => ({
  id: 'n1',
  from: 'dad',
  by: 'Dad',
  to: 'mia',
  why: 'kind',
  note: '',
  day: '2026-12-18',
  ts: NOW,
  ...o,
});
test('a note is cleaned, and you cannot thank yourself', () => {
  assert.equal(thankNote({ from: 'a', to: 'a' }), null);
  assert.equal(thankNote({ from: 'a' }), null);
  const n = thankNote({ from: 'a', by: '', to: 'b', why: 'nope', note: ' x '.repeat(100), day: 'd', ts: 5 });
  assert.equal(n.why, 'kind');
  assert.equal(n.by, 'Someone');
  assert.ok(n.note.length <= 80);
  assert.equal(thankWords({ why: 'meal' }), 'for a yummy meal');
  assert.equal(thankWords({ why: 'help', note: 'the  dishes' }), 'for helping me: the dishes');
  assert.equal(thankWords({}), 'for being you');
});
test('one thank-you a day to give', () => {
  const notes = [note(), note({ id: 'n2', from: 'mum' }), note({ id: 'n3', day: '2026-12-17' })];
  assert.equal(thanksLeft(notes, { from: 'dad', day: '2026-12-18' }), 0);
  assert.equal(thanksLeft(notes, { from: 'mia', day: '2026-12-18' }), 1);
  assert.equal(thanksLeft(notes, { from: 'dad', day: '2026-12-19' }), 1);
  assert.equal(thanksLeft(undefined, { from: 'dad', day: 'x' }), 1);
});
test('what a hero is owed: hers, unpaid, fresh, and one from each giver a day', () => {
  const notes = [
    note({ id: 'late', ts: NOW + 5 }), // dad's second today: dropped
    note({ id: 'first', ts: NOW - 5 }),
    note({ id: 'mum', from: 'mum' }),
    note({ id: 'other', to: 'sam' }),
    note({ id: 'self', from: 'mia' }),
    note({ id: 'old', from: 'gran', day: '2026-11-01', ts: NOW - 31 * DAY }),
    note({ id: 'future', from: 'gramps', ts: NOW + 3 * DAY }),
    note({ id: 'yesterday', day: '2026-12-17', ts: NOW - DAY }),
    null,
  ];
  const due = thanksDue(notes, { to: 'mia', done: [], now: NOW }).map(n => n.id);
  assert.deepEqual(due, ['yesterday', 'first', 'mum']);
  assert.deepEqual(
    thanksDue(notes, { to: 'mia', done: ['first'], now: NOW }).map(n => n.id),
    ['yesterday', 'mum'],
  ); // paying the first doesn't let the second through
  assert.deepEqual(thanksDue([], { to: 'mia', now: NOW }), []);
});
test("Stars only from a grown-up's thank-you", () => {
  assert.deepEqual(thankReward(1, { giverKid: false }), { xp: THANK_XP, stars: 1 });
  assert.deepEqual(thankReward(1, { giverKid: true }), { xp: THANK_XP, stars: 0 });
  assert.deepEqual(thankReward(0, { giverKid: false }), { xp: THANK_XP, stars: 0 });
});

// ---------- printables ----------
test('a quest card lists the live steps with the boss last', () => {
  const q = {
    id: 'q1',
    n: 'Learn to ride',
    prof: 'iron',
    steps: [
      { n: 'The big ride', min: 30, diff: 5, boss: true },
      { n: 'Gone', min: 5, diff: 1, x: true },
      { n: 'Balance', min: 10, diff: 1 },
      { n: 'Pedal', min: 10, diff: 2 },
    ],
  };
  const c = questCard(q, { stars: 2 });
  assert.deepEqual(
    c.steps.map(s => s.n),
    ['Balance', 'Pedal', 'The big ride'],
  );
  assert.equal(c.steps[2].boss, true);
  assert.equal(c.minutes, 50);
  assert.equal(c.prize, '★ 2 for every box · ★ 6 in all');
  assert.equal(questCard({ n: 'One', steps: [{ n: 'Do it', min: 5, diff: 1 }] }, { stars: 1 }).prize, '★ 1');
  assert.equal(questCard(q).prize, '');
  assert.equal(questCard(null), null);
  assert.equal(questCard({ n: 'Empty', steps: [] }), null);
});
test('the routine chart is never empty', () => {
  assert.equal(routineChart({ kid: true }).length, 2);
  assert.equal(routineChart({}).length, 2); // a grown-up with none set: the starter lists
  const own = routineChart({ routines: { morning: ['hair'], evening: [] } });
  assert.equal(own.length, 1);
  assert.equal(own[0].items[0][1], 'Brush your hair');
});
test('certificates come from bosses, ranks and levels in the feed', () => {
  assert.equal(certDeed('Boss defeated: finished Matilda'), 'defeated a boss: finished Matilda');
  assert.equal(certDeed('reached level 12'), 'reached level 12');
  assert.equal(certDeed('Cooking: reached Journeyman'), 'reached Journeyman in Cooking');
  assert.equal(certDeed('Dishes'), '');
  const picks = certPicks([
    { name: 'Mia', t: 'Dishes', ts: 3 },
    { name: 'Mia', t: 'reached level 4', ts: 2 },
    { t: 'reached level 9', ts: 1 },
  ]);
  assert.deepEqual(picks, [{ name: 'Mia', deed: 'reached level 4', ts: 2 }]);
  assert.equal(certificate({ name: 'Mia' }), null);
  assert.deepEqual(certificate({ name: ' Mia ', deed: 'was kind' }), { name: 'Mia', deed: 'was kind', ts: 0 });
});
test('coupons are the ticked rewards the shop still has', () => {
  const shop = [
    { id: 'a', name: 'Ice cream', cost: 15, icon: '🍦' },
    { id: 'b', name: 'Movie', cost: 12.4 },
    { id: 'c', name: '' },
  ];
  const c = coupons(shop, ['b', 'gone', 'c', 'a']);
  assert.deepEqual(
    c.map(x => [x.id, x.cost]),
    [
      ['a', 15],
      ['b', 12],
    ],
  );
  assert.deepEqual(coupons(shop, []), []);
});
