// Plan 17: bestiary, family word lists, feed reactions (the pure rules, and the mini-games with family lists).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from './load.js';
import { bestiaryDone, bestiaryFound, bestiaryRows, countWin, countWins, weakLine } from '../bestiary-rules.js';
import {
  NO_CLUE,
  WORDS_MAX,
  famRiddles,
  famWords,
  riddlesSaved,
  wordsSaved,
  parseRiddles,
  parseWords,
  riddlesText,
  wordLevel,
  wordsText,
} from '../words-rules.js';
import { reactSummary, reactTap } from '../feed-rules.js';
import { STATE_V, fresh, mergeState, stateDefaults } from '../rules.js';

const MON = {
  wolf: { id: 'wolf', n: 'Gray Wolf', r: 'vale', weak: 'steps' },
  boar: { id: 'boar', n: 'Wild Boar', r: 'vale', weak: 'quests' },
  crab: { id: 'crab', n: 'Giant Crab', r: 'coast', weak: 'quests' },
};
const REG = [
  { id: 'vale', n: 'Vale' },
  { id: 'wood', n: 'Wood' },
  { id: 'coast', n: 'Coast' },
];

test('bestiary: wins count per monster without changing the old map', () => {
  const a = { wolf: 2 };
  const b = countWin(a, 'wolf');
  assert.deepEqual(b, { wolf: 3 });
  assert.deepEqual(a, { wolf: 2 });
  assert.deepEqual(countWin(undefined, 'crab'), { crab: 1 });
  assert.deepEqual(countWin({ wolf: 'x' }, 'wolf'), { wolf: 1 });
});

test('bestiary: unseen monsters keep their name and weakness back; empty regions are left out', () => {
  const rows = bestiaryRows({ wolf: 2 }, MON, REG);
  assert.deepEqual(
    rows.map(r => r.region),
    ['vale', 'coast'],
  );
  assert.deepEqual(rows[0].mons[0], { id: 'wolf', wins: 2, seen: true, n: 'Gray Wolf', weak: 'steps' });
  assert.deepEqual(rows[0].mons[1], { id: 'boar', wins: 0, seen: false, n: '???', weak: '' });
});

test('bestiary: the title needs every monster in the game, and old ids do not count', () => {
  assert.equal(bestiaryFound({ wolf: 1, gone: 9 }, MON), 1);
  assert.equal(bestiaryDone({ wolf: 1, boar: 1 }, MON), false);
  assert.equal(bestiaryDone({ wolf: 1, boar: 4, crab: 1 }, MON), true);
  assert.equal(bestiaryDone({}, {}), false);
});

test('state.bestiary is a registered save key (STATE_V 8)', () => {
  assert.ok(STATE_V >= 8);
  stateDefaults({ bestiary: {} });
  assert.deepEqual(fresh().bestiary, {});
  const world = { PLACE: { hearth: {} }, PLACES: [{ id: 'hearth' }], roadLen: () => 1, GOLD_XP: 10 };
  assert.deepEqual(mergeState({ bestiary: { wolf: 2 } }, world).bestiary, { wolf: 2 });
});

test('words: a pasted list is read line by line, bad lines are counted', () => {
  const { list, skipped, over } = parseWords(
    'because, The reason why\nFriend\nschool - Where you learn\nit\ncan’t\n\nfriend\nrhythm: A <b>beat</b> "you" feel',
  );
  assert.deepEqual(list, [
    ['because', 'The reason why'],
    ['friend', NO_CLUE],
    ['school', 'Where you learn'],
    ['rhythm', 'A bbeat/b you feel'],
  ]);
  assert.equal(skipped, 2);
  assert.equal(over, 0);
  assert.equal(wordLevel('cat'), 'easy');
  assert.equal(wordLevel('friend'), 'medium');
  assert.equal(wordLevel('because'), 'hard');
});

test('words: the list is capped, and the text round-trips', () => {
  const many = Array.from(
    { length: WORDS_MAX + 5 },
    (_, i) => 'w' + 'abcdefghij'[i % 10] + 'abcdefghij'[Math.floor(i / 10)] + 'x',
  ).join('\n');
  const p = parseWords(many);
  assert.equal(p.list.length, WORDS_MAX);
  assert.equal(p.over, 5);
  const t = wordsText([
    ['friend', NO_CLUE],
    ['school', 'Where you learn'],
  ]);
  assert.equal(t, 'friend\nschool, Where you learn');
  assert.deepEqual(parseWords(t).list, [
    ['friend', NO_CLUE],
    ['school', 'Where you learn'],
  ]);
  // settings edited by hand can't break the game
  assert.deepEqual(famWords([['ok!', 'x'], 'no!', ['fine', '<i>hi</i>']]), [['fine', 'ihi/i']]);
  assert.deepEqual(famWords(null), []);
  // saved as plain strings (Firestore holds no array inside an array) and read back the same
  const saved = wordsSaved(parseWords(t).list);
  assert.ok(saved.every(x => typeof x === 'string'));
  assert.deepEqual(famWords(saved), parseWords(t).list);
});

