// Home Quests: gear rules (ECONOMY.md G3a, stream E). Pure: no DOM, no Firebase, no globals.
// The item catalogue (ITEMS in shop.js) is passed in, so tests can use their own.
//
// A piece of gear is either
//   'chain'                              a catalogue id: rarity and item level come from the catalogue
//   {uid: 'chain#k3f9', id: 'chain', r: 2, ilvl: 10}   a piece of its own (crafted or improved), kept in
//                                        state.inv with its own rarity and level; state.equip holds its uid
// Old saves hold only catalogue ids, and code that knows only ITEMS skips the objects, so both stay readable.

// rarity, from Normal to Legendary. mult is the stat-point multiplier gear stats (G3b) will use.
export const RARITY = [
  { id: 'normal', n: 'Normal', c: '#a7a3ad', mult: 0 },
  { id: 'uncommon', n: 'Uncommon', c: '#4fc85a', mult: 1 },
  { id: 'rare', n: 'Rare', c: '#4a9bf0', mult: 1.3 },
  { id: 'epic', n: 'Epic', c: '#b77cf2', mult: 1.6 },
  { id: 'legendary', n: 'Legendary', c: '#ff8a2a', mult: 2 },
];
// the nine worn slots, in screen order. 'offhand' keeps its old id; 'armor' became 'chest'.
export const GEAR_SLOTS = [
  ['head', 'Head'],
  ['chest', 'Chest'],
  ['hands', 'Hands'],
  ['feet', 'Feet'],
  ['weapon', 'Weapon'],
  ['offhand', 'Shield'],
  ['trinket', 'Trinket'],
  ['pack', 'Pack'],
  ['tool', 'Tool'],
];
export const SLOT_NAME = Object.fromEntries(GEAR_SLOTS);
export const ARMOUR_SLOTS = ['head', 'chest', 'hands', 'feet'];
export const emptyEquip = () => Object.fromEntries(GEAR_SLOTS.map(([k]) => [k, '']));

// A stat gem ('gem_str1', plan 68) and the points it adds to the piece it is set in, by its tier
export const GEM_PTS = [0, 2, 4];
export function gemOf(id) {
  const m = /^gem_(str|end|flx|int|cre|cha)([12])$/.exec(id || '');
  return m ? { stat: m[1].toUpperCase(), tier: +m[2] } : null;
}

const rr = r => Math.max(0, Math.min(RARITY.length - 1, Math.round(+r || 0)));

// Bring a saved equip map up to the nine slots: the old 'armor' slot moves to 'chest'.
export function migrateEquip(eq) {
  const out = { ...emptyEquip(), ...(eq && typeof eq === 'object' ? eq : {}) };
  if ('armor' in out) {
    if (!out.chest && out.armor) out.chest = out.armor;
    delete out.armor;
  }
  return out;
}

// One piece, resolved against the catalogue: null if its base item is gone.
export function piece(entry, items) {
  const own = entry && typeof entry === 'object';
  const base = items[own ? entry.id : entry];
  if (!base) return null;
  const ilvl = Math.max(1, Math.round(+(own && entry.ilvl) || +base.ilvl || +base.lv || 1));
  return {
    key: own ? String(entry.uid || base.id) : base.id,
    id: base.id,
    n: base.n,
    ic: base.ic,
    slot: base.slot,
    fx: base.fx || {},
    look: base.look || '',
    st: Array.isArray(base.st) ? base.st : null, // the piece's own stats, else its slot's (SLOT_STAT)
    type: base.type || '',
    r: rr(own && entry.r !== undefined ? entry.r : base.r),
    ilvl,
    need: ilvl, // the hero's level needed to wear it
    ...(own && gemOf(entry.gem) ? { gem: entry.gem } : {}),
  };
}

// ---------- stat points (G3b, docs/plans/03-gear-stats.md) ----------
// each slot's home stat; a catalogue item can name its own with st: ['STR', 'END']
export const SLOT_STAT = {
  weapon: ['STR'],
  offhand: ['END'],
  head: ['INT'],
  chest: ['END'],
  hands: ['CRE'],
  feet: ['FLX'],
  trinket: ['CHA'],
  pack: ['STR'],
  tool: ['CRE'],
};
// Stat points on a piece: item level / div x the rarity multiplier, rounded, at least 1. Normal gear has none.
// Returns {STR: 2, END: 1}: one or two stats, the first getting the odd point. div 0 switches points off.
// A gem set in the piece adds its own points on top.
export function piecePoints(p, div = 5) {
  const out = ownPoints(p, div),
    g = p && +div > 0 && gemOf(p.gem);
  if (g) out[g.stat] = (out[g.stat] || 0) + GEM_PTS[g.tier];
  return out;
}
function ownPoints(p, div) {
  const mult = p ? RARITY[rr(p.r)].mult : 0;
  if (!mult || !(+div > 0)) return {};
  const n = Math.max(1, Math.round((p.ilvl / div) * mult));
  const stats = (p.st && p.st.length ? p.st : SLOT_STAT[p.slot] || []).slice(0, 2);
  if (!stats.length) return {};
  if (stats.length === 1 || n === 1) return { [stats[0]]: n };
  return { [stats[0]]: Math.ceil(n / 2), [stats[1]]: Math.floor(n / 2) };
}
// stat points from everything worn: {STR: 5, END: 3, ...}
export function gearPoints(state, items, div = 5) {
  const out = {};
  const w = wornPieces(state, items);
  for (const sl in w) {
    const pts = piecePoints(w[sl], div);
    for (const k in pts) out[k] = (out[k] || 0) + pts[k];
  }
  return out;
}

