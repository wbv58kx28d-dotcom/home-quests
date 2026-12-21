// Plan 46: Quest boards. One hero's whole board as rows, doubles, the day view and the Add catalogue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HOUSE,
  SAME,
  boardRows,
  boardSum,
  bySkill,
  byType,
  catalogue,
  dailyOffNext,
  doubles,
  forDay,
  offRows,
  ownDraft,
  rowMeta,
  tickSwitch,
} from '../questboards-rules.js';
import { LIB, libView } from '../chorelib-rules.js';
import { ROUTINE_ITEMS, GOOD_ITEMS, routineIds } from '../routines-rules.js';
import { questOk } from '../rules.js';

const S = (n, min) => ({ n, min, diff: 2 });
const starter = [
  { id: 's-k', prof: 'hearth', type: 'repeat', n: 'Clean the kitchen', steps: [S('Clean the kitchen', 30)] },
  { id: 's-oca', prof: 'bard', type: 'chain', n: 'Learn a song', steps: [S('a', 10), S('b', 10)] },
];
const kidStarter = [
  { id: 'k-room', prof: 'hearth', type: 'repeat', n: 'Tidy your room', steps: [S('Tidy your room', 15)] },
  { id: 'k-dish', prof: 'hearth', type: 'repeat', n: 'Help with the dishes', steps: [S('Help', 10)] },
  { id: 'k-book', prof: 'lore', type: 'chain', n: 'Finish a chapter book', steps: [S('a', 10), S('b', 10)] },
];
const daily = [
  { id: 'd-walk', prof: 'iron', n: 'Daily walk', min: 25, walk: 1 },
  { id: 'd-dish', prof: 'hearth', n: 'Dishes', min: 15 },
];
const Q = (id, n, type, more = {}) => ({
  id,
  uid: 'u1',
  n,
  prof: 'hearth',
  type,
  scope: 'me',
  steps: [S(n, 5)],
  ...more,
});
const ctx = (more = {}) => ({
  chars: {
    k1: { name: 'Mia', kid: true },
    u1: { name: 'Dad', iron: true, state: { accepted: ['s-oca'] } },
  },
  quests: [
    Q('q1', 'Put garbage and recycling out for pickup', 'daily', { cid: 'k1', lib: 'curb', days: [3] }),
    Q('q2', 'Brush teeth at bedtime', 'daily', { cid: 'k1', lib: 'teeth-pm' }),
    Q('q3', 'Feed the cat', 'repeat', { cid: 'k1' }),
    Q('q4', 'Fold a load of laundry', 'repeat', { scope: 'house', lib: 'l-fold' }),
    Q('q5', 'Old chore', 'repeat', { cid: 'k1', gone: true }),
    Q('q6', 'Workbench hour', 'repeat', { cid: 'u1', prof: 'tink' }),
    Q('q7', 'Legacy quest', 'once', {}),
    { id: 'bad', bad: true },
  ],
  hidden: [],
  flag: () => true,
  starter,
  kidStarter,
  daily,
  meUid: 'u1',
  ownCid: 'u1',
  ...more,
});
const keys = rows => rows.map(r => r.key);

