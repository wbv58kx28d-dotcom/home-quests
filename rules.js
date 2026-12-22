// Pure game rules: no DOM, no Firebase, no globals. app.js imports these; tests/ checks them with node --test.
// Anything that needs world data (places, roads) takes it as an argument.

import { emptyEquip, migrateEquip, RARITY } from './gear-rules.js';
export const r1 = n => Math.round(n * 10) / 10;
// 1.7 drawing: is a renderer due? views = the screens it draws into (null: always); cur = the screen showing.
// With the fast switch off, or before a screen is known, everything is drawn.
export const drawDue = (views, cur, fast) => !fast || !cur || !views || views.includes(cur);
// the once-a-day work is due again when the hero, the game day or test mode changes
export const tickKey = (hero, day, lab) => `${hero || ''}|${day}|${lab ? 1 : 0}`;
// AP is kept to the nearest tenth: compare rounded amounts, so 0.1 + 0.2 always covers a cost of 0.3
export const apAtLeast = (have, need) => r1(+have || 0) >= r1(+need || 0);
// Level n needs 100·n XP; returns the level, XP into it and XP it needs
// ---------- levels (docs/plans/00-leveling.md) ----------
// The first curve: level n needs 100·n XP, with no top level. Still what the game uses until the `levels`
// flag is on.
const lvlOpen = xp => {
  let l = 1,
    need = 100,
    acc = 0;
  while (xp >= acc + need) {
    acc += need;
    l++;
    need = 100 * l;
  }
  return { l, into: xp - acc, need };
};
// The one-year curve: XP in all to reach each level, LEVEL_XP[n - 1] for level n. Sized for a year of
// regular play as measured (a kid doing the daily lists, a chore and reading on school days: about 1,350 XP
// a week with battle XP, docs/plans/41-slower-leveling.md), played on Easy (150%, docs/plans/43-difficulty.md),
// so about 2,025 XP a week. The early levels are deliberately slow so the starting area is learned before it
// is out-levelled: level 10 in about two weeks, level 20 in about six.
// Each level costs 390 + k·(n−2)^1.5 more than the last (k sized so level 60 is 105,000), rounded to tens;
// level 45 sits at about 54% of the XP. A yearly update appends levels to this list.
export const LEVEL_XP = [
  0, 390, 790, 1200, 1630, 2080, 2560, 3070, 3600, 4170, 4770, 5410, 6080, 6800, 7560, 8360, 9200, 10090, 11030, 12020,
  13060, 14150, 15290, 16490, 17740, 19050, 20420, 21850, 23340, 24890, 26500, 28180, 29920, 31730, 33600, 35550, 37560,
  39640, 41790, 44020, 46310, 48690, 51130, 53650, 56250, 58930, 61680, 64510, 67430, 70420, 73500, 76660, 79900, 83230,
  86640, 90130, 93720, 97390, 101150, 105000,
];
export const LEVEL_CAP = LEVEL_XP.length;
// The game's content (regions, places, gear, pet stages, looks, titles) is written on a scale of content
// levels, 1 to 30. On the one-year curve CONTENT_AT says which hero level opens each content level, so the
// map lasts the year (docs/plans/10-map-pacing.md): the four starter regions fill the first four months,
// then Ironcrag (written 12) opens at level 34, the Ashen Wastes (18) at 44 and Starfall (25) at 54.
// `c` below is the hero's content level; everything that gates or scales on level reads `c`, and every
// level number shown to a player goes through showLv(). A yearly update appends to this list too.
export const CONTENT_AT = [
  1, 4, 7, 10, 14, 18, 21, 24, 27, 30, 32, 34, 36, 38, 39, 41, 43, 44, 46, 48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 60,
];
const contentOf = l => {
  let c = 1;
  while (c < CONTENT_AT.length && l >= CONTENT_AT[c]) c++;
  return c;
};
// At the top level the bar is full: {l, c, into: 1, need: 1, cap: true}.
export const lvlYear = xp => {
  const v = Math.max(0, +xp || 0);
  let l = 1;
  while (l < LEVEL_CAP && v >= LEVEL_XP[l]) l++;
  if (l >= LEVEL_CAP) return { l: LEVEL_CAP, c: contentOf(LEVEL_CAP), into: 1, need: 1, cap: true };
  return { l, c: contentOf(l), into: v - LEVEL_XP[l - 1], need: LEVEL_XP[l] - LEVEL_XP[l - 1] };
};
// The badge a level wears (art/icons/rank_<n>.png): 1 to 9, then one for each ten levels, 50 and up the last
export const rankOf = l => Math.max(1, Math.min(6, Math.floor((+l || 1) / 10) + 1));
// The level's colour, like gear: 1-9 white, then each ten levels the next rarity colour
// (green, blue, purple, orange), 50-59 red, and level 60 a rainbow (`levelTop`; red stands in where one colour is needed)
export const LEVEL_COLOURS = ['#f2f0f5', ...RARITY.slice(1).map(r => r.c), '#ff4b4b'];
export const levelColour = l => LEVEL_COLOURS[rankOf(l) - 1];
export const levelTop = l => +l >= 60;
// which curve is live: core.js sets it from flag('levels') before every draw
let yearCurve = false;
export const setLevelCurve = on => {
  yearCurve = !!on;
};
export const lvlFrom = xp => {
  if (yearCurve) return lvlYear(xp);
  const L = lvlOpen(xp);
  return { ...L, c: L.l };
};
// a hero level (as saved on a character for the family list) as a content level
export const contentLv = l => (yearCurve ? contentOf(+l || 1) : +l || 1);
// A content level as the hero level a player sees: the level that opens it (showLv) and the last level
// it covers (showLvTop, for a range like "8–17").
const openAt = c => CONTENT_AT[Math.max(1, Math.min(CONTENT_AT.length, Math.round(+c) || 1)) - 1];
export const showLv = c => (yearCurve ? openAt(c) : c);
export const showLvTop = c =>
  yearCurve ? (c >= CONTENT_AT.length ? LEVEL_CAP : CONTENT_AT[Math.max(1, Math.round(+c) || 1)] - 1) : c;
// XP in all to reach a hero level on the live curve (the Test lab's "jump to level")
export const xpForLevel = l =>
  yearCurve ? LEVEL_XP[Math.max(1, Math.min(LEVEL_CAP, Math.round(+l) || 1)) - 1] : 50 * l * (l - 1);
// what the XP line says under a level: "120 XP to level 5", or the top-level line
export const lvlLine = L =>
  L.cap ? 'Top level for now' : `${(L.need - L.into).toLocaleString()} XP to level ${L.l + 1}`;
export const titleFor = (l, titles) => (titles.filter(t => (Number(l) || 1) >= t[0]).pop() || titles[0])[1];
// skill-up colour of a step for a skill level, and how many skill points it gives
export function color(diff, skill) {
  if (diff >= skill) return ['or', 3];
  if (diff >= skill - 10) return ['ye', 2];
  if (diff >= skill - 20) return ['gr', 1];
  return ['gy', 0];
}
// XP for a quest step: 2 per minute (+10 with every objective ticked); a boss pays max(bossMin, minutes × bossPerMin)
// (balance pass 2.4: 150 and 2, settings bossXP and bossXPMin); party and rested multiply
export const bossXP = (min, bossMin = 150, bossPerMin = 2) =>
  Math.round(Math.max(+bossMin || 0, (+min || 0) * (+bossPerMin || 0)));
