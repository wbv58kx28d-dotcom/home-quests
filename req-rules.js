// Requirements for in-game content (economy G0): one shape, one check. Pure: no DOM, no Firebase, no globals.
//   req  = {lv: 10, st: {END: 6}, ilvl: 20, prof: {tink: 25}, tool: 2}   every part optional
//          st: {all: 8} means every stat at 8 or more
//   hero = the same shape, holding what the hero has (heroFrom() builds it from a save)
// Never used for real-life quests: award() never calls meets(), and no chore, reading, practice, workout
// or family quest ever has a req.
import { lvlFrom, statFromXP } from './rules.js';

export const STAT_KEYS = ['STR', 'END', 'FLX', 'INT', 'CRE', 'CHA'];
// each stat's name (as STATS in data.js has it) and the real-life quests that grow it
export const STAT_N = {
  STR: 'Strength',
  END: 'Endurance',
  FLX: 'Flexibility',
  INT: 'Mind',
  CRE: 'Craft',
  CHA: 'Bond',
};
export const STAT_FROM = {
  STR: 'strength quests, gentle or heavy',
  END: 'walks and chores',
  FLX: 'yoga and stretching',
  INT: 'reading and tinkering',
  CRE: 'music, tinkering and cooking',
  CHA: 'family quests',
};
const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
const KNOWN = new Set(['lv', 'st', 'ilvl', 'prof', 'tool']);

// The hero side, from a save. ilvl (average item level worn) and tool (tier of the tool that counts here)
// come from the caller, since only gear and gathering know them.
export function heroFrom(state, { ilvl = 0, tool = 0 } = {}) {
  const sx = (state && state.statXP) || {};
  const st = {};
  // the real-life stat only: gear never opens a requirement (docs/plans/03-gear-stats.md)
  for (const k of STAT_KEYS) st[k] = statFromXP(sx[k]);
  return {
    lv: lvlFrom(+(state && state.xp) || 0).c, // content level (rules.js): requirements are written on that scale
    st,
    ilvl: +ilvl || 0,
    prof: { ...((state && state.skill) || {}) },
    tool: +tool || 0,
  };
}

// What is met and what is missing. Each entry: {k, key, need, have}; key is the stat or profession, or ''.
// An empty or missing req is met. A part this code doesn't know (from newer data) is listed in unknown
// and doesn't lock anything; a malformed number is skipped.
export function meets(hero, req) {
  const h = hero || {},
    met = [],
    missing = [],
    unknown = [];
  const check = (k, key, need, have) => {
    if (num(need) === null) return;
    const e = { k, key, need, have: num(have) ?? 0 };
    (e.have >= need ? met : missing).push(e);
  };
  if (!req || typeof req !== 'object') return { ok: true, met, missing, unknown };
  for (const k in req) if (!KNOWN.has(k)) unknown.push(k);
  check('lv', '', req.lv, h.lv);
  check('ilvl', '', req.ilvl, h.ilvl);
  check('tool', '', req.tool, h.tool);
  const st = req.st && typeof req.st === 'object' ? req.st : {};
  for (const key in st) {
    if (key === 'all') STAT_KEYS.forEach(s => check('st', s, st.all, h.st?.[s]));
    else check('st', key, st[key], h.st?.[key]);
  }
  const prof = req.prof && typeof req.prof === 'object' ? req.prof : {};
  for (const key in prof) check('prof', key, prof[key], h.prof?.[key]);
  return { ok: !missing.length, met, missing, unknown };
}

// ---------- what a place, a gathering spot or a monster asks for (economy G4, docs/plans/63-requirements.md) ----------
// The monsters that ask for a stat before a fight can start: the toughest of each region after the first. Quests
// and steps still wear them down, so they can always be beaten from real life. A monster spot's own `req`, set in
// the Map editor, wins over this list. Each number is well under what the robot players had by that hero level.
export const MONSTER_REQ = {
  treant: { st: { INT: 3 } },
  crab: { st: { CRE: 6 } },
  gnoll: { st: { CHA: 4 } },
  troll: { st: { END: 20 } },
  salamander: { st: { CRE: 30 } },
  wyvern: { st: { INT: 45 } },
};
// Only workouts (the Iron Path), the Knight's story and quests a grown-up picks for it (switch `builds`) raise these
// two. A hero may have none of them on the board, so nothing the game ships asks for them: it would be a door she
// can't open.
export const WORKOUT_STATS = ['STR', 'FLX'];
export const monsterReq = (id, spot) =>
  spot && spot.req && typeof spot.req === 'object' ? spot.req : MONSTER_REQ[id] || null;

// Admin's "how much do they ask for" (percent): scales the stat numbers, never below 1. 0 asks for no stat at all.
export function scaleReq(req, pct = 100) {
  if (!req || typeof req !== 'object' || !req.st || typeof req.st !== 'object') return req || null;
  const p = Math.max(0, num(+pct) ?? 100),
    { st, ...rest } = req;
  if (!p) return rest;
  const out = {};
  for (const k in st) out[k] = num(st[k]) === null ? st[k] : Math.max(1, Math.round((st[k] * p) / 100));
  return { ...rest, st: out };
}

// What to show first: the need she is furthest from, as a share of what it asks for
export const needOrder = missing => [...(missing || [])].sort((a, b) => a.have / a.need - b.have / b.need);

// One need in words: {n: 'Endurance', how: 'Walks and chores raise it.'}. profN(key) names a profession.
export function needWords(e, profN = k => k) {
  const cap = s => s[0].toUpperCase() + s.slice(1);
  if (e.k === 'st')
    return { n: STAT_N[e.key] || e.key, how: STAT_FROM[e.key] ? `${cap(STAT_FROM[e.key])} raise it.` : '' };
  if (e.k === 'prof') return { n: profN(e.key), how: `Real-life ${profN(e.key)} quests raise it.` };
  if (e.k === 'ilvl') return { n: 'Gear level', how: 'Better gear from shops, crafting and stories raises it.' };
  if (e.k === 'tool') return { n: 'Tool tier', how: '' };
  return { n: 'Level', how: 'Every quest raises it.' };
}

// A req with one stat set or taken away (n below 1), for the Map editor and the place list. key: a stat or 'all'.
// Anything else in the req stays. Null when nothing is left.
export function withStat(req, key, n) {
  const { st, ...rest } = req && typeof req === 'object' ? req : {};
  const v = Math.round(+n || 0);
  if (v >= 1 && (key === 'all' || STAT_KEYS.includes(key))) return { ...rest, st: { [key]: Math.min(999, v) } };
  return Object.keys(rest).length ? rest : null;
}
