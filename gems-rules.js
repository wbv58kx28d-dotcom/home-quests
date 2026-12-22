// Home Quests: stat gems (economy G5, docs/plans/68-tools-ferry-gems.md). Pure: no DOM, no Firebase, no globals.
// A gem is a material in the pack ('gem_str1'). Set into a Rare or better piece it is kept on the piece itself
// ({uid, id, r, ilvl, gem}), and gear-rules.js piecePoints() counts it. One gem a piece; it always comes back out.
import { GEM_PTS, gemOf, newPiece, piece } from './gear-rules.js';
import { STAT_KEYS, STAT_N } from './req-rules.js';

export const GEM_MIN_R = 2; // Rare
const GEM_SLOTS = ['head', 'chest', 'hands', 'feet', 'weapon', 'offhand', 'trinket'];
export const gemId = (stat, tier) => `gem_${stat.toLowerCase()}${tier}`;
export const gemName = id => {
  const g = gemOf(id);
  return g ? `${g.tier > 1 ? 'Bright ' : ''}${STAT_N[g.stat]} gem` : '';
};
export const GEM_IDS = STAT_KEYS.flatMap(k => GEM_PTS.slice(1).map((_, i) => gemId(k, i + 1)));

// The 12 recipes, in the shape of CRAFT's: a gem from crystal and obsidian, a bright one from a gem and star crystal.
export function gemRecipes(workshops) {
  const out = {};
  for (const k of STAT_KEYS)
    for (const t of [1, 2]) {
      const g = gemId(k, t),
        id = 'c-' + g;
      out[id] = {
        id,
        n: gemName(g),
        ws: 'glassworks',
        tier: t + 1,
        out: g,
        cnt: 1,
        mats: t === 1 ? { crystal: 3, obsidian: 1 } : { [gemId(k, 1)]: 1, crystal: 2, star: 2 },
        gold: t === 1 ? 80 : 240,
        how: 'start',
        prof: workshops.glassworks?.prof || '',
        skill: t === 1 ? 20 : 45,
        sw: 'gems',
        gem: g,
      };
    }
  return out;
}

// p: a resolved piece (gear-rules piece())
export const canHold = p => !!p && p.r >= GEM_MIN_R && GEM_SLOTS.includes(p.slot);

// Put a gem in a piece she owns ('' takes it out). key: the piece's key. Returns new {inv, equip, mats}, or null when
// it can't be done. A plain catalogue item becomes a piece of its own, so it can carry the gem, and stays worn. The gem
// that was in it goes back to the pack, even a full one.
export function setGem(key, gem, s, items, salt) {
  const list = s.inv || [],
    at = list.findIndex(e => (typeof e === 'string' ? e : e?.uid) === key),
    // a worn catalogue item from a very old save may be missing from inv
    entry = at >= 0 ? list[at] : items[key] ? key : null,
    p = entry && piece(entry, items);
  const mats = { ...(s.mats || {}) };
  if (!canHold(p) || (gem && (!gemOf(gem) || !(mats[gem] >= 1))) || (!gem && !p.gem)) return null;
  if (gem) {
    mats[gem] -= 1;
    if (mats[gem] < 1) delete mats[gem];
  }
  if (p.gem) mats[p.gem] = (+mats[p.gem] || 0) + 1;
  const { gem: _old, ...fresh } = typeof entry === 'string' ? newPiece(p.id, p.r, p.ilvl, salt) : entry;
  if (gem) fresh.gem = gem;
  const inv = at >= 0 ? list.map((e, i) => (i === at ? fresh : e)) : [...list, fresh];
  const equip = { ...(s.equip || {}) };
  for (const sl in equip) if (equip[sl] === key) equip[sl] = fresh.uid;
  return { inv, equip, mats };
}
