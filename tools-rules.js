// Home Quests: gathering tools (economy G5, docs/plans/68-tools-ferry-gems.md). Pure: no DOM, no Firebase, no globals.
// Four kinds in three tiers. A tool is an ordinary owned item (its id in state.inv, 'pick2'); it is never put on:
// gathering uses the best one she owns by itself. tools.js adds the items to ITEMS and the recipes to CRAFT.
import { r1 } from './rules.js';

// kind: what it gathers, and what it is made of from tier 2 up
export const TOOL_KINDS = [
  { k: 'sickle', n: 'sickle', mats: ['herb', 'grain'] },
  { k: 'axe', n: 'axe', mats: ['wood'] },
  { k: 'rod', n: 'fishing rod', mats: ['fish'] },
  { k: 'pick', n: 'pick', mats: ['crystal', 'ore', 'obsidian', 'star'] },
];
export const TOOL_TIERS = 3;
const TIER_N = ['', 'Iron', 'Steel', 'Runed'];
const ROD_N = ['', 'Simple', 'Sturdy', 'Runed']; // a rod isn't iron
export const TOOL_PRICE = [0, 30, 360]; // tier 1 in every town, tier 2 in the bigger ones; tier 3 is only made
const COST = [
  null,
  null,
  { mats: { ingot: 3, plank: 2 }, gold: 80, skill: 20 },
  { mats: { ingot: 4, plank: 2, obsidian: 2 }, gold: 220, skill: 45 },
];

export const toolId = (kind, tier) => `${kind}${tier}`;
export const toolFor = mat => TOOL_KINDS.find(t => t.mats.includes(mat)) || null;

// the 12 catalogue items: {id: item}. tier 9 keeps the best ones out of the shops.
export function toolItems() {
  const out = {};
  for (const T of TOOL_KINDS)
    for (let t = 1; t <= TOOL_TIERS; t++) {
      const id = toolId(T.k, t);
      out[id] = {
        id,
        n: `${(T.k === 'rod' ? ROD_N : TIER_N)[t]} ${T.n}`,
        slot: 'tool',
        ic: t > 1 ? `${T.k}_${t}` : T.k,
        price: TOOL_PRICE[t] || 0,
        lv: 1,
        tier: t < TOOL_TIERS ? t : 9,
        r: t - 1,
        fx: {},
        sw: 'tools',
        tool: T.k,
        tt: t,
      };
    }
  return out;
}
// the recipes for tiers 2 and 3, in the shape of CRAFT's. Known from the start: the skill and the town are the gate.
export function toolRecipes(workshops) {
  const out = {};
  for (const T of TOOL_KINDS)
    for (let t = 2; t <= TOOL_TIERS; t++) {
      const item = toolId(T.k, t),
        id = 'c-' + item,
        C = COST[t];
      out[id] = {
        id,
        n: `${(T.k === 'rod' ? ROD_N : TIER_N)[t]} ${T.n}`,
        ws: 'forge',
        tier: t,
        out: item,
        cnt: 1,
        mats: { ...C.mats },
        gold: C.gold,
        how: 'start',
        prof: workshops.forge?.prof || '',
        skill: C.skill,
        item,
        sw: 'tools',
        tool: T.k,
      };
    }
  return out;
}

// The best tool of a kind she owns: its tier, 0 for none.
export function toolTier(inv, kind) {
  let best = 0;
  for (const e of inv || []) {
    const id = typeof e === 'string' ? e : e?.id;
    for (let t = best + 1; t <= TOOL_TIERS; t++) if (id === toolId(kind, t)) best = t;
  }
  return best;
}

// What a spot asks for: the Map editor's own `req: {tool: 2}`, or by the material's tier. The starter lands need no
// tool, crystal and iron ore a first pick, obsidian and star crystal a second one.
export const toolNeed = spot => {
  const own = spot?.req?.tool;
  return typeof own === 'number' && isFinite(own)
    ? Math.max(0, Math.min(TOOL_TIERS, Math.round(own)))
    : Math.max(0, (spot?.tier || 1) - 1);
};
// AP a unit with this tool. A spot's own price is what the tool it is meant for pays: each tier better takes `step`
// off (never below 1), bare hands or a tool too small cost `step` more a tier.
export function toolAP(ap, need, have, step = 0.5) {
  const base = Math.max(1, need),
    cost = ap - (have - base) * step;
  return r1(Math.max(Math.min(1, ap), cost));
}
