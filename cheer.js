// Home Quests: one celebration for quests, Stars, levels and big wins (docs/plans/62-celebration.md). Behind
// flag('cheer'). It listens to what already happens (award(), levelUp, starsIn) and to emit('cheer', {size: 'win',
// head, sub, pic}) for a big win such as the family's raid boss. Nothing here pays or saves anything, and nothing it
// draws can be tapped, so it never holds a player up. The words are in the toast already, so readers skip it.
import { CONFETTI, LASTS, STARS_SHOWN, awardCheer, hz, mergeCheers, tuneOf } from './cheer-rules.js';
import { raidHits } from './raid-rules.js';
import { $, esc } from './util.js';
import { afterAward, feature, flag, levelUpShow, on, onRender } from './core.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- sound ----------
// Made on the spot, no files. One switch for all the game's sounds on this device: the drum game's own (battle.js).
let ac = null;
// browsers only let a page make sound after a tap, so the first tap gets it ready
function wake() {
  if (!flag('cheer') || !mgSoundOn()) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch (e) {}
}
function play(notes) {
  // not ready: skip it, or it would all come out late, at the next tap
  if (!mgSoundOn() || ac?.state !== 'running') return;
  const t0 = ac.currentTime + 0.02;
  for (const [n, at, len] of notes)
    for (const [mul, vol, type] of [
      [1, 0.09, 'triangle'],
      [2, 0.025, 'sine'],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.value = hz(n) * mul;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len + 0.12);
      o.connect(g).connect(ac.destination);
      o.start(t0 + at);
      o.stop(t0 + at + len + 0.15);
    }
}

