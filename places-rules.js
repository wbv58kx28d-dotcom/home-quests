// Home Quests: things to do at landmarks and camps (roadmap 2.6, docs/plans/05-landmark-activities.md).
// Pure rules: no DOM, no Firebase. places.js draws them; tests/places.test.js covers them.

// One activity per place. game = the name of a mini-game function in battle.js; prof = where the XP goes.
// rest: true is a camp's rest (no XP; AP off the next trip from there).
export const ACTS = {
  mill: { n: 'Mend the waterwheel', game: 'mgPath', prof: 'hearth' },
  moon: { n: 'Read the moonwell runes', game: 'mgRiddle', prof: 'lore' },
  tide: { n: 'Sort the catch at low tide', game: 'mgPairs', prof: 'cook' },
  stones: { n: 'Drum with the stones', game: 'mgRhythm', prof: 'fellow' },
  tooth: { n: "Crack the dragon's lock", game: 'mgRune', prof: 'tink' },
  rift: { n: 'Count the embers', game: 'mgDuel', prof: 'iron' },
  sky: { n: 'Finish the sky verse', game: 'mgWord', prof: 'bard' },
  bramble: { n: 'Rest by the fire', game: 'mgCalm', rest: true },
};
// a landmark with no row of its own: the mini-game of its region's profession
export const PROF_GAME = {
  hearth: 'mgPath',
  lore: 'mgRiddle',
  cook: 'mgPairs',
  fellow: 'mgRhythm',
  tink: 'mgRune',
  iron: 'mgDuel',
  bard: 'mgWord',
};
export const PLACE_DEFAULTS = { placeAP: 1, placeXp: 20, campRest: 2 };
const num = (s, k) => {
  const v = +s?.[k];
  return Number.isFinite(v) && v >= 0 ? v : PLACE_DEFAULTS[k];
};

// The activity at a place, or null (towns, unknown places). region = the place's region {bonus, lv}.
export function actAt(place, region) {
  if (!place || (place.k !== 'mark' && place.k !== 'camp')) return null;
  const own = ACTS[place.id];
  if (own && !!own.rest === (place.k === 'camp')) return { ...own, rest: !!own.rest };
  if (place.k === 'camp') return { n: 'Rest by the fire', game: 'mgCalm', rest: true };
  const prof = region?.bonus || 'hearth';
  return { n: `Explore ${place.n || 'this place'}`, game: PROF_GAME[prof] || 'mgPairs', prof, rest: false };
}

// today's record: {day, open: [paid for], done: [won], rest: camp id}. A new day starts it afresh.
export function actDay(act, day) {
  const ok = act && typeof act === 'object' && act.day === day;
  const ids = a => (Array.isArray(a) ? a.filter(x => typeof x === 'string') : []);
  return {
    day,
    open: ok ? ids(act.open) : [],
    done: ok ? ids(act.done) : [],
    rest: ok && typeof act.rest === 'string' ? act.rest : '',
  };
}
// where a place stands today: 'new' (not paid for), 'open' (paid, not won yet) or 'done'
export const actState = (act, id) => (act?.done?.includes(id) ? 'done' : act?.open?.includes(id) ? 'open' : 'new');

// Start today's go. Returns {ok, act, ap: pool left, cost} or {ok: false, why: 'done' | 'ap', cost}.
// A place already opened today costs nothing more.
export function actStart(act, id, pool, settings) {
  const st = actState(act, id);
  if (st === 'done') return { ok: false, why: 'done', cost: 0 };
  if (st === 'open') return { ok: true, act, ap: pool, cost: 0 };
  const cost = num(settings, 'placeAP');
  if (Math.round((+pool || 0) * 10) < Math.round(cost * 10)) return { ok: false, why: 'ap', cost };
  return { ok: true, act: { ...act, open: [...act.open, id] }, ap: Math.round(((+pool || 0) - cost) * 10) / 10, cost };
}
// A win closes the place for the day; a camp's rest is remembered until it is used.
export function actWin(act, id, rest) {
  if (actState(act, id) !== 'open') return act;
  return { ...act, done: [...act.done, id], rest: rest ? id : act.rest };
}

// XP for a landmark win: placeXp + 3 per region level, cut by battleXpPct on the year curve (as battle XP is)
export function actXp(regionLv, settings, yearCurve) {
  const pct = yearCurve ? Math.max(0, +settings?.battleXpPct >= 0 ? +settings.battleXpPct : 50) / 100 : 1;
  return Math.round((num(settings, 'placeXp') + 3 * Math.max(1, +regionLv || 1)) * pct);
}

// AP a rest takes off a trip of `len` AP that already has `off` AP off: only from the camp she rested at,
// and a trip never costs less than 1 AP.
export function restOff(act, from, len, off, settings) {
  if (!act?.rest || act.rest !== from) return 0;
  return Math.max(0, Math.min(num(settings, 'campRest'), Math.round((len - 1 - (+off || 0)) * 10) / 10));
}
