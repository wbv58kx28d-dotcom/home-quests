// Home Quests: Shared helpers, Firebase, the session state and saves, sign-in, XP and completion, Iron Path.
import { firebaseConfig } from './config.js';
import {
  drawDue,
  lvlFrom,
  tickKey,
  setLevelCurve,
  statFromXP,
  statParts,
  titleFor as titleOf,
  color,
  quoteXP,
  questOk as questShape,
  fresh,
  mergeState,
  starsFor,
  starsSized,
  capAward,
  capCfg,
  capUsed,
  starOnce,
  questMin,
  stepStarKey,
  needsCheck,
  paceAward,
  difAmt,
  difOf,
  difPct,
  paceCfg,
  leanCfg,
  leanOf,
  paceUsed,
  tooNew,
  rankOf,
  levelColour,
  levelTop,
} from './rules.js';
import { statShare } from './builds-rules.js';
import { initEditor, editorShown } from './editor.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, dkey, esc, makeBus } from './util.js';
import { ROUTINES, routineIds, routinesFor, setCustom } from './routines-rules.js';
import { starDouble, starMark } from './questboards-rules.js';
import { heroesIn, plainXP } from './together-rules.js';
import { recapHear, recapStart } from './recap-rules.js';
import { offlineError, outboxEntry, outboxKey, outboxPick, sameState } from './offline-rules.js';
import { labResume, labStart, labStore } from './lab.js';

let settings = {
  resetHour: 4,
  rested: true,
  partyPct: 25,
  unlockAll: false,
  hideStarters: [],
};
// ---------- plug-in points ----------
// A feature plugs in from its own module, in its init(), instead of editing shared code or lists.
// Hooks run in the order they were added (app.js imports and inits modules in a fixed order).
//   onRender(fn[, 'before'])     draw on every render; 'before' runs ahead of the header (renderAll)
//   onRender(fn, {view})         draw only while that screen is showing (a view id or a list of them), once
//                                the `fastdraw` switch is on (1.7); the screen is drawn again when she opens it
//   onTick(fn)                   once-a-day work (monsters wander in, the dailies reset): fn() runs when a hero
//                                is loaded and when the game day changes, and returns true if it changed the save
//   headerChip(chip, text)       a header chip (HTML) and its words in the long status line
//   settingDefaults({...})       default values for the feature's keys in meta/settings
//   questList(fn)                fn(list) narrows or orders myQuests() and houseQuests() (the board's lists)
//   stateDefaults({...})         (rules.js) the feature's keys in a fresh save; raise STATE_V with it
//   listen(name, ref, onSnap, {owner})  a Firestore listener from sign-in to sign-out; ref() builds the
//                                query, onSnap(snapshot) handles it; name is used in "Lost connection to …"
//   onLoadChar(fn)               fn(cid) after a hero is loaded or reloaded
//   onProfile(fn)                the admin renamed or re-dressed the hero being played
//   onReady(fn)                  once after sign-in, when the first render is done
//   beforeAward(fn), afterAward(fn)  fn(ctx) around paying a reward. ctx = {xp, prof, st, diff, txt, party,
//                                boss, stars, nohit, quiet, real, notes: []}. Before: may change ctx.xp / ctx.stars.
//                                After: ctx.xp is what was paid, ctx.baseXp the same before the hero's difficulty.
//                                quiet: no toast of its own (game play, or a caller that words its own toast);
//                                real: a quiet award that is real life all the same (the kitchen helper's).
//                                award({nofeed}) writes no feed line (a thank-you: the giver's line said it).
//                                Each note is added to the reward toast, or a line under the rewards table.
//   afterPay(fn)                 from inside an afterAward hook: fn() runs once this award is paid and shown, still
//                                within its Undo and its rewards table (a chore monster's own Stars, chmon.js)
//   addView(id, label, {owner})  a new tab: its <section id="v-id">, nav link and route; returns the section
//   adminCard(id, title, fn)     a card on the Admin tab; fn(body) draws it on every render (owner only)
//   labCard(title, html)         a card of buttons on the Test lab tab (pair with labAct)
//   labAct(name, labDo => …)     what a Test lab <button data-labact="name"> does
//   feature(name, label), flag(name)  a feature switch: Admin turns it on for everyone (meta/settings
//                                flags), the Test lab for this tab only; flag() says if it is on.
//                                Add the name to a group in feature-groups.js (a test checks)
//   on(event, fn), emit(event, data)  game events; on() returns a function that removes the listener.
//                                battleWin {monster, region, at, how: 'battle'|'passive', gold} from combat.js;
//                                raid: the boss's id when it was the family raid's finishing battle;
//                                a won hunt (class battles) is one 'battle' with hunt: the pack's size and
//                                pack: the monster id of each one in it
//                                classXp {cls, xp, from, to} from combat.js, after a class battle is won
//                                arrive {place, first} from travel.js, every arrival (a discovery too)
//                                discover {place} from travel.js, after arrive, the first visit only
//                                levelUp {from, to} from award(), after the reward is paid (quiet ones too)
//                                gather {mat, n, place} from gather.js, units gathered at a spot
//                                craft {id, ws, mats, item, home} from craft.js, after something is made (home:
//                                the piece a home recipe made, plan 23)
//                                cook {id, n} from recipes.js, after a real recipe is cooked (n: times so far)
//                                storyDone {region} from story.js, when a region's story is finished
//                                claim {item, pic, icon} from treasure.js, when a hero's own real reward is
//                                handed over (or a grown-up claims their own); starsIn {n} when a grown-up's check
//                                lands a kid's held Stars (the home's reward frames and star shelf, plan 23)
//                                questDone {id, step, kind: 'rep'|'step'} from board.js, after a repeatable or chain
//                                step has paid out (the shared household board)
//                                questAP {ap} from board.js, after a quest paid out: the AP it was worth (together.js)
//                                steps {days: [{day, prev, total}]} from travel.js, after steps are counted (each
//                                day's new steps are total - prev; real-life stats, plan 44)
//                                cheer {size: 'win', head, sub, pic} a big win to celebrate (cheer.js, plan 62): from
//                                raid.js when the family's boss is staggered, and when a hero finishes it. pic is HTML
//                                Add a new event the same way, and list it here.
//   sceneActor(fn)               fn(size, id) returns HTML for a sprite that stands beside the hero in the scene
//                                strip and the kid board's banner (the pet), or ''
//   mapActor(fn)                 fn(w, id) returns SVG for a w-by-w figure at 0,0 that stands beside a hero's
//                                figure on the world map (the pet), or ''. id = another family hero; none = you
//   memberExtra(fn)              fn(id) returns HTML shown under that hero on the Family party list, or ''
//   sceneBubble(fn)              fn() returns one short line for the speech bubble on the kid board's banner,
//                                or ''; the first non-empty answer wins
//   fxSource(fn)                 fn(state) returns extra fx ({all: 5, ap: 10, ...}) that fxSum() adds to
//                                gear, perks and today's spell (pets' abilities, gear set bonuses)
const renderers = [],
  preRenderers = [];
export const onRender = (fn, when) =>
  when === 'before' ? preRenderers.push(fn) : renderers.push({ fn, views: when?.view ? [].concat(when.view) : null });
const tickHooks = [];
export const onTick = fn => tickHooks.push(fn);
// Once-a-day work, out of the drawing path (1.7). With `fastdraw` off it runs on every render, as it always has
// (each hook keeps its own once-a-day guard). With it on, it runs once per hero and game day; a timer and coming
// back to the tab notice a new day.
let tickSeen = '';
function tick(force) {
  const key = tickKey(active, gameDay(), !!lab);
  if (!flag('fastdraw') || force || key !== tickSeen) {
    tickSeen = key;
    let changed = false;
    tickHooks.forEach(f => {
      if (f()) changed = true;
    });
    if (changed) save();
  }
}
function dayCheck() {
  if (loaded && flag('fastdraw') && tickKey(active, gameDay(), !!lab) !== tickSeen) render();
}
const actors = [],
  mapActs = [],
  bubbles = [];
