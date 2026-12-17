import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  DISH_PICS,
  EXAMPLES,
  SIGNATURE_AT,
  bookOf,
  cookDone,
  kidCanHelp,
  parseIngs,
  parseSteps,
  recipeFrom,
  recipeMin,
  recipeOk,
} from '../recipes-rules.js';
import { STAR_DEFAULTS, STATE_V, fresh, mergeState, stateDefaults } from '../rules.js';

const art = f => existsSync(new URL('../art/kid/' + f, import.meta.url));

test('recipe pictures and marks are in the repo', () => {
  for (const k in DISH_PICS) assert.ok(art(`r-${k}.png`), k);
  for (const f of ['recipebook.png', 'helper.png', 'grownup.png']) assert.ok(art(f), f);
});
test('steps: one per line, a star marks a helper step', () => {
  assert.deepEqual(parseSteps('* Wash the beans\n\n  Chop the onion \n1. Fry it\n• Stir\n- Serve'), [
    { t: 'Wash the beans', kid: true },
    { t: 'Chop the onion' },
    { t: 'Fry it' },
    { t: 'Stir', kid: true },
    { t: 'Serve' },
  ]);
  assert.equal(parseSteps(Array.from({ length: 40 }, (_, i) => 'step ' + i).join('\n')).length, 20);
  assert.deepEqual(parseSteps(''), []);
  assert.deepEqual(parseIngs('- 2 cans of beans\n\n1 onion  '), ['2 cans of beans', '1 onion']);
});
test('a recipe from the form is tidied and clamped', () => {
  assert.equal(recipeFrom({ n: '', steps: 'x' }).error, 'Give the dish its real name first');
  assert.equal(recipeFrom({ n: 'Chili', steps: '' }).error, 'Add at least one step');
  const { recipe: r } = recipeFrom({
    n: "  Grandma's   chili ",
    fn: 'Dragon-Fire Chili',
    pic: 'nope',
    prep: '999',
    cook: '',
    diff: '0',
    ings: 'beans\nonion',
    steps: '* Wash\nChop',
  });
  assert.equal(r.n, "Grandma's chili");
  assert.equal(r.pic, 'dinner');
  assert.equal(r.prep, 240);
  assert.equal(r.cook, 20);
  assert.equal(r.diff, 1);
  assert.deepEqual(r.ings, ['beans', 'onion']);
  assert.ok(recipeOk(r));
  assert.ok(kidCanHelp(r));
  assert.equal(recipeMin(r), 240);
  assert.equal(recipeMin({ prep: 0, cook: 0 }), 5);
  assert.equal(recipeOk({ ...r, gone: true }), false);
  assert.equal(recipeOk({ n: 'x', steps: [] }), false);
});
test('the examples are whole recipes and step aside for the family’s own', () => {
  assert.equal(EXAMPLES.length, 3);
  for (const r of EXAMPLES) {
    assert.ok(recipeOk(r), r.id);
    assert.ok(DISH_PICS[r.pic], r.id);
    assert.ok(r.fn && r.blurb && r.ings.length && kidCanHelp(r), r.id);
    assert.ok(r.diff >= 1 && r.diff <= 100 && recipeMin(r) <= 60, r.id);
  }
  const mine = n => Array.from({ length: n }, (_, i) => ({ id: 'm' + i, n: 'Dish ' + i, steps: [{ t: 'cook' }] }));
  assert.equal(bookOf([]).length, 3);
  assert.equal(bookOf(mine(2)).length, 5);
  assert.ok(bookOf(mine(2))[2].example);
  assert.equal(bookOf(mine(3)).length, 3);
  assert.ok(!bookOf(mine(3)).some(r => r.example));
  assert.equal(bookOf([{ id: 'bad' }, ...mine(1)]).length, 4);
});
test('cooking counts per recipe: first time, then a signature dish at five', () => {
  const cooked = {};
  assert.deepEqual(cookDone(cooked, 'a'), { first: true, count: 1, signature: false });
  assert.deepEqual(cookDone(cooked, 'a'), { first: false, count: 2, signature: false });
  for (let i = 3; i < SIGNATURE_AT; i++) cookDone(cooked, 'a');
  assert.deepEqual(cookDone(cooked, 'a'), { first: false, count: SIGNATURE_AT, signature: true });
  assert.equal(cookDone(cooked, 'a').signature, false);
  assert.equal(cookDone(cooked, 'b').first, true);
});
test('state.cooked is a registered save key (STATE_V 6) and cooking pays Stars by default', () => {
  assert.ok(STATE_V >= 6);
  stateDefaults({ cooked: {} });
  assert.deepEqual(fresh().cooked, {});
  const W = { PLACE: { hearth: {} }, roadLen: () => 0 };
  assert.deepEqual(mergeState({ cooked: { a: 2 } }, W).cooked, { a: 2 });
  assert.deepEqual(mergeState({}, W).cooked, {});
  assert.equal(STAR_DEFAULTS.recipe, 2);
});