export function quoteXP(min, { boss, allObj, party, partyMul = 1, rested, bossMin, bossPerMin, lean = 1 } = {}) {
  let xp = boss ? bossXP(min, bossMin, bossPerMin) : Math.round((min * 2 + (allObj ? 10 : 0)) * lean);
  if (party) xp = Math.round(xp * partyMul);
  if (rested) xp *= 2;
  return xp;
}
// Turn back on a journey: the AP spent on the road comes back, less 1
export const turnRefund = prog => r1(Math.max(0, (+prog || 0) - 1));
// Stars: the effort-only currency. Real-life quests pay a flat number a parent sets in Admin
// (meta/settings.stars, keyed by quest id or a built-in key); game play (battles, mini-games, map) never pays Stars.
export const STAR_DEFAULTS = {
  'd-dish': 1,
  'd-walk': 1,
  'd-road': 1,
  'd-plants': 0, // the plant shelf's own tick: game only, never a Star (plan 39)
  'd-plants-real': 1, // "Water the real plants, then yours", for a hero a grown-up ticked in Admin
  iron: 2,
  'iron-boss': 5,
  book: 1,
  'book-done': 5,
  recipe: 2,
  'recipe-help': 1,
  'd-morning': 1,
  'd-evening': 1,
  // the good-day lists (plan 36): one Star when every box is ticked
  'd-body': 1,
  'd-mind': 1,
  'd-self': 1,
  'd-family': 1,
  'd-home': 1,
  song: 1,
  'song-done': 3,
  thanks: 1,
  trial: 3,
  path: 2, // a Paths session (plan 28), like an Iron Path workout
  'path-boss': 5,
  lesson: 1, // a passed lesson test, once a day per subject (plan 26)
  // the kid starter list (data.js KID_STARTER): Josh's numbers. A chain's boss step has its own key, <id>-boss.
  'k-dinner': 2,
  'k-book-boss': 10,
  'k-bake-boss': 5,
  'k-lego-boss': 3,
};
export const STAR_MAX = 50;
const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
export function starsFor(key, table) {
  const v = own(table, key) ? Number(table[key]) : own(STAR_DEFAULTS, key) ? STAR_DEFAULTS[key] : 1;
  return Math.max(0, Math.min(STAR_MAX, Math.round(v) || 0));
}
// Stars by size (docs/plans/47-stars-by-size.md, switch `starsize`). Until a grown-up sets a number, a quest
// pays by how long it takes, about a Star per 15 minutes (1 to 4), and a tick list by how much is in it. A number
// a grown-up set, and the built-in table above for everything that is not a tick list, still win.
export const SHORT_MIN = 10; // a repeatable this short pays its Stars once a day (XP every time)
export const sizeStars = min => Math.max(1, Math.min(4, Math.round((+min || 0) / 15)));
export const tickStars = n => (n >= 4 ? 2 : n > 0 ? 1 : 0);
// size: {ticks} for a tick list, {min} for a quest (a chain: its usual step), or nothing for anything else
export function starsSized(key, table, size) {
  if (own(table, key) || !size) return starsFor(key, table);
  if (size.ticks !== undefined) return tickStars(size.ticks);
  if (own(STAR_DEFAULTS, key) || !(size.min > 0)) return starsFor(key, table);
  return sizeStars(size.min);
}
// the minutes a quest is sized by: its one step, or for a chain the usual (median) step that is not the boss
export function questMin(q) {
  const steps = (q?.steps || []).filter(s => s && !s.gone);
  if (!steps.length) return 0;
  if (q.type !== 'chain') return +steps[0].min || 0;
  const m = (steps.some(s => !s.boss) ? steps.filter(s => !s.boss) : steps).map(s => +s.min || 0).sort((a, b) => a - b);
  return m[Math.floor((m.length - 1) / 2)];
}
// does this repeatable pay its Stars once a day only
export const starOnce = q => q?.type === 'repeat' && questMin(q) > 0 && questMin(q) <= SHORT_MIN;
// The key a chain step pays by: a boss step pays its own number when one is set (in Admin or the defaults
// above) under <id>-boss, otherwise what the quest's other steps pay.
export const stepStarKey = (id, boss, table) =>
  boss && (own(table, id + '-boss') || own(STAR_DEFAULTS, id + '-boss')) ? id + '-boss' : id;
// a quest document from Firestore must have a known profession and well-formed steps
const num = v => typeof v === 'number' && isFinite(v);
export function questOk(q, profs) {
  return !!(
    q &&
    profs[q.prof] &&
    typeof q.n === 'string' &&
    Array.isArray(q.steps) &&
    q.steps.length &&
    q.steps.every(s => s && typeof s.n === 'string' && num(s.min) && num(s.diff))
  );
}

// ---------- stats (docs/plans/03-gear-stats.md) ----------
// A stat is what real life earned (1 + stat XP / 150) plus what gear adds, and the gear part counts only up
// to half the real-life part (at least 1): gear rewards effort and can't stand in for it.
export const STAT_XP = 150; // stat XP per real-life stat point
export const statFromXP = xp => 1 + Math.floor((+xp || 0) / STAT_XP);
export function statParts(real, gear) {
  const r = Math.max(1, Math.floor(+real || 1)),
    g = Math.max(0, Math.floor(+gear || 0));
  const used = Math.min(g, Math.max(1, Math.floor(r / 2)));
  return { real: r, gear: g, used, unused: g - used, total: r + used };
}

// ---------- editing a quest (docs/plans/02-edit-quest-stars.md) ----------
// A hero's progress is the list of step POSITIONS done (state.prog[id]), so an edit never moves or deletes a
// stored step: a removed step is marked x in place, a new one is appended, and the order on screen is `o`.
export const STEP_LIVE_MAX = 12; // steps a quest shows
export const STEP_STORE_MAX = 40; // steps a quest document holds, removed ones included
const stepOrd = (s, i) => (num(s.o) ? s.o : i);
// The steps that still count, in screen order: [{s, i}] with i the stored position.
export function liveSteps(q) {
  return ((q && q.steps) || [])
    .map((s, i) => ({ s, i }))
    .filter(x => x.s && !x.s.x)
    .sort((a, b) => stepOrd(a.s, a.i) - stepOrd(b.s, b.i) || a.i - b.i);
}
// the first live step (what a one-off, repeat or daily quest pays)
export const firstStep = q => (liveSteps(q)[0] || {}).s || null;
// live steps this hero hasn't done
export function stepsLeft(q, prog) {
  const d = new Set(prog || []);
  return liveSteps(q).filter(x => !d.has(x.i));
}
// Finished: every live step done, or finished before an edit added steps (fin: state.fin).
export const chainDone = (q, prog, fin) => !!q && ((fin || []).includes(q.id) || !stepsLeft(q, prog).length);
const cleanStep = (r, o) => ({
  n: String(r.n || '')
    .trim()
    .slice(0, 120),
  min: Math.max(5, Math.min(240, Math.round(+r.min) || 20)),
  diff: Math.max(1, Math.min(100, Math.round(+r.diff) || 5)),
  boss: !!r.boss,
  o,
});
// The stored steps after an edit. rows: the form's steps in screen order, [{i, n, min, diff, boss}], where i is
// the stored position of a step that was already there (missing for a new one). Returns {steps} or {error}.
export function applyEdit(stored, rows) {
  const old = Array.isArray(stored) ? stored : [];
  const keep = (rows || []).filter(r => r && String(r.n || '').trim());
  if (!keep.length) return { error: 'A quest needs at least one step.' };
  if (keep.length > STEP_LIVE_MAX) return { error: `A quest can have ${STEP_LIVE_MAX} steps at most.` };
  const out = old.map(s => ({ ...s, x: true }));
  const used = new Set();
  let o = 0;
  for (const r of keep) {
    const at = Number.isInteger(r.i) && r.i >= 0 && r.i < old.length && !used.has(r.i) ? r.i : -1;
    if (at >= 0) {
      used.add(at);
      out[at] = cleanStep(r, o++);
    } else out.push(cleanStep(r, o++));
  }
  if (out.length > STEP_STORE_MAX)
    return { error: 'This quest has been changed too many times. Make a new quest for more steps.' };
  return { steps: out };
}

