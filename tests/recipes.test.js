import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  DISH_PICS,
  EXAMPLES,
  HELP_DAYS,
  SIGNATURE_AT,
  amount,
  bookOf,
  clock,
  cookDone,
  helpNote,
  helpReward,
  helpStars,
  helperShare,
  helpsDue,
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

// ---- cook mode and the shopping list (plan L2) ----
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

// ---- the kitchen helper's own reward (plan L3) ----
test("the helper's share of a recipe, for each pairing", () => {
  const soup = EXAMPLES[1]; // 35 min, 6 steps, 2 of them chef's-hat steps
  assert.deepEqual([recipeMin(soup), soup.steps.length, soup.steps.filter(s => s.kid).length], [35, 6, 2]);
  // a kid helps a grown-up: the hat steps
  assert.deepEqual(helperShare(soup, { cookKid: false, helperKid: true }), { n: 2, min: 12 });
  // a grown-up helps a kid who leads: the glove steps
  assert.deepEqual(helperShare(soup, { cookKid: true, helperKid: false }), { n: 4, min: 23 });
  // a grown-up helps a grown-up, and a kid helps a kid: the hat steps
  assert.deepEqual(helperShare(soup, { cookKid: false, helperKid: false }), { n: 2, min: 12 });
  assert.deepEqual(helperShare(soup, { cookKid: true, helperKid: true }), { n: 2, min: 12 });
  // no hat steps at all: she still joined, so one step's worth and never under 5 minutes
  const grown = { prep: 10, cook: 50, steps: [{ t: 'a' }, { t: 'b' }, { t: 'c' }] };
  assert.deepEqual(helperShare(grown, { helperKid: true }), { n: 0, min: 20 });
  assert.deepEqual(helperShare({ prep: 5, cook: 0, steps: [{ t: 'a' }, { t: 'b', kid: true }] }, { helperKid: true }), {
    n: 1,
    min: 5,
  });
  // never more than the whole recipe
  assert.equal(helperShare({ prep: 3, cook: 0, steps: [{ t: 'a', kid: true }] }, { helperKid: true }).min, 5);
  assert.deepEqual(helperShare({ steps: [] }), { n: 0, min: 0 });
  assert.deepEqual(helperShare(null), { n: 0, min: 0 });
});
test('the helper note and what it pays', () => {
  const note = helpNote(EXAMPLES[1], { from: 'dad', by: 'Dad', to: 'mia', cookKid: false, helperKid: true, ts: 1000 });
  assert.deepEqual(note, {
    from: 'dad',
    by: 'Dad',
    to: 'mia',
    rid: 'x-soup',
    n: 'Tomato soup',
    min: 12,
    diff: 4,
    ts: 1000,
  });
  assert.deepEqual(helpReward(note), { min: 12, xp: 24, diff: 4 });
  // a note is another device's word: its numbers are clamped
  assert.deepEqual(helpReward({ min: 99999, diff: 5000 }), { min: 240, xp: 480, diff: 100 });
  assert.deepEqual(helpReward({ min: -3, diff: 'x' }), { min: 5, xp: 10, diff: 1 });
  assert.deepEqual(helpReward(null), { min: 5, xp: 10, diff: 1 });
});
test('helper Stars need a grown-up in the kitchen', () => {
  assert.equal(STAR_DEFAULTS['recipe-help'], 1);
  assert.equal(helpStars(1, { cookKid: false, helperKid: true }), 1);
  assert.equal(helpStars(1, { cookKid: true, helperKid: false }), 1);
  assert.equal(helpStars(2, { cookKid: false, helperKid: false }), 2);
  assert.equal(helpStars(1, { cookKid: true, helperKid: true }), 0);
});
test('which helper notes a hero is owed', () => {
  const now = 100 * 864e5,
    ago = d => now - d * 864e5;
  const notes = [
    { id: 'a', to: 'mia', from: 'dad', ts: ago(2) },
    { id: 'b', to: 'mia', from: 'mum', ts: ago(5) },
    { id: 'paid', to: 'mia', from: 'dad', ts: ago(1) },
    { id: 'old', to: 'mia', from: 'dad', ts: ago(HELP_DAYS + 1) },
    { id: 'self', to: 'mia', from: 'mia', ts: ago(1) },
    { id: 'other', to: 'sam', from: 'dad', ts: ago(1) },
    { id: 'future', to: 'mia', from: 'dad', ts: now + 3 * 864e5 },
    { id: 'nots', to: 'mia', from: 'dad' },
    { to: 'mia', from: 'dad', ts: ago(1) },
    null,
  ];
  assert.deepEqual(
    helpsDue(notes, { to: 'mia', done: ['paid'], now }).map(h => h.id),
    ['b', 'a'],
  ); // oldest first
  assert.deepEqual(
    helpsDue(notes, { to: 'sam', done: [], now }).map(h => h.id),
    ['other'],
  );
  assert.deepEqual(helpsDue(notes, { to: 'mia', done: ['paid', 'a', 'b'], now }), []);
  assert.deepEqual(helpsDue(null, { to: 'mia', now }), []);
  // five at a time, so a pile of notes can't flood one load
  const many = Array.from({ length: 9 }, (_, i) => ({ id: 'n' + i, to: 'mia', from: 'dad', ts: ago(i) }));
  assert.equal(helpsDue(many, { to: 'mia', done: [], now }).length, 5);
});
test('state.helped is a registered save key (STATE_V 7)', () => {
  assert.ok(STATE_V >= 7);
  stateDefaults({ helped: [] });
  assert.deepEqual(fresh().helped, []);
  const W = { PLACE: { hearth: {} }, roadLen: () => 0 };
  assert.deepEqual(mergeState({ helped: ['a'] }, W).helped, ['a']);
  assert.deepEqual(mergeState({}, W).helped, []);
});
