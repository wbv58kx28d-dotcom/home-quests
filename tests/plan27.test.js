// Plan 27: easier quest making. Who a quest is for, the Easy/Medium/Hard chips, copies, quick chores, search.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  builtinDraft,
  copyDraft,
  diffBand,
  diffPresets,
  matches,
  quickChore,
  whoHero,
  whoLabel,
  whoOf,
  whoOptions,
  whoSave,
} from '../questkit-rules.js';
import { color } from '../rules.js';

const chars = { dad: { name: 'Josh' }, mom: { name: 'Sam' }, kid: { name: 'Mia', kid: true } };

test('who options: me first, kids before grown-ups, then offer and household', () => {
  const o = whoOptions(chars, 'dad').map(([v]) => v);
  assert.deepEqual(o, ['me', 'hero:kid', 'hero:mom', 'offer', 'house']);
  assert.equal(whoOptions(chars, 'dad')[1][1], 'Just Mia');
});

test('who round trip: a value saves and reads back the same', () => {
  for (const v of ['me', 'hero:kid', 'offer', 'house']) {
    const q = { ...whoSave(v, 'dad'), uid: 'u1' };
    assert.equal(whoOf(q, 'dad'), v, v);
  }
  assert.deepEqual(whoSave('hero:kid', 'dad'), { scope: 'me', cid: 'kid' });
  assert.deepEqual(whoSave('me', 'dad'), { scope: 'me', cid: 'dad' });
  assert.deepEqual(whoSave('house', 'dad'), { scope: 'house' });
  assert.deepEqual(whoSave('hero:', 'dad'), { scope: 'me', cid: 'dad' });
});

test('an old quest with no cid reads as "me"', () => {
  assert.equal(whoOf({ scope: 'me', uid: 'u1' }, 'dad'), 'me');
  assert.equal(whoOf({ scope: 'me', cid: 'dad' }, 'dad'), 'me');
});

test('who labels for the list', () => {
  assert.equal(whoLabel({ scope: 'me', cid: 'kid' }, chars, 'u1'), 'for Mia');
  assert.equal(whoLabel({ scope: 'house' }, chars, 'u1'), 'household board');
  assert.equal(whoLabel({ scope: 'offer' }, chars, 'u1'), 'offered to the family');
  assert.equal(whoLabel({ scope: 'me', uid: 'u1' }, chars, 'u1'), 'just you');
  assert.equal(whoLabel({ scope: 'me', uid: 'u2' }, chars, 'u1'), 'just the maker');
  assert.equal(whoHero('hero:kid', 'dad'), 'kid');
  assert.equal(whoHero('house', 'dad'), 'dad');
});

test('Easy, Medium and Hard land in the green, yellow and orange bands for skills that allow it', () => {
  for (const s of [20, 35, 60, 97]) {
    const p = diffPresets(s);
    assert.equal(color(p.easy, s)[0], 'gr', 'easy ' + s);
    assert.equal(color(p.med, s)[0], 'ye', 'med ' + s);
    assert.equal(color(p.hard, s)[0], 'or', 'hard ' + s);
    assert.equal(diffBand(p.easy, s), 'easy');
    assert.equal(diffBand(p.med, s), 'med');
    assert.equal(diffBand(p.hard, s), 'hard');
  }
  // every preset stays on the 1 to 100 scale
  for (const s of [0, 1, 5, 100, 'x']) for (const v of Object.values(diffPresets(s))) assert.ok(v >= 1 && v <= 100);
});

test('a copy keeps the steps, drops removed ones, and names itself', () => {
  const q = {
    n: 'Clean the car',
    prof: 'hearth',
    type: 'chain',
    scope: 'me',
    cid: 'kid',
    steps: [
      { n: 'Vacuum', min: 20, diff: 4 },
      { n: 'Old', min: 5, diff: 1, x: true },
      { n: 'Wash', min: 30, diff: 6, boss: true },
    ],
  };
  const d = copyDraft(q, 'dad');
  assert.equal(d.n, 'Clean the car (copy)');
  assert.equal(d.who, 'hero:kid');
  assert.deepEqual(
    d.steps.map(s => s.n),
    ['Vacuum', 'Wash'],
  );
  assert.equal(d.steps[1].boss, true);
});

test('a built-in copy goes where the built-in shows', () => {
  const rep = { n: 'Tidy', prof: 'hearth', type: 'repeat', steps: [{ n: 'Tidy', min: 15, diff: 3 }] };
  const chain = { ...rep, type: 'chain' };
  assert.equal(builtinDraft(rep, { kid: true, kidId: 'kid' }).who, 'hero:kid');
  assert.equal(builtinDraft(rep, { kid: true }).who, 'house');
  assert.equal(builtinDraft(rep, {}).who, 'house');
  assert.equal(builtinDraft(chain, {}).who, 'offer');
  assert.equal(builtinDraft(rep, { stars: 3 }).stars, 3);
});

test('a quick chore is one easy repeatable step', () => {
  assert.equal(quickChore('   ', 10), null);
  const d = quickChore(' Feed the cat ', 40);
  assert.equal(d.n, 'Feed the cat');
  assert.equal(d.type, 'repeat');
  assert.equal(d.prof, 'hearth');
  assert.equal(d.steps.length, 1);
  assert.equal(diffBand(d.steps[0].diff, 40), 'easy');
});

test('search matches every word, any case', () => {
  assert.ok(matches('Clean the kitchen Housekeeping', 'kitch clean'));
  assert.ok(matches('anything', ''));
  assert.ok(!matches('Clean the kitchen', 'bath'));
});
