// Home Quests: things to do at landmarks and camps (roadmap 2.6, docs/plans/05-landmark-activities.md).
// Behind flag('places'). Once a day per place, 1 AP to start (Josh, 2026-12-17); a lost game can be tried
// again that day for nothing more. A landmark win pays a little XP into its region's profession; a camp's
// rest takes AP off the next trip from there. Today's record lives in state.map.act (rules in places-rules.js).
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  onLeave,
  adminCard,
  award,
  emit,
  feature,
  flag,
  fs,
  gameDay,
  isOwner,
  loaded,
  render,
  save,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
} from './core.js';
import { apf } from './travel.js';
import { ico } from './town.js';
import { lootToPack } from './gather.js';
import { spotAt } from './gather-rules.js';
import { PLACE_DEFAULTS, actAt, actDay, actStart, actState, actWin, actXp, restOff } from './places-rules.js';

const on_ = () => flag('places');
const num = k => (+settings[k] >= 0 && settings[k] !== '' && settings[k] != null ? +settings[k] : PLACE_DEFAULTS[k]);
const act = id => (on_() ? actAt(PLACE[id], REGION[PLACE[id]?.r]) : null);
// today's record, started afresh when the game day has changed
function today() {
  const m = state.map;
  if (!m.act || m.act.day !== gameDay()) m.act = actDay(m.act, gameDay());
  return m.act;
}
// one picture per activity (docs/ART-REQUESTS.md "Things to do at places"): the place's own, the campfire for a
// camp without one, the spyglass for any other landmark
const PLACE_PICS = ['mill', 'moon', 'tide', 'stones', 'tooth', 'rift', 'sky', 'bramble'];
const placePic = (id, a, px) =>
  `<img class="pix ppic" src="art/place/${PLACE_PICS.includes(id) ? id : a.rest ? 'bramble' : 'explore'}.png" alt="" width="${px}" height="${px}">`;
const matN = k => (typeof MATS !== 'undefined' && MATS[k]) || k;
const spotMat = id => (flag('gather') ? spotAt(PLACE[id])?.mat : '') || '';
const xpFor = id => actXp(REGION[PLACE[id]?.r]?.lv, settings, flag('levels'));
// what a win pays, in words
function payLine(id, a) {
  if (a.rest) return `Your next trip from here today costs ${apf(num('campRest'))} AP less.`;
  const mat = spotMat(id);
  return `${xpFor(id)} ${esc(PROF[a.prof]?.n || '')} XP${mat ? ` and 1 ${esc(matN(mat))}` : ''}.`;
}

// AP off a trip that starts at `from`: travel.js asks on setting out, then calls restUsed()
export const tripRest = (from, len, off) => (on_() ? restOff(today(), from, len, off, settings) : 0);
export function restUsed() {
  if (state.map.act) state.map.act.rest = '';
}

// The card under "You're in" on the Map tab
export function placeCard() {
  if (!loaded || !on_()) return '';
  const m = state.map,
    a = m.to ? null : act(m.at);
  if (!a) return '';
  const st = actState(today(), m.at),
    cost = num('placeAP');
  let h = `<div class="card pcard"><header>${ico(a.rest ? 'flame' : 'compass', 22)}<h2>${esc(a.n)}</h2><span class="badge">Once a day</span></header><div class="body pbody">${placePic(m.at, a, 64)}<div>`;
  if (st === 'done')
    h += `<p>Done for today. Come back tomorrow.</p>${a.rest && today().rest === m.at ? `<p class="sub">You're rested: ${payLine(m.at, a)}</p>` : ''}`;
  else {
    h += `<p class="sub">A win pays ${a.rest ? 'a rest. ' : ''}${payLine(m.at, a)}</p>`;
    h +=
      st === 'open'
        ? `<button class="big" data-pact>Try again</button>`
        : m.ap + 1e-9 >= cost
          ? `<button class="big" data-pact>Start${cost ? ` · ${apf(cost)} AP` : ''}</button>`
          : `<p class="sub">You need ${apf(cost)} AP to start. Real-life quests and steps earn AP.</p>`;
  }
  return h + '</div></div></div>';
}
// One line for the card of a place she is looking at
export function actLine(id) {
  const a = act(id);
  return a ? `<p class="sub">Here: ${esc(a.n)}, once a day.</p>` : '';
}

// ---------- the game, full screen ----------
let ov = null,
  tok = null;