// Every piece the hero owns, once each (worn ones included), in the order they were got.
export function ownedPieces(state, items) {
  const seen = new Set(),
    out = [];
  for (const e of state.inv || []) {
    const p = piece(e, items);
    if (p && !seen.has(p.key)) {
      seen.add(p.key);
      out.push(p);
    }
  }
  // a worn catalogue item that never made it into inv (very old saves) still shows
  for (const k of Object.values(state.equip || {}))
    if (k && !seen.has(k) && items[k]) {
      seen.add(k);
      out.push(piece(k, items));
    }
  return out;
}

// slot -> worn piece (or null)
export function wornPieces(state, items) {
  const byKey = Object.fromEntries(ownedPieces(state, items).map(p => [p.key, p]));
  const eq = state.equip || {};
  return Object.fromEntries(GEAR_SLOTS.map(([sl]) => [sl, byKey[eq[sl]] || null]));
}

export const isWorn = (state, key) => !!key && Object.values(state.equip || {}).includes(key);

// Average item level of the gear worn (pack and tool don't count). 0 when nothing is worn.
export function avgIlvl(state, items) {
  const w = wornPieces(state, items);
  const ls = Object.entries(w)
    .filter(([sl, p]) => p && sl !== 'pack' && sl !== 'tool')
    .map(([, p]) => p.ilvl);
  return ls.length ? Math.floor(ls.reduce((a, b) => a + b, 0) / ls.length) : 0;
}

// fx of worn pieces that the catalogue lookup in fxSum() can't see (pieces of their own, keyed by uid)
export function ownPieceFx(state, items) {
  const fx = {};
  const w = wornPieces(state, items);
  for (const sl in w) {
    const p = w[sl];
    if (!p || p.key === p.id) continue;
    for (const k in p.fx) fx[k] = (fx[k] || 0) + p.fx[k];
  }
  return fx;
}

// Compare a piece with the one worn in its slot.
// dir: 'up' (better: higher item level, or same level and rarer, or the slot is empty), 'down', 'side'
// (same level and rarity, different bonuses) or 'same'. lines: every bonus either one has, {k, a, b}.
export function compare(a, b) {
  const keys = [...new Set([...Object.keys(a.fx), ...Object.keys((b && b.fx) || {})])];
  const lines = keys.map(k => ({ k, a: a.fx[k] || 0, b: (b && b.fx[k]) || 0 }));
  let dir;
  if (!b) dir = 'up';
  else if (a.key === b.key) dir = 'same';
  else if (a.ilvl !== b.ilvl) dir = a.ilvl > b.ilvl ? 'up' : 'down';
  else if (a.r !== b.r) dir = a.r > b.r ? 'up' : 'down';
  else dir = lines.every(l => l.a === l.b) ? 'same' : 'side';
  return { dir, lines };
}

// Sort pieces by slot (screen order), item level (high first) or rarity (high first); ties by level, then name.
export function sortPieces(list, by = 'slot') {
  const so = Object.fromEntries(GEAR_SLOTS.map(([k], i) => [k, i]));
  const key =
    {
      slot: p => [so[p.slot] ?? 99, -p.ilvl, -p.r],
      level: p => [-p.ilvl, -p.r, so[p.slot] ?? 99],
      rarity: p => [-p.r, -p.ilvl, so[p.slot] ?? 99],
    }[by] || (p => [so[p.slot] ?? 99]);
  return [...list].sort((x, y) => {
    const a = key(x),
      b = key(y);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return x.n.localeCompare(y.n);
  });
}

// A new piece of its own (for crafting and improving later, and the Test lab now)
export const newPiece = (id, r, ilvl, salt = Math.random().toString(36).slice(2, 7)) => ({
  uid: `${id}#${salt}`,
  id,
  r: rr(r),
  ilvl: Math.max(1, Math.round(+ilvl || 1)),
});