test("a kid's board: her tick lists, dailies, the kid built-ins, her own quests and the household's", () => {
  const rows = boardRows('k1', ctx());
  const k = keys(rows);
  for (const want of [
    'tick:morning',
    'tick:evening',
    'tick:body',
    'tick:mind',
    'bdaily:d-road',
    'builtin:k-room',
    'own:q1',
    'own:q3',
    'own:q4',
    'own:q5',
  ])
    assert.ok(k.includes(want), want);
  // grown-up lists, the grown-up built-ins, Dad's quests and the walk (she isn't on the Iron Path) stay off it
  for (const not of ['tick:self', 'tick:family', 'builtin:s-k', 'own:q6', 'own:q7', 'bdaily:d-walk', 'own:bad'])
    assert.ok(!k.includes(not), not);
  // her own "Help with the dishes" stands in for the built-in Dishes daily, as on the board
  assert.ok(!k.includes('bdaily:d-dish'));
  assert.ok(keys(boardRows('k1', ctx({ hidden: ['k-dish'] }))).includes('bdaily:d-dish'));
  assert.equal(rows.find(r => r.key === 'own:q5').on, false);
  assert.equal(rows.find(r => r.key === 'own:q1').src, 'lib');
  assert.equal(rows.find(r => r.key === 'own:q3').src, 'own');
  assert.equal(rows.find(r => r.key === 'own:q4').note, 'household');
});
test("a grown-up's board and the household's", () => {
  const k = keys(boardRows('u1', ctx()));
  for (const want of [
    'tick:self',
    'tick:family',
    'tick:home',
    'bdaily:d-walk',
    'bdaily:d-dish',
    'builtin:s-k',
    'builtin:s-oca',
    'own:q6',
    'own:q7',
    'own:q4',
  ])
    assert.ok(k.includes(want), want);
  assert.ok(!k.includes('tick:morning') && !k.includes('own:q3'));
  assert.equal(boardRows('u1', ctx()).find(r => r.id === 's-oca').note, 'accepted');
  assert.deepEqual(keys(boardRows(HOUSE, ctx())), ['builtin:s-k', 'own:q4']);
  assert.deepEqual(boardRows('nobody', ctx()), []);
});
test('switches that are off show as off: a hidden built-in, a daily off for one hero, an emptied tick list', () => {
  const c = ctx({ hidden: ['k-room'] });
  c.chars.k1.dailyOff = ['d-road'];
  c.chars.k1.routines = { evening: [] };
  const rows = boardRows('k1', c);
  const on = key => rows.find(r => r.key === key).on;
  assert.equal(on('builtin:k-room'), false);
  assert.equal(on('bdaily:d-road'), false);
  assert.equal(on('tick:evening'), false);
  assert.equal(on('tick:morning'), true);
  // a list whose switch is off under Features is not offered at all
  assert.ok(!keys(boardRows('k1', ctx({ flag: f => f !== 'goodday' }))).includes('tick:body'));
});
test('doubles: the same thing on from two places is flagged on both rows, two tick lists are not', () => {
  const rows = boardRows('k1', ctx());
  const d = doubles(rows);
  assert.equal(d['own:q2'], 'Morning routine'); // teeth are in her morning list
  assert.equal(d['tick:morning'], 'Brush teeth at bedtime');
  assert.ok(!d['tick:evening']); // morning and evening both have teeth: on purpose
  assert.ok(!d['own:q1'] && !d['own:q3']);
  // a quest typed by hand with a library chore's name counts as that chore
  const c = ctx();
  c.quests.push(Q('q9', 'tidy your ROOM', 'repeat', { cid: 'k1' }));
  assert.equal(doubles(boardRows('k1', c))['own:q9'], 'Tidy your room');
  // switched off, it is no longer a double
  c.hidden = ['k-room'];
  assert.ok(!doubles(boardRows('k1', c))['own:q9']);
});
test('every token in the same-thing table names something real', () => {
  const lib = new Set(LIB.map(e => e.id));
  const items = new Set([...ROUTINE_ITEMS, ...GOOD_ITEMS].map(i => i[0]));
  for (const t of SAME.flat()) {
    const [kind, id] = [t.slice(0, t.indexOf(':')), t.slice(t.indexOf(':') + 1)];
    if (kind === 'lib') assert.ok(lib.has(id), t);
    else if (kind === 'rt') assert.ok(items.has(id), t);
    else assert.match(id, /^[dk]-/, t);
  }
  assert.equal(new Set(SAME.flat()).size, SAME.flat().length); // a token sits in one group only
});
test('the day view, the type cards and the line of Stars', () => {
  const rows = boardRows('k1', ctx());
  const wed = keys(forDay(rows, 3)),
    mon = keys(forDay(rows, 1));
  assert.ok(wed.includes('own:q1') && !mon.includes('own:q1'));
  assert.ok(!wed.includes('own:q5')); // off rows leave a day's view
  assert.equal(forDay(rows, null), rows);
  const g = byType(rows);
  assert.deepEqual(
    g.map(x => x.type),
    ['daily', 'rep', 'chain'],
  );
  assert.ok(g[0].rows.every(r => r.type === 'daily'));
  assert.equal(g[1].on, g[1].rows.filter(r => r.on).length);
  assert.deepEqual(
    bySkill([{ prof: 'a' }, { prof: 'b' }, { prof: 'a' }]).map(s => [s.prof, s.rows.length]),
    [
      ['a', 2],
      ['b', 1],
    ],
  );
  const sum = boardSum(rows, k => (k === 'k-book' ? 9 : 1));
  assert.equal(sum.n, rows.filter(r => r.on).length);
  assert.equal(sum.stars, rows.filter(r => r.on && r.type !== 'chain').length); // a chain pays by the step: not counted
  assert.match(rowMeta(rows.find(r => r.key === 'own:q1')), /5 min · Wed/);
  assert.match(
    rowMeta(
      rows.find(r => r.key === 'tick:mind'),
      { highlow: 'Best and hardest' },
    ),
    /^2 ticks: Best and hardest, /,
  );
  assert.equal(rowMeta(rows.find(r => r.key === 'builtin:k-book')), '2 steps');
});
test('the Add catalogue marks what is on already, and what is on under another name', () => {
  const rows = boardRows('k1', ctx());
  const c = catalogue(libView({ query: 'teeth' }), rows);
  const items = c.cats.flatMap(x => x.items);
  assert.equal(items.find(e => e.id === 'teeth-pm').on, 'own:q2');
  assert.equal(items.find(e => e.id === 'teeth-am').same, 'In Morning routine');
  assert.equal(items.find(e => e.id === 'floss').on, '');
  assert.equal(items.find(e => e.id === 'floss').same, '');
  const room = catalogue(libView({ query: 'tidy your room' }), rows).cats.flatMap(x => x.items)[0];
  assert.equal(room.same, 'Same as "Tidy your room"');
  // by quest type
  assert.ok(catalogue(libView({}), rows, { type: 'daily' }).cats.every(x => x.items.every(e => e.type === 'daily')));
  assert.ok(catalogue(libView({}), rows, { type: 'rep' }).cats.every(x => x.items.every(e => e.type !== 'daily')));
  // what is switched off is offered again, and a search narrows it
  assert.deepEqual(keys(offRows(rows)), ['own:q5']);
  assert.deepEqual(offRows(rows, 'zzz'), []);
});
test('a quest of your own from the small form is a well-formed quest', () => {
  const d = ownDraft({ n: '  Feed the fish ', how: 'daily', min: 5, days: [1, 1, 9], prof: 'hearth' }, 20);
  assert.equal(d.n, 'Feed the fish');
  assert.equal(d.type, 'daily');
  assert.deepEqual(d.days, [1]);
  assert.equal(d.steps[0].min, 5);
  assert.ok(questOk(d, { hearth: {} }));
  assert.equal(ownDraft({ n: ' ' }), null);
  const once = ownDraft({ n: 'Fix the gate', how: 'once', days: [2], min: 999 });
  assert.equal(once.type, 'once');
  assert.equal(once.days, undefined);
  assert.equal(once.steps[0].min, 240);
  assert.equal(ownDraft({ n: 'x', how: 'weird' }).type, 'repeat');
});
test('switching a tick list or a built-in daily for one hero', () => {
  const kid = { kid: true };
  const off = tickSwitch(kid, 'evening', false);
  assert.deepEqual(off.evening, []);
  assert.deepEqual(off.morning, routineIds(kid, 'morning')); // the other lists are saved as they stand
  assert.deepEqual(tickSwitch({ kid: true, routines: off }, 'evening', true).evening, routineIds(kid, 'evening'));
  // a list with no starter for this kind of hero starts with its first three items
  assert.equal(tickSwitch(kid, 'self', true).self.length, 3);
  assert.deepEqual(dailyOffNext({}, 'd-road', false), ['d-road']);
  assert.deepEqual(dailyOffNext({ dailyOff: ['d-road', 'd-dish'] }, 'd-road', true), ['d-dish']);
});
