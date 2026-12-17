import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  DISH_PICS,
  EXAMPLES,
  SIGNATURE_AT,
  amount,
  bookOf,
  clock,
  cookDone,
  kidCanHelp,
  parseIng,
  parseIngs,
  parseSteps,
  recipeFrom,
  recipeMin,
  recipeOk,
  shopList,
  shopText,
  stepSeconds,
  timeWords,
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

// ---- cook mode and the shopping list (plan 10) ----
test('a step that names a time gets a timer', () => {
  assert.equal(stepSeconds('Simmer for 20 minutes'), 1200);
  assert.equal(stepSeconds('Bake 1 hour 30 minutes'), 5400);
  assert.equal(stepSeconds('Heat for 1.5 hours'), 5400);
  assert.equal(stepSeconds('Cook 8 to 10 min, stirring'), 480); // the lower end: check early
  assert.equal(stepSeconds('Cook 8-10 minutes'), 480);
  assert.equal(stepSeconds('Rest 30 seconds'), 30);
  assert.equal(stepSeconds('Chop the onion'), 0);
  assert.equal(stepSeconds('Add 2 cups of stock'), 0);
  assert.equal(stepSeconds('Use the mini whisk'), 0); // "mini" is not minutes
  assert.equal(stepSeconds('Leave 12 hours'), 4 * 3600); // capped
  assert.equal(stepSeconds(null), 0);
  // every built-in step either has no timer or a sensible one
  for (const r of EXAMPLES) for (const s of r.steps) assert.ok(stepSeconds(s.t) <= 3600, s.t);
  assert.equal(stepSeconds(EXAMPLES[1].steps[3].t), 1200); // "Simmer for 20 minutes"
});
test('timer words and the countdown', () => {
  assert.deepEqual(
    [timeWords(1200), timeWords(5400), timeWords(3600), timeWords(30)],
    ['20 min', '1 h 30 min', '1 h', '30 sec'],
  );
  assert.deepEqual(
    [clock(75), clock(3700), clock(0.2), clock(0), clock(-4)],
    ['1:15', '1:01:40', '0:01', '0:00', '0:00'],
  );
});
test('an ingredient line: amount, unit and the thing', () => {
  assert.deepEqual(parseIng('1 cup flour'), { q: 1, u: 'cup', n: 'flour' });
  assert.deepEqual(parseIng('1 1/2 cups of flour'), { q: 1.5, u: 'cup', n: 'flour' });
  assert.deepEqual(parseIng('½ cup milk'), { q: 0.5, u: 'cup', n: 'milk' });
  assert.deepEqual(parseIng('1½ tsp salt'), { q: 1.5, u: 'teaspoon', n: 'salt' });
  assert.deepEqual(parseIng('3 tbsp. olive oil'), { q: 3, u: 'tablespoon', n: 'olive oil' });
  assert.deepEqual(parseIng('200g cheese'), { q: 200, u: 'g', n: 'cheese' });
  assert.deepEqual(parseIng('1/2 onion'), { q: 0.5, u: '', n: 'onion' });
  assert.deepEqual(parseIng('2 large eggs'), { q: 2, u: '', n: 'large eggs' });
  assert.deepEqual(parseIng('Butter for the pan'), { q: 0, u: '', n: 'Butter for the pan' });
  assert.deepEqual(parseIng('A splash of cream'), { q: 0, u: '', n: 'A splash of cream' });
  assert.deepEqual(parseIng(''), { q: 0, u: '', n: '' });
  assert.deepEqual([amount(0.5), amount(1.5), amount(2), amount(0.4), amount(1 / 3)], ['½', '1 ½', '2', '0.4', '⅓']);
});
test('the shopping list adds up what can be added', () => {
  const list = shopList([
    { n: 'A', ings: ['1 cup flour', '1 egg', '2 onions', 'Bread', '1 tomato', '200 g cheese', '1 tsp salt'] },
    { n: 'B', ings: ['2 cups of flour', '1 egg', '1 onion', 'bread', '1 tomato', '1 cup cheese', 'Salt'] },
  ]);
  const by = Object.fromEntries(list.map(i => [i.text, i.from]));
  assert.deepEqual(by['3 cups flour'], ['A', 'B']);
  assert.deepEqual(by['2 eggs'], ['A', 'B']);
  assert.deepEqual(by['3 onions'], ['A', 'B']);
  assert.deepEqual(by['2 tomatoes'], ['A', 'B']);
  assert.deepEqual(by['Bread'], ['A', 'B']); // no amount: listed once
  // different units stay apart, and an amount never swallows a bare line
  assert.deepEqual(by['200 g cheese'], ['A']);
  assert.deepEqual(by['1 cup cheese'], ['B']);
  assert.deepEqual(by['1 teaspoon salt'], ['A']);
  assert.deepEqual(by['Salt'], ['B']);
  assert.equal(list.length, 9);
  assert.equal(new Set(list.map(i => i.key)).size, list.length);
  // sorted by the thing, not by the amount
  assert.deepEqual(list.map(i => i.text).slice(0, 3), ['Bread', '1 cup cheese', '200 g cheese']);
  // the same dish twice doesn't name itself twice
  assert.deepEqual(shopList([{ n: 'A', ings: ['1 egg', '1 egg'] }])[0], { key: '#|egg', text: '2 eggs', from: ['A'] });
  assert.deepEqual(shopList([]), []);
  assert.deepEqual(shopList([null, { n: 'A' }]), []);
});
test('the examples make a whole list, and the text leaves out what is ticked', () => {
  const list = shopList(EXAMPLES);
  assert.ok(list.length >= 14);
  assert.ok(list.every(i => i.text && i.from.length));
  const txt = shopText(list, [list[0].key]);
  assert.ok(txt.startsWith('Shopping list\n- '));
  assert.equal(txt.split('\n').length, list.length);
  assert.ok(!txt.includes(`- ${list[0].text}\n`));
});