function closeOv() {
  tok = null;
  if (ov) ov.hidden = true;
  document.body.classList.remove('townopen');
  render();
}
function start() {
  const m = state.map,
    id = m.at,
    a = m.to ? null : act(id);
  if (!a) return;
  const r = actStart(today(), id, m.ap, settings);
  if (!r.ok)
    return toast(r.why === 'done' ? 'Done for today. Come back tomorrow.' : `You need ${apf(r.cost)} AP to start`);
  m.act = r.act;
  m.ap = r.ap;
  if (r.cost) save();
  const games = typeof MINIGAMES === 'undefined' ? [] : MINIGAMES.filter(g => typeof g === 'function');
  const g = games.find(x => x.name === a.game) || games[0];
  if (!g) return;
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'placeOverlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    document.body.append(ov);
  }
  ov.innerHTML = `<div class="pw"><div class="ptop">${placePic(id, a, 64)}<h2>${esc(a.n)}</h2><button class="ghost" data-pclose>Later</button></div><p class="sub">${esc(PLACE[id].n)} · a win pays ${a.rest ? 'a rest. ' : ''}${payLine(id, a)}</p><div class="mg" id="placeMg"></div><p class="sub" id="placeMsg"></p></div>`;
  ov.hidden = false;
  document.body.classList.add('townopen');
  ov.scrollTop = 0;
  const t = {};
  tok = t;
  try {
    g($('placeMg'), state.prefs?.math || 'medium', win => {
      if (tok !== t) return;
      const msg = $('placeMsg');
      if (!win) {
        if (msg)
          msg.innerHTML = 'Not this time. Trying again today costs nothing. <button data-pact>Try again</button>';
        return;
      }
      const out = finish(id, a);
      if (msg) msg.innerHTML = `${esc(out)} <button class="big" data-pclose>Done</button>`;
    });
  } catch (e) {
    console.error('place game failed', e);
    closeOv();
  }
}
// a win: close the place for today and pay
function finish(id, a) {
  const m = state.map;
  m.act = actWin(today(), id, a.rest);
  let out;
  if (a.rest) {
    out = `You feel rested. ${payLine(id, a)}`;
    save();
  } else {
    const mat = spotMat(id);
    const got = mat ? lootToPack({ [mat]: 1 }) : null;
    const kept = got && got.kept[mat];
    const msg = award({ xp: xpFor(id), prof: a.prof, txt: `${a.n} at ${PLACE[id].n}`, nohit: true, quiet: true });
    out = `${a.n}: done! ${msg}${kept ? ` · +1 ${matN(mat)}` : mat ? ' · your pack is full' : ''}`;
  }
  emit('placeAct', { place: id, rest: !!a.rest });
  return out;
}

// ---------- Admin ----------
// [key, label, min, max, step]
const FIELDS = [
  ['placeAP', 'AP to start an activity', 0, 10, 0.5],
  ['placeXp', 'Base XP for a landmark win (3 more per region level)', 0, 200, 5],
  ['campRest', 'AP a camp rest takes off the next trip', 0, 5, 0.5],
];
function renderAdmin(body) {
  if (body.dataset.drawn) {
    FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-placeset="${k}"]`);
      if (i && document.activeElement !== i) i.value = num(k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">Each landmark and camp offers one thing to do, once a day. Landmark XP is cut by the battle XP share, like battles.</p>
    ${FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-placeset="${k}" value="${num(k)}"></label>`).join('')}`;
}

// side effects (event listeners), run by app.js in order
export function init() {
  onLeave(() => ov && !ov.hidden && closeOv());
  feature('places', 'Things to do at landmarks and camps');
  settingDefaults({ ...PLACE_DEFAULTS });
  adminCard('aPlaces', 'Landmarks and camps', renderAdmin);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-pact]') && loaded) start();
    else if (e.target.closest('[data-pclose]')) closeOv();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ov && !ov.hidden) closeOv();
  });
  document.addEventListener('change', e => {
    const k = e.target.dataset?.placeset;
    if (!k || !isOwner) return;
    const f = FIELDS.find(x => x[0] === k);
    const v = Math.max(f[2], Math.min(f[3], +(Math.round((+e.target.value || 0) / f[4]) * f[4]).toFixed(2)));
    e.target.value = v;
    setSettings({ ...settings, [k]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings)
      .then(() => toast('Saved'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  });
}