export const sceneActor = fn => actors.push(fn);
// extra HTML under a hero's line on the Family party list (their pet)
const memberFns = [];
export const memberExtra = fn => memberFns.push(fn);
export const memberExtras = id => memberFns.map(f => f(id) || '').join('');
export const mapActor = fn => mapActs.push(fn);
// the first figure any module offers (there is room for one beside the hero on the map)
export const mapActors = (w, id) => {
  for (const f of mapActs) {
    const s = f(w, id);
    if (s) return s;
  }
  return '';
};
export const sceneBubble = fn => bubbles.push(fn);
// the region of the map the hero is in: banners and battles use its art/battle/<region>.png (the scene behind
// the hero follows the town and the hour too: scene.js)
export const sceneRegion = () => PLACE[state?.map?.at]?.r || 'vale';
// id: another family hero's id, for the figure that stands beside them (the party scene); left out = the player
export const sceneActors = (size, id) => actors.map(f => f(size, id) || '').join('');
export const sceneLine = () => {
  for (const f of bubbles) {
    const t = f();
    if (t) return t;
  }
  return '';
};
const chips = [];
export const headerChip = (chip, text) => chips.push({ chip, text });
export const settingDefaults = o => {
  for (const k in o) if (!(k in settings)) settings[k] = o[k];
};
const listeners = [];
export const listen = (name, ref, onSnap, o = {}) => listeners.push({ name, ref, onSnap, owner: !!o.owner });
const loadHooks = [],
  profileHooks = [],
  readyHooks = [];
export const onLoadChar = fn => loadHooks.push(fn);
export const onProfile = fn => profileHooks.push(fn);
export const onReady = fn => readyHooks.push(fn);
// A hero's current look. The player's own comes from profile, which changes the moment a look is saved;
// chars[] only catches up when the save comes back from the server (later still when offline).
export const lookOf = (id, fallback) => (id === active && !lab ? profile.look : chars[id]?.look) || fallback;
const beforeHooks = [],
  afterHooks = [];
export const beforeAward = fn => beforeHooks.push(fn);
export const afterAward = fn => afterHooks.push(fn);
let payNext = [];
export const afterPay = fn => payNext.push(fn);
// onLeave(fn): fn runs when the player leaves the screen they were on (another tab, the Back button) or the
// hero changes. Full-screen layers (town, battle, dialogs) close themselves there, so none is left over a
// screen it doesn't belong to.
const leaveHooks = [];
export const onLeave = fn => leaveHooks.push(fn);
export const leave = () =>
  leaveHooks.forEach(fn => {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  });
const views = [];
export function addView(id, label, o = {}) {
  const sec = document.createElement('section');
  sec.className = 'view';
  sec.id = 'v-' + id;
  document.querySelector('main .wrap').append(sec);
  const a = document.createElement('a');
  a.href = '#' + id;
  a.textContent = label;
  if (o.owner) {
    a.hidden = true;
    a.dataset.owner = '';
  }
  $('nav').append(a);
  views.push({ id, owner: !!o.owner });
  return sec;
}
const adminCards = [];
export function adminCard(id, title, fn) {
  const c = document.createElement('div');
  c.className = 'card';
  c.id = id;
  c.innerHTML = `<header><h2>${esc(title)}</h2></header><div class="body"></div>`;
  $('aMore').append(c);
  adminCards.push({ body: c.querySelector('.body'), fn });
}
export function labCard(title, html) {
  const c = document.createElement('div');
  c.className = 'card';
  c.innerHTML = `<header><h2>${esc(title)}</h2></header><div class="body">${html}</div>`;
  $('labMore').append(c);
}
const LAB_ACTS = {};
export const labAct = (name, fn) => {
  LAB_ACTS[name] = fn;
};
const FEATURES = [];
let labFlags = {};
export const feature = (name, label) => FEATURES.push({ name, label });
export const flag = name => (lab && name in labFlags ? !!labFlags[name] : !!settings.flags?.[name]);
const setLabFlags = x => (labFlags = x);
const bus = makeBus();
export const on = bus.on;
export const emit = bus.emit;
// Stats: statReal(k) is what real life earned, statTotal(k) adds the gear part (capped at half of the real
// part, rules.js statParts). statSource(fn): fn(state) returns gear points {STR: 2, ...}; gear.js adds one.
const statSources = [];
export const statSource = fn => statSources.push(fn);
export const statReal = k => statFromXP(state.statXP?.[k]);
// s: a save to read the gear from, for "what if she wore this" (gear.js); her own by default
export function statInfo(k, s = state) {
  let g = 0;
  for (const f of statSources) {
    try {
      g += +(f(s) || {})[k] || 0;
    } catch (e) {
      console.error('statSource failed', e);
    }
  }
  return statParts(statReal(k), g);
}
export const statTotal = k => statInfo(k).total;
// A stat's little picture (art/icons/stat_<k>.png), for beside its name or number. '' until gear stats are on.
export const statIco = (k, px = 16) =>
  flag('gearstats') && STATS.some(s => s[0] === k)
    ? `<img class="pix stico" src="art/icons/stat_${k.toLowerCase()}.png" alt="" width="${px}" height="${px}">`
    : '';
const fxSources = [];
export const fxSource = fn => fxSources.push(fn);
const shift = () => (+settings.resetHour || 0) * 3600e3;
// Test lab: a throwaway hero (lab) and a clock that can jump ahead (labClock, ms); both stay off for everyone else
let lab = null,
  labClock = 0;
