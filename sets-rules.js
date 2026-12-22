// Home Quests: armour set rules (economy G3c, docs/plans/16-armour-sets.md). Pure: no DOM, no Firebase, no globals.
// Seven regions x three armour types x four pieces. Everything is generated from the tables below; sets.js adds
// the items to ITEMS and the recipes to CRAFT when the game starts.
import { newPiece } from './gear-rules.js';

// [region id, set name, the region's material, item level, colour (art-src/armour/sets.py paints with the same), skill to craft]
export const SET_REGIONS = [
  ['vale', 'Hearthguard', 'herb', 1, '#d9713a', 0],
  ['wood', 'Mosswarden', 'wood', 4, '#5c8f3f', 0],
  ['coast', 'Tidecaller', 'fish', 6, '#2f9fb0', 10],
  ['plains', 'Harvest', 'grain', 8, '#d9a528', 15],
  ['crag', 'Ironbound', 'ore', 12, '#5d6f8f', 20],
  ['ash', 'Cinderforged', 'obsidian', 18, '#8c2f2f', 30],
  ['peaks', 'Starfall', 'star', 25, '#8f7be0', 45],
].map(([id, n, mat, ilvl, c, skill]) => ({ id, n, mat, ilvl, c, skill }));
export const SET = Object.fromEntries(SET_REGIONS.map(s => [s.id, s]));

export const SET_SLOTS = ['head', 'chest', 'hands', 'feet'];
// base: the refined material of the type; flat: cloth takes one leather whatever the piece
export const SET_TYPES = {
  cloth: {
    n: 'Cloth',
    ws: 'tailor',
    base: 'leather',
    flat: 1,
    piece: { head: 'hood', chest: 'robe', hands: 'wraps', feet: 'slippers' },
    st: { head: ['INT'], chest: ['INT', 'CHA'], hands: ['CRE'], feet: ['CHA'] },
  },
  leather: {
    n: 'Leather',
    ws: 'tannery',
    base: 'leather',
    piece: { head: 'cap', chest: 'jerkin', hands: 'bracers', feet: 'boots' },
    st: { head: ['FLX'], chest: ['END', 'FLX'], hands: ['FLX'], feet: ['END'] },
  },
  metal: {
    n: 'Metal',
    ws: 'forge',
    base: 'ingot',
    piece: { head: 'helm', chest: 'breastplate', hands: 'gauntlets', feet: 'sabatons' },
    st: { head: ['STR'], chest: ['END', 'STR'], hands: ['STR'], feet: ['END'] },
  },
};
export const setId = (region, type, slot) => `set_${region}_${type}_${slot}`;
const add = (o, k, n) => {
  if (n > 0) o[k] = (o[k] || 0) + n;
  return o;
};

// The 84 catalogue items: {id: item}. tier 9 keeps them out of shop stock and monster drops (both ask tier <= n).
export function setItems() {
  const out = {};
  for (const s of SET_REGIONS)
    for (const [type, T] of Object.entries(SET_TYPES))
      for (const slot of SET_SLOTS) {
        const id = setId(s.id, type, slot);
        out[id] = {
          id,
          n: `${s.n} ${T.piece[slot]}`,
          slot,
          ic: id,
          price: 0,
          lv: s.ilvl,
          tier: 9,
          r: 1,
          fx: {},
          type,
          st: T.st[slot],
          set: s.id,
        };
      }
  return out;
}

// What a piece costs to make: the region's material, the type's base, gold
export function setCost(region, type, slot) {
  const s = SET[region],
    T = SET_TYPES[type],
    big = slot === 'chest';
  const mats = add(add({}, s.mat, big ? 3 : 2), T.base, T.flat || (big ? 3 : 2));
  const gold = Math.round((20 + 6 * s.ilvl) * (big ? 1.5 : 1));
  return { mats, gold };
}

// The 84 recipes: {id: recipe}, in the shape of CRAFT's. workshops: WORKSHOPS (for each one's profession).
// tier 2 is the rarity it shows (Uncommon); at 1 is the town tier it needs, so Hearthstead's small workshops do.
export function setRecipes(workshops) {
  const out = {};
  for (const s of SET_REGIONS)
    for (const [type, T] of Object.entries(SET_TYPES))
      for (const slot of SET_SLOTS) {
        const item = setId(s.id, type, slot),
          id = 'c-' + item,
          { mats, gold } = setCost(s.id, type, slot);
        out[id] = {
          id,
          n: `${s.n} ${T.piece[slot]}`,
          ws: T.ws,
          tier: 2,
          at: 1,
          out: item,
          cnt: 1,
          mats,
          gold,
          how: 'story',
          prof: workshops[T.ws]?.prof || '',
          skill: s.skill,
          item,
          set: s.id,
        };
      }
  return out;
}
// the recipe ids a region's story teaches
export const storyTeaches = region =>
  SET[region] ? Object.keys(SET_TYPES).flatMap(t => SET_SLOTS.map(sl => 'c-' + setId(region, t, sl))) : [];

// ---------- the set bonus ----------
// How many pieces of each region's set are worn, whatever the type. worn: slot -> piece (wornPieces()).
export function setCount(worn, items) {
  const out = {};
  for (const p of Object.values(worn || {})) {
    const set = p && items[p.id]?.set;
    if (set) out[set] = (out[set] || 0) + 1;
  }
  return out;
}
// What n pieces of a region's set give. bonus: the region's real-life skill (REGIONS' bonus).
export function setBonus(region, n, bonus) {
  if (!(n >= 2) || !bonus) return {};
  return n >= 4 ? { [bonus]: 10, ['trip:' + region]: 1 } : { [bonus]: 5 };
}
// every worn set's bonus, summed: an fx map. regions: [{id, bonus}]
export function setFx(counts, regions) {
  const fx = {};
  for (const r of regions) {
    const b = setBonus(r.id, counts[r.id] || 0, r.bonus);
    for (const k in b) fx[k] = (fx[k] || 0) + b[k];
  }
  return fx;
}

