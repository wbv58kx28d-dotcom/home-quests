// Requirements for in-game content (economy G0): one shape, one check. Pure: no DOM, no Firebase, no globals.
//   req  = {lv: 10, st: {END: 6}, ilvl: 20, prof: {tink: 25}, tool: 2}   every part optional
//          st: {all: 8} means every stat at 8 or more
//   hero = the same shape, holding what the hero has (heroFrom() builds it from a save)
// Never used for real-life quests: award() never calls meets(), and no chore, reading, practice, workout
// or family quest ever has a req.
import { lvlFrom, statFromXP } from './rules.js';

export const STAT_KEYS = ['STR', 'END', 'FLX', 'INT', 'CRE', 'CHA'];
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