const now = () => Date.now() + labClock;
const gameDay = () => dkey(new Date(now() - shift()));
const weekStart = () => {
  const d = new Date(now() - shift());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dkey(d);
};
const titleFor = l => titleOf(l, TITLES);
const CNAME = { or: 'Orange', ye: 'Yellow', gr: 'Green', gy: 'Gray' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// ---------- Firebase ----------
const configured = firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE');
let auth, fs;

// ---------- state ----------
const merge = s => mergeState(s, { PLACE, PLACES, roadLen, GOLD_XP });
let me = null,
  myEmail = '',
  profile = { name: '', look: { ...DEFAULT_LOOK }, iron: false },
  state = fresh(),
  quests = {},
  chars = {},
  active = '',
  ownCid = '',
  revSeen = 0,
  stateSeen = 0,
  revLoaded = 0,
  saveBusy = 0,
  allow = { emails: [], owner: '' },
  isOwner = false,
  loaded = false;
const shown = q => !(settings.hideStarters || []).includes(q.id);
const STARTER_HOUSE_ALL = STARTER.filter(q => q.type === 'repeat').map(q => ({ ...q, scope: 'house' }));
const STARTER_OFFER_ALL = STARTER.filter(q => q.type !== 'repeat').map(q => ({ ...q, scope: 'offer' }));
const STARTER_OFFER = STARTER_OFFER_ALL;
// A kid's hero gets the kid starter list in place of the grown-up one: its repeatables on her board, its chains
// as her own quests with nothing to accept. Untick one in Admin to hide it, like any starter quest.
const KID_HOUSE = KID_STARTER.filter(q => q.type === 'repeat').map(q => ({ ...q, scope: 'house' }));
const KID_MINE = KID_STARTER.filter(q => q.type !== 'repeat').map(q => ({ ...q, scope: 'me' }));
const playable = c => c && (c.email === myEmail || !c.email);
const others = () => Object.entries(chars).filter(([id]) => id !== active);
const liveQuests = () => Object.values(quests).filter(q => !q.gone && !q.bad);
// a quest document from Firestore must have a known profession and well-formed steps, or it is skipped
// (shown to the admin as broken) so one bad document can't stop the board from drawing for everyone
const questOk = q => questShape(q, PROF);
// Stars a real-life quest pays (Admin sets them). With `starsize` on, one nobody set a number for pays by its
// size: a quest by its minutes, a tick list by the ticks of the hero it is for (the one playing unless `cid`).
const sizeOf = (k, cid) => {
  const r = ROUTINES.find(x => x.id === k);
  if (r) return { ticks: routineIds(chars[cid || active], r.k).length };
  const q = quests[k] || STARTER.find(x => x.id === k) || KID_STARTER.find(x => x.id === k);
  return q ? { min: questMin(q) } : null;
};
const stars = (k, cid) =>
  flag('starsize') ? starsSized(k, settings.stars, sizeOf(k, cid)) : starsFor(k, settings.stars);
// what a quest pays if it is done now: a short repeatable pays its Stars once a day (state.daily.star, which
// goes with the rest of state.daily at the reset hour)
// the daily Star cap as the screens show it: null when off, else {cap, used, left}
const capNow = () => {
  if (!flag('starcap')) return null;
  const cfg = capCfg(settings);
  if (!cfg.cap) return null;
  const used = capUsed(state.log, dayStart());
  return { ...cfg, used, left: Math.max(0, cfg.cap - used) };
};
const starredToday = id => state.daily?.day === gameDay() && (state.daily.star || []).includes(id);
const oncePerDay = q => flag('starsize') && starOnce(q);
// the same real thing in two places (teeth in a routine and as a library daily) pays its Stars in one of them:
// why this one pays none, or ''. What paid today is kept in state.daily.same.
const sameAs = q =>
  starDouble(
    q,
    routinesFor(chars[active], f => flag(f)).filter(r => stars(r.id) > 0),
    state.daily?.day === gameDay() ? state.daily.same : [],
  );
const starsNow = q => ((oncePerDay(q) && starredToday(q.id)) || sameAs(q) ? 0 : stars(q.id));
// what a daily or repeatable pays right now with the daily cap in it, for the boards (rules.js payWords)
const payNow = q => {
  const same = stars(q.id) ? sameAs(q) : '',
    n = same ? 0 : starsNow(q),
    cap = capNow(),
    over = cap ? Math.max(0, n - cap.left) : 0;
  return {
    stars: n - over,
    same,
    over,
    ...(over ? { xp: difEarn(over * cap.xp), gold: difEarn(over * cap.gold) } : {}),
  };
};
const starTaken = q => {
  if (!stars(q.id) || sameAs(q)) return;
  const mark = starMark(q),
    marked = state.daily?.day === gameDay() && (state.daily.same || []).includes(mark);
  if (mark && !marked) {
    if (state.daily.day !== gameDay()) state.daily = { day: gameDay(), done: [] };
    state.daily.same = [...(state.daily.same || []), mark];
  }
  if (!oncePerDay(q) || starredToday(q.id)) return;
  if (state.daily.day !== gameDay()) state.daily = { day: gameDay(), done: [] };
  state.daily.star = [...(state.daily.star || []), q.id];
};
const stepStars = (id, boss) => stars(stepStarKey(id, boss, settings.stars)); // a chain step; a boss may pay its own
const isKid = () => !!chars[active]?.kid;
// the XP and gold share for the hero playing now (rules.js difOf / difPct, docs/plans/43-difficulty.md)
const difNow = () => difPct(settings, difOf(chars[active], settings));
// an amount of XP or gold scaled by the hero's difficulty: gold paid outside award() (battle bonus, story, map
// quests...) and XP shown before it is earned
export const difEarn = g => difAmt(Math.round(+g || 0), difNow());
// does this skill's Stars wait for a grown-up's check for the hero playing now (Admin picks the skills)
const checkFor = prof => needsCheck(prof, isKid(), settings.checkProfs);
// Daily pace for the hero in play (rules.js paceAward): null when the switch is off or the hero is a grown-up
const dayStart = () => {
  const [y, m, d] = gameDay().split('-').map(Number);
  return new Date(y, m - 1, d).getTime() + shift();
};
const paceNow = () => {
  if (!flag('pace') || !isKid()) return null;
  const cfg = paceCfg(settings),
    used = paceUsed(state.log, dayStart());
  return { cfg, used, xpFull: cfg.xp > 0 && used.xp >= cfg.xp, starsFull: cfg.stars > 0 && used.stars >= cfg.stars };
};
const starTag = (k, prof) => {
  const n = stars(k);
  return n ? ` · ${n}\u00a0★${checkFor(prof) ? ' after a check' : ''}` : '';
};
// questList(fn): a feature narrows or orders the board's quest lists; fn(list) returns the new list
// (the chore library hides a chore on a day it isn't for, and puts favourites first)
const listHooks = [];
export const questList = fn => listHooks.push(fn);
const hooked = list => listHooks.reduce((l, fn) => fn(l), list);
const myQuests = () =>
  hooked([
    ...(isKid() ? KID_MINE.filter(shown) : []),
    ...STARTER_OFFER.filter(q => state.accepted.includes(q.id)),
    ...liveQuests().filter(
      q =>
        (q.scope === 'me' && (q.cid ? q.cid === active : q.uid === me.uid && active === ownCid)) ||
        (q.scope === 'offer' && state.accepted.includes(q.id)),
    ),
  ]);
const houseQuests = () =>
  hooked([
    ...(isKid() ? KID_HOUSE : STARTER_HOUSE_ALL).filter(shown),
    ...liveQuests().filter(q => q.scope === 'house'),
  ]);
const offers = () =>
  [...(isKid() ? [] : STARTER_OFFER_ALL.filter(shown)), ...liveQuests().filter(q => q.scope === 'offer')].filter(
    q => !state.accepted.includes(q.id),
  );
const findQuest = id => [...STARTER, ...KID_STARTER, ...liveQuests()].find(q => q.id === id);

// Saves are debounced. A pending save is flushed (written now) before anything replaces `state`
// (switching hero, test mode) and when the page is hidden, so the last half second is never lost.
// Each character carries a `rev` that every save raises by one. A save runs in a transaction that
// checks the stored rev is still the one this tab loaded; if another tab or device saved in between,
// nothing is written and this tab loads the newer save instead of overwriting it.
let saveT = null,
  saveCid = null,
  saving = Promise.resolve();
// A save written by newer code than this tab's (state.v above STATE_V) must not be overwritten by this
// tab: it would drop whatever the newer code added. The tab stops saving and asks for a reload.
let staleCode = false;
function noteNewerSave(s) {
  if (staleCode || !tooNew(s)) return;
  staleCode = true;
  clearTimeout(saveT);
  saveT = null;
  saveCid = null;
  $('stale').hidden = false;
}
// ---------- the outbox (1.10, docs/plans/19-offline-saves.md) ----------
// With the `offline` switch on, each save is kept on the device until the server has it, so a save made with no
// signal (even in a tab that is then closed) is sent later, through the same rev check as any save.
const obGet = cid => {
  try {
    return JSON.parse(localStorage.getItem(outboxKey(cid)) || 'null');
  } catch (e) {
    return null;
  }
};
const obSet = (cid, box) => {
  try {
    if (box) localStorage.setItem(outboxKey(cid), JSON.stringify(box));
    else localStorage.removeItem(outboxKey(cid));
  } catch (e) {}
};
let offlineWait = false,
  boxPending = false;
// onSave(fn): fn() runs just before the save is written, so a record can catch up with it (rewards.js)
const saveHooks = [];
const onSave = fn => saveHooks.push(fn);
// A change to Stars, gold or materials that writes no log line says what it was: because('Sold wood', source).
// The next look at the totals (rewards.js) uses the words once.
let why = null;
const because = (t, k = 'game') => (why = { t, k });
const takeBecause = () => {
  const w = why;
  why = null;
  return w;
};
function save() {
  if (!loaded || !active || staleCode) return;
  clearTimeout(saveT);
  if (lab) {
    saveHooks.forEach(f => f());
    labStore();
    return;
  }
  if (window.WORLD_TRY) return;
  $('sync').textContent = 'Saving…';
  saveCid = active;
  saveT = setTimeout(writeSave, 500);
}
function writeSave() {
  clearTimeout(saveT);
  saveT = null;
  const cid = saveCid;
  saveCid = null;
  if (!cid || cid !== active || lab || window.WORLD_TRY || staleCode) return;
  saveHooks.forEach(f => f());
  const data = {
    name: profile.name,
    look: profile.look,
    iron: profile.iron,
    level: lvlFrom(state.xp).l,
    xp: state.xp,
    state: JSON.parse(JSON.stringify(state)),
    at: serverTimestamp(),
  };
  const base = revLoaded,
    ref = doc(fs, 'chars', cid);
  const ob = flag('offline');
  if (ob) obSet(cid, outboxEntry(base, data.state, Date.now()));
  saveBusy++;
  saving = saving
    .then(() =>
      runTransaction(fs, async tx => {
        const cur = await tx.get(ref);
        if (!cur.exists()) throw { code: 'not-found' };
        const c = cur.data();
        if ((c.rev || 0) !== base) return { conflict: c };
        if (tooNew(c.state)) return { conflict: c };
        // the admin may have renamed or re-dressed this hero since we loaded: keep theirs
        if ((c.adminRev || 0) > revSeen) Object.assign(data, { name: c.name, look: c.look, iron: !!c.iron });
        tx.update(ref, { ...data, rev: base + 1 });
        return { rev: base + 1 };
      }),
    )
    .then(r => {
      if (ob) obSet(cid, null); // saved, or a newer save was found: either way this one is settled
      offlineWait = false;
      if (r.conflict) {
        if (active === cid && !lab) {
          chars[cid] = { ...chars[cid], ...r.conflict };
          loadChar(cid, true);
          render();
          toast(
            'This hero was played on another device, so the newer save was loaded. Your last change here was not kept.',
          );
        }
        $('sync').textContent = 'Loaded newer save';
      } else {
        if (active === cid) revLoaded = Math.max(revLoaded, r.rev);
        $('sync').textContent = 'Saved';
      }
    })
    .catch(e => {
      if (ob && offlineError(e, navigator.onLine)) {
        offlineWait = true;
        $('sync').textContent = "Offline: will save when you're back";
        return;
      }
      $('sync').textContent = 'Not saved: ' + (e.code || 'error');
    })
    .finally(() => saveBusy--);
}
const flushSave = () => {
  if (saveCid) writeSave();
};
const dropSave = () => {
  clearTimeout(saveT);
  saveT = null;
  saveCid = null;
};
let feedQ = null;
// others: ids of the heroes who did it too, for one line that names them all
function feed(t, xp, others) {
  if (feedQ) {
    feedQ.push([t, xp, others]);
    return;
  }
  postFeed(t, xp, others);
}
// render() is guarded: an error shows a banner instead of silently freezing the page
function render() {
  if (!loaded) return;
  try {
    renderAll();
    $('broke').hidden = true;
  } catch (e) {
    console.error(e);
    $('broke').hidden = false;
  }
}
function renderAll() {
  setCustom(settings.rtItems, settings.rtLists); // a family's own ticks and tick lists (plan 48)
  setLevelCurve(flag('levels'));
  tick();
  preRenderers.forEach(f => f());
  const L = lvlFrom(state.xp);
  $('heroSpr').innerHTML = heroSvg(profile.look, 48, false);
  $('scenePet').innerHTML = sceneActors(56);
  $('name').textContent = profile.name;
  const pl = Object.entries(chars).filter(([, c]) => playable(c));
  $('switchBox').hidden = pl.length < 2 || !!lab;
  $('switchSel').innerHTML = pl
    .map(
      ([id, c]) =>
        `<option value="${esc(id)}" ${id === active ? 'selected' : ''}>${esc(c.name)}${c.email ? '' : ' (no login)'}</option>`,
    )
    .join('');
  $('lv').textContent = L.l;
  $('xpbar').style.width = (100 * L.into) / L.need + '%';
  $('xpwrap').setAttribute('aria-valuenow', String(Math.round((100 * L.into) / L.need)));
  $('xptxt').textContent = [
    L.cap ? 'Top level for now' : `${L.into} / ${L.need} XP to level ${L.l + 1}`,
    `${state.xp} total`,
    ...chips.map(c => c.text()).filter(Boolean),
  ].join(' · ');
  $('title').textContent = titleFor(L.c);
  $('chips').innerHTML = chips.map(c => c.chip()).join('');
  $('rest').innerHTML = rested() ? '<span class="badge rest">Rested: next quest 2× XP</span>' : '';
  $('stats').innerHTML = STATS.map(
    ([k, n]) =>
      `<div class="stat"><b>${statIco(k, 20)}${statTotal(k)}</b><span>${statIco(k) ? '' : `${k} · `}${n}</span></div>`,
  ).join('');
  // 1.7: with `fastdraw` on, a screen that isn't showing isn't drawn; nav.js draws again when she opens one
  const cur = document.body.dataset.view || '',
    fast = flag('fastdraw');
  renderers.forEach(r => drawDue(r.views, cur, fast) && r.fn());
  if (isOwner && drawDue(['admin'], cur, fast)) adminCards.forEach(c => c.fn(c.body));
}
// Background re-renders (any family member's save) skip a container while someone is typing in it,
// and catch up when they leave the field. Returns true when the HTML was replaced.
function setHTML(id, html) {
  const el = $(id),
    a = document.activeElement;
  if (
    a &&
    a !== document.body &&
    el.contains(a) &&
    /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) &&
    a.type !== 'checkbox' &&
    a.type !== 'submit'
  ) {
    el.dataset.stale = '1';
    return false;
  }
  el.innerHTML = html;
  delete el.dataset.stale;
  return true;
}