// ---------- improving ----------
// IMPROVE[r]: what raising a piece TO rarity r takes. Rare and Epic are live: Epic needs a Guardian trophy from
// Cloudclimb Tower (floor 30 up, plan 40) or a region's Elite (plan 64). Legendary is opened only by a year-sized
// real-life feat (feats-rules.js, switch `legendary`): callers pass LEGENDARY as `max` while that switch is on.
export const IMPROVE = [
  null,
  null,
  { skill: 20, mat: 4, base: 2, gold: 80 },
  { skill: 45, mat: 6, base: 3, gold: 200, extra: { trophy: 1 } },
  { skill: 70, mat: 8, base: 4, gold: 500, extra: { star: 3 } },
];
export const IMPROVE_MAX = 3;
export const LEGENDARY = 4;
export const upgradeId = (region, r) => `up-${region}-${r}`;

// What the next step for this piece takes: null when it isn't a set piece or is as good as it gets.
// p: a resolved piece (gear-rules piece()); item: its catalogue entry.
export function improveCost(p, item, max = IMPROVE_MAX) {
  if (item?.slot === 'weapon') return max >= LEGENDARY ? armsCost(p, item) : null;
  const s = item && SET[item.set],
    T = item && SET_TYPES[item.type],
    to = p ? p.r + 1 : 0,
    I = IMPROVE[to];
  if (!s || !T || !I || to > max) return null;
  const mats = add(add({}, s.mat, I.mat), T.base, I.base);
  for (const k in I.extra || {}) add(mats, k, I.extra[k]);
  return { to, mats, gold: I.gold, skill: I.skill, ws: T.ws, up: upgradeId(s.id, to) };
}
// An Epic weapon (a Fine tier 3 one) made Legendary: [workshop, materials] by its type. One step for all three.
const ARMS = {
  STR: ['forge', { ingot: 6, obsidian: 4 }],
  FLX: ['sawmill', { plank: 6, star: 4 }],
  INT: ['sawmill', { plank: 6, star: 4 }],
};
function armsCost(p, item) {
  const A = ARMS[item.st?.[0] || 'STR'];
  if (!p || p.r !== LEGENDARY - 1 || item.tier !== 3 || !A) return null;
  const I = IMPROVE[LEGENDARY];
  return { to: LEGENDARY, mats: { ...A[1] }, gold: I.gold, skill: I.skill, ws: A[0], up: 'up-arms-4' };
}
const n0 = v => Math.max(0, Math.floor(+v || 0));
// Everything in the way: [] when it can be done.
// ctx: {known, mats, gold, skill: the workshop profession's skill, tierHere: the workshop's tier in this town}
export function improveCheck(cost, ctx) {
  const miss = [];
  if (!cost) return [{ k: 'max' }];
  if (!(ctx.known || []).includes(cost.up)) miss.push({ k: 'recipe' });
  if (!ctx.tierHere) miss.push({ k: 'workshop' });
  else if (ctx.tierHere < 3) miss.push({ k: 'town' });
  if (n0(ctx.skill) < cost.skill) miss.push({ k: 'skill', need: cost.skill, have: n0(ctx.skill) });
  for (const [m, n] of Object.entries(cost.mats)) {
    const have = n0(ctx.mats?.[m]);
    if (have < n) miss.push({ k: 'mat', mat: m, need: n, have });
  }
  if (n0(ctx.gold) < cost.gold) miss.push({ k: 'gold', need: cost.gold, have: n0(ctx.gold) });
  return miss;
}
// Do it. Returns new {mats, gold, inv, equip}; the piece keeps its place in inv and stays worn if it was.
// key: the piece's key (a catalogue id, or a uid).
export function improveApply(key, p, cost, s, salt) {
  const mats = { ...(s.mats || {}) };
  for (const [k, n] of Object.entries(cost.mats)) {
    mats[k] = n0(mats[k]) - n;
    if (mats[k] <= 0) delete mats[k];
  }
  const fresh = { ...newPiece(p.id, cost.to, p.ilvl, salt), ...(p.gem ? { gem: p.gem } : {}) }; // its gem stays in
  let done = false;
  const inv = (s.inv || []).map(e => {
    if (done || (typeof e === 'string' ? e : e?.uid) !== key) return e;
    done = true;
    return fresh;
  });
  if (!done) inv.push(fresh);
  const equip = { ...(s.equip || {}) };
  for (const sl in equip) if (equip[sl] === key) equip[sl] = fresh.uid;
  return { mats, gold: n0(s.gold) - cost.gold, inv, equip, piece: fresh };
}

// The upgrade a real-life boss step in `prof` teaches: the first region whose skill it is, whose story is told
// and whose next upgrade isn't known. regions: [{id, bonus}] in map order. Returns {region, r, id} or null.
export function upgradeFor(prof, regions, storyDone, known) {
  for (const R of regions) {
    if (R.bonus !== prof || !SET[R.id] || !(storyDone || []).includes(R.id)) continue;
    for (let r = 2; r <= IMPROVE_MAX; r++) {
      const id = upgradeId(R.id, r);
      if (!(known || []).includes(id)) return { region: R.id, r, id };
    }
  }
  return null;
}
