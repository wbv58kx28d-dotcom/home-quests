// Home Quests: lessons (docs/plans/26-lessons.md, switch `lessons`). Pure rules: no DOM, no Firebase.
// A lesson is one skill from a subject's ladder: a worked example, practice with hints that doesn't count, then
// a short test. Passing the test pays a Star once a day per subject, and passing a skill a few times moves her
// up a rung. Math is the first subject; spelling and reading comprehension join the same SUBJECTS table.
//
// A question: {q: the words, a: the answer as text, how: [the steps that get there], choices?: [text]}.
// With `choices` she taps one; without, she types a number on the keypad, or letters when kb is 'abc' (spelling,
// where `say` is the word read aloud and `spell` is it letter by letter for the worked example).
// Every generator takes r, a function that returns a number from 0 up to (not including) 1, so tests can seed it.
import { READING } from './lessons-reading.js';
import { SPELLING } from './lessons-spelling.js';

const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const Q = (q, a, how, choices) => ({ q, a: String(a), how, ...(choices ? { choices } : {}) });

// two-digit adding and taking away, with or without trading a ten
function add2(r, regroup) {
  for (;;) {
    const t1 = ri(r, 1, 7),
      t2 = ri(r, 1, 8 - t1),
      o1 = ri(r, 1, 9),
      o2 = ri(r, 1, 9);
    if (o1 + o2 >= 10 !== regroup) continue;
    const a = t1 * 10 + o1,
      b = t2 * 10 + o2,
      os = o1 + o2;
    return Q(
      `${a} + ${b} = ?`,
      a + b,
      regroup
        ? [
            `Add the ones: ${o1} + ${o2} = ${os}. That is 1 ten and ${os - 10} ones.`,
            `Add the tens: ${t1} + ${t2}, and 1 more ten, makes ${t1 + t2 + 1} tens.`,
            `Put them together: ${(t1 + t2 + 1) * 10} + ${os - 10}.`,
          ]
        : [
            `Add the ones: ${o1} + ${o2} = ${os}.`,
            `Add the tens: ${t1} + ${t2} = ${t1 + t2} tens.`,
            `Put them together: ${(t1 + t2) * 10} + ${os}.`,
          ],
    );
  }
}
function sub2(r, regroup) {
  for (;;) {
    const t1 = ri(r, 2, 9),
      t2 = ri(r, 1, t1 - 1),
      o1 = ri(r, 0, 9),
      o2 = ri(r, 1, 9);
    if (o1 < o2 !== regroup) continue;
    const a = t1 * 10 + o1,
      b = t2 * 10 + o2;
    return Q(
      `${a} − ${b} = ?`,
      a - b,
      regroup
        ? [
            `${o1} is less than ${o2}, so trade 1 ten for 10 ones. Now there are ${t1 - 1} tens and ${o1 + 10} ones.`,
            `Take away the ones: ${o1 + 10} − ${o2} = ${o1 + 10 - o2}.`,
            `Take away the tens: ${t1 - 1} − ${t2} = ${t1 - 1 - t2} tens.`,
          ]
        : [
            `Take away the ones: ${o1} − ${o2} = ${o1 - o2}.`,
            `Take away the tens: ${t1} − ${t2} = ${t1 - t2} tens.`,
            `Put them together: ${(t1 - t2) * 10} + ${o1 - o2}.`,
          ],
    );
  }
}
const times = (r, as, lo = 2, hi = 10) => {
  const a = pick(r, as),
    b = ri(r, lo, hi);
  const count = Array.from({ length: b }, (_, i) => a * (i + 1));
  return Q(`${a} × ${b} = ?`, a * b, [
    `${a} × ${b} means ${b} groups of ${a}.`,
    `Count by ${a}s, ${b} times: ${count.join(', ')}.`,
  ]);
};
const NAMES = ['Ava', 'Ben', 'Cora', 'Dev', 'Eli', 'Fern', 'Gus', 'Hana'];
const THINGS = [
  ['bags', 'apples'],
  ['boxes', 'crayons'],
  ['jars', 'marbles'],
  ['trays', 'muffins'],
  ['packs', 'stickers'],
];

