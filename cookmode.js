// Home Quests: cook mode (docs/plans/L2-cook-mode.md). Behind flag('cookmode'), inside the recipe book.
// One step per screen in large type, for reading from across the kitchen: a "get ready" screen with the
// ingredients, each step with who does it, read-aloud and a timer when the step names a time, then "all done",
// which opens the usual Cooking quest with everything ticked. The screen is kept awake. Nothing is saved.
import { $, esc } from './util.js';
import { feature, flag, loaded, toast } from './core.js';
import { cook, findRecipe } from './recipes.js';
import { DISH_PICS, clock, stepSeconds, timeWords } from './recipes-rules.js';

const ov = () => $('cookOv');
let rid = '', // the recipe on screen ('' while closed)
  at = 0; // 0 get ready, 1..n the steps, n+1 all done
const place = {}, // where each recipe was left, until the page is reloaded
  laid = {}, // ingredients ticked on "get ready", per recipe
  timers = {}; // 'recipe:step' -> {end (ms), over, label}
let tickT = null,
  lock = null;
// the buttons' pictures (art/kid/timer.png, readaloud.png; docs/ART-REQUESTS-REALLIFE.md section 5)
const btnPic = n => `<img class="pix cmbtnic" src="art/kid/${n}.png" alt="" width="32" height="32">`;
const canSpeak = () => 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
const who = kid =>
  `<div class="cmwho"><img class="pix" src="art/kid/${kid ? 'helper' : 'grownup'}.png" alt="" width="40" height="40"><span>${kid ? 'A helper can do this' : 'A grown-up does this: hot or sharp'}</span></div>`;

// ---------- the screen stays awake ----------
async function wake() {
  try {
    if (rid && !lock && navigator.wakeLock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener?.('release', () => (lock = null));
    }
  } catch (e) {
    lock = null; // not allowed here (battery saver, an old browser): cook mode still works
  }
}
function sleep() {
  try {
    lock?.release?.();
  } catch (e) {}
  lock = null;
}

// ---------- timers ----------
function beep() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const a = new AC();
    [0, 0.3, 0.6].forEach(t => {
      const o = a.createOscillator(),
        g = a.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.2;
      o.connect(g);
      g.connect(a.destination);
      o.start(a.currentTime + t);
      o.stop(a.currentTime + t + 0.18);
    });
    setTimeout(() => a.close(), 1500);
  } catch (e) {}
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch (e) {}
}
const running = () => Object.values(timers).some(t => !t.over);
function tick() {
  let ended = false;
  for (const k in timers) {
    const t = timers[k];
    if (t.over) continue;
    const left = (t.end - Date.now()) / 1000;
    if (left <= 0) {
      t.over = true;
      ended = true;
      beep();
      if (!rid) toast(`Time's up: ${t.label}`);
    } else document.querySelectorAll(`[data-cmclock="${k}"]`).forEach(el => (el.textContent = clock(left)));
  }
  if (!running()) {
    clearInterval(tickT);
    tickT = null;
  }
  if (ended && rid) draw();
}
function startTimer(key, sec, label) {
  timers[key] = { end: Date.now() + sec * 1000, over: false, label };
  if (!tickT) tickT = setInterval(tick, 500);
}

