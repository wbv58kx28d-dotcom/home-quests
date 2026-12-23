// Gathering maths (economy G1, stream D). Pure: no DOM, no Firebase, no globals.
// Amounts of AP are kept to the nearest tenth and compared in whole tenths, so 0.1 + 0.2 never leaves a hero short.
import { r1 } from './rules.js';
import { planRoute } from './travel-rules.js';

// Material tiers (ECONOMY.md "Materials"). Fang and hide come from monsters only, so they have no spot.
export const MAT_TIER = { herb: 1, wood: 1, fish: 1, grain: 1, ore: 2, crystal: 2, obsidian: 3, star: 3 };

// The gathering spots (ECONOMY.md "Gathering"), on the 28 places: each material where it belongs. Grain is at
// the Old Mill and at Windmill Row, so the starter vale keeps a tier 1 grain spot. A place's own `gather` field,
// set in the Map editor, wins over this list; `gather: {mat: ''}` there turns a spot off. An id that is no longer
// on the map is simply never asked for. Wood moves to Timber Hollow with the place list (docs/MAP-PLACES.md, plan 69).
// art-src/build.py reads this list to draw each spot's sprite.
// Iron ore is needed from the start (the first sword, every metal set), so the first four regions each have a small
// spot: SMALL_ORE, dearer by `more` AP a unit than the material's tier, and dug by hand if she has no pick yet
// (`tool: 0`). Deepvein Mine stays the cheapest place for it.
const SMALL_ORE = { more: 1, req: { tool: 0 } };
export const SPOTS = {
  mill: { mat: 'grain' },
  windmillro: { mat: 'grain' },
  bramble: { mat: 'herb' },
  moss: { mat: 'wood' },
  gullwingsa: { mat: 'fish' },
  moon: { mat: 'crystal' },
  deepveinmi: { mat: 'ore' },
  rustrockqu: { mat: 'ore', ...SMALL_ORE },
  glimmercov: { mat: 'ore', ...SMALL_ORE },
  tide: { mat: 'ore', ...SMALL_ORE },
  wayfarersr: { mat: 'ore', ...SMALL_ORE },
  glasswalk: { mat: 'obsidian' },
  stargazers: { mat: 'star' },
};

const tenths = n => Math.round((+n || 0) * 10);

// The spot at a place, or null. costs = AP a unit at tier 1, 2, 3 (settings).
// A spot's own `ap` wins; else it is its tier's cost plus its `more`.
// Returns {mat, ap, tier, own}: own says the Map editor set it; req: what the spot asks for (economy G4), if anything.
export function spotAt(place, costs = [2, 3, 4]) {
  if (!place) return null;
  const own = place.gather && typeof place.gather === 'object';
  const g = own ? place.gather : SPOTS[place.id];
  if (!g || !MAT_TIER[g.mat]) return null;
  const tier = MAT_TIER[g.mat];
  const ap = +g.ap > 0 ? g.ap : (+costs[tier - 1] || 0) + (+g.more || 0);
  return { mat: g.mat, ap: Math.max(0.1, r1(+ap || 2)), tier, own: !!own, ...(g.req ? { req: g.req } : {}) };
}

// Every place with a spot for a material, as ids in the map's order.
export const spotsFor = (mat, places) => (places || []).filter(p => spotAt(p)?.mat === mat).map(p => p.id);

// The spot to point her at: the one she stands on, else the fewest AP away that she can walk to now, else (all of
// them still shut to her) the fewest AP away. '' when there is none.
export function nearestSpot(ids, from, roads, canEnter) {
  if (ids.includes(from)) return from;
  const near = ok =>
    ids
      .map(id => ({ id, ap: ok(id) ? planRoute(from, id, roads, ok)?.ap : undefined }))
      .filter(x => x.ap !== undefined)
      .sort((a, b) => a.ap - b.ap)[0]?.id;
  return near(canEnter) || near(() => true) || ids[0] || '';
}

// How many units a pool of AP buys.
export function unitsFor(ap, cost) {
  const c = tenths(cost);
  if (c <= 0) return 0;
  return Math.max(0, Math.floor(tenths(ap) / c));
}

// "Keep gathering": newly earned AP flow into the spot. prog is the AP already put toward the next unit.
// Returns {units, prog}: the units gathered and the AP left toward the one after.
export function keepStep(prog, earned, cost) {
  const total = tenths(prog) + tenths(earned),
    c = Math.max(1, tenths(cost));
  const units = Math.max(0, Math.floor(total / c));
  return { units, prog: (total - units * c) / 10 };
}
