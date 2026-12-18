// Plan 26: lessons. The math ladder's questions, a test's result, the ladder, the once-a-day Star.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LESSON_RUNS,
  LESSON_TEST,
  MATH,
  SUBJECTS,
  lessonAt,
  lessonCfg,
  lessonLine,
  lessonOn,
  lessonQuestions,
  lessonResult,
  lessonRight,
} from '../lessons-rules.js';
import { STATE_V, starsFor } from '../rules.js';
import { SPELLING } from '../lessons-spelling.js';

// a small seeded generator, so a failure can be repeated
const seeded = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0), seed / 4294967296);
// work the answer out again from the question's own words
function solve(q) {
  let m;
  if ((m = q.match(/^(\d+) ([+−×÷]) (\d+) = \?$/))) {
    const [a, b] = [+m[1], +m[3]];
    return String({ '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]]);
  }
  if ((m = q.match(/^Which sign goes in the gap\? (\d+) __ (\d+)$/)))
    return +m[1] < +m[2] ? '<' : +m[1] > +m[2] ? '>' : '=';
  if ((m = q.match(/^Round (\d+) to the nearest (\d+)\.$/))) return String(Math.round(+m[1] / +m[2]) * +m[2]);
  if ((m = q.match(/^What number is missing\? (.*)$/))) {
    const row = m[1].split(', '),
      i = row.indexOf('__');
    const known = row.map(Number).filter(n => !isNaN(n));
    const step = i === 1 ? known[2] - known[1] : known[1] - known[0];
    return String(i === 0 ? known[0] - step : +row[i - 1] + step);
  }
  if ((m = q.match(/has (\d+) \w+ with (\d+) \w+ in each\. \w+ (gets|gives away) (\d+)/)))
    return String(+m[1] * +m[2] + (m[3] === 'gets' ? +m[4] : -m[4]));
  return null;
}

test('the ladder: ids are unique, grade 2 comes before grade 3', () => {
  assert.equal(new Set(MATH.map(r => r.id)).size, MATH.length);
  assert.ok(MATH.length >= 12);
  assert.deepEqual(
    MATH.map(r => r.grade),
    [...MATH.map(r => r.grade)].sort(),
  );
  assert.equal(SUBJECTS.math.ladder, MATH);
  assert.equal(starsFor('lesson'), 1);
  assert.ok(STATE_V >= 12);
});
test('every rung asks questions whose answer is right, with steps to get there', () => {
  for (const rung of MATH) {
    const r = seeded(MATH.indexOf(rung) + 7);
    for (let i = 0; i < 300; i++) {
      const q = rung.gen(r);
      assert.equal(solve(q.q), q.a, `${rung.id}: ${q.q}`);
      assert.ok(q.how.length >= 2 && q.how.every(h => typeof h === 'string' && h), `${rung.id} steps`);
      assert.ok(+q.a >= 0 || q.choices, `${rung.id}: no negative answers (${q.q})`);
      assert.ok(q.a.length <= 5, `${rung.id}: fits the number pad`);
      if (q.choices) assert.ok(q.choices.includes(q.a));
    }
  }
});
test('the second-grade rungs stay inside their numbers', () => {
  const nums = q => q.q.match(/\d+/g).map(Number);
  const run = (id, f) => {
    const rung = MATH.find(r => r.id === id),
      r = seeded(3);
    for (let i = 0; i < 300; i++) f(rung.gen(r));
  };
  run('add20', q => assert.ok(+q.a <= 20));
  run('sub20', q => assert.ok(nums(q)[0] <= 20));
  run('add100', q => assert.ok(+q.a < 100 && (nums(q)[0] % 10) + (nums(q)[1] % 10) < 10));
  run('add100r', q => assert.ok(+q.a <= 100 && (nums(q)[0] % 10) + (nums(q)[1] % 10) >= 10));
  run('sub100', q => assert.ok(nums(q)[0] % 10 >= nums(q)[1] % 10));
  run('sub100r', q => assert.ok(nums(q)[0] % 10 < nums(q)[1] % 10));
  run('add1000', q => assert.ok(+q.a <= 999));
});
test('a set of questions does not repeat itself', () => {
  for (const rung of MATH) {
    const qs = lessonQuestions(rung, LESSON_TEST, seeded(11));
    assert.equal(qs.length, LESSON_TEST);
    assert.equal(new Set(qs.map(q => q.q)).size, LESSON_TEST, rung.id);
  }
});
test('answers: spaces and a comma do not matter, nothing is never right', () => {
  assert.ok(lessonRight({ a: '42' }, ' 42 '));
  assert.ok(lessonRight({ a: '1000' }, '1,000'));
  assert.ok(!lessonRight({ a: '42' }, '24'));
  assert.ok(!lessonRight({ a: '0' }, ''));
  assert.ok(lessonRight({ a: '<' }, '<'));
});
test('a passed test pays the Star once a day and counts toward the next skill', () => {
  const cfg = lessonCfg({});
  assert.deepEqual(cfg, { pass: 4, up: 3 });
  let at = lessonAt('math', undefined, undefined);
  assert.equal(at.rung.id, 'add20');
  let R = lessonResult('math', at, { practice: 5, test: 4 }, cfg, 'd1');
  assert.deepEqual([R.passed, R.star, R.up, R.xp], [true, true, false, 28]);
  at = lessonAt('math', R.save);
  assert.equal(lessonLine(at, cfg), '1 of 3 passes to the next skill');
  R = lessonResult('math', at, { practice: 6, test: 5 }, cfg, 'd1'); // the same day: no second Star
  assert.deepEqual([R.passed, R.star, R.save.pass], [true, false, 2]);
  at = lessonAt('math', R.save);
  R = lessonResult('math', at, { practice: 6, test: 5 }, cfg, 'd2'); // third pass: up a rung, and a new day's Star
  assert.deepEqual([R.star, R.up, R.save.id, R.save.pass], [true, true, 'sub20', 0]);
});
test('a failed test pays its practice XP, no Star, and moves nothing', () => {
  const cfg = lessonCfg({});
  const at = lessonAt('math', { id: 'skip', pass: 2, day: '' });
  const R = lessonResult('math', at, { practice: 3, test: 3 }, cfg, 'd1');
  assert.deepEqual([R.passed, R.star, R.up, R.xp, R.save.id, R.save.pass], [false, false, false, 12, 'skip', 2]);
});
test('XP is paid for three tests a day, the Star is still earned after that', () => {
  const cfg = lessonCfg({});
  const at = lessonAt('math', { id: 'add20', pass: 0, day: '', runs: { day: 'd1', n: LESSON_RUNS } });
  const R = lessonResult('math', at, { practice: 6, test: 5 }, cfg, 'd1');
  assert.deepEqual([R.xp, R.paid, R.star], [0, false, true]);
  assert.equal(lessonResult('math', at, { practice: 6, test: 5 }, cfg, 'd2').xp, 32); // a new day pays again
});
test('the top rung stays put', () => {
  const cfg = lessonCfg({ lessonUp: 1 });
  const top = MATH.at(-1).id;
  const R = lessonResult('math', lessonAt('math', { id: top, pass: 0 }), { test: 5 }, cfg, 'd1');
  assert.deepEqual([R.up, R.save.id], [false, top]);
  assert.equal(lessonLine(lessonAt('math', R.save), cfg), 'Top of the ladder for now');
});
test("a grown-up's pick in Admin moves her once, and her own progress goes on from there", () => {
  let at = lessonAt('math', { id: 'add20', pass: 2, set: 0 }, { id: 'mul34', at: 500 });
  assert.deepEqual([at.rung.id, at.pass, at.set], ['mul34', 0, 500]);
  const R = lessonResult('math', at, { test: 5 }, lessonCfg({}), 'd1');
  at = lessonAt('math', R.save, { id: 'mul34', at: 500 }); // the same pick again changes nothing
  assert.deepEqual([at.rung.id, at.pass], ['mul34', 1]);
  assert.equal(lessonAt('math', { id: 'gone' }).rung.id, 'add20'); // an unknown rung starts at the first
});
test('who has lessons: kids unless turned off, grown-ups only when turned on', () => {
  assert.equal(lessonOn({ kid: true }, 'math'), true);
  assert.equal(lessonOn({ kid: true, lessons: { math: { off: true } } }, 'math'), false);
  assert.equal(lessonOn({}, 'math'), false);
  assert.equal(lessonOn({ lessons: { math: { off: false } } }, 'math'), true);
  assert.equal(lessonOn({ kid: true, lessons: { math: { id: 'skip', at: 5 } } }, 'math'), true);
});
test('Admin numbers are cleaned', () => {
  assert.deepEqual(lessonCfg({ lessonPass: 9, lessonUp: 0 }), { pass: 5, up: 3 });
  assert.deepEqual(lessonCfg({ lessonPass: 3, lessonUp: 1 }), { pass: 3, up: 1 });
});

// ---------- spelling ----------

test('the spelling ladder: second grade to fifth, in order, with its own ids', () => {
  assert.equal(SUBJECTS.spelling.ladder, SPELLING);
  assert.equal(new Set(SPELLING.map(r => r.id)).size, SPELLING.length);
  assert.deepEqual(
    SPELLING.map(r => r.grade),
    [...SPELLING.map(r => r.grade)].sort(),
  );
  assert.deepEqual([...new Set(SPELLING.map(r => r.grade))], [2, 3, 4, 5]);
});
test('every spelling word is plain letters, has a clue that does not give it away, and is used once', () => {
  const all = new Map();
  for (const rung of SPELLING) {
    assert.ok(rung.words.length >= 12, `${rung.id} has enough words for practice and a test`);
    for (const [w, clue] of rung.words) {
      assert.match(w, /^[a-z]{3,14}$/, `${rung.id}: ${w}`);
      assert.ok(clue.length >= 8, `${rung.id}: ${w} has a clue`);
      assert.ok(!new RegExp(`\\b${w}\\b`, 'i').test(clue), `${rung.id}: the clue for ${w} says the word`);
      assert.ok(!all.has(w), `${w} is in ${all.get(w)} and ${rung.id}`);
      all.set(w, rung.id);
    }
    const clues = rung.words.map(x => x[1]);
    assert.equal(new Set(clues).size, clues.length, `${rung.id}: two words share a clue`);
  }
  assert.ok(all.size >= 270);
});
test('a spelling question is typed on the letter keyboard and can be read aloud', () => {
  for (const rung of SPELLING) {
    const qs = lessonQuestions(rung, LESSON_TEST, seeded(5));
    assert.equal(new Set(qs.map(q => q.a)).size, LESSON_TEST, rung.id);
    for (const q of qs) {
      assert.equal(q.kb, 'abc');
      assert.equal(q.say, q.a);
      assert.ok(q.q.startsWith('Spell the word: '));
      assert.ok(!q.q.toLowerCase().includes(` ${q.a} `));
      assert.ok(q.how.length === 3 && q.how[2].includes(`${q.a.length} letters`));
      assert.ok(lessonRight(q, q.a.toUpperCase()) && !lessonRight(q, q.a + 's'));
    }
  }
  assert.equal(lessonAt('spelling', undefined).rung.id, 'short');
});