// side effects that must wait out the Undo window (Undo drops them)
function later(fn) {
  if (feedQ) {
    feedQ.push(fn);
    return;
  }
  fn();
}
function postFeed(t, xp, others) {
  if (lab) return;
  addDoc(collection(fs, 'feed'), {
    uid: me.uid,
    cid: active,
    name: profile.name,
    look: profile.look,
    t,
    xp,
    ts: Date.now(),
    ...(others?.length ? { with: others } : {}),
  }).catch(() => {});
}

// ---------- sign-in gate ----------
// always show Google's account chooser, so a wrong account is easy to swap
const gProvider = () => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};
const gate = $('gate'),
  gb = $('gateBody');

function showGate(html) {
  $('app').hidden = true;
  gate.hidden = false;
  gb.innerHTML = html;
}
function signInForm(msg = '') {
  showGate(`<button class="go" id="gGoogle">Continue with Google</button>
  <div class="or">or use email</div>
  <form id="gEmail" style="display:grid;gap:10px">
   <label>Email<input id="gE" type="email" autocomplete="email" required></label>
   <label>Password<input id="gP" type="password" autocomplete="current-password" minlength="6" required></label>
   <div class="row"><button class="go" name="in">Sign in</button><button type="button" id="gNew">Create account</button><button type="button" class="ghost" id="gReset">Forgot password</button></div>
  </form><div class="err" id="gErr">${esc(msg)}</div>`);
  const err = t => ($('gErr').textContent = t);
  const nice = e =>
    ({
      'auth/invalid-credential': 'That email and password did not match.',
      'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
      'auth/weak-password': 'Use at least 6 characters.',
      'auth/popup-closed-by-user': 'Sign-in window closed.',
      'auth/too-many-requests': 'Too many tries. Wait a minute.',
    })[e.code] || e.message;
  $('gGoogle').onclick = async () => {
    try {
      await signInWithPopup(auth, gProvider());
    } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')
        signInWithRedirect(auth, gProvider());
      else err(nice(e));
    }
  };
  $('gEmail').onsubmit = async e => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, $('gE').value.trim(), $('gP').value);
    } catch (x) {
      err(nice(x));
    }
  };
  $('gNew').onclick = async () => {
    if (!$('gEmail').reportValidity()) return;
    try {
      const c = await createUserWithEmailAndPassword(auth, $('gE').value.trim(), $('gP').value);
      await sendEmailVerification(c.user);
    } catch (x) {
      err(nice(x));
    }
  };
  $('gReset').onclick = async () => {
    const e = $('gE').value.trim();
    if (!e) {
      err('Type your email first.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, e);
      err('Reset link sent. Check your email.');
    } catch (x) {
      err(nice(x));
    }
  };
}
function verifyScreen(u) {
  showGate(`<p>We sent a link to <b>${esc(u.email)}</b>. Tap it to confirm your email, then come back here.</p>
 <div class="row"><button class="go" id="gDone">I've confirmed it</button><button id="gAgain">Send it again</button><button class="ghost" id="gOut">Sign out</button></div><div class="err" id="gErr"></div>`);
  $('gDone').onclick = async () => {
    await u.reload();
    await u.getIdToken(true);
    if (u.emailVerified) start(u);
    else $('gErr').textContent = 'Not confirmed yet.';
  };
  $('gAgain').onclick = async () => {
    try {
      await sendEmailVerification(u);
      $('gErr').textContent = 'Sent.';
    } catch (e) {
      $('gErr').textContent = 'Wait a minute before sending again.';
    }
  };
  $('gOut').onclick = () => signOut(auth);
}
function notInvited(u, code = '') {
  showGate(
    `<p><b>${esc(u.email)}</b> isn't on the family list yet.</p><p class="sub">Ask whoever runs the quest board to add this email, then reload.${code ? ' (Code: ' + esc(code) + ')' : ''}</p><button class="go" id="gOut">Sign in with another account</button>`,
  );
  $('gOut').onclick = () => signOut(auth);
}

