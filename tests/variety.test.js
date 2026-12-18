// The mini-games' question bank (mgbank.js) is clean, its made-up questions are right, and the same question
// doesn't come back soon, even after the app is reopened (the seen lists live in localStorage).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from './load.js';

const LV = ['easy', 'medium', 'hard'];
const { window: w, g } = loadSite();
const play = (game, lv) => {
  const el = w.document.createElement('div');
  w.document.body.append(el);
  g(game)(el, lv, () => {});
  // the question and its answers, in a fixed order
  const text = [
    (el.querySelector('.mgriddle, .mgq') || {}).textContent || '',
    ...[...el.querySelectorAll('.mgopts button')].map(b => b.textContent).sort(),
  ].join(' | ');
  el.remove();
  return text;
};

test('riddles, words and spellings: no repeats, and every answer list is four different answers', () => {
  const R = g('RIDDLES'),
    W = g('WORDS'),
    S = g('SPELL');
  for (const lv of LV) {
    const qs = R[lv].map(r => r[0]);
    assert.equal(new Set(qs).size, qs.length, `a riddle is in ${lv} twice`);
    for (const r of R[lv]) assert.equal(new Set(r.slice(1)).size, 4, r[0]);
    const ws = W[lv].map(x => x[0]);
    assert.equal(new Set(ws).size, ws.length, `a word is in ${lv} twice`);
    for (const x of ws) assert.match(x, /^[a-z]{3,10}$/);
    assert.ok(R[lv].length >= 40, `${lv} has ${R[lv].length} riddles`);
    assert.ok(W[lv].length >= 40, `${lv} has ${W[lv].length} words`);
  }
  for (const lv of ['medium', 'hard']) {
    const ss = S[lv].map(x => x[0]);
    assert.equal(new Set(ss).size, ss.length);
    for (const x of S[lv]) assert.equal(new Set(x).size, 4, x[0]);
    assert.ok(S[lv].length >= 25);
  }
});

test('made-up quizzes have one right answer and different wrong ones', () => {
  const quiz = g('mgQuiz');
  for (const lv of LV)
    for (let i = 0; i < 3000; i++) {
      const { id, r } = quiz(lv);
      assert.ok(id && r[0], 'no id or question');
      assert.ok(r.length >= 4, `${r[0]}: only ${r.length - 1} answers`);
      assert.equal(new Set(r.slice(1).map(x => x.toLowerCase())).size, r.length - 1, r.join(' | '));
    }
});

test('made-up sums add up', () => {
  const sum = g('mgSum'),
    op = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
  for (const lv of LV)
    for (let i = 0; i < 3000; i++) {
      const { q, ans, story } = sum(lv);
      assert.ok(Number.isInteger(ans) && ans >= 0, `${q} = ${ans}`);
      if (story) continue;
      let m;
      if ((m = q.match(/^(\d+), (\d+), (\d+), \?$/))) {
        const [a, b, c] = m.slice(1).map(Number);
        assert.ok((b - a === c - b && ans - c === c - b) || (b === 2 * a && c === 2 * b && ans === 2 * c), q);
      } else if ((m = q.match(/^(\d+) (\S) (\d+) (\S) (\d+) = \?$/)))
        assert.equal(op[m[4]](op[m[2]](+m[1], +m[3]), +m[5]), ans, q);
      else if ((m = q.match(/^(\d+) (\S) (\d+) = \?$/))) assert.equal(op[m[2]](+m[1], +m[3]), ans, q);
      else if ((m = q.match(/^(\d+) (\S) \? = (\d+)$/))) assert.equal(op[m[2]](+m[1], ans), +m[3], q);
      else if ((m = q.match(/^\? (\S) (\d+) = (\d+)$/))) assert.equal(op[m[1]](ans, +m[2]), +m[3], q);
      else assert.fail('a sum the test does not know: ' + q);
    }
});

test('the missing letter: four different letters, and no wrong one spells another word', () => {
  const gap = g('mgWordGap'),
    W = g('WORDS'),
    known = new Set(Object.values(W).flatMap(l => l.map(x => x[0])));
  for (const lv of LV)
    for (const [word] of W[lv])
      for (let i = 0; i < 10; i++) {
        const { shown, ans, opts } = gap(word);
        assert.equal(shown.replace('_', ans), word.toUpperCase());
        assert.equal(new Set(opts).size, 4);
        for (const c of opts) if (c !== ans) assert.ok(!known.has(shown.replace('_', c).toLowerCase()), shown + c);
      }
});

test('a riddle or sum doesn’t come back soon, even after the app is reopened', () => {
  w.localStorage.clear();
  g('mgSeenAll = null');
  for (const lv of LV) {
    const seen = [];
    for (let i = 0; i < 40; i++) {
      if (i === 20) g('mgSeenAll = null'); // reopened: the seen lists come back from localStorage
      seen.push(play('mgRiddle', lv));
    }
    assert.equal(new Set(seen).size, seen.length, `${lv}: a riddle came back within 40`);
    const sums = [];
    for (let i = 0; i < 100; i++) sums.push(play('mgDuel', lv));
    const plain = sums.map(s => s.split(' | ')[0]).filter(s => !/[a-z]/i.test(s));
    assert.equal(new Set(plain).size, plain.length, `${lv}: a sum came back within 100`);
  }
});

test('when she has had a whole list, the ones she saw last stay away the longest', () => {
  w.localStorage.clear();
  g('mgSeenAll = null');
  const list = ['a', 'b', 'c', 'd', 'e', 'f'],
    pick = g('mgPick'),
    got = Array.from({ length: 6 }, () => pick(list, 't'));
  assert.equal(new Set(got).size, 6);
  const next = Array.from({ length: 3 }, () => pick(list, 't'));
  for (const x of next) assert.ok(got.slice(0, 3).includes(x), 'a recent one came back first');
});