// The math ladder, second grade into third. Each rung: [id, name, grade, generator]. The id is what a save
// keeps, so a rung can be added between two others later without moving anyone.
export const MATH = [
  [
    'add20',
    'Adding up to 20',
    2,
    r => {
      const a = ri(r, 3, 12),
        b = ri(r, 2, Math.min(9, 20 - a));
      const big = Math.max(a, b),
        small = Math.min(a, b);
      return Q(`${a} + ${b} = ?`, a + b, [`Start at the bigger number, ${big}.`, `Count on ${small} more.`]);
    },
  ],
  [
    'sub20',
    'Taking away within 20',
    2,
    r => {
      const a = ri(r, 7, 20),
        b = ri(r, 2, Math.min(9, a - 1));
      return Q(`${a} − ${b} = ?`, a - b, [
        `Start at ${a}.`,
        `Count back ${b}.`,
        `Or think: ${b} plus what makes ${a}?`,
      ]);
    },
  ],
  ['add100', 'Adding tens and ones', 2, r => add2(r, false)],
  ['add100r', 'Adding with a new ten', 2, r => add2(r, true)],
  ['sub100', 'Taking away tens and ones', 2, r => sub2(r, false)],
  ['sub100r', 'Taking away with a trade', 2, r => sub2(r, true)],
  [
    'skip',
    'Number patterns',
    2,
    r => {
      const step = pick(r, [2, 5, 10, 3, 4]),
        start = step * ri(r, 1, 8),
        gap = ri(r, 2, 4);
      const row = Array.from({ length: 5 }, (_, i) => start + step * i);
      return Q(`What number is missing? ${row.map((n, i) => (i === gap ? '__' : n)).join(', ')}`, row[gap], [
        `Look at the jump from one number to the next. It is ${step} each time.`,
        `Add ${step} to the number just before the gap: ${row[gap - 1]} + ${step}.`,
      ]);
    },
  ],
  [
    'compare',
    'Bigger or smaller, up to 1,000',
    2,
    r => {
      const a = ri(r, 100, 999);
      const b = r() < 0.2 ? a : r() < 0.5 ? a + pick(r, [-90, -9, 9, 90, -1, 1]) : ri(r, 100, 999);
      const bb = Math.max(100, Math.min(999, b));
      return Q(
        `Which sign goes in the gap? ${a} __ ${bb}`,
        a < bb ? '<' : a > bb ? '>' : '=',
        [
          'Look at the hundreds first, then the tens, then the ones.',
          'The first place where they are different tells you which number is bigger.',
          'The open side of the sign faces the bigger number.',
        ],
        ['<', '=', '>'],
      );
    },
  ],
  [
    'add1000',
    'Adding up to 1,000',
    3,
    r => {
      const a = ri(r, 110, 690),
        b = ri(r, 110, 999 - a);
      return Q(`${a} + ${b} = ?`, a + b, [
        'Work one place at a time: the ones, then the tens, then the hundreds.',
        'When a place makes 10 or more, carry 1 over to the next place.',
        `Ones: ${a % 10} + ${b % 10}. Tens: ${Math.floor(a / 10) % 10} + ${Math.floor(b / 10) % 10}. Hundreds: ${Math.floor(a / 100)} + ${Math.floor(b / 100)}.`,
      ]);
    },
  ],
  [
    'sub1000',
    'Taking away within 1,000',
    3,
    r => {
      const a = ri(r, 250, 999),
        b = ri(r, 110, a - 100);
      return Q(`${a} − ${b} = ?`, a - b, [
        'Work one place at a time: the ones, then the tens, then the hundreds.',
        'When the top digit is too small, trade 1 from the next place for 10.',
        `Check by adding back: your answer plus ${b} should make ${a}.`,
      ]);
    },
  ],
  ['mul2510', 'Times tables: 2, 5 and 10', 3, r => times(r, [2, 5, 10], 1, 10)],
  ['mul34', 'Times tables: 3 and 4', 3, r => times(r, [3, 4])],
  ['mul6789', 'Times tables: 6, 7, 8 and 9', 3, r => times(r, [6, 7, 8, 9], 2, 9)],
  [
    'div',
    'Sharing equally (dividing)',
    3,
    r => {
      const a = ri(r, 2, 9),
        b = ri(r, 2, 10);
      return Q(`${a * b} ÷ ${a} = ?`, b, [
        `${a * b} ÷ ${a} asks: how many ${a}s make ${a * b}?`,
        `Think of the times table: ${a} × ? = ${a * b}.`,
      ]);
    },
  ],
  [
    'round',
    'Rounding to the nearest 10 and 100',
    3,
    r => {
      const to = pick(r, [10, 10, 100]);
      let n = to === 10 ? ri(r, 11, 989) : ri(r, 101, 949);
      if (n % to === 0) n += 3;
      const digit = to === 10 ? n % 10 : Math.floor(n / 10) % 10;
      return Q(`Round ${n} to the nearest ${to}.`, Math.round(n / to) * to, [
        `Find the ${to === 10 ? 'tens' : 'hundreds'} digit, then look at the digit to its right. It is ${digit}.`,
        '5 or more rounds up. 4 or less rounds down.',
        `${n} sits between ${Math.floor(n / to) * to} and ${Math.floor(n / to) * to + to}.`,
      ]);
    },
  ],
  [
    'word2',
    'Two-step story problems',
    3,
    r => {
      const name = pick(r, NAMES),
        [box, thing] = pick(r, THINGS);
      const a = ri(r, 2, 6),
        b = ri(r, 2, 9),
        more = r() < 0.5,
        c = ri(r, 2, more ? 12 : Math.min(12, a * b - 1));
      return Q(
        `${name} has ${a} ${box} with ${b} ${thing} in each. ${name} ${more ? 'gets' : 'gives away'} ${c}${more ? ' more' : ''}. How many ${thing} does ${name} have now?`,
        more ? a * b + c : a * b - c,
        [
          `First, find how many there are at the start: ${a} groups of ${b} is ${a} × ${b} = ${a * b}.`,
          `Then ${more ? 'add' : 'take away'} ${c}: ${a * b} ${more ? '+' : '−'} ${c}.`,
        ],
      );
    },
  ],
].map(([id, n, grade, gen]) => ({ id, n, grade, gen }));