let unsubs = [];
async function start(u) {
  unsubs.forEach(f => f());
  unsubs = [];
  me = u;
  loaded = false;
  showGate('<p class="sub">Opening your quest board…</p>');
  // the allow list doubles as the access check: the rules refuse it to anyone not on it
  const em = u.email.toLowerCase();
  myEmail = em;
  try {
    const a = await getDoc(doc(fs, 'meta', 'allow'));
    if (a.exists()) {
      allow = { emails: [], owner: '', ...a.data() };
      isOwner = (Array.isArray(allow.owners) ? allow.owners : [allow.owner]).includes(em);
    } else {
      // a brand-new project has no list yet: the rules let the first verified sign-in create it as owner
      await setDoc(doc(fs, 'meta', 'allow'), { owner: em, emails: [em] });
      allow = { owner: em, emails: [em] };
      isOwner = true;
    }
  } catch (e) {
    console.error(e);
    if (e.code === 'permission-denied') {
      notInvited(u, e.code);
      return;
    }
    showGate(
      `<p>Couldn't reach the quest board (${esc(e.code || 'network error')}).</p><p class="sub">Check your connection and try again.</p><div class="row"><button class="go" onclick="location.reload()">Try again</button><button class="ghost" id="gOut">Sign out</button></div>`,
    );
    $('gOut').onclick = () => signOut(auth);
    return;
  }
  try {
    const st = await getDoc(doc(fs, 'meta', 'settings'));
    if (st.exists()) settings = { ...settings, ...st.data() };
  } catch (e) {}
  let firstRun = false;
  try {
    const cs = await getDocs(collection(fs, 'chars'));
    chars = {};
    cs.docs.forEach(d => (chars[d.id] = d.data()));
    ownCid = Object.keys(chars).find(id => chars[id].email === em) || '';
    if (!ownCid) {
      // carry over a save from the first version of the site, if any
      let old = null;
      try {
        const o = await getDoc(doc(fs, 'users', u.uid));
        if (o.exists()) old = o.data();
      } catch (e) {}
      const c = {
        name: old?.name || (u.displayName || em.split('@')[0]).split(' ')[0],
        email: em,
        look: { ...DEFAULT_LOOK },
        iron: old ? !!old.iron : isOwner,
        level: old?.level || 1,
        xp: old?.xp || 0,
        state: old?.state || fresh(),
        adminRev: 0,
        at: serverTimestamp(),
      };
      if (old?.color) {
        const t = LOOK.tunic.find(x => x[3] === old.color);
        if (t) c.look.tunic = t[0];
      }
      await setDoc(doc(fs, 'chars', u.uid), c);
      chars[u.uid] = c;
      ownCid = u.uid;
      firstRun = !old;
    }
  } catch (e) {
    showGate(
      `<p>Couldn't load your character (${esc(e.code || 'error')}).</p><div class="row"><button onclick="location.reload()">Try again</button><button class="ghost" id="gOut">Sign out</button></div>`,
    );
    $('gOut').onclick = () => signOut(auth);
    return;
  }
  let want = '';
  try {
    want = localStorage.getItem('hq-active') || '';
  } catch (e) {}
  loadChar(playable(chars[want]) ? want : ownCid);
  loaded = true;
  if (boxPending) {
    boxPending = false;
    save();
  }
  gate.hidden = true;
  $('app').hidden = false;
  $('navAdmin').hidden = !isOwner;
  $('navLab').hidden = !isOwner;
  $('navEdit').hidden = !isOwner;
  document.querySelectorAll('#nav a[data-owner]').forEach(a => (a.hidden = !isOwner));
  if (isOwner) {
    labResume();
    initEditor({
      fs: () => fs,
      isOwner: () => isOwner,
      toast,
      quests: () => [...STARTER.filter(shown), ...KID_STARTER.filter(shown), ...liveQuests()],
      qmCap: () => ({ xp: settings.qmXp, gold: settings.qmGold }),
      labStart: () => {
        if (!lab) labStart('copy');
      },
    }).then(() => {
      if (location.hash === '#mapedit') editorShown();
    });
  }
  const lost = what => e => {
    console.error(what, e);
    $('sync').textContent =
      e.code === 'permission-denied'
        ? 'No access: reload or ask the admin'
        : 'Lost connection to ' + what + '. Reload to retry.';
  };
  unsubs.push(
    onSnapshot(
      collection(fs, 'quests'),
      s => {
        quests = {};
        s.docs.forEach(d => {
          const q = { ...d.data(), id: d.id };
          if (!questOk(q)) {
            q.bad = true;
            console.warn('Skipped a broken quest', d.id);
          }
          quests[d.id] = q;
        });
        render();
      },
      lost('quests'),
    ),
  );
  unsubs.push(
    onSnapshot(
      collection(fs, 'chars'),
      s => {
        chars = {};
        s.docs.forEach(d => (chars[d.id] = d.data()));
        const mine = chars[active];
        if (!mine) {
          toast('That character was removed.');
          loadChar(ownCid);
          render();
          return;
        }
        if (!lab && (mine.stateRev || 0) > stateSeen) {
          loadChar(active, true);
          toast('Your character was updated by the admin.');
        }
        // another tab or device saved this hero: take its save if we have nothing unsaved (else the save's check handles it)
        else if (!lab && (mine.rev || 0) > revLoaded && !saveCid && !saveBusy) {
          loadChar(active, true);
        } else if (!lab && (mine.adminRev || 0) > revSeen) {
          revSeen = mine.adminRev || 0;
          profile = { name: mine.name || profile.name, look: normLook(mine.look), iron: !!mine.iron };
          profileHooks.forEach(f => f());
        }
        if (!lab) applyGrants(chars[active]);
        render();
      },
      lost('characters'),
    ),
  );
  for (const l of listeners) if (!l.owner || isOwner) unsubs.push(onSnapshot(l.ref(), l.onSnap, lost(l.name)));
  unsubs.push(
    onSnapshot(
      doc(fs, 'meta', 'settings'),
      s => {
        if (s.exists()) {
          settings = { ...settings, ...s.data() };
          try {
            localStorage.setItem('hq-offline-cache', settings.flags?.offline ? '1' : '0');
          } catch (e) {}
          render();
        }
      },
      () => {},
    ),
  );
  render();
  if (firstRun) {
    location.hash = 'character';
    document.querySelector('[data-metab="profile"]')?.click(); // her name is on the Profile pane
    toast('Welcome! Make your character.');
  }
  readyHooks.forEach(f => f());
}
// Admin grants (XP given or taken) wait on the character doc until that hero's game applies them once.
// Grants older than GRANT_DAYS are dropped by the admin's next edit; a hero nobody plays for that long misses them.
const GRANT_DAYS = 60;
const pendingGrants = c => {
  const d = new Set(c?.state?.grantsDone || []);
  return (c?.grants || []).filter(g => g && !d.has(g.id)).reduce((a, g) => a + (+g.xp || 0), 0);
};
function applyGrants(c, force) {
  if ((lab && !force) || window.WORLD_TRY || !c) return;
  const done = new Set(state.grantsDone);
  const fresh = (c.grants || []).filter(g => g && g.id && !done.has(g.id) && Number.isFinite(g.xp));
  if (!fresh.length) return;
  for (const g of fresh) {
    state.xp = Math.max(0, state.xp + g.xp);
    state.log.unshift({ t: String(g.why || 'Adjusted by the admin'), xp: g.xp, prof: null, ts: g.ts || now() });
    state.grantsDone.push(g.id);
  }
  state.log = state.log.slice(0, 300);
  const ids = new Set((c.grants || []).map(g => g.id));
  state.grantsDone = state.grantsDone.filter(id => ids.has(id));
  const msg = fresh.map(g => `${g.xp > 0 ? '+' : ''}${g.xp} XP from the admin: ${g.why || 'adjusted'}`).join(' · ');
  setTimeout(() => toast(msg), 0);
  save();
}
function loadChar(cid, drop) {
  const c = chars[cid];
  if (!c) return;
  if (drop) dropSave();
  else flushSave();
  active = cid;
  revSeen = c.adminRev || 0;
  stateSeen = c.stateRev || 0;
  revLoaded = c.rev || 0;
  noteNewerSave(c.state);
  state = merge(c.state);
  let fromBox = '';
  if (flag('offline') && !lab) {
    const box = obGet(cid);
    fromBox = outboxPick(box, c.rev || 0, tooNew(c.state));
    // the same as what is stored: it reached the server after all, nothing to keep or to warn about
    if (fromBox && sameState(box.state, c.state)) fromBox = '';
    if (fromBox === 'use') state = merge(box.state);
    else obSet(cid, null);
  }
  profile = { name: c.name || 'Adventurer', look: normLook(c.look), iron: !!c.iron };
  try {
    localStorage.setItem('hq-active', cid);
  } catch (e) {}
  applyGrants(c);
  loadHooks.forEach(f => f(cid));
  tickSeen = ''; // a hero just loaded: the once-a-day work runs on the next draw
  if (fromBox === 'use') {
    if (loaded) save();
    else boxPending = true; // first load: sent once the game is up
    toast('Progress from when you were offline was kept.');
  } else if (fromBox === 'drop')
    toast('This hero was played on another device since, so a change made offline here was not kept.');
}

