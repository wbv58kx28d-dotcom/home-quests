// Home Quests: the active play timer (docs/plans/75-active-play.md). Behind flag('playtime'), for kids' heroes.
// She taps Start, plays (bike, tag, dancing...), taps Stop, and the minutes become AP. No XP and no Stars.
import { $, esc } from './util.js';
import {
  active,
  feature,
  flag,
  gameDay,
  isKid,
  labAct,
  labCard,
  loaded,
  now,
  onRender,
  render,
  save,
  settingDefaults,
  settings,
  state,
  toast,
  withUndo,
} from './core.js';
import { apf, earnAP } from './travel.js';
import {
  PLAYS,
  PLAY_DAY,
  PLAY_PER,
  clock,
  playAP,
  playCfg,
  playLeft,
  playNow,
  playOf,
  playStart,
  playStop,
  playing,
} from './playtime-rules.js';

const on_ = () => loaded && !!active && flag('playtime') && isKid();
const cfg = () => playCfg(settings);
const rec = () => state.map.play;
const at = () => playNow(rec(), now(), cfg());
const pic = (k, px, cls = 'playpic') =>
  `<img class="pix ${cls}" src="${playOf(k)[2]}" alt="" width="${px}" height="${px}">`;
const rate = c => `1 AP for every ${c.per === 1 ? 'minute' : `${c.per} minutes`}`;
const soFar = p => (p.ap ? `+${apf(p.ap)} AP so far` : 'Go, go, go!');

// ---------- the line on her board (kid.js) and on the whole board ----------
export function playLine() {
  if (!on_()) return '';
  const r = rec(),
    c = cfg();
  if (playing(r)) {
    const p = at();
    return `<button type="button" class="knline playline on" data-play>${pic(r.k, 48)}<span class="knlt">${esc(playOf(r.k)[1])}<small><span data-playap>${soFar(p)}</span> · tap when you stop</small></span><b data-playclock>${clock(p.ms)}</b></button>`;
  }
  const left = playLeft(r, gameDay(), c);
  if (!left)
    return `<div class="knline playline">${pic(r.k, 48)}<span class="knlt">Active play<small>You earned all ${apf(playAP(c.day, c))} AP for today. More tomorrow!</small></span></div>`;
  return `<button type="button" class="knline playline" data-play>${pic(r?.k, 48)}<span class="knlt">Active play<small>${rate(c)} · ${left} minutes left today</small></span><span class="playgo" aria-hidden="true">Play</span></button>`;
}

// ---------- the box ----------
let pick = '';
const mine = () => !!$('mo').querySelector('.playbox');
function draw() {
  const c = cfg(),
    r = rec(),
    run = playing(r),
    p = at(),
    left = playLeft(r, gameDay(), c);
  const head = `<header><h2>${run ? esc(playOf(r.k)[1]) : 'Active play'}</h2><button class="ghost" data-close>Close</button></header>`;
  $('mo').oninput = null;
  $('mo').innerHTML = run
    ? `${head}<div class="body playbox run">${pic(r.k, 128)}<div class="playclock" role="timer" data-playclock>${clock(p.ms)}</div><p data-playap>${soFar(p)}</p><p class="sub">Go and play! You can close this. The timer keeps going.</p></div><div class="foot"><span></span><button type="button" class="go" data-playstop>Stop</button></div>`
    : `${head}<div class="body playbox"><p>What are you going to play?</p><div class="playkinds" role="group" aria-label="What are you going to play?">${PLAYS.map(
        ([id, n]) =>
          `<button type="button" class="playkind${id === pick ? ' on' : ''}" data-playkind="${id}" aria-pressed="${id === pick}">${pic(id, 64)}<span>${esc(n)}</span></button>`,
      ).join(
        '',
      )}</div><p class="sub">${rate(c)}. ${left} minutes left today.</p></div><div class="foot"><span></span><button type="button" class="go" data-playstart>Start</button></div>`;
}
function open() {
  pick = playOf(rec()?.k)[0];
  draw();
  $('ov').classList.add('on');
}
function shut() {
  if (mine()) $('ov').classList.remove('on');
}
function start() {
  const next = playStart(rec(), pick, now(), gameDay(), cfg());
  if (!next) return shut();
  state.map.play = next;
  save();
  render();
  draw();
}
// auto: the day's minutes are used up, so it stopped by itself (nothing to undo: it would stop again)
function stop(auto) {
  if (!playing(rec())) return shut();
  const pay = () => {
    const s = playStop(rec(), now(), cfg());
    state.map.play = s.rec;
    shut();
    if (!s.min) {
      toast('Play for a whole minute to earn AP');
      save();
      return render();
    }
    const said = `${playOf(s.k)[1]}: ${s.min} minute${s.min === 1 ? '' : 's'}`;
    state.log.unshift({ t: `Active play. ${said}`, xp: 0, prof: null, ts: now() });
    toast(auto ? `${said}. That is all the play AP for today!` : said);
    if (!earnAP(s.ap, 'play', true)) {
      save();
      render();
    }
  };
  if (auto) pay();
  else withUndo(pay);
}
// once a second: the clocks on the screen, and stopping by itself
function tick() {
  if (!on_() || !playing(rec())) return;
  const p = at();
  if (p.full) return stop(true);
  document.querySelectorAll('[data-playclock]').forEach(e => (e.textContent = clock(p.ms)));
  document.querySelectorAll('[data-playap]').forEach(e => (e.textContent = soFar(p)));
}

export function init() {
  feature(
    'playtime',
    'Active play timer: a kid taps Start, plays (bike, tag, dancing), taps Stop, and earns AP by the minute up to a daily limit',
  );
  settingDefaults({ playMin: PLAY_PER, playDay: PLAY_DAY });
  $('waitCard').insertAdjacentHTML('afterend', '<div id="playRow"></div>');
  onRender(() => {
    $('playRow').innerHTML = playLine();
  });
  setInterval(tick, 1000);
  document.addEventListener('click', e => {
    if (!on_()) return;
    const k = e.target.closest('[data-playkind]');
    if (e.target.closest('[data-play]')) open();
    else if (k) {
      pick = k.dataset.playkind;
      draw();
      $('mo').querySelector(`[data-playkind="${pick}"]`).focus();
    } else if (e.target.closest('[data-playstart]')) start();
    else if (e.target.closest('[data-playstop]')) stop();
  });
  labCard(
    'Active play timer',
    `<p class="sub">Start the timer on a kid's board (kid mode, above), then skip ahead here instead of waiting.</p>
 <div class="row"><button type="button" data-labact="playskip">Run the timer 10 minutes on</button><button type="button" class="ghost" data-labact="playclear">Clear today's play</button></div>`,
  );
  labAct('playskip', labDo => {
    if (!playing(rec())) return toast('Start the timer first');
    labDo(() => (rec().t0 -= 10 * 60000), 'The timer is 10 minutes further on');
  });
  labAct('playclear', labDo => labDo(() => delete state.map.play, "Today's play is cleared"));
}
