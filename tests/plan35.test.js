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
  FREQ,
  GAME_ONLY,
  NEED,
  REWARDS,
  leftLine,
  needList,
  payLevels,
  typePays,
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

test('a type is weighed by the median of its open quests, or its typical sitting', () => {
  const p = typePays(
    [
      { type: 'rep', star: 1, xp: 40, ap: 2 },
      { type: 'rep', star: 1, xp: 60, ap: 3 },
      { type: 'rep', star: 3, xp: 200, ap: 9 },
      { type: 'daily', star: 1, xp: 20, ap: 1 },
    ],
    { lesson: { star: 1, xp: 30, ap: 1 }, path: { star: 2, xp: 50, ap: 2.5, abil: 1 }, pet: { pet: 1 } },
  );
  assert.equal(p.rep.xp, 60);
  assert.equal(p.rep.star, 1);
  assert.equal(p.daily.ap, 1);
  assert.equal(p.lesson.xp, 30);
  assert.equal(p.path.abil, 1);
  assert.equal(p.pet.pet, 1);
  assert.equal(p.pet.star, 0);
  assert.equal(p.chain, undefined, 'a type with no quests and no typical sitting is not weighed');
});

test('levels are one to three bars against the best-paying type', () => {
  const lv = payLevels({
    a: { star: 1, xp: 20, ap: 0 },
    b: { star: 2, xp: 50, ap: 3 },
    c: { star: 5, xp: 100, ap: 3, abil: 1 },
  });
  assert.deepEqual([lv.a.star, lv.b.star, lv.c.star], [1, 2, 3]);
  assert.deepEqual([lv.a.xp, lv.b.xp, lv.c.xp], [1, 2, 3]);
  assert.deepEqual([lv.a.ap, lv.b.ap], [0, 3]);
  assert.equal(lv.c.abil, 1);
  assert.equal(lv.a.abil, 0);
  assert.deepEqual(payLevels({}), {});
});

test('the "I need" list: only quests that pay it, most first, ties in board order', () => {
  const e = [
    { id: 1, star: 1, ap: 0 },
    { id: 2, star: 3, ap: 2 },
    { id: 3, star: 0, ap: 5 },
    { id: 4, star: 3, ap: 2 },
  ];
  assert.deepEqual(
    needList(e, 'star').map(x => x.id),
    [2, 4, 1],
  );
  assert.deepEqual(
    needList(e, 'ap').map(x => x.id),
    [3, 2, 4],
  );
  assert.deepEqual(needList(e, 'gold'), []);
});

test('every type has a how-often chip, and gold and gear are game-only', () => {
  for (const k of TYPE_ORDER) assert.ok(FREQ[k], k);
  assert.deepEqual(GAME_ONLY, ['gold', 'gear']);
  assert.ok(NEED.every(r => REWARDS[r]));
});

// ---------- step 5: the XP and AP lean ----------
import { LEAN, leanCfg, leanOf, quoteXP } from '../rules.js';
test('lean: defaults are the approved numbers', () => {
  assert.deepEqual(leanCfg({}), { daily: [0.5, 2], read: [1.5, 0.5], song: [1.5, 0.5], lesson: [2, 0.5] });
  assert.deepEqual(leanCfg(null), LEAN);
});
test('lean: Admin numbers are kept, clamped, and a blank falls back to the default', () => {
  const c = leanCfg({ lean: { daily: ['1', '9'], read: ['', undefined], bogus: [3, 3] } });
  assert.deepEqual(c.daily, [1, 5]);
  assert.deepEqual(c.read, [1.5, 0.5]);
  assert.equal(c.bogus, undefined);
  assert.deepEqual(leanCfg({ lean: { lesson: [0, -2] } }).lesson, [0, 0]);
});
test('lean: off, a boss, or a type with no lean pays as written', () => {
  const c = leanCfg({});
  assert.deepEqual(leanOf(c, 'daily', true), { xp: 0.5, ap: 2 });
  assert.deepEqual(leanOf(c, 'daily', false), { xp: 1, ap: 1 });
  assert.deepEqual(leanOf(c, 'song', true, true), { xp: 1, ap: 1 });
  assert.deepEqual(leanOf(c, 'rep', true), { xp: 1, ap: 1 });
  assert.deepEqual(leanOf(c, undefined, true), { xp: 1, ap: 1 });
});
test('lean: quoteXP leans the quest, not the boss floor', () => {
  assert.equal(quoteXP(10, { allObj: 1, lean: 0.5 }), 15);
  assert.equal(quoteXP(15, { lean: 1.5 }), 45);
  assert.equal(quoteXP(10, { allObj: 1 }), 30);
  assert.equal(quoteXP(10, { boss: 1, lean: 0.5 }), 150);
});