// ---------- saved state ----------
// STATE_V: the save format this code writes. Raise it by one in the PR that adds a state key, so a tab
// still running older code sees a newer save (tooNew) and stops saving instead of writing it back
// without the new key.
// 2: gear model (G3a): equip has nine slots and 'armor' became 'chest'.
// 3: state.pets (pets P1).
// 4: state.craft (crafting G2): known = earned crafting recipes.
// 5: state.fin (quest editing): chains and one-offs a hero has finished.
// 6: state.cooked (recipe book): how many times this hero has cooked each recipe.
// 7: state.helped (kitchen helper): the helper notes this hero has been paid for.
// 8: state.bestiary (bestiary): wins per monster.
// 9: state.cls (class battles): XP per class; state.hunt: the day's bounty.
// 10: state.songs and state.songDay (songbook), state.thanked (thank-you tokens): plan 24.
// 11: state.read (reading by the minute): bank = reading minutes kept toward the next Star. Plan 25.
// 12: state.lessons (lessons): where a hero is on each subject's ladder. Plan 26.
// 13: state.paths (paths): { [class or profession]: { ch, done } }, the chapter and its sessions done. Plan 28.
// 14: state.favs (chore library): the hero's favourite quests and library chores. Plan 29.
// 15: state.book (storybook): the sealed weekly chapters, the last one she opened, the book's first week. Plan B1.
// 16: state.fest (seasons): { [festival id + year]: { done: [quest ids], kept } }. Plan 31.
// 17: state.home (the home): steps bought, furniture owned and where it stands. Plan 23.
// 18: state.good (good-day dailies): { last, run }, the Good Day streak. Plan 36.
// 19: state.wpick (starting weapon): the class picked with the free first weapon, '' until then. Plan 37.
// 20: state.made (make your hero): when the hero was made on the Make your hero card, 0 until then. Plan 38.
// 21: state.tower (Cloudclimb Tower): { best, day, paid }, the highest floor cleared and the day's paid wins. Plan 40.
// 22: state.life (real-life stats): a lifetime tally of steps by month, real-life quests, Stars and days. Plan 44.
// 23: state.led (the reward record): where Stars, gold, XP and materials came from. Plan 54.
// 24: state.asked and state.bought: requests settled and rewards bought, kept for good. Plan 57.
// 25: state.cards (card table gold): { day, n, done }, paid family games today and the tables settled. Plan 51.
//     In no reset group, like thanked: a finished table must not pay a second time.
// 26: state.raid (family raids): { wk, n, day, dn, in, got }, this hero's part in the week's boss. Plan 52.
//     In no reset group either: a beaten boss must not pay a second time.
// 27: state.pot (the family pot): { id, n, day, dn, owe, hail }, this hero's gifts and raid Stars. Plan 52.
//     In no reset group: Stars already given are not given again.
// 28: state.chmon (chore monsters): { m, n, day, ids, won, wins }, this hero's monster and the hits on it. Plan 67.
//     In no reset group: a beaten monster must not pay a second time.
export const STATE_V = 28;
export const tooNew = s => !!s && (+s.v || 1) > STATE_V;
// a feature adds its own keys to a fresh save from its module: stateDefaults({ craft: { known: [] } })
const extraState = {};
export const stateDefaults = o => Object.assign(extraState, o);
export const fresh = () => ({ ...freshBase(), ...JSON.parse(JSON.stringify(extraState)) });
const freshBase = () => ({
  v: STATE_V,
  xp: 0,
  statXP: { STR: 0, END: 0, FLX: 0, INT: 0, CRE: 0, CHA: 0 },
  skill: { bard: 1, tink: 1, cook: 1, hearth: 1, lore: 1, fellow: 1 },
  cap: { bard: 25, tink: 25, cook: 25, hearth: 25, lore: 25, fellow: 25 },
  iron: { tier: 1, ch: 0, done: [] },
  prog: {},
  reps: {},
  daily: { day: '', done: [] },
  days: {},
  walkGoal: 1.5,
  books: [],
  rewards: [],
  log: [],
  last: 0,
  cacheWk: '',
  accepted: [],
  // route: the places still ahead after `to` on a planned route (2.8). Like keep and gprog, a key inside map
  // needs no STATE_V bump: mergeState copies every saved map key, so older code keeps it.
  map: {
    at: 'hearth',
    to: '',
    prog: 0,
    ap: 0,
    apv: 1,
    apd: { day: '' },
    visited: ['hearth'],
    steps: {},
    route: [],
    act: { day: '' },
  },
  gold: 0,
  inv: [],
  equip: emptyEquip(),
  spells: [],
  cast: { day: '', id: '' },
  perks: [],
  looks: [],
  enc: [],
  encDay: '',
  encTarget: '',
  mats: {},
  prefs: { math: 'medium' },
  wins: 0,
  qm: [],
  grantsDone: [],
  stars: 0,
  asksDone: [], // the settled requests before v24; now `asked` (asks-rules.js)
  asked: { done: {}, floor: 0, open: [], cut: 0 },
  bought: { from: 0, list: {} },
  goal: '',
  fin: [], // chains and one-offs finished, so a step added later doesn't reopen them (v5)
});
// Reset for re-running the first weeks (Admin > edit hero > Reset). Each group the admin ticks goes back to a
// fresh save; every key in no group (or in an unticked one) is kept as it is: name and look live on the
// character doc, and anything newer than this list (a future home, say) stays until it is added here.
// The `stars` group also deletes the hero's reward asks (admin.js), and starts the record of buys over from `at`.
export const RESET_GROUPS = [
  ['level', 'Level, XP and stats', true, ['made', 'xp', 'statXP', 'skill', 'cap', 'log', 'days', 'last', 'cacheWk']],
  [
    'quests',
    'Quests (dailies, chains, Iron Path, paths, lessons, reading, recipes, songs)',
    true,
    [
      'prog',
      'reps',
      'daily',
      'accepted',
      'fin',
      'iron',
      'paths',
      'lessons',
      'read',
      'books',
      'cooked',
      'songs',
      'songDay',
      'qm',
      'fest',
      'good',
    ],
  ],
  [
    'gear',
    'Gear, gold, materials, crafting, spells and perks',
    true,
    ['inv', 'equip', 'gold', 'mats', 'craft', 'spells', 'cast', 'perks', 'wpick'],
  ],
  [
    'map',
    'Map travel, monsters, battles and classes',
    true,
    ['map', 'enc', 'encDay', 'encTarget', 'cls', 'hunt', 'bestiary', 'wins'],
  ],
  ['stars', 'Stars, wish list, goal and Treasure requests', true, ['stars', 'rewards', 'goal', 'led', 'bought']],
  ['pets', 'Pets', true, ['pets']],
  ['looks', 'Unlocked hero looks', false, ['looks']],
  ['book', 'Storybook chapters', false, ['book']],
  ['home', 'My home: the cottage, its rooms and furniture', true, ['home']],
  // real life really happened, so a reset keeps it unless the admin ticks it
  ['life', 'Real-life stats (steps, real-life quests and Stars counted so far)', false, ['life']],
];
export const RESET_DEFAULT = RESET_GROUPS.filter(g => g[2]).map(g => g[0]);
// old = the hero's save, groups = the ids of the ticked groups
export function resetState(old, groups = RESET_DEFAULT, at = 0) {
  const f = fresh(),
    out = JSON.parse(JSON.stringify(old && typeof old === 'object' ? old : {}));
  for (const k in f) if (out[k] === undefined) out[k] = f[k];
  // a key whose feature module isn't loaded here is dropped; mergeState gives it its default on the next load
  for (const [id, , , keys] of RESET_GROUPS)
    if (groups.includes(id))
      for (const k of keys)
        if (k in f) out[k] = f[k];
        else delete out[k];
  if (at && groups.includes('stars')) out.bought = { from: at, list: {} };
  out.v = Math.max(f.v, +out.v || 0);
  return out;
}
// Bring any saved state (older versions included) up to the current shape.
// world: {PLACE, PLACES, roadLen, GOLD_XP}
export function mergeState(s, { PLACE, PLACES, roadLen, GOLD_XP }) {
  const f = fresh();
  for (const k in f)
    if (s && s[k] !== undefined)
      f[k] = typeof f[k] === 'object' && !Array.isArray(f[k]) && f[k] ? { ...f[k], ...s[k] } : s[k];
  if (!s || s.gold === undefined) f.gold = Math.floor(f.xp / GOLD_XP); // gold arrived later: pay out what earlier quests earned
  const m = f.map;
  if (s && s.map && !s.map.apv) {
    m.ap = Math.min(20, Math.round((+m.bank || 0) / 100) / 10);
    m.prog = m.to ? Math.round((+m.prog || 0) / 100) / 10 : 0;
    delete m.bank;
    m.apv = 1;
  } // banked steps and road progress became Action Points (1,000 steps = 1 AP)
  // the Map editor can move or remove places and roads: put anyone left somewhere gone back on the map
  if (!PLACE[m.at]) {
    m.at = PLACE.hearth ? 'hearth' : PLACES[0].id;
    m.to = '';
    m.prog = 0;
  }
  if (m.to && (!PLACE[m.to] || !roadLen(m.at, m.to))) {
    m.ap = r1((+m.ap || 0) + (+m.prog || 0));
    m.to = '';
    m.prog = 0;
  }
  // a planned route keeps only places that still exist
  m.route = (Array.isArray(m.route) ? m.route : []).filter(id => PLACE[id]);
  f.enc = (f.enc || []).filter(e => PLACE[e.at]);
  f.equip = migrateEquip(f.equip); // nine gear slots; the old 'armor' slot is 'chest' (gear-rules.js)
  // keys this code doesn't know (a newer feature's) are kept, so loading and saving never drops them
  if (s) for (const k in s) if (!(k in f)) f[k] = s[k];
  f.v = Math.max(+(s && s.v) || 1, STATE_V);
  return f;
}

