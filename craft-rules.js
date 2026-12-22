// Crafting maths (economy G2, stream E). Pure: no DOM, no Firebase, no globals. craft.js imports these;
// tests/craft.test.js checks them. Recipe data (CRAFT, WORKSHOPS, WORKSHOP_AT) lives in shop.js.
import { meets } from './req-rules.js';

// The workshop a profession's boss steps teach recipes for (Iron Path: the forge, like Tinkering)
export const PROF_WORKSHOPS = {
  tink: ['forge'],
  iron: ['forge'],
  cook: ['kitchen'],
  hearth: ['sawmill', 'tannery'],
  fellow: ['tailor'],
  lore: ['herbalist'],
  bard: ['glassworks'],
};

// Region materials: with crafting on, each region's monsters keep a small chance of this one (ECONOMY.md "Materials")
export const REGION_MAT = {
  vale: 'herb',
  wood: 'wood',
  coast: 'fish',
  plains: 'grain',
  crag: 'ore',
  ash: 'obsidian',
  peaks: 'star',
};
// what monsters drop with crafting on: their own parts, never the gathered materials
export const MONSTER_PARTS = ['fang', 'hide'];

// What a recipe asks of the hero, as a requirement (req-rules.js): its profession's skill
export const recipeReq = r => (r.skill ? { prof: { [r.prof]: r.skill } } : null);

const n0 = v => Math.max(0, Math.floor(+v || 0));

// The workshops open in a town, and the highest recipe tier each can make there. Tier 1 recipes can be made at
// Hearthstead (the `basic` town) or at the speciality town; tier 2 and above only at the speciality town.
export function workshopsIn(town, at, basic = 'hearth') {
  const out = {};
  for (const w of at[town] || []) out[w] = town === basic ? 1 : 3;
  return out;
}

// A place's workshops plus the ones that make only the basics (tier 1) there. What it already has keeps its tier.
export const withBasics = (own, basics) => ({ ...Object.fromEntries(basics.map(w => [w, 1])), ...own });

// Does the hero know this recipe? Starting recipes are always known.
export const knows = (r, known) => !!r && (r.how === 'start' || (known || []).includes(r.id));

// Everything that stands between the hero and making one: [] when it can be made.
// A recipe may name the town tier it needs (`at`) apart from its rarity tier (armour sets, plan 16).
// ctx: {known, mats, gold, skill, tierHere (the workshop's tier in this town, 0 when absent), owned (item ids),
//       itemOk(id) (false for an item whose slot is switched off), room (pack room left),
//       homeFull (a home piece she already has as many of as she may own)}
export function craftCheck(r, ctx) {
  const miss = [];
  if (!knows(r, ctx.known)) miss.push({ k: 'recipe' });
  if (!ctx.tierHere) miss.push({ k: 'workshop' });
  else if ((r.at ?? r.tier) > ctx.tierHere) miss.push({ k: 'town' });
  for (const e of meets({ prof: ctx.skill }, recipeReq(r)).missing)
    miss.push({ k: 'skill', need: e.need, have: n0(e.have) });
  for (const [m, n] of Object.entries(r.mats)) {
    const have = n0(ctx.mats?.[m]);
    if (have < n) miss.push({ k: 'mat', mat: m, need: n, have });
  }
  if (n0(ctx.gold) < r.gold) miss.push({ k: 'gold', need: r.gold, have: n0(ctx.gold) });
  if (r.kind === 'home') {
    // a piece for the home (plan 23) goes to the home, not the pack: no room needed, but she can own only so many
    if (ctx.homeFull) miss.push({ k: 'owned' });
  } else if (r.item) {
    if ((ctx.owned || []).includes(r.item)) miss.push({ k: 'owned' });
    if (ctx.itemOk && !ctx.itemOk(r.item)) miss.push({ k: 'off' });
  } else {
    const used = Object.values(r.mats).reduce((a, b) => a + b, 0);
    if (r.cnt - used > n0(ctx.room)) miss.push({ k: 'room' });
  }
  return miss;
}

// Which part of a workshop's own sheet a recipe goes in (plan 56), from craftCheck's answer: 'ready' to make now,
// 'need' (materials, gold, skill or room), 'learn', 'away' (known, but this town's workshop is too small) or
// 'have' (she owns one, or as many as she may).
export function recipeShelf(miss) {
  const has = k => miss.some(m => m.k === k);
  if (!miss.length) return 'ready';
  return has('recipe') ? 'learn' : has('owned') ? 'have' : has('town') || has('workshop') ? 'away' : 'need';
}

// What a material goes into (plan 58), as steps: [{mat, uses}]. The first step is everything that needs the
// material itself; each refined good made there (hide into leather) is a step of its own after it. A thing is listed
// once, at the first step that needs it. uses: [{mats, makes}], makes: the material it gives, '' for anything else.
export function matSteps(mat, uses) {
  const steps = [],
    queue = [mat],
    seen = new Set();
  while (queue.length) {
    const m = queue.shift();
    const list = uses.filter(u => u.mats[m] > 0 && !seen.has(u));
    list.forEach(u => seen.add(u));
    if (list.length) steps.push({ mat: m, uses: list });
    for (const u of list) if (u.makes && u.makes !== mat && !queue.includes(u.makes)) queue.push(u.makes);
  }
  return steps;
}

// Take the materials and gold, give the result. Returns a new {mats, gold, item, home} without changing its inputs.
// home: the piece a home recipe made (home.js adds it to the home when it hears the craft event).
export function craftApply(r, mats, gold) {
  const m = { ...(mats || {}) };
  for (const [k, n] of Object.entries(r.mats)) {
    m[k] = n0(m[k]) - n;
    if (m[k] <= 0) delete m[k];
  }
  const home = r.kind === 'home' ? r.out : '';
  if (!r.item && !home) m[r.out] = n0(m[r.out]) + r.cnt;
  return { mats: m, gold: n0(gold) - r.gold, item: r.item || '', ...(home ? { home } : {}) };
}

// The recipe a boss step in this profession teaches: the first earned one not yet known, lowest tier first,
// in list order. Null when there is none left.
export function nextRecipe(prof, craft, known) {
  const ws = PROF_WORKSHOPS[prof] || [];
  const k = new Set(known || []);
  return (
    Object.values(craft)
      .filter(r => r.how === 'boss' && ws.includes(r.ws) && !k.has(r.id))
      .sort((a, b) => a.tier - b.tier)[0] || null
  );
}

// Market prices (Crossroads Keep): it buys every material and sells tiers 1 and 2 only, dear.
// tier: the material's tier (0 for monster parts, 'r' for refined goods and meals)
export function marketPrice(tier, { sell = [2, 2, 4, 8], refined = 5, buy = [0, 10, 20] } = {}) {
  if (tier === 'r') return { sell: refined, buy: 0 };
  const t = n0(tier);
  return { sell: sell[t] ?? 0, buy: t >= 1 && t <= 2 ? (buy[t] ?? 0) : 0 };
}

// Monster loot with crafting on: 1 or 2 parts, and a chance (pct) of the region's own material
export function monsterLoot(region, rnd, pct = 15) {
  const got = {};
  for (let k = 1 + (rnd() < 0.5 ? 1 : 0); k > 0; k--) {
    const p = MONSTER_PARTS[Math.floor(rnd() * MONSTER_PARTS.length)];
    got[p] = (got[p] || 0) + 1;
  }
  const rm = REGION_MAT[region];
  if (rm && rnd() * 100 < pct) got[rm] = (got[rm] || 0) + 1;
  return got;
}