// ---------- XP & completion ----------
let toastT,
  toastTxt = '';
// ---------- level badges (docs/ART-REQUESTS-UI.md "Levels") ----------
// The badge a level wears with its number in the clear middle. The six badges aren't drawn to one centre, so
// each is nudged to put its middle [x, y of 64] in the middle of the box.
const RANK_MID = [
  [30, 33],
  [30, 32],
  [31, 29],
  [31, 29],
  [30, 32],
  [32, 32],
];
export function rankBadge(l, px = 64) {
  const n = rankOf(l),
    k = px / 64,
    [mx, my] = RANK_MID[n - 1];
  return `<span class="rankb" style="width:${px}px;height:${px}px"><img class="pix" src="art/icons/rank_${n}.png" alt="" width="${px}" height="${px}" style="transform:translate(${(32 - mx) * k}px,${(32 - my) * k}px)"><b style="font-size:${Math.round(px * 0.27)}px">${l}</b></span>`;
}
// A level gained: the new badge for a moment, with the star burst behind it (not when she asked for less motion;
// the CSS hides it). The toast says the same in words, so this takes no focus and isn't read out twice.
let lvlUpT = 0;
export function levelUpShow(l) {
  if (!flag('levels')) return;
  let el = $('lvlUp');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lvlUp';
    el.setAttribute('aria-hidden', 'true');
    document.body.append(el);
  }
  el.innerHTML = `<div class="lvlup"><i class="lvburst"></i><span class="lvbig${levelTop(l) ? ' lvtop' : ''}" style="--lv:${levelColour(l)}"><b>${l}</b><small>LEVEL</small></span><p>Level ${l}!</p></div>`;
  el.hidden = false;
  clearTimeout(lvlUpT);
  lvlUpT = setTimeout(() => (el.hidden = true), 1900);
}
// ---------- the rewards table of a finished quest (recap.js, plan 55) ----------
// While a quest pays out, `rec` collects what award(), earnAP() and the toasts say; recap.js shows it as a table.
let rec = null,
  recView = null;