test('riddles: a question, the answer and one to three wrong answers', () => {
  const { list, skipped } = parseRiddles(
    'What is our dog called? | Biscuit | Rex | Waffle\nNo answers here\nOnly one | answer\n | a | b\nSame? | yes | yes | no\nToo many | a | b | c | d | e',
  );
  assert.deepEqual(list, [
    ['What is our dog called?', 'Biscuit', 'Rex', 'Waffle'],
    ['Same?', 'yes', 'no'],
    ['Too many', 'a', 'b', 'c', 'd'],
  ]);
  assert.equal(skipped, 3);
  assert.equal(riddlesText(list).split('\n')[0], 'What is our dog called? | Biscuit | Rex | Waffle');
  assert.deepEqual(famRiddles([['q', 'a'], ['q', 'a', 'b'], 5]), [['q', 'a', 'b']]);
  const rs = riddlesSaved(list);
  assert.ok(rs.every(x => typeof x === 'string'));
  assert.deepEqual(famRiddles(rs), list);
});

test('the mini-games run with family words and riddles loaded, and use them', () => {
  const { window: w, g } = loadSite();
  const fam = g('MG_FAM');
  const words = { easy: [['zzq', 'A family word']], medium: [['friend', NO_CLUE]], hard: [['because', NO_CLUE]] };
  const riddles = [['What is our dog called?', 'Biscuit', 'Rex']];
  fam.words = lv => words[lv];
  fam.riddles = () => riddles;
  const games = g('MINIGAMES');
  let sawWord = false,
    sawRiddle = false;
  for (const game of [...games, g('mgWord'), g('mgRiddle')])
    for (const lv of ['easy', 'medium', 'hard'])
      for (let i = 0; i < 60; i++) {
        const el = w.document.createElement('div');
        w.document.body.append(el);
        game(el, lv, () => {});
        assert.ok(el.innerHTML.length > 0);
        if (el.innerHTML.includes('A family word')) sawWord = true;
        if (el.innerHTML.includes('What is our dog called?')) sawRiddle = true;
        el.remove();
      }
  assert.ok(sawWord, 'no family word came up');
  assert.ok(sawRiddle, 'no family riddle came up');
});

test('reactions: one per hero per line, never on your own line', () => {
  const line = { cid: 'mum', re: { dad: 'cheer' } };
  assert.equal(reactTap(line, 'kid', 'heart'), 'set');
  assert.equal(reactTap(line, 'dad', 'cheer'), 'clear');
  assert.equal(reactTap(line, 'dad', 'strong'), 'set');
  assert.equal(reactTap(line, 'mum', 'cheer'), '');
  assert.equal(reactTap(line, 'kid', 'boo'), '');
  assert.equal(reactTap(line, '', 'cheer'), '');
  assert.equal(reactTap({ cid: 'mum' }, 'kid', 'cheer'), 'set');
});

test('reactions: counts, names and which one is mine', () => {
  const sum = reactSummary({ dad: 'cheer', kid: 'cheer', gone: 'heart', odd: 'boo' }, 'kid', {
    dad: 'Dad',
    kid: 'Kid',
  });
  assert.deepEqual(
    sum.map(s => [s.k, s.n, s.who, s.mine]),
    [
      ['cheer', 2, ['Dad', 'Kid'], true],
      ['strong', 0, [], false],
      ['heart', 1, [], false],
    ],
  );
  assert.equal(
    reactSummary(undefined, 'kid').every(s => s.n === 0),
    true,
  );
});

test('bestiary: every monster of a hunted pack is counted', () => {
  const M = { wolf: {}, boar: {} };
  assert.deepEqual(countWins({ wolf: 1 }, ['wolf', 'boar', 'wolf'], M), { wolf: 3, boar: 1 });
  assert.deepEqual(countWins(undefined, ['boar', 'ghost'], M), { boar: 1 }, 'an id that is not a monster is skipped');
  const b = { wolf: 1 };
  countWins(b, ['wolf'], M);
  assert.deepEqual(b, { wolf: 1 }, 'the old book is not changed');
});

test('bestiary: with class battles on the book names the element and what beats it', () => {
  assert.equal(weakLine({ weak: 'steps' }), 'weak to steps');
  assert.equal(weakLine({ el: 'Stone', strong: 'Leaf', weak: 'steps' }), 'Stone · weak to Leaf');
  assert.equal(weakLine({ el: 'Light', weak: 'steps' }), 'Light');
  assert.equal(weakLine(), '');
});
