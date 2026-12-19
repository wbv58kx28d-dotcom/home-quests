// Plan 36: good-day dailies, and dailies with parts (plan 35 step 2). Pure rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAR_DEFAULTS } from '../rules.js';
import {
  GOOD_ITEMS,
  ROUTINES,
  partXP,
  partsOf,
  routineIds,
  routinePic,
  routineSave,
  routinesFor,
} from '../routines-rules.js';
import { routineChart } from '../print-rules.js';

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
  assert.deepEqual(a.body, ['water', 'move', 'fruit', 'daylight']);
  assert.deepEqual(routineSave(kid, 'body', 'bed', true).body, ['water', 'move', 'fruit']); // a morning item
  assert.deepEqual(routineIds({ routines: { family: ['meal', 'reset'] } }, 'family'), ['meal']);
  assert.deepEqual(routineIds({ kid: true, routines: { mind: [] } }, 'mind'), []); // ticked off
});
test('parts: what is ticked today, and done only when all are', () => {
  const [d] = routinesFor({ kid: true }, f => f === 'goodday');
  assert.deepEqual(partsOf(d, {}), { ticked: [], n: 0, of: 3, all: false });
  assert.deepEqual(partsOf(d, { 'd-body': ['move', 'move', 'nope'] }), { ticked: ['move'], n: 1, of: 3, all: false });
  assert.equal(partsOf(d, { 'd-body': ['water', 'move', 'fruit'] }).all, true);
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