export const setRecapView = fn => (recView = fn);
// AP earned: n, the text the toast gives it, and what follows the number ("4 AP to Millbrook")
export function recapAP(n, said, sub) {
  if (!rec) return;
  rec.ap.push({ n, sub });
  rec.said.push(said);
}
// Pay something out and show it as a table. how: the popup's heading, or 'chips' for the small message; it may be
// a function, asked once the pay is in. undo: what the Undo button does (withUndo). Without the `recap` switch,
// or with nothing paid, the toasts stay as they were.
export function withRecap(fn, how, undo) {
  if (rec || !how || !flag('recap')) {
    try {
      fn();
    } finally {
      if (undo) toast($('toast').textContent || 'Quest complete', ['Undo', undo]);
    }
    return;
  }
  const r = (rec = recapStart(state)),
    was = lvlFrom(state.xp).l;
  toastTxt = '';
  try {
    fn();
  } finally {
    rec = null;
    const l = lvlFrom(state.xp).l;
    const level = l > was ? { l, rewards: state.rewards.filter(x => x.lvl > was && x.lvl <= l).map(x => x.t) } : null;
    const got = recView?.(r, { how: typeof how === 'function' ? how() : how, level, undo }) || false;
    if (got === true) {
      clearTimeout(toastT);
      $('toast').classList.remove('on');
    } else if (undo || got) toast($('toast').textContent || 'Quest complete', undo && ['Undo', undo], got);
  }
}
// html: drawn in place of the words t (which later toasts still add to)
function toast(t, act, html) {
  const e = $('toast');
  if (rec) recapHear(rec, t, toastTxt);
  toastTxt = t;
  if (html) e.innerHTML = html;
  else e.textContent = t;
  if (act) {
    const b = document.createElement('button');
    b.className = 'tundo';
    b.textContent = act[0];
    b.onclick = act[1];
    e.append(b);
  }
  e.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove('on'), act ? undoMs() : 3200);
}
// Undo stays up longer for people moving by keyboard (a11y.js sets HQ_KEYBOARD)
const undoMs = () => (window.HQ_KEYBOARD ? 15000 : 7000);
// Undo: a finished quest can be taken back for a few seconds; its family feed lines wait until then.
let undoP = null;
function flushUndo() {
  if (!undoP) return;
  clearTimeout(undoP.t);
  const q = undoP.q;
  undoP = null;
  $('rcUndo')?.remove(); // the rewards table may still be open: its Undo is over
  q.forEach(e => (typeof e === 'function' ? e() : postFeed(...e)));
}
// how: show what was paid as a table (withRecap)
function withUndo(fn, how) {
  flushUndo();
  const snap = JSON.stringify(state),
    cid = active;
  feedQ = [];
  const undo = () => {
    if (!undoP) return;
    clearTimeout(undoP.t);
    undoP = null;
    if (active !== cid) return;
    state = merge(JSON.parse(snap));
    save();
    render();
    toast('Undone. Nothing was recorded.');
  };
  withRecap(
    () => {
      try {
        fn();
      } finally {
        const q = feedQ;
        feedQ = null;
        undoP = { q, t: setTimeout(flushUndo, undoMs()) };
      }
    },
    how,
    undo,
  );
}

// gear, perks and today's spell
const castToday = () => (state.cast && state.cast.day === gameDay() ? SPELLS[state.cast.id] : null);
function fxSum(k) {
  let t = 0;
  for (const sl in state.equip) {
    const it = ITEMS[state.equip[sl]];
    if (it && it.fx[k]) t += it.fx[k];
  }
  (state.perks || []).forEach(id => {
    const p = PERKS[id];
    if (p && p.fx[k]) t += p.fx[k];
  });
  const sp = castToday();
  if (sp && sp.fx[k]) t += sp.fx[k];
  for (const f of fxSources) {
    let fx;
    try {
      fx = f(state);
    } catch (e) {
      console.error('fxSource failed', e);
    }
    const v = Number(fx?.[k]);
    if (isFinite(v)) t += v;
  }
  return t;
}
const rested = () =>
  settings.rested !== false && ((state.last && now() - state.last >= 3 * 864e5) || fxSum('rested') > 0);
const partyMul = () => 1 + ((Number(settings.partyPct) || 0) + fxSum('party')) / 100;
// the XP and AP lean for a quest type, {xp, ap}: both 1 with the switch off, for a boss, or for a type with no lean
const lean = (type, boss) => leanOf(leanCfg(settings), type, flag('lean'), boss);
// o.type: the quest type (questtypes-rules.js TYPES), so the lean is in every number quoted
const quote = (min, o = {}) =>
  quoteXP(min, {
    ...o,
    lean: lean(o.type, o.boss).xp,
    partyMul: partyMul(),
    rested: rested(),
    bossMin: settings.bossXP ?? 150,
    bossPerMin: settings.bossXPMin ?? 2,
  });
// what a quest tile shows: the XP the hero playing now will get, difficulty included. Only for showing: award()
// applies the difficulty itself, so the XP passed to it comes from quote()
const quoteShow = (min, o = {}) => difAmt(quote(min, o), difNow());
// nocheck: these Stars never wait for a grown-up's check (a lesson's test is its own check)
// day: a daily quest (daily, routine, repeatable chore, lesson, reading): it counts toward a kid's daily pace
// solo: a party quest that pays only this hero (a tick list, which each hero has their own of); src {kind, id, step}:
// the quest it came from. Both are for quests done together (together.js)
// joined: the pay for a quest this hero helped someone else finish, as the game day it was finished ('2026-12-21')
function award({
  xp,
  prof,
  st,
  diff,
  txt,
  party,
  nohit,
  quiet,
  real,
  boss,
  nofeed,
  nocheck,
  day,
  capped,
  solo,
  joined,
  src,
  why: said,
  worth,
  stars: sr,
}) {
  // the quest's worth before this hero's own bonuses, for the heroes who joined in
  const plain = plainXP(xp, { partyMul: party ? partyMul() : 1, rested: rested() }),
    rawStars = Math.max(0, Math.round(+(worth ?? sr) || 0)); // worth: when this hero's own Stars were cut for a double
  const reg = REGION[PLACE[state.map.at]?.r];
  let rb = said ? ` · ${said}` : ''; // why: a quest's own word on what it paid
  if (reg && prof && reg.bonus === prof && xp > 0) {
    xp = Math.round(xp * 1.1);
    rb += ' · region bonus';
  }
  if (xp > 0) {
    const pct = fxSum('all') + (prof ? fxSum(prof) : 0) + (boss ? fxSum('boss') : 0);
    if (pct) {
      xp = Math.round(xp * (1 + pct / 100));
      rb += ` · boosts +${pct}%`;
    }
    const early = fxSum('early');
    if (early && prof && (h => h >= (Number(settings.resetHour) || 0) && h < 9)(new Date(now()).getHours())) {
      xp += early;
      rb += ' · early riser';
    }
  }
  sr = Math.max(0, Math.round(+sr || 0));
  const pace = day && !boss ? paceNow() : null,
    dayXP = xp,
    dayStars = sr; // what the quest was worth, before the pace cut and a grown-up's check
  // the daily Star cap (plan 49): a daily or repeatable (capped) pays Stars up to the day's number, for every
  // hero; a Star over it becomes extra XP and gold. While it is on, the kid pace's own Star count stands aside.
  const capOn = flag('starcap');
  const cut = capOn && capped && !boss ? capAward(sr, capUsed(state.log, dayStart()), capCfg(settings)) : null;
  if (pace) {
    const p = paceAward(xp, capOn ? 0 : sr, pace.used, pace.cfg);
    if (p.slowed) rb += ' · bonus-time XP';
    if (p.starsCut) rb += p.stars ? ' · bonus-time Stars' : ' · part of a Star saved up';
    xp = p.xp;
    if (!capOn) sr = p.stars;
  }
  let capGold = 0;
  if (cut) {
    sr = cut.stars;
    if (cut.over) {
      xp += cut.xp; // after the pace cut, so the bonus is paid in full
      capGold = cut.gold;
      const got = `+${difAmt(cut.xp, difNow())} XP and +${difAmt(cut.gold, difNow())} gold`;
      rb += isKid()
        ? ` · Today’s ${capCfg(settings).cap} Stars are full, so you got ${got}`
        : ` · Star cap reached: ${got} instead`;
    }
  }
  const ctx = {
    xp,
    prof,
    st,
    diff,
    txt,
    party,
    boss,
    stars: sr,
    nohit,
    quiet,
    real: !!real,
    nocheck: !!nocheck,
    day: !!day,
    capped: !!capped,
    solo: !!solo,
    joined: joined || '',
    src,
    plain,
    rawStars,
    notes: [],
  };
  beforeHooks.forEach(f => f(ctx));
  xp = Math.round(+ctx.xp || 0);
  sr = Math.max(0, Math.round(+ctx.stars || 0));
  // difficulty scales the XP (after the kid pace cut, so the cap stays in base XP) and the gold that comes with it
  const baseXp = xp;
  xp = difAmt(xp, difNow());
  const why = rb;
  const gold = (xp > 0 ? Math.floor(xp / GOLD_XP) : 0) + difAmt(capGold, difNow());
  state.gold += gold;
  if (gold) rb += ` · +${gold} gold`;
  const gotNotes = ctx.notes;
  gotNotes.forEach(n => (rb += ` · ${n}`));
  if (sr) {
    state.stars = (state.stars || 0) + sr;
    rb += ` · +${sr} ★`;
  }
  setLevelCurve(flag('levels'));
  const before = lvlFrom(state.xp).l;
  state.xp += xp;
  state.last = now();
  const stats = statShare(st) || PROF[prof]?.st || {};
  for (const k in stats) state.statXP[k] += xp * stats[k];
  if (party) state.statXP.CHA += Math.round(xp * (partyMul() - 1));
  let sk = '';
  if (prof && prof !== 'iron' && diff != null) {
    const [, g] = color(diff, state.skill[prof]);
    const gain = Math.min(g, state.cap[prof] - state.skill[prof]);
    if (gain > 0) {
      state.skill[prof] += gain;
      sk = ` · ${PROF[prof].n} +${gain}`;
    }
  }
  state.log.unshift({
    t: txt,
    xp,
    prof,
    ts: now(),
    party: party || '',
    gold,
    ...(sr ? { stars: sr } : {}),
    ...(day && !boss ? { d: 1, dx: Math.max(0, dayXP), ...(dayStars ? { ds: dayStars } : {}) } : {}),
    ...(cut && dayStars ? { cs: dayStars } : {}), // counted toward the daily Star cap, at the quest's worth
    ...(cut?.over ? { cx: cut.over } : {}), // of those, the Stars that became XP and gold
  });
  state.log = state.log.slice(0, 300);
  state.days[gameDay()] = (state.days[gameDay()] || 0) + 1;
  // with the Quest together button on, a quest that pays its helpers too gets one line that names them all
  const others = party && !solo && flag('together') && flag('questpal') ? heroesIn(party, chars, active) : [];
  if (!nofeed) feed(txt, xp, others); // nofeed: the family feed already has this (the giver's thank-you line)
  Object.assign(ctx, { xp, baseXp, stars: sr, notes: [] });
  afterHooks.forEach(f => f(ctx));
  const after = lvlFrom(state.xp).l;
  let msg = `+${xp} XP${sk}${rb}`;
  if (after > before && !quiet) {
    const rw = state.rewards.filter(r => r.lvl > before && r.lvl <= after).map(r => r.t);
    msg = `Level ${after}!` + (rw.length ? ` Reward earned: ${rw.join(', ')}` : '');
    feed(`reached level ${after}`, 0);
    if (!flag('cheer')) levelUpShow(after); // the celebration shows it (cheer.js)
  }
  ctx.notes.forEach(n => (msg += ' · ' + n));
  if (rec) {
    rec.awards.push({
      txt,
      xp,
      stars: sr,
      held: +ctx.check?.stars || 0,
      quiet: !!quiet,
      why: why.split(' · ').filter(Boolean),
      notes: [...gotNotes, ...ctx.notes],
    });
    rec.said.push(msg);
  }
  if (!quiet) toast(msg);
  if (after > before) emit('levelUp', { from: before, to: after });
  const next = payNext;
  payNext = [];
  next.forEach(f => f());
  save();
  render();
  return msg;
}

