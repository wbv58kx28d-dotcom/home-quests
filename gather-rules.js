// Gathering maths (economy G1, stream D). Pure: no DOM, no Firebase, no globals.
// Amounts of AP are kept to the nearest tenth and compared in whole tenths, so 0.1 + 0.2 never leaves a hero short.
import { r1 } from './rules.js';

// Material tiers (ECONOMY.md "Materials"). Fang and hide come from monsters only, so they have no spot.
export const MAT_TIER = { herb: 1, wood: 1, fish: 1, grain: 1, ore: 2, crystal: 2, obsidian: 3, star: 3 };

// The gathering spots (ECONOMY.md "Gathering"), on the 28 places: each material where it belongs. Grain is at
// the Old Mill and at Windmill Row, so the starter vale keeps a tier 1 grain spot. A place's own `gather` field,
// set in the Map editor, wins over this list; `gather: {mat: ''}` there turns a spot off. An id that is no longer
// on the map is simply never asked for. Wood moves to Timber Hollow with the place list (docs/MAP-PLACES.md, plan 69). art-src/build.py reads this list to draw each spot's sprite.
export const SPOTS = {
  mill: { mat: 'grain' },
  windmillro: { mat: 'grain' },
  bramble: { mat: 'herb' },
  moss: { mat: 'wood' },
  gullwingsa: { mat: 'fish' },
  moon: { mat: 'crystal' },
  deepveinmi: { mat: 'ore' },
  glasswalk: { mat: 'obsidian' },
  stargazers: { mat: 'star' },
};

const tenths = n => Math.round((+n || 0) * 10);

// The spot at a place, or null. costs = AP a unit at tier 1, 2, 3 (settings).
// Returns {mat, ap, tier, own}: own says the Map editor set it; req: what the spot asks for (economy G4), if anything.
export function spotAt(place, costs = [2, 3, 4]) {
  if (!place) return null;
  const own = place.gather && typeof place.gather === 'object';
  const g = own ? place.gather : SPOTS[place.id];
  if (!g || !MAT_TIER[g.mat]) return null;
  const tier = MAT_TIER[g.mat];
  const ap = +g.ap > 0 ? g.ap : costs[tier - 1];
  return { mat: g.mat, ap: Math.max(0.1, r1(+ap || 2)), tier, own: !!own, ...(g.req ? { req: g.req } : {}) };
}

// What the pack holds: every unit of material and refined goods (state.mats). Gear never counts.
export const packUsed = mats => Object.values(mats || {}).reduce((a, n) => a + Math.max(0, Math.floor(+n || 0)), 0);

// The pack's size: the bag's (or the base when no bag is worn), +1 for each Strength point above 1.
export const packCap = (bag, str, base = 20) =>
  Math.floor(+bag || +base || 20) + Math.max(0, Math.floor(+str || 1) - 1);

// How many units a pool of AP buys, at most `room`.
export function unitsFor(ap, cost, room = Infinity) {
  const c = tenths(cost);
  if (c <= 0) return 0;
  return Math.max(0, Math.min(Math.floor(room), Math.floor(tenths(ap) / c)));
}

// "Keep gathering": newly earned AP flow into the spot. prog is the AP already put toward the next unit.
// Returns {units, prog, spill, full}: spill is AP left over once the pack is full (back to the pool).
export function keepStep(prog, earned, cost, room) {
  const total = tenths(prog) + tenths(earned),
    c = Math.max(1, tenths(cost));
  const units = Math.max(0, Math.min(Math.floor(room), Math.floor(total / c)));
  const rest = total - units * c;
  const full = units >= Math.floor(room);
  return full ? { units, prog: 0, spill: rest / 10, full } : { units, prog: rest / 10, spill: 0, full };
}

// Put loot into the pack as far as there is room. Returns {kept, left}: both {mat: n}.
// Nothing already in the pack is ever touched.
export function packAdd(mats, got, cap) {
  let room = Math.max(0, Math.floor(cap) - packUsed(mats));
  const kept = {},
    left = {};
  for (const k in got) {
    const n = Math.max(0, Math.floor(+got[k] || 0)),
      take = Math.min(n, room);
    room -= take;
    if (take) kept[k] = take;
    if (n - take) left[k] = n - take;
  }
  return { kept, left };
}