// ---------- Treasure Shop (kid reward loop) ----------
// Rewards a parent offers for Stars. limit: '' (any time) | 'day' | 'week' (per child, counted by game day/week).
// Reward pictures (art/reward/<name>.png, docs/ART-REQUESTS-REALLIFE.md section 1). A reward's `pic` is one of
// these or nothing; its emoji `icon` is what shows when it has none.
export const REWARD_PICS = [
  'screen',
  'movie',
  'icecream',
  'sweets',
  'pizza',
  'toy',
  'blocks',
  'plush',
  'book',
  'craft',
  'stickers',
  'park',
  'bike',
  'swim',
  'zoo',
  'sleepover',
  'uplate',
  'playdate',
  'gamenight',
  'bake',
  'music',
  'choice',
  'coins',
  'mystery',
];
export const rewardPicOk = pic => REWARD_PICS.includes(pic);
// The star jar beside a savings goal (art/reward/jar_<n>.png): empty, a third, two thirds, full
export const jarFor = pct => (pct >= 100 ? 3 : pct >= 50 ? 2 : pct >= 17 ? 1 : 0);
// The premade shelf (2026-12-20, Josh): each price is worked back from how often the treat should happen in real
// life. every = the days between uses we aim for; price = the Stars a regular kid earns in half that gap
// (~6.5 a day), rounded to a friendly number (docs/plans/42-treasure-pricing.md). key marks a starter so Admin
// can reprice it later.
export const SHOP_STARTER = [
  { key: 'story', icon: '📖', name: 'An extra bedtime story', pic: 'book', cost: 5, every: 1, limit: 'day' },
  { key: 'screen', icon: '📺', name: '30 minutes of screen time', pic: 'screen', cost: 10, every: 2, limit: 'day' },
  { key: 'dinner', icon: '🍽️', name: "Pick what's for dinner", pic: 'pizza', cost: 35, every: 7, limit: 'week' },
  { key: 'movie', icon: '🎬', name: 'Pick the family movie', pic: 'movie', cost: 35, every: 7, limit: 'week' },
  { key: 'uplate', icon: '🌙', name: 'Stay up 30 minutes late', pic: 'uplate', cost: 35, every: 7, limit: 'week' },
  { key: 'bake', icon: '🧁', name: 'Bake something together', pic: 'bake', cost: 50, every: 10, limit: '' },
  { key: 'icecream', icon: '🍦', name: 'Ice cream trip', pic: 'icecream', cost: 70, every: 14, limit: '' },
  { key: 'playdate', icon: '🧒', name: 'A playdate', pic: 'playdate', cost: 70, every: 14, limit: '' },
  { key: 'toy', icon: '🧸', name: 'A small toy', pic: 'toy', cost: 150, every: 30, limit: '' },
  { key: 'outing', icon: '🏞️', name: 'A special outing with a grown-up', pic: 'park', cost: 150, every: 30, limit: '' },
  { key: 'sleepover', icon: '🏕️', name: 'A sleepover', pic: 'sleepover', cost: 450, every: 90, limit: '' },
];
// Repeat bump (Josh, 2026-12-20): each buy of a reward with `every` adds REPEAT_BUMP percent to its price, and
// each full `every` gap without buying takes one step off. Bought on schedule it stays at its base price.
export const REPEAT_BUMP = 25;
const DAY_MS = 864e5;
// how many steps up the price is now. asks = every request we know of; at = now in ms
export function repeatHeat(item, asks, cid, at) {
  const every = Math.max(0, +(item && item.every) || 0);
  if (!every || !item.id) return 0;
  const buys = (asks || [])
    .filter(a => a && a.cid === cid && a.ref === item.id && (a.kind || 'buy') === 'buy' && a.status !== 'declined')
    .map(a => +a.at || 0)
    .sort((x, y) => x - y);
  let heat = 0,
    last = null;
  // whole days between, rounded, so a treat bought a little earlier in the day than last time still counts
  const cool = t => (last == null ? 0 : Math.max(0, heat - Math.floor(Math.round((t - last) / DAY_MS) / every)));
  for (const t of buys) {
    heat = cool(t) + 1;
    last = t;
  }
  return cool(+at || 0);
}
// the price right now: {cost, base, heat}
export function priceNow(item, asks, cid, at) {
  const base = Math.max(0, Math.round(+(item && item.cost) || 0));
  const heat = repeatHeat(item, asks, cid, at);
  return { base, heat, cost: heat ? Math.round(base * (1 + REPEAT_BUMP / 100) ** heat) : base };
}
// Admin "Update starter treasures": the shelf's old starters (matched by key, else by name) get the new price,
// gap and limit; starters missing from the shelf come back as new items. Anything else is left alone.
// items = the shop's docs ({id, ...}) for one shelf; starters = that shelf's list (GROWN_STARTER for a grown-up's).
// Returns {updates: [{id, patch}], adds: [starter]}.
export function starterUpdate(items, starters = SHOP_STARTER) {
  const list = (items || []).filter(Boolean);
  const used = new Set();
  const updates = [],
    adds = [];
  for (const s of starters) {
    const hit =
      list.find(i => !used.has(i.id) && i.key === s.key) ||
      list.find(i => !used.has(i.id) && !i.key && String(i.name || '').trim() === s.name);
    if (!hit) {
      adds.push(s);
      continue;
    }
    used.add(hit.id);
    const patch = {};
    for (const f of ['key', 'cost', 'every', 'limit']) if (hit[f] !== s[f]) patch[f] = s[f];
    if (Object.keys(patch).length) updates.push({ id: hit.id, patch });
  }
  return { updates, adds };
}
// Grown-up rewards (wave 3, docs/plans/08a-grown-up-rewards.md): a starter shelf for each grown-up hero, to edit.
// Priced the same way as SHOP_STARTER, on a grown-up's ~9 Stars a day (2026-12-20, Josh: "the same for the
// parents"): price = the Stars earned in half the gap, rounded to 5.
export const GROWN_STARTER = [
  { key: 'g-coffee', icon: '☕', name: 'A coffee or treat out', cost: 15, every: 3, limit: '' },
  { key: 'g-quiet', icon: '🤫', name: 'An hour of quiet time', cost: 15, every: 3, limit: '' },
  { key: 'g-massage', icon: '💆', name: 'A massage', cost: 15, every: 3, limit: '' },
  { key: 'g-sleepin', icon: '😴', name: 'Sleep in', cost: 35, every: 7, limit: 'week' },
  { key: 'g-nocook', icon: '🍕', name: 'A night off cooking', pic: 'pizza', cost: 35, every: 7, limit: 'week' },
  {
    key: 'g-tv',
    icon: '📺',
    name: 'An episode of my show, guilt-free',
    pic: 'screen',
    cost: 10,
    every: 2,
    limit: 'day',
  },
  { key: 'g-bfast', icon: '🥞', name: 'Breakfast in bed', cost: 35, every: 7, limit: 'week' },
  { key: 'g-hobby', icon: '🎨', name: 'An afternoon for my hobby', pic: 'craft', cost: 70, every: 14, limit: '' },
  { key: 'g-book', icon: '📚', name: 'A new book or game for me', pic: 'book', cost: 70, every: 14, limit: '' },
  { key: 'g-money', icon: '💵', name: 'Extra spending money', pic: 'coins', cost: 150, every: 30, limit: '' },
  { key: 'g-night', icon: '🌃', name: 'A date night or night out', cost: 150, every: 30, limit: '' },
  { key: 'g-day', icon: '🏖️', name: 'A whole day off, just for me', cost: 450, every: 90, limit: '' },
];
// Which grown-up heroes still need their starter shelf? chars = {cid: {kid}}; seeded = {cid: true}.
export const grownToSeed = (chars, seeded) =>
  Object.keys(chars || {}).filter(cid => chars[cid] && !chars[cid].kid && !seeded?.[cid]);