// ---------- Iron Path ----------
function ironSeq() {
  const ch = IRONCH[state.iron.ch];
  return Array.from({ length: ch.circ * 7 }, (_, i) => ({ i, p: PLAN[i % 7], circ: Math.floor(i / 7) + 1 }));
}
function ironAvail() {
  const d = new Set(state.iron.done);
  return ironSeq()
    .filter(s => !d.has(s.i))
    .slice(0, 3);
}
function ironObj(p) {
  const ph = IRONCH[state.iron.ch].ph;
  const main = p.walk ? walkParts(p, ph) : p.main;
  return p.k === 'str'
    ? [
        ['Warm-up', WARM],
        ['Main · ' + PHASES[ph].sets + ' sets', main],
        ['Cool-down', COOL],
      ]
    : [[p.k === 'walk' ? 'Walk' : 'Flow', main]];
}

// other modules change these through setters (an imported binding is read-only)
const setSettings = x => (settings = x);
const setLab = x => (lab = x);
const setLabClock = x => (labClock = x);
const setProfile = x => (profile = x);
const setState = x => (state = x);
const setActive = x => (active = x);
const setUnsubs = x => (unsubs = x);
const setAllow = x => (allow = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature(
    'offline',
    'Offline saves: keep playing with no signal; saves wait on the device (docs/plans/19-offline-saves.md)',
  );
  if (configured) {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    // Firestore's own device cache (1.10): the `offline` switch is remembered on the device, since Firestore
    // starts before the settings are read; it takes effect from the next load
    let cache = false;
    try {
      cache = localStorage.getItem('hq-offline-cache') === '1';
    } catch (e) {}
    fs = cache
      ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
      : getFirestore(app);
  }
  if (!configured)
    showGate(
      `<p>This site isn't connected to its database yet.</p><p class="sub">Add the Firebase settings to config.js.</p>`,
    );
  else
    onAuthStateChanged(auth, u => {
      if (!u) {
        loaded = false;
        signInForm();
        return;
      }
      if (!u.emailVerified) {
        verifyScreen(u);
        return;
      }
      start(u);
    });
  addEventListener('pagehide', () => {
    flushUndo();
    flushSave();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushUndo();
      flushSave();
    } else dayCheck();
  });
  addEventListener('focus', dayCheck);
  // back online: send a save that waited (1.10)
  addEventListener('online', () => {
    if (offlineWait && loaded && active && !lab) save();
  });
  setInterval(dayCheck, 60000);
}

export {
  onSave,
  because,
  takeBecause,
  CNAME,
  FEATURES,
  GRANT_DAYS,
  LAB_ACTS,
  ROMAN,
  STARTER_OFFER,
  active,
  allow,
  applyGrants,
  auth,
  award,
  castToday,
  chars,
  feed,
  findQuest,
  flushSave,
  fs,
  fxSum,
  gameDay,
  houseQuests,
  ironAvail,
  ironObj,
  ironSeq,
  paceNow,
  isKid,
  checkFor,
  isOwner,
  lab,
  labClock,
  labFlags,
  later,
  liveQuests,
  loadChar,
  loaded,
  me,
  merge,
  myEmail,
  myQuests,
  now,
  dayStart,
  offers,
  others,
  ownCid,
  partyMul,
  postFeed,
  pendingGrants,
  profile,
  quests,
  quote,
  quoteShow,
  lean,
  render,
  rested,
  save,
  setActive,
  setAllow,
  setHTML,
  setLab,
  setLabClock,
  setLabFlags,
  setProfile,
  setSettings,
  setState,
  setUnsubs,
  settings,
  shift,
  shown,
  starTag,
  stars,
  starsNow,
  capNow,
  starTaken,
  payNow,
  sameAs,
  oncePerDay,
  starredToday,
  stepStars,
  state,
  titleFor,
  toast,
  toastTxt,
  unsubs,
  views,
  weekStart,
  withUndo,
};