// The subjects. pic: its picture (art/kid/<pic>.png, docs/ART-REQUESTS-REALLIFE.md section 8); icon: the emoji
// for places that show text only (a toast, the Admin list).
export const SUBJECTS = {
  math: { n: 'Math', icon: '🔢', pic: 'lesson-math', ladder: MATH },
  spelling: { n: 'Spelling', icon: '🔤', pic: 'lesson-spell', ladder: SPELLING },
  reading: { n: 'Reading', icon: '📜', pic: 'lesson-read', ladder: READING },
};
export const LESSON_PRACTICE = 6; // practice questions (they never count against her)
export const LESSON_TEST = 5; // test questions
export const LESSON_RUNS = 3; // finished tests a day, per subject, that pay XP
export const LESSON_MIN = 10; // what a lesson counts as, in quest minutes (AP)
const clampInt = (v, lo, hi, d) => Math.max(lo, Math.min(hi, Math.round(+v) || d));
// what Admin has set, cleaned: pass = right answers a test needs, up = passed tests that move her up a rung
export const lessonCfg = s => ({
  pass: clampInt(s?.lessonPass, 1, LESSON_TEST, 4),
  up: clampInt(s?.lessonUp, 1, 10, 3),
});

const rungAt = (ladder, id) =>
  Math.max(
    0,
    ladder.findIndex(x => x.id === id),
  );
// Where a hero is in a subject. saved: state.lessons[subject] = {id, pass, day, runs: {day, n}, set}.
// set: what a grown-up picked in Admin (chars/<id>.lessons[subject] = {id, at, off}); a pick newer than the
// one already applied moves her to that rung and starts its count again.
export function lessonAt(subject, saved, set) {
  const ladder = SUBJECTS[subject].ladder,
    s = saved && typeof saved === 'object' ? saved : {};
  const moved = !!set && !!set.id && (+set.at || 0) > (+s.set || 0);
  const i = rungAt(ladder, moved ? set.id : s.id);
  return {
    i,
    rung: ladder[i],
    pass: moved ? 0 : Math.max(0, +s.pass || 0),
    day: s.day || '',
    runs: s.runs && typeof s.runs === 'object' ? s.runs : { day: '', n: 0 },
    set: moved ? +set.at : +s.set || 0,
    last: i === ladder.length - 1,
  };
}
// is the subject on for this hero? A kid's hero has lessons unless a grown-up turned them off; a grown-up's
// hero only when turned on.
export const lessonOn = (char, subject) => {
  const set = char?.lessons?.[subject];
  return set && typeof set.off === 'boolean' ? !set.off : !!char?.kid;
};
// `n` different questions from a rung (as different as the rung allows)
export function lessonQuestions(rung, n, r = Math.random) {
  const out = [],
    seen = new Set();
  for (let tries = 0; out.length < n && tries < n * 30; tries++) {
    const q = rung.gen(r);
    if (seen.has(q.q) && tries < n * 25) continue;
    seen.add(q.q);
    out.push(q);
  }
  return out;
}
// her answer against the right one: spaces and a thousands comma don't matter
const norm = v =>
  String(v ?? '')
    .replace(/[\s,]/g, '')
    .toLowerCase();
export const lessonRight = (q, given) => norm(given) !== '' && norm(given) === norm(q.a);
// A finished test. at: lessonAt(). Returns what it pays and what to save:
//   passed, star (the day's first pass), up (moved to the next rung), xp, save: the new state.lessons[subject]
export function lessonResult(subject, at, { practice = 0, test = 0 }, cfg, today) {
  const ladder = SUBJECTS[subject].ladder;
  const passed = test >= cfg.pass;
  const star = passed && at.day !== today;
  const runs = at.runs.day === today ? at.runs.n : 0;
  const paid = runs < LESSON_RUNS;
  const xp = paid ? 2 * (Math.max(0, practice) + Math.max(0, test)) + (passed ? 10 : 0) : 0;
  let i = at.i,
    pass = at.pass + (passed ? 1 : 0),
    up = false;
  if (passed && pass >= cfg.up && i < ladder.length - 1) {
    i++;
    pass = 0;
    up = true;
  }
  return {
    passed,
    star,
    up,
    xp,
    paid,
    save: {
      id: ladder[i].id,
      pass,
      day: star ? today : at.day,
      runs: { day: today, n: runs + 1 },
      set: at.set,
    },
  };
}
// the line under the lesson's name: "2 of 3 passes to the next skill"
export const lessonLine = (at, cfg) =>
  at.last && at.pass >= cfg.up
    ? 'Top of the ladder for now'
    : `${Math.min(at.pass, cfg.up)} of ${cfg.up} passes to the next skill`;
