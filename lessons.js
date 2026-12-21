// Home Quests: lessons (docs/plans/26-lessons.md). Behind flag('lessons').
// A lesson runs in the quest box: watch one worked example, practise with hints, then take a short test. The
// test pays XP, and a Star the first time it is passed that day. board.js draws lessonBlock() under the
// songbook and kid.js puts lessonKid() rows on the kid board. Which heroes have lessons, and the rung each is
// on, is set on the Admin card and kept on the hero's chars document (lessons: {math: {id, at, off}}).
import { doc, setDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { stateDefaults } from './rules.js';
import { $, esc } from './util.js';
import {
  active,
  adminCard,
  award,
  chars,
  feature,
  flag,
  fs,
  gameDay,
  isOwner,
  lean,
  loaded,
  render,
  save,
  setSettings,
  settings,
  stars,
  state,
  toast,
  withRecap,
} from './core.js';
import { AP, earnAP } from './travel.js';
import {
  LESSON_MIN,
  LESSON_PRACTICE,
  LESSON_RUNS,
  LESSON_TEST,
  SUBJECTS,
  lessonAt,
  lessonCfg,
  lessonLine,
  lessonOn,
  lessonQuestions,
  lessonResult,
  lessonRight,
} from './lessons-rules.js';

const cfg = () => lessonCfg(settings);
const mine = () => (flag('lessons') ? Object.keys(SUBJECTS).filter(k => lessonOn(chars[active], k)) : []);
const at = k => lessonAt(k, state.lessons?.[k], chars[active]?.lessons?.[k]);
const starToday = k => at(k).day === gameDay();
const meta = k => {
  const a = at(k),
    st = stars('lesson');
  return `${a.rung.n} · ${starToday(k) ? 'Passed today. Practise again any time' : st ? `★ ${st} for passing the test` : lessonLine(a, cfg())}`;
};

// the block on the board's "Your quests" card; '' while the switch is off or the hero has no lessons
export function lessonBlock() {
  const ks = mine();
  if (!ks.length) return '';
  return `<div class="sect">Lore: lessons</div>${ks
    .map(
      k =>
        `<div class="q">${subPic(k, 'songic')}<div><div class="nm">${SUBJECTS[k].n} lesson</div><div class="mt">${esc(meta(k))} · ${esc(lessonLine(at(k), cfg()))}</div></div><button class="qb" data-lesson="${k}">Start</button></div>`,
    )
    .join('')}`;
}
// rows for the kid board: one per subject
export function lessonKid() {
  return mine()
    .map(
      k =>
        `<button type="button" class="krow${starToday(k) ? ' lessondone' : ''}" data-lesson="${k}">${subPic(k, 'kidpic', 64)}<span class="kt"><span class="kn">${SUBJECTS[k].n} lesson</span><span class="km">${esc(meta(k))}</span></span><span class="kbtn" aria-hidden="true">${starToday(k) ? '✓' : '▶'}</span></button>`,
    )
    .join('');
}

// ---------- the lesson box ----------
// a subject's picture: a small one in a list row or a header (class songic), a big one on the kid board
const subPic = (k, cls, px = 28) =>
  `<img class="pix ${cls}" src="art/kid/${SUBJECTS[k].pic}.png" alt="" width="${px}" height="${px}">`;
// L: the lesson that is open. step: 'show' | 'practice' | 'test' | 'result'.
let L = null;
const mo = () => $('mo');
// the word must not sit in the box's title while she spells it, so a lesson's title is its skill only
const head = sub =>
  `<header>${subPic(L.k, 'songic')}<h2>${esc(L.rung.n)}</h2><button class="ghost" data-close>Close</button></header><div class="body lesson"><div class="lessonstep">${esc(sub)}</div>`;
const read = q =>
  q.text ? `<div class="lessonread" tabindex="0"><b>${esc(q.title)}</b><p>${esc(q.text)}</p></div>` : '';
const steps = q => `<ol class="lessonhow">${q.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>`;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'];
const ABC = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm⌫'];
const maxLen = q => (q.kb === 'abc' ? 14 : 5);
// a spelling word is read aloud where the device can speak; the clue on screen is enough when it can't
const canSpeak = () => 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
function say(word) {
  if (!word || !canSpeak()) return;
  const u = new window.SpeechSynthesisUtterance(word);
  u.lang = 'en-US';
  u.rate = 0.8;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
const hearBtn = q =>
  q.say && canSpeak() ? '<button type="button" class="ghost lessonhear" data-lsay>🔊 Hear the word</button>' : '';
// the answer area: big buttons to choose from, or a number pad (no tablet keyboard over the question)
const answerHtml = q =>
  q.choices
    ? `<div class="lessonpick${q.text ? ' long' : ''}">${q.choices.map(c => `<button type="button" data-lpick="${esc(c)}">${esc(c)}</button>`).join('')}</div>`
    : q.kb === 'abc'
      ? `<div class="lessonans" id="lsAns" aria-live="polite" aria-label="Your answer"></div><div class="lessonabc">${ABC.map(
          row =>
            `<div>${[...row].map(k => `<button type="button" data-lkey="${k}"${k === '⌫' ? ' aria-label="Rub out"' : ''}>${k}</button>`).join('')}</div>`,
        ).join('')}<button type="button" class="go" data-lcheck>OK</button></div>`
      : `<div class="lessonans" id="lsAns" aria-live="polite" aria-label="Your answer"></div><div class="lessonpad">${KEYS.map(
          k => `<button type="button" data-lkey="${k}"${k === '⌫' ? ' aria-label="Rub out"' : ''}>${k}</button>`,
        ).join('')}<button type="button" class="go" data-lcheck>OK</button></div>`;

// Reading: the passages she has had lately, oldest first, kept on the device so the next one is new to her
const SEEN = 'hq-lessonread';
function seen() {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
// all the questions on a passage she hasn't just had
function passage() {
  const was = seen(),
    pid = L.rung.pick(Math.random, was);
  try {
    localStorage.setItem(SEEN, JSON.stringify([...was.filter(x => x !== pid), pid].slice(-40)));
  } catch {
    // a full or locked store only means a passage may come round sooner
  }
  return L.rung.from(pid, Math.random);
}
// the worked example. A reading rung shows one question on a passage and keeps the rest of them for practice.
function example() {
  if (L.rung.from) [L.shown, ...L.rest] = passage();
  else L.shown = L.rung.gen(Math.random);
}
function start(k) {
  const a = at(k);
  L = { k, rung: a.rung, step: 'show', right: 0, said: '' };
  example();
  draw();
  $('ov').classList.add('on');
}
function begin(step) {
  const n = step === 'test' ? LESSON_TEST : LESSON_PRACTICE;
  // reading: practice is the rest of the passage she was shown, and every test is on another passage
  const qs = !L.rung.from ? lessonQuestions(L.rung, n) : step === 'test' ? passage().slice(0, n) : L.rest;
  Object.assign(L, { step, qs, i: 0, typed: '', tries: 0, hint: '', got: [], said: '' });
  if (step === 'practice') L.right = 0;
  draw();
}
function draw() {
  if (!L) return;
  const m = mo();
  if (L.step === 'show') {
    const q = L.shown;
    m.innerHTML = `${head("Watch how it's done")}${read(q)}<div class="lessonq${q.text ? ' words' : ''}">${esc(q.q)}</div>${hearBtn(q)}${steps(q)}<p class="lessonso">So the answer is <b>${esc(q.a)}</b>${q.spell ? `: ${esc(q.spell)}` : ''}.</p></div><div class="foot"><button type="button" class="ghost" data-lagain>Show me another</button><button type="button" class="go" data-lgo="practice">I'm ready to practise</button></div>`;
  } else if (L.step === 'practice' || L.step === 'test') {
    const q = L.qs[L.i],
      test = L.step === 'test';
    m.innerHTML = `${head(`${test ? 'Test' : 'Practice'} ${L.i + 1} of ${L.qs.length}`)}${read(q)}<div class="lessonq${q.kb || q.text ? ' words' : ''}">${esc(q.q)}</div>${L.next ? '' : hearBtn(q)}${L.hint}${L.next ? '' : answerHtml(q)}</div><div class="foot"><span class="sub">${test ? `${cfg().pass} of ${LESSON_TEST} right passes the test.` : "Practice doesn't count against you."}</span>${L.next ? `<button type="button" class="go" data-lnext>${L.i + 1 < L.qs.length ? 'Next' : test ? 'See how you did' : 'Take the test'}</button>` : ''}</div>`;
    if ($('lsAns')) $('lsAns').textContent = L.typed || ' ';
    m.querySelector('[data-lnext]')?.focus();
    // read a new question's word aloud once; the button says it again
    const key = `${L.step}:${L.i}`;
    if (q.say && L.said !== key) {
      L.said = key;
      say(q.say);
    }
  } else {
    const R = L.res,
      c = cfg();
    const review = L.got
      .map(
        (g, i) =>
          `<li class="${g.ok ? 'ok' : 'no'}">${esc(L.qs[i].q)} <b>${esc(g.given || 'no answer')}</b>${g.ok ? ' ✓' : ` ✗ The answer is ${esc(L.qs[i].a)}.`}</li>`,
      )
      .join('');
    const pay = [R.xpMsg, R.star ? `+${R.star} ★` : '', R.up ? `New skill unlocked: ${esc(R.next)}!` : '']
      .filter(Boolean)
      .join(' · ');
    m.innerHTML = `${head('Your test')}<img class="pix lessonres" src="art/kid/${R.passed ? 'lesson-pass' : 'lesson-retry'}.png" alt="" width="96" height="96"><div class="lessonscore ${R.passed ? 'ok' : 'no'}">${L.score} of ${LESSON_TEST}</div><p class="lessonso">${
      R.passed
        ? R.star
          ? 'You passed! Your Star is earned.'
          : 'You passed! Today’s Star for this lesson is already yours.'
        : `You need ${c.pass} right to pass. Have another go: the questions will be new.`
    }</p>${pay ? `<p class="sub">${pay}</p>` : ''}<ol class="lessonreview">${review}</ol></div><div class="foot">${
      R.passed
        ? '<button type="button" class="go" data-close>Done</button>'
        : '<button type="button" class="ghost" data-lgo="show">Start the lesson over</button><button type="button" class="go" data-lgo="test">Try the test again</button>'
    }</div>`;
  }
}
// an answer given to the question showing
function answer(given) {
  const q = L.qs[L.i],
    ok = lessonRight(q, given);
  if (L.step === 'test') {
    L.got.push({ given, ok });
    return next();
  }
  L.tries++;
  if (ok) {
    if (L.tries === 1) L.right++;
    L.hint = `<p class="lessonyes">Yes! ${esc(q.a)} is right.</p>`;
    L.next = true;
  } else if (L.tries === 1) {
    L.hint = `<p class="lessonno">Not quite. Here is a way to do it, then try again:</p>${steps(q)}`;
    L.typed = '';
  } else {
    L.hint = `<p class="lessonno">The answer is <b>${esc(q.a)}</b>. Here is how:</p>${steps(q)}`;
    L.next = true;
  }
  draw();
}
function next() {
  Object.assign(L, { typed: '', tries: 0, hint: '', next: false });
  if (++L.i < L.qs.length) return draw();
  if (L.step === 'practice') return begin('test');
  finish();
}
// the test is over: pay it, save where she is, show the result
function finish() {
  const k = L.k,
    before = at(k);
  L.score = L.got.filter(g => g.ok).length;
  const R = lessonResult(k, before, { practice: L.right, test: L.score }, cfg(), gameDay());
  state.lessons = { ...(state.lessons || {}), [k]: R.save };
  const star = R.star ? stars('lesson') : 0;
  const ln = lean('lesson'), // the XP and AP lean (switch `lean`): a lesson pays more XP and less AP
    lxp = Math.round(R.xp * ln.xp);
  let xpMsg = '';
  if (R.xp || star) {
    // nocheck: the test is the check, so a kid's Star for it doesn't wait for a grown-up
    withRecap(() => {
      award({
        xp: lxp,
        prof: 'lore',
        diff: R.passed ? Math.round(state.skill.lore) + 3 : undefined,
        txt: `${SUBJECTS[k].n} lesson: ${before.rung.n} (${L.score} of ${LESSON_TEST})`,
        stars: star,
        nocheck: true,
        day: true,
      });
      xpMsg = lxp ? `+${lxp} XP` : '';
      if (R.passed && R.paid) earnAP((LESSON_MIN / AP.min()) * ln.ap, 'quest', true);
    }, 'chips'); // the lesson's own result screen is up
  } else {
    save();
    render();
  }
  if (!R.paid) xpMsg = `XP is paid for ${LESSON_RUNS} tests a day`;
  L.res = { ...R, star, xpMsg, next: at(k).rung.n };
  L.step = 'result';
  draw();
}

// ---------- Admin ----------
function lessonAdmin(body) {
  if (!flag('lessons')) {
    body.innerHTML = '<p class="sub">Turn on "Lessons" under Features to give a hero lessons.</p>';
    return;
  }
  if (body.contains(document.activeElement)) return;
  const c = cfg();
  body.innerHTML =
    `<p class="sub">A lesson is a worked example, ${LESSON_PRACTICE} practice questions and a test of ${LESSON_TEST} (a reading lesson practises on one text and tests on another). Passing pays its Star once a day for each subject. A kid's hero has lessons unless you untick them.</p>
 <div class="row"><label>Right answers to pass (of ${LESSON_TEST})<input type="number" min="1" max="${LESSON_TEST}" data-lset="lessonPass" value="${c.pass}"></label><label>Passed tests to move up a skill<input type="number" min="1" max="10" data-lset="lessonUp" value="${c.up}"></label></div>` +
    Object.entries(chars)
      .map(([id, ch]) =>
        Object.entries(SUBJECTS)
          .map(([k, S]) => {
            // her own game keeps her place; Admin sees the rung it last set, or the first
            const set = ch.lessons?.[k] || {},
              on = lessonOn(ch, k);
            return `<div class="q">${subPic(k, 'songic')}<div><div class="nm">${esc(ch.name || id)}: ${S.n}</div><label class="check"><input type="checkbox" data-lon="${esc(id)}:${k}" ${on ? 'checked' : ''}> Lessons on</label></div><label>Move to skill<select data-lrung="${esc(id)}:${k}"><option value="">Leave where it is</option>${S.ladder.map((r, i) => `<option value="${r.id}"${set.id === r.id ? ' data-last' : ''}>${i + 1}. ${esc(r.n)} (grade ${r.grade})</option>`).join('')}</select></label></div>`;
          })
          .join(''),
      )
      .join('');
}
function lessonSet(id, k, patch) {
  const ch = chars[id];
  if (!ch || !isOwner) return;
  const next = { ...(ch.lessons || {}), [k]: { ...(ch.lessons?.[k] || {}), ...patch } };
  ch.lessons = next; // drawn at once; the chars listener brings the saved copy back
  render();
  updateDoc(doc(fs, 'chars', id), { lessons: next })
    .then(() => toast('Saved'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}

export function init() {
  stateDefaults({ lessons: {} });
  feature(
    'lessons',
    'Lessons: math, spelling and reading by skill, with practice and a test that pays a Star once a day',
  );
  adminCard('aLessons', 'Lessons', lessonAdmin);
  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !loaded || !flag('lessons')) return;
    const D = t.dataset;
    if (D.lesson && SUBJECTS[D.lesson]) return start(D.lesson);
    if (!L || !mo().contains(t)) return;
    if (D.lagain !== undefined) {
      // reading stays on the passage she has read and shows another of its questions
      if (L.rest) [L.shown, ...L.rest] = [...L.rest, L.shown];
      else example();
      draw();
    } else if (D.lgo === 'show') {
      L.step = 'show';
      example();
      draw();
    } else if (D.lgo) begin(D.lgo);
    else if (D.lnext !== undefined) next();
    else if (D.lpick) answer(D.lpick);
    else if (D.lsay !== undefined) say((L.step === 'show' ? L.shown : L.qs[L.i]).say);
    else if (D.lkey) {
      L.typed = D.lkey === '⌫' ? L.typed.slice(0, -1) : (L.typed + D.lkey).slice(0, maxLen(L.qs[L.i]));
      $('lsAns').textContent = L.typed || ' ';
    } else if (D.lcheck !== undefined && L.typed) answer(L.typed);
  });
  // a real keyboard works too: digits, Backspace, Enter
  document.addEventListener('keydown', e => {
    if (!L || !$('lsAns') || !$('ov').classList.contains('on')) return;
    const q = L.qs?.[L.i];
    if (!q) return;
    if (q.kb === 'abc' ? /^[a-zA-Z]$/.test(e.key) : /^\d$/.test(e.key))
      L.typed = (L.typed + e.key.toLowerCase()).slice(0, maxLen(q));
    else if (e.key === 'Backspace') L.typed = L.typed.slice(0, -1);
    else if (e.key === 'Enter' && L.typed) return (e.preventDefault(), answer(L.typed));
    else return;
    $('lsAns').textContent = L.typed || ' ';
  });
  document.addEventListener('change', e => {
    const D = e.target.dataset || {};
    if (!isOwner) return;
    if (D.lon) {
      const [id, k] = D.lon.split(':');
      lessonSet(id, k, { off: !e.target.checked });
    } else if (D.lrung && e.target.value) {
      const [id, k] = D.lrung.split(':');
      lessonSet(id, k, { id: e.target.value, at: Date.now() });
    } else if (D.lset) {
      const ns = { ...settings, [D.lset]: +e.target.value || 0 };
      Object.assign(ns, (c => ({ lessonPass: c.pass, lessonUp: c.up }))(lessonCfg(ns)));
      setSettings(ns);
      setDoc(doc(fs, 'meta', 'settings'), ns)
        .then(() => toast('Saved'))
        .catch(err => toast('Could not save: ' + (err.code || 'error')));
    }
  });
}
