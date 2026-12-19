// Plan 36: good-day dailies, and dailies with parts (plan 35 step 2). Pure rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAR_DEFAULTS } from '../rules.js';
import {
  GOOD_ITEMS,
  goodBonus,
  goodDay,
  goodToNext,
  ROUTINES,
  partXP,
  partsOf,
  routineIds,
  routinePic,
  routineSave,
  routinesFor,
} from '../routines-rules.js';
import { routineChart } from '../print-rules.js';
import { loadSite } from './load.js';

const KID_STARTER = loadSite().g('KID_STARTER');

const on = () => true;
test("a kid's hero gets two good-day lists, a grown-up's three", () => {
  const kid = routinesFor({ kid: true }, on).map(r => r.id);
  assert.deepEqual(kid, ['d-morning', 'd-evening', 'd-body', 'd-mind']);
  assert.deepEqual(
    routinesFor({}, on).map(r => r.id),
    ['d-self', 'd-family', 'd-home'],
  );
  // with only the routines switch on nothing new shows
  assert.deepEqual(
    routinesFor({ kid: true }).map(r => r.id),
    ['d-morning', 'd-evening'],
  );
  assert.deepEqual(
    routinesFor({ kid: true }, f => f === 'goodday').map(r => r.id),
    ['d-body', 'd-mind'],
  );
});
test('every good-day list pays one Star, has known items and a real skill', () => {
  const ids = new Set(GOOD_ITEMS.map(i => i[0]));
  for (const r of ROUTINES.filter(r => r.flag === 'goodday')) {
    assert.equal(STAR_DEFAULTS[r.id], 1);
    assert.ok(['hearth', 'cook', 'lore', 'bard', 'tink', 'fellow'].includes(r.prof), r.id);
    for (const id of [...r.items, ...(r.kid || []), ...(r.grown || [])]) assert.ok(ids.has(id), id);
    for (const id of [...(r.kid || []), ...(r.grown || [])]) assert.ok(r.items.includes(id), id);
    assert.equal(routinePic(r.id), ''); // no picture yet: the emoji stands in
  }
  assert.equal(routinePic('bed'), 'art/kid/rt-bed.png');
});
test("a grown-up picks per hero, only from that list's own items", () => {
  const kid = { kid: true };
  const a = routineSave(kid, 'body', 'daylight', true);
  assert.deepEqual(a.body, ['water', 'fruit', 'hands', 'daylight']);
  assert.deepEqual(routineSave(kid, 'body', 'bed', true).body, ['water', 'fruit', 'hands']); // a morning item
  assert.deepEqual(routineIds({ routines: { family: ['meal', 'reset'] } }, 'family'), ['meal']);
  assert.deepEqual(routineIds({ kid: true, routines: { mind: [] } }, 'mind'), []); // ticked off
});
test('parts: what is ticked today, and done only when all are', () => {
  const [d] = routinesFor({ kid: true }, f => f === 'goodday');
  assert.deepEqual(partsOf(d, {}), { ticked: [], n: 0, of: 3, all: false });
  assert.deepEqual(partsOf(d, { 'd-body': ['fruit', 'fruit', 'nope'] }), {
    ticked: ['fruit'],
    n: 1,
    of: 3,
    all: false,
  });
  assert.equal(partsOf(d, { 'd-body': ['water', 'hands', 'fruit'] }).all, true);
  assert.equal(partsOf({ id: 'x', routine: [] }, { x: [] }).all, false);
});
test('the parts add up to the whole XP, however they are ticked', () => {
  for (const full of [80, 81, 100, 7])
    for (const of of [2, 3, 5]) {
      let sum = 0,
        before = 0;
      for (const n of [1, of - 2, 1].filter(x => x > 0)) {
        if (before + n > of) break;
        sum += partXP(full, n, before, of);
        before += n;
      }
      if (before < of) sum += partXP(full, of - before, before, of);
      assert.equal(sum, full, `${full} over ${of}`);
    }
  assert.equal(partXP(90, 0, 1, 3), 0);
});
test('the fridge chart still shows only the morning and evening routines', () => {
  assert.deepEqual(
    routineChart({ kid: true }).map(r => r.id),
    ['d-morning', 'd-evening'],
  );
});

test('only once-a-day things, none doubling a kid starter quest, each with its own skill', () => {
  const kidNames = KID_STARTER.map(q => q.n.toLowerCase());
  for (const [id, words, , prof, st] of GOOD_ITEMS) {
    assert.ok(!/read|learn|move|play|draw|build|practi/i.test(words), `${id} is something to do more than once`);
    assert.ok(!kidNames.includes(words.toLowerCase()), id);
    assert.ok(['hearth', 'cook', 'lore', 'tink', 'fellow', 'bard'].includes(prof), id);
    if (st) assert.ok(['STR', 'END', 'FLX', 'INT', 'CRE', 'CHA'].includes(st), id);
  }
});
test('the Good Day streak: days in a row, a gap starts again, bonuses at 3 and 7', () => {
  let g = goodDay(undefined, '2026-12-30');
  assert.deepEqual(g, { last: '2026-12-30', run: 1 });
  g = goodDay(g, '2026-12-31');
  g = goodDay(g, '2027-01-01'); // over the year end
  assert.equal(g.run, 3);
  assert.deepEqual(goodDay(g, '2027-01-01'), g); // twice on one day counts once
  assert.equal(goodDay(g, '2027-01-03').run, 1); // a day missed
  assert.deepEqual(goodBonus(3), { stars: 1, xp: 0, chest: false });
  assert.deepEqual(goodBonus(7), { stars: 3, xp: 150, chest: true });
  assert.deepEqual(goodBonus(10), goodBonus(3));
  assert.deepEqual(goodBonus(14), goodBonus(7));
  for (const r of [1, 2, 4, 5, 6, 8]) assert.equal(goodBonus(r).stars, 0);
  assert.deepEqual([0, 1, 2, 3, 4, 6, 7, 8].map(goodToNext), [3, 2, 1, 4, 3, 1, 3, 2]);
});