// ---------- pictures ----------
const COLOURS = ['#ff8a2a', '#ffd95a', '#62c96d', '#8fc8ff', '#c49bff', '#ff6b7a'];
function layer() {
  let el = $('cheer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cheer';
    el.setAttribute('aria-hidden', 'true');
    document.body.append(el);
  }
  return el;
}
const put = (el, ms) => {
  layer().append(el);
  setTimeout(() => el.remove(), ms);
};
// paper from both sides, in whole blocks so it matches the pixel art
function confetti(n, ms) {
  const cv = document.createElement('canvas'),
    px = 4,
    W = (cv.width = Math.ceil(innerWidth / px)),
    H = (cv.height = Math.ceil(innerHeight / px)),
    g = cv.getContext('2d'),
    bits = Array.from({ length: n }, (_, i) => {
      const left = i % 2,
        up = H * (1.1 + Math.random() * 0.8);
      return {
        x: left ? 0 : W,
        y: H * 0.72,
        vx: (left ? 1 : -1) * W * (0.15 + Math.random() * 0.75),
        vy: -up,
        c: COLOURS[i % COLOURS.length],
        w: 1 + (i % 3 ? 1 : 0),
        f: 4 + Math.random() * 6,
      };
    });
  cv.className = 'chpaper';
  put(cv, ms);
  let last = performance.now();
  const step = now => {
    if (!cv.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.vy = Math.min(H * 0.45, b.vy + H * 2.2 * dt); // it falls slowly, as paper does
      b.vx *= 1 - 1.4 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      g.fillStyle = b.c;
      g.fillRect(Math.round(b.x), Math.round(b.y), b.w, Math.sin((now / 1000) * b.f) > 0 ? 2 : 1); // turning over
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// each Star flies to the count at the top; with that out of sight, it just goes up
function flyStars(n) {
  const pill = document.querySelector('#purse:not([hidden]) .s') || document.querySelector('#chips .s'),
    r = pill?.getBoundingClientRect(),
    seen = r && r.width && r.bottom > 0 && r.top < innerHeight;
  const x0 = innerWidth / 2,
    y0 = innerHeight * 0.55;
  for (let i = 0; i < Math.min(STARS_SHOWN, n); i++) {
    const s = document.createElement('img');
    s.src = 'art/icons/rw_star.png';
    s.alt = '';
    s.className = 'pix chstar';
    const sx = x0 + (i - (Math.min(STARS_SHOWN, n) - 1) / 2) * 44 - 16;
    s.style.cssText = `left:${sx}px;top:${y0}px;--dx:${(seen ? r.left + r.width / 2 - 16 : sx) - sx}px;--dy:${(seen ? r.top : y0 - 220) - y0}px;animation-delay:${0.15 + i * 0.12}s`;
    put(s, LASTS.star + i * 120);
  }
}
function sparks(n) {
  const b = document.createElement('div');
  b.className = 'chsparks';
  b.innerHTML = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return `<i style="--dx:${Math.round(Math.cos(a) * 70)}px;--dy:${Math.round(Math.sin(a) * 46)}px;background:${COLOURS[i % COLOURS.length]}"></i>`;
  }).join('');
  put(b, LASTS.quest);
}
function winCard(c) {
  const b = document.createElement('div');
  b.className = 'chwin';
  b.innerHTML = `<div>${c.pic}<b>${esc(c.head)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ''}</div>`;
  put(b, LASTS.win);
}

// ---------- one celebration at a time ----------
let got = [],
  timer = 0,
  bigTill = 0;
function cheer(m) {
  if (!m || !flag('cheer')) return;
  got.push(m);
  if (!timer) timer = setTimeout(show, 80); // what else comes of the same quest
}
function show() {
  timer = 0;
  const c = mergeCheers(got),
    big = c && (c.size === 'level' || c.size === 'win'),
    wait = bigTill - Date.now();
  // a level and a win one after the other: the second waits its turn
  if (big && wait > 0) {
    timer = setTimeout(show, wait);
    return;
  }
  got = [];
  if (!c) return;
  if (big) bigTill = Date.now() + LASTS[c.size];
  play(tuneOf(c));
  if (c.level) levelUpShow(c.level);
  if (c.size === 'win') winCard(c);
  if (calm()) return; // less motion: the sound, the badge and the card, and nothing that flies
  if (CONFETTI[c.size]) confetti(CONFETTI[c.size], LASTS[c.size] + 600);
  if (c.stars && c.size !== 'win') flyStars(c.stars);
  if (c.size === 'tick' || c.size === 'quest') sparks(c.size === 'tick' ? 6 : 14);
}

// ---------- the sound switch, on the Me tab's Profile pane ----------
function drawSwitch() {
  const card = $('soundCard');
  if (!card) return;
  card.hidden = !flag('cheer');
  $('soundOn').checked = mgSoundOn();
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('cheer', 'Celebrations: a sound and a little show for quests, Stars, levels and family wins (plan 62)');
  afterAward(ctx => cheer(awardCheer(ctx, raidHits(ctx))));
  on('levelUp', e => cheer({ size: 'level', l: e.to }));
  on('starsIn', e => e?.n > 0 && cheer({ size: 'star', n: e.n }));
  on('cheer', cheer);
  for (const ev of ['pointerup', 'click']) addEventListener(ev, wake, true); // iPhones count only the end of a tap
  addEventListener('keydown', wake, true);
  document
    .querySelector('.mestack[data-mepane="profile"]')
    ?.insertAdjacentHTML(
      'beforeend',
      '<div class="card" id="soundCard" hidden><header><h2>Sound</h2></header><div class="body"><label class="check"><input type="checkbox" id="soundOn"> Play sounds on this device</label></div></div>',
    );
  document.addEventListener('change', e => {
    if (e.target.id !== 'soundOn') return;
    try {
      localStorage.setItem('hq-mgsound', e.target.checked ? 'on' : 'off');
    } catch (err) {}
    if (!e.target.checked) return;
    wake();
    setTimeout(() => play(tuneOf({ size: 'quest' })), 120); // so you hear what you turned on
  });
  onRender(drawSwitch, { view: 'character' });
}