// ---------- drawing ----------
function timerHtml(key, sec) {
  const t = timers[key];
  if (!t)
    return `<button class="ghost big" data-cmtimer="${key}">${btnPic('timer')}Start ${timeWords(sec)} timer</button>`;
  if (t.over)
    return `<div class="cmtime over" role="status"><b>Time's up!</b><button class="ghost" data-cmtimer="${key}">Start again</button><button class="ghost" data-cmstop="${key}">Clear</button></div>`;
  return `<div class="cmtime" role="timer"><b data-cmclock="${key}">${clock((t.end - Date.now()) / 1000)}</b><button class="ghost" data-cmstop="${key}">Stop</button></div>`;
}
// timers started on other steps of this recipe, as chips on the top bar (tap one to go to its step)
function chips(r) {
  return r.steps
    .map((s, i) => {
      const k = `${r.id}:${i}`,
        t = timers[k];
      if (!t || i + 1 === at) return '';
      return `<button class="cmchip${t.over ? ' over' : ''}" data-cmjump="${i + 1}" aria-label="Timer for step ${i + 1}">Step ${i + 1}: ${t.over ? "time's up" : `<span data-cmclock="${k}">${clock((t.end - Date.now()) / 1000)}</span>`}</button>`;
    })
    .join('');
}
function bodyHtml(r) {
  const n = r.steps.length;
  if (at === 0) {
    const have = laid[r.id] || [];
    return `<div class="cmcount">Get ready</div><p class="cmlead">Lay everything out before you start.</p><div class="cmings">${r.ings
      .map(
        (g, i) =>
          `<label class="cming"><input type="checkbox" data-cmlaid="${i}"${have.includes(i) ? ' checked' : ''}><span>${esc(g)}</span></label>`,
      )
      .join('')}</div>`;
  }
  if (at > n)
    return `<div class="cmdone"><img class="pix" src="art/kid/r-${DISH_PICS[r.pic] ? r.pic : 'dinner'}.png" alt="" width="128" height="128"><div class="cmcount">All done!</div><p class="cmlead">${esc(r.fn || r.n)} is ready. Time to eat.</p><button class="go big" data-cmfinish>Finish and collect the reward</button></div>`;
  const s = r.steps[at - 1],
    key = `${r.id}:${at - 1}`,
    sec = stepSeconds(s.t);
  return `<div class="cmcount">Step ${at} of ${n}</div>${who(!!s.kid)}<p class="cmtext">${esc(s.t)}</p><div class="cmtools">${canSpeak() ? `<button class="ghost big" data-cmsay>${btnPic('readaloud')}Read it to me</button>` : ''}${sec ? timerHtml(key, sec) : ''}</div>`;
}
function draw() {
  const r = findRecipe(rid);
  if (!r) return close();
  const n = r.steps.length,
    first = r.ings?.length ? 0 : 1;
  at = Math.min(n + 1, Math.max(first, at));
  place[rid] = at;
  const dots = Array.from(
    { length: n + 2 - first },
    (_, i) => `<i class="${i + first === at ? 'on' : i + first < at ? 'past' : ''}"></i>`,
  ).join('');
  ov().innerHTML = `<div class="cm"><header class="cmtop"><b>${esc(r.fn || r.n)}</b><span class="cmchips">${chips(r)}</span><button class="ghost" data-cmclose>Close</button></header>
 <div class="cmbody">${bodyHtml(r)}</div>
 <div class="cmdots" aria-hidden="true">${dots}</div>
 <footer class="cmfoot"><button class="ghost big" data-cmgo="-1"${at <= first ? ' disabled' : ''}>Back</button>${at > n ? '' : `<button class="go big" data-cmgo="1">${at === 0 ? 'Start' : at === n ? 'Done' : 'Next'}</button>`}</footer></div>`;
}
function hush() {
  try {
    window.speechSynthesis?.cancel();
  } catch (e) {}
}
function open(id) {
  const r = findRecipe(id);
  if (!r) return;
  rid = id;
  at = place[id] ?? 0;
  ov().hidden = false;
  document.body.classList.add('cooking');
  draw();
  ov().querySelector('[data-cmgo="1"], [data-cmfinish]')?.focus();
  wake();
}
function close() {
  rid = '';
  hush();
  sleep();
  ov().hidden = true;
  ov().innerHTML = '';
  document.body.classList.remove('cooking');
}
function go(to) {
  hush();
  at = to;
  draw();
  ov().querySelector('.cmbody')?.scrollTo?.(0, 0);
}

export function init() {
  feature('cookmode', 'Recipe book: cook mode, one step per screen with timers and read-aloud');
  document.addEventListener('click', e => {
    if (!loaded) return;
    const s = e.target.closest('[data-cookstart]');
    if (s && flag('cookmode') && flag('recipes')) return open(s.dataset.cookstart);
    if (!rid || !e.target.closest('#cookOv')) return;
    const r = findRecipe(rid);
    if (!r || e.target.closest('[data-cmclose]')) return close();
    const g = e.target.closest('[data-cmgo]');
    if (g) return go(at + +g.dataset.cmgo);
    const j = e.target.closest('[data-cmjump]');
    if (j) return go(+j.dataset.cmjump);
    if (e.target.closest('[data-cmsay]')) {
      hush();
      const st = r.steps[at - 1];
      if (st && canSpeak()) window.speechSynthesis.speak(new window.SpeechSynthesisUtterance(st.t));
      return;
    }
    const t = e.target.closest('[data-cmtimer]');
    if (t) {
      const i = +t.dataset.cmtimer.split(':').pop(),
        sec = stepSeconds(r.steps[i]?.t);
      if (sec) startTimer(t.dataset.cmtimer, sec, r.steps[i].t);
      return draw();
    }
    const x = e.target.closest('[data-cmstop]');
    if (x) {
      delete timers[x.dataset.cmstop];
      return draw();
    }
    if (e.target.closest('[data-cmfinish]')) {
      const id = rid;
      delete place[id];
      delete laid[id];
      close();
      cook(id, true);
    }
  });
  document.addEventListener('change', e => {
    const c = e.target.closest?.('[data-cmlaid]');
    if (!c || !rid) return;
    const set = new Set(laid[rid] || []);
    if (c.checked) set.add(+c.dataset.cmlaid);
    else set.delete(+c.dataset.cmlaid);
    laid[rid] = [...set];
  });
  document.addEventListener('keydown', e => {
    if (!rid) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') ov().querySelector('[data-cmgo="1"]')?.click();
    else if (e.key === 'ArrowLeft') ov().querySelector('[data-cmgo="-1"]:not([disabled])')?.click();
  });
  // the browser drops the wake lock when the tab is hidden: ask again when she comes back
  document.addEventListener('visibilitychange', () => {
    if (rid && document.visibilityState === 'visible') wake();
  });
}
