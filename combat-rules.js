// Pure battle rules (stream E): no DOM, no Firebase, no globals. combat.js imports these; tests/combat.test.js checks them.
// All numbers come from settings (balance pass 2.4, decided 2026-12-16), with the starting values here.

export const BATTLE_DEFAULTS = {
  fightAP: 1, // AP a fight costs, taken when it starts; no daily battle cap
  battleEasy: 0.75, // battle XP and bonus gold by the challenge picked
  battleMedium: 1,
  battleHard: 1.25,
  dropPct: 8, // chance in % that a battle win finds a piece of gear
  bossXP: 150, // a boss step pays max(bossXP, minutes × bossXPMin)
  bossXPMin: 2,
  battleXpPct: 50, // battle XP as a share of the first curve's, on the one-year level curve (flag levels), so
  // real-life quests stay the main source of XP (docs/plans/00-leveling.md); gold, drops and pets are untouched
  gearStatDiv: 5, // gear stat points: item level / this x the rarity multiplier (docs/plans/03-gear-stats.md)
  needPct: 100, // how much of a stat places, spots and monsters ask for (percent of what is written; economy G4)
  windQuests: 3, // Second Wind: 2× XP on this many quests on the day it is cast
};

const num = (v, d) => (v === undefined || v === null || v === '' || !isFinite(+v) ? d : +v);
export const setting = (settings, k) => num(settings?.[k], BATTLE_DEFAULTS[k]);

// AP a fight costs, to the nearest tenth, never below 0
export const fightCost = settings => Math.max(0, Math.round(setting(settings, 'fightAP') * 10) / 10);

// reward multiplier for the challenge picked in battle (easy / medium / hard)
export function battleMul(diff, settings) {
  const k = { easy: 'battleEasy', hard: 'battleHard' }[diff] || 'battleMedium';
  return Math.max(0, setting(settings, k));
}

// Battle XP: 20 + a third of the monster's health, times the challenge picked, times battleXpPct on the year curve.
export function battleXP(max, mul, settings, yearCurve) {
  const pct = yearCurve ? Math.max(0, setting(settings, 'battleXpPct')) / 100 : 1;
  return Math.round((20 + Math.round((+max || 0) / 3)) * mul * pct);
}

// the shop tier of a region: the highest tier among its towns, else from the region's level (as shop.js does for
// towns added in the Map editor)
export function regionTier(region, places, towns) {
  const t = (places || [])
    .filter(p => p.k === 'town' && p.r === region?.id && towns?.[p.id])
    .map(p => +towns[p.id].tier || 1);
  if (t.length) return Math.max(...t);
  const lv = +region?.lv || 1;
  return lv >= 12 ? 3 : lv >= 6 ? 2 : 1;
}

// gear a battle win may find: not owned, at or below the region's shop tier and level, in a slot that is shown
export function dropPool(items, { owned = [], tier = 1, regionLv = 1, slotOk = () => true } = {}) {
  const have = new Set(owned.map(e => (typeof e === 'string' ? e : e?.id)));
  return Object.values(items).filter(
    x =>
      !have.has(x.id) &&
      x.tier <= tier &&
      x.lv <= regionLv + 4 &&
      x.slot !== 'pack' &&
      x.slot !== 'tool' &&
      slotOk(x.slot),
  );
}

// Second Wind: does this reward get 2×? `cast` is state.cast, whose `wind` counts the quests already doubled today
export function windBoost(cast, day, isWind, max) {
  if (!cast || cast.day !== day || !isWind) return false;
  return (+cast.wind || 0) < max;
}