// A grown-up claims their own reward (Josh, 2026-12-17): the request is filed with self: true and counts as
// given from the start. Nobody has to answer it and the Stars never come back.
export const askStatus = a => (a?.self ? 'given' : a?.status || '');
// ---------- the library card (wave 3, docs/plans/08d-library-card.md) ----------
// How hard a book is for this reader. A grown-up (or she) can say so per book: 'right' sits just above her Lore
// skill and 'stretch' well above, so a picture book that is real effort for her still teaches. With no level
// set it is the old rule, pages divided by 5.
export const BOOK_LEVELS = { '': 'Easy read', right: 'Just right', stretch: 'A stretch' };
export function bookDiff(book, skill) {
  const clamp = n => Math.min(100, Math.max(1, Math.round(n)));
  const sk = +skill || 1;
  if (book?.lvl === 'right') return clamp(sk + 3);
  if (book?.lvl === 'stretch') return clamp(sk + 12);
  return clamp((+book?.pages || 0) / 5);
}
// The card: finished books (oldest first), pages read in all, and a stamp row that always shows the next stamps
// to earn (rows of five).
export function libraryCard(books) {
  const all = Array.isArray(books) ? books.filter(b => b && b.t) : [];
  const done = all.filter(b => b.done).sort((a, b) => (+a.fin || 0) - (+b.fin || 0));
  const pages = all.reduce(
    (s, b) => s + Math.max(0, Math.min(+b.pages || 0, b.done ? +b.pages || 0 : +b.read || 0)),
    0,
  );
  const slots = Math.max(5, Math.ceil((done.length + 1) / 5) * 5);
  return { done, reading: all.filter(b => !b.done), pages, slots };
}
// a steady colour and height for a book's spine on the shelf, from its title
export function bookSpine(title, pages) {
  let h = 0;
  for (const ch of String(title || '')) h = (h * 31 + ch.codePointAt(0)) % 360;
  return { hue: h, h: Math.round(34 + Math.min(1, (+pages || 0) / 300) * 22) };
}
// her review when a book is finished: 1 to 5 stars and one line
export function bookReview(book, rate, note) {
  const r = Math.round(+rate);
  if (!book || !book.done || !(r >= 1 && r <= 5)) return false;
  book.rate = r;
  book.note = String(note || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
  return true;
}
// ---------- wish list (wave 3, docs/plans/08b-wish-list.md) ----------
// She asks for a reward that isn't in the shop (asks kind 'wish', no Stars); a grown-up prices it onto her shelf
// or says not this one. Pictures to pick from, and how many wishes can wait at once.
export const WISH_ICONS = ['🎁', '🧸', '📚', '🎨', '⚽', '🎮', '🍦', '🎬', '🏞️', '🛼', '🐠', '🎪'];
// the pictures she picks from when she wishes: twelve of the reward pictures
export const WISH_PICS = [
  'toy',
  'plush',
  'book',
  'craft',
  'blocks',
  'bike',
  'swim',
  'icecream',
  'movie',
  'park',
  'zoo',
  'mystery',
];
export const WISH_MAX = 3;
// Tidy what she typed and say if she may wish now. Returns {ok, name, icon} or {ok: false, why}. `icon` is what
// she picked: one of WISH_PICS (then the answer carries `pic` too, and the gift emoji) or an emoji from WISH_ICONS.
export function wishCheck(text, icon, asks, cid) {
  const name = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  if (name.length < 2) return { ok: false, why: 'Say what you wish for first' };
  const open = (asks || []).filter(a => a && a.cid === cid && a.kind === 'wish' && a.status === 'asked');
  if (open.length >= WISH_MAX)
    return { ok: false, why: `You have ${WISH_MAX} wishes waiting. A grown-up will look soon.` };
  if (open.some(a => String(a.name || '').toLowerCase() === name.toLowerCase()))
    return { ok: false, why: 'You already wished for that' };
  if (WISH_PICS.includes(icon)) return { ok: true, name, icon: WISH_ICONS[0], pic: icon };
  return { ok: true, name, icon: WISH_ICONS.includes(icon) ? icon : WISH_ICONS[0] };
}
// The shop item a grown-up makes from a wish, or null when the price isn't a whole number of Stars from 1 to 999.
export function wishItem(ask, cost, at) {
  const c = Math.round(+cost);
  if (!ask || ask.kind !== 'wish' || !(c >= 1 && c <= 999)) return null;
  return {
    icon: ask.icon || '🎁',
    name: String(ask.name || '').slice(0, 80),
    cost: c,
    limit: '',
    for: ask.cid,
    active: true,
    at,
    wish: ask.id,
    ...(rewardPicOk(ask.pic) ? { pic: ask.pic } : {}),
  };
}
// ---------- goals she proposes (wave 3, docs/plans/08c-kid-goals.md) ----------
// "My goal": what it is, which kind (a profession) and big or small. Filed as asks kind 'goal' (no Stars); a
// grown-up turns it into a quest in the Quest Creator, or says not now.
export const GOAL_MAX = 2;
export const GOAL_SIZES = { small: 'Small: one go', big: 'Big: lots of steps' };
// The pictures of the "My goal" form (art/kid/g-<id>.png): [id, the words it sends, its kind]. She taps one in
// place of typing; 'mygoal' is "something else", where she says it herself.
export const GOAL_PICS = [
  ['bike', 'Ride my bike', 'fellow'],
  ['swim', 'Learn to swim', 'fellow'],
  ['read', 'Read a big book', 'lore'],
  ['write', 'Write my own story', 'lore'],
  ['shoes', 'Tie my shoes', 'hearth'],
  ['music', 'Play a song', 'bard'],
  ['draw', 'Paint a picture', 'bard'],
  ['ball', 'Get better at a sport', 'fellow'],
  ['build', 'Build something', 'tink'],
  ['plant', 'Grow a plant', 'hearth'],
  ['kind', 'Do something kind', 'fellow'],
  ['brave', 'Try something scary', 'fellow'],
];
export const goalPicOk = pic => GOAL_PICS.some(g => g[0] === pic);
// ---------- Treasure for grown-ups (switch growntreasure, docs/plans/34-grown-treasure.md) ----------
// A grown-up's "My goal" pictures: the same art and ids as hers, with grown-up words. No shoes or bike.
export const GROWN_GOAL_PICS = [
  ['read', 'Read a book a month', 'lore'],
  ['ball', 'Get fit', 'fellow'],
  ['swim', 'Swim laps', 'fellow'],
  ['music', 'Learn an instrument', 'bard'],
  ['draw', 'Make something creative', 'bard'],
  ['write', 'Write every day', 'lore'],
  ['plant', 'Grow a garden', 'hearth'],
  ['build', 'Fix up the house', 'tink'],
  ['kind', 'Help someone out', 'fellow'],
  ['brave', 'Try something new', 'fellow'],
];
// A grown-up's "Treat myself" pictures, from the reward pictures that suit a grown-up.
export const GROWN_WISH_PICS = [
  'movie',
  'pizza',
  'gamenight',
  'bake',
  'music',
  'book',
  'coins',
  'park',
  'swim',
  'icecream',
  'choice',
  'mystery',
];
// The shelf item a grown-up adds for themselves: {ok, item} or {ok: false, why}. No request, no waiting.
export function grownWishItem(text, pic, cost, cid, at) {
  const name = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  if (name.length < 2) return { ok: false, why: 'Name the treat first' };
  const c = Math.round(+cost);
  if (!(c >= 1 && c <= 999)) return { ok: false, why: 'Set a price from 1 to 999 Stars' };
  return {
    ok: true,
    item: {
      icon: '🎁',
      name,
      cost: c,
      limit: '',
      for: cid,
      active: true,
      at,
      ...(GROWN_WISH_PICS.includes(pic) && rewardPicOk(pic) ? { pic } : {}),
    },
  };
}
// the file name of a goal's picture: its own, or the flag on the hill
export const goalPicFile = pic => (goalPicOk(pic) ? `g-${pic}` : 'mygoal');
export function goalCheck(text, prof, size, asks, cid, profs, pic) {
  const name = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  if (name.length < 3) return { ok: false, why: 'Say what your goal is first' };
  if (!profs?.[prof] || prof === 'iron') return { ok: false, why: 'Pick what kind of goal it is' };
  const open = (asks || []).filter(a => a && a.cid === cid && a.kind === 'goal' && a.status === 'asked');
  if (open.length >= GOAL_MAX)
    return { ok: false, why: `You have ${GOAL_MAX} goals waiting. A grown-up will look soon.` };
  if (open.some(a => String(a.name || '').toLowerCase() === name.toLowerCase()))
    return { ok: false, why: 'You already sent that goal' };
  return { ok: true, name, prof, size: size === 'big' ? 'big' : 'small', ...(goalPicOk(pic) ? { pic } : {}) };
}
// What the Quest Creator starts from for a proposed goal: a chain for a big one, a one-off for a small one,
// offered to the family so it can be put on her board (she is its first taker).
export const goalDraft = ask => ({
  n: String(ask?.name || '').slice(0, 120),
  prof: ask?.prof && ask.prof !== 'iron' ? ask.prof : 'hearth',
  type: ask?.size === 'big' ? 'chain' : 'once',
  // a grown-up's own goal (switch growntreasure) is a quest for them; hers is offered to the family
  scope: ask?.self ? 'me' : 'offer',
});
// Her side, when a grown-up has made the quest: it goes on her board. Returns true when the save changed.
export function goalAccept(state, ask) {
  if (!ask || ask.kind !== 'goal' || ask.status !== 'given' || !ask.questId) return false;
  if (state.accepted.includes(ask.questId)) return false;
  state.accepted.push(ask.questId);
  return true;
}
export const LIMIT_TEXT = { '': '', day: 'Once a day', week: 'Once a week' };
// Can this child buy this item now? asks = every request we know of; since = {day, week} start times in ms.
// level: the hero's shown level, passed only with the `levelgifts` switch on (docs/plans/18-parent-tools.md):
// a reward with `lvl` then unlocks at that level and is once per hero.
export function canBuy(item, { stars, asks, cid, since, level, at }) {
  if (!item || item.active === false) return { ok: false, why: 'Not on sale' };
  // at (now, ms): with it, a reward with `every` costs its repeat price (priceNow)
  const cost = at != null ? priceNow(item, asks, cid, at).cost : Math.max(0, Math.round(+item.cost || 0));
  const gift = level != null ? giftLevel(item) : 0;
  if (gift) {
    if ((+level || 1) < gift) return { ok: false, why: `Unlocks at level ${gift}`, locked: gift };
    const mine = asks.find(a => a && a.cid === cid && a.ref === item.id && a.status !== 'declined');
    if (mine) return { ok: false, why: mine.status === 'given' ? 'Already got it' : 'Asked for it', got: true };
  }
  if (item.limit === 'day' || item.limit === 'week') {
    const from = since[item.limit];
    if (asks.some(a => a && a.cid === cid && a.ref === item.id && a.status !== 'declined' && (+a.at || 0) >= from))
      return { ok: false, why: item.limit === 'day' ? 'Already got it today' : 'Already got it this week' };
  }
  if ((+stars || 0) < cost) return { ok: false, why: `Need ${cost - (+stars || 0)} more ★`, short: true };
  return { ok: true };
}
// the level a Treasure Shop reward unlocks at (0: an ordinary reward)
export const giftLevel = item => Math.max(0, Math.min(99, Math.round(+(item && item.lvl) || 0)));
// gifts that unlock past `from` up to `to` (a level-up), for one hero
export const giftsUnlocked = (items, from, to) =>
  (items || []).filter(i => i && i.active !== false && giftLevel(i) > from && giftLevel(i) <= to);

// "Make one like it" (plan 18): a finished quest copied as a new one. The steps' difficulties go up together so
// the easiest one sits at the hero's skill (an orange skill-up), keeping the gaps, at most 100. Stars aren't copied.
export function templateFrom(q, skill) {
  const steps = liveSteps(q).map(x => ({ n: x.s.n, min: +x.s.min || 20, diff: +x.s.diff || 1, boss: !!x.s.boss }));
  const low = Math.min(...steps.map(s => s.diff)),
    up = steps.length ? Math.max(0, Math.round(+skill || 1) - low) : 0;
  return {
    n: (String(q.n || 'Quest') + ' (next)').slice(0, 60),
    prof: q.prof,
    type: q.type,
    scope: q.scope,
    party: q.party || 0,
    steps: steps.map(s => ({ ...s, diff: Math.min(100, s.diff + up) })),
  };
}

// "Good next quest" (plan 18): cands [{key, prof, diff, min}], skills {prof: n}, regionProf the skill of the region
// she stands in. Best skill-up colour first, then her lowest skill among them, a nudge for the region; ties go
// to the shorter step. Returns the candidate or null.
export function nextPick(cands, skills, regionProf) {
  const list = (cands || []).filter(c => c && c.prof);
  if (!list.length) return null;
  const sk = p => +(skills || {})[p] || 1,
    low = Math.min(...list.map(c => sk(c.prof)));
  const score = c =>
    color(+c.diff || 1, sk(c.prof))[1] * 4 + (sk(c.prof) === low ? 3 : 0) + (c.prof === regionProf ? 1 : 0);
  return list.reduce((best, c) => {
    const d = score(c) - score(best);
    return d > 0 || (d === 0 && (+c.min || 0) < (+best.min || 0)) ? c : best;
  });
}

// Requests a parent has answered are applied once each: settleAsks() and its lasting record are in asks-rules.js
export { settleAsks } from './asks-rules.js';
// A family feed line's words after the name. A quest name reads "finished Dishes"; a line that already starts
// with what happened ("Defeated Gray Wolf", "Cooked pancakes", "Walked 2,000 steps") stands by itself, lower case.
const FEED_VERB =
  /^(Defeated|Discovered|Arrived at|Boss defeated|Cooked|Walked|Marched|Reached|Opened|Read|Practised|Performed)\b/;
export const feedWords = (t, xp) => {
  t = String(t || '');
  if (!xp) return t;
  return FEED_VERB.test(t) ? t[0].toLowerCase() + t.slice(1) : 'finished ' + t;
};
// Real-life quests done by a kid's character wait for a grown-up's check before their Stars land.
// checks = the skills that need one (Admin > Settings, settings.checkProfs); every skill when unset.
// A quest with no skill needs one when any skill does.
export const CHECK_PROFS = ['hearth', 'lore', 'bard', 'cook', 'tink', 'fellow', 'iron'];
export const needsCheck = (prof, kid, checks) => {
  if (!kid) return false;
  const l = Array.isArray(checks) ? checks : CHECK_PROFS;
  return prof ? l.includes(prof) : l.length > 0;
};
// Daily pace (switch `pace`, docs/plans/30-daily-pace.md): a kid's daily quests (dailies, routines, repeatable
// chores, lessons, reading) pay full XP up to a daily amount and then a trickle, and Stars up to a daily count.
// Chain steps, one-off quests, bosses, trials and battles are never counted or cut.
export const PACE = { xp: 200, stars: 8, pct: 50 };
export const paceCfg = s => ({
  xp: Math.max(0, Math.round(+(s?.paceXP ?? PACE.xp)) || 0),
  stars: Math.max(0, Math.round(+(s?.paceStars ?? PACE.stars)) || 0),
  pct: Math.max(0, Math.min(100, Math.round(+(s?.pacePct ?? PACE.pct)) || 0)),
});
// Difficulty (docs/plans/43-difficulty.md): each hero plays on Easy, Normal or Hard, which scales the XP and
// gold they earn (Admin sets the percentages). Prices are one list for everyone. A hero without a pick of their
// own plays on the default for their kind (settings.difKid / difGrown: Easy for kids, Hard for grown-ups).
export const DIFS = ['easy', 'normal', 'hard'];
export const DIF_PCT = { easy: 150, normal: 100, hard: 75 };
export const DIF_NAME = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
export const DIF_DEFAULT = { kid: 'easy', grown: 'hard' };
const difOk = d => (DIFS.includes(d) ? d : '');
export const difPct = (s, d) => {
  const k = difOk(d) || 'normal';
  const v = Math.round(+(s?.difPct?.[k] ?? DIF_PCT[k]));
  return Number.isFinite(v) ? Math.max(0, Math.min(300, v)) : DIF_PCT[k];
};
export const difDefault = (kid, s) =>
  kid ? difOk(s?.difKid) || DIF_DEFAULT.kid : difOk(s?.difGrown) || DIF_DEFAULT.grown;
export const difOf = (c, s) => difOk(c?.dif) || difDefault(!!c?.kid, s);
export const difAmt = (n, pct) => (n > 0 && pct !== 100 ? Math.max(pct > 0 ? 1 : 0, Math.round((n * pct) / 100)) : n);
// The daily Star cap (docs/plans/49-star-cap.md, switch `starcap`; Josh, 2026-12-21): dailies and repeatables
// pay Stars up to a number a day, for every hero. Past it, each Star they would have paid becomes extra XP and
// gold instead, so doing more still pays. Chain steps, one-offs, bosses, reading, lessons, songs, recipes, paths,
// thank-yous, the Good Day streak and festivals are never counted and never capped.
export const STAR_CAP = { cap: 10, xp: 20, gold: 10 };
export const capCfg = s => ({
  cap: Math.max(0, Math.min(STAR_MAX, Math.round(+(s?.starCap ?? STAR_CAP.cap)) || 0)),
  xp: Math.max(0, Math.round(+(s?.starCapXP ?? STAR_CAP.xp)) || 0),
  gold: Math.max(0, Math.round(+(s?.starCapGold ?? STAR_CAP.gold)) || 0),
});
// the Stars today's capped quests were worth so far: log entries marked cs, on or after `since` (ms). Worth, not
// paid, so Stars waiting on a grown-up's check count too.
export const capUsed = (log, since) => (log || []).reduce((u, e) => (e.cs && e.ts >= since ? u + (+e.cs || 0) : u), 0);
// one capped award of `stars` against `used`: the Stars it pays, how many went over, and what those became.
// cap 0 = no cap.
export function capAward(stars, used, cfg) {
  const n = Math.max(0, Math.round(+stars || 0));
  if (!(cfg.cap > 0) || !n) return { stars: n, over: 0, xp: 0, gold: 0 };
  const pay = Math.min(n, Math.max(0, cfg.cap - Math.max(0, +used || 0)));
  const over = n - pay;
  return { stars: pay, over, xp: over * cfg.xp, gold: over * cfg.gold };
}
// What a daily or repeatable pays right now, in words, when it isn't simply its Stars; '' when it is.
// p: core.js payNow(): {stars, same: why its Stars are paid elsewhere, over: Stars past the cap, xp, gold}
export function payWords(p) {
  if (p?.same) return `★ ${p.same}`;
  if (!p?.over) return '';
  const got = `+${p.xp} XP, +${p.gold} gold`;
  return p.stars ? `★ ${p.stars}, ${got}` : `★ full: ${got}`;
}
// the same for "Read to me", as a sentence
export function paySay(p) {
  if (p?.same) return `Its Stars are ${p.same}`;
  if (!p?.over) return '';
  return `You get ${p.stars ? `${p.stars} Star${p.stars > 1 ? 's' : ''}, ` : ''}${p.xp} XP and ${p.gold} gold`;
}
// what today's counted quests were worth so far, before any cut: log entries marked d, on or after `since` (ms).
// dx / ds = the XP and Stars the quest was worth (the entry's own xp and stars are what was paid, and Stars
// that wait for a grown-up's check are not in it at all)
export const paceUsed = (log, since) =>
  (log || []).reduce(
    (u, e) => (e.d && e.ts >= since ? { xp: u.xp + (+e.dx || 0), stars: u.stars + (+e.ds || 0) } : u),
    { xp: 0, stars: 0 },
  );
// one counted award against the day so far. The part under the daily amount pays in full, the part over it pays
// cfg.pct percent: XP rounded (never under 1), Stars as whole Stars (at 50%, every second Star over the line).
// 0 in cfg.xp or cfg.stars means no limit on that side.
export function paceAward(xp, stars, used, cfg) {
  const part = (n, u, cap) => {
    const full = Math.min(n, Math.max(0, cap - u));
    return [full, n - full, Math.max(0, u - cap)]; // under the line, over it, already over before this one
  };
  let outXP = xp,
    outStars = stars;
  if (cfg.xp > 0 && xp > 0) {
    const [full, over] = part(xp, used.xp, cfg.xp);
    outXP = full + (over ? Math.max(1, Math.round((over * cfg.pct) / 100)) : 0);
  }
  if (cfg.stars > 0 && stars > 0) {
    const [full, over, was] = part(stars, used.stars, cfg.stars);
    outStars = full + Math.floor(((was + over) * cfg.pct) / 100) - Math.floor((was * cfg.pct) / 100);
  }
  return { xp: outXP, stars: outStars, slowed: outXP < xp, starsCut: outStars < stars };
}
// The XP and AP lean (switch `lean`, docs/plans/35-quest-types.md): moving your body pays AP, using your mind pays
// XP. Per quest type, [XP multiplier, AP multiplier]; a type not listed pays as written. A boss is never leaned.
// settings.lean = {type: [xp, ap]} holds what a grown-up changed in Admin.
export const LEAN = { daily: [0.5, 2], read: [1.5, 0.5], song: [1.5, 0.5], lesson: [2, 0.5] };
const leanNum = (v, d) =>
  v === '' || v == null || !isFinite(+v) ? d : Math.max(0, Math.min(5, Math.round(+v * 100) / 100));
export const leanCfg = s =>
  Object.fromEntries(
    Object.entries(LEAN).map(([k, [x, a]]) => [k, [leanNum(s?.lean?.[k]?.[0], x), leanNum(s?.lean?.[k]?.[1], a)]]),
  );
// -> {xp, ap}: what to multiply a quest of this type by. on = the switch.
export const leanOf = (cfg, type, on, boss) => {
  const l = on && !boss && type ? cfg?.[type] : null;
  return { xp: l ? l[0] : 1, ap: l ? l[1] : 1 };
};
// Savings goal: how far the Stars go toward one reward's price
export function goalProgress(stars, cost) {
  cost = Math.max(0, Math.round(+cost || 0));
  const st = Math.max(0, +stars || 0);
  return {
    pct: cost ? Math.min(100, Math.round((100 * st) / cost)) : 100,
    left: Math.max(0, cost - st),
    ready: st >= cost,
  };
}

// ---- Active days (wave 3, roadmap 2.5) ----
// `days` is state.days: a count of things done per game day ('2026-12-17'). All of this only reads it.
// The kid rule (roadmap 5.6): show days played and the best week, never a streak that can break.
export const DAY_MEDALS = [5, 10, 25, 50, 100, 200, 365];
// day keys are plain calendar dates, so the maths is done in UTC to stay clear of clock changes
export function dayAdd(key, n) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
// the Monday of the week a day is in
export function weekOf(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return dayAdd(key, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7));
}
const isDay = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
export function activeDays(days, today) {
  const on = Object.keys(days || {})
    .filter(k => isDay(k) && days[k] > 0 && k <= today)
    .sort();
  const has = new Set(on);
  const ws = weekOf(today);
  // this week, Monday to Sunday: 'on' played, 'today' not yet today, 'off' a day off, 'later' still to come
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = dayAdd(ws, i);
    return { d, st: has.has(d) ? 'on' : d === today ? 'today' : d < today ? 'off' : 'later' };
  });
  const perWeek = {};
  on.forEach(d => (perWeek[weekOf(d)] = (perWeek[weekOf(d)] || 0) + 1));
  // the best week so far; the earliest one wins a tie, so "a new best" means really beating it
  let best = { n: 0, ws: '' };
  Object.keys(perWeek)
    .sort()
    .forEach(w => {
      if (perWeek[w] > best.n) best = { n: perWeek[w], ws: w };
    });
  const thisWeek = perWeek[ws] || 0;
  // days in a row: the longest ever, and the one still going (today, or up to yesterday while today is open)
  let longest = 0,
    cur = 0,
    prev = '';
  on.forEach(d => {
    cur = prev && dayAdd(prev, 1) === d ? cur + 1 : 1;
    longest = Math.max(longest, cur);
    prev = d;
  });
  const run = prev === today || (prev && dayAdd(prev, 1) === today) ? cur : 0;
  const total = on.length;
  return {
    total,
    week,
    thisWeek,
    lastWeek: perWeek[dayAdd(ws, -7)] || 0,
    best,
    bestNow: thisWeek > 0 && best.ws === ws, // this week is the best one yet
    medal: DAY_MEDALS.filter(m => m <= total).pop() || 0,
    next: DAY_MEDALS.find(m => m > total) || 0,
    run,
    longest,
  };
}
// the last `weeks` weeks as rows of seven, oldest first, for the grown-up's grid
export function dayGrid(days, today, weeks = 12) {
  const ws = weekOf(today);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const d = dayAdd(ws, (w - weeks + 1) * 7 + i);
      return { d, n: d > today ? -1 : +(days || {})[d] || 0 };
    }),
  );
}
