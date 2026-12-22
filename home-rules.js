// The home (docs/plans/23-home.md, stream J): the catalogue, the rooms and their spots, the six steps, buying,
// placing and taking away, and where each piece is drawn. Pure: no DOM, no Firebase, no globals. home.js imports
// these; tests/home.test.js checks them. "Gold builds it, real life fills it" (Josh, 2026-12-17): nothing here
// costs or pays Stars.

import { bossWins } from './raid-rules.js';

// ---------- the catalogue ----------
// k: which spots take it (floor, rug, wall, top, garden, pond). sz: a floor or garden piece's footprint.
// w, h: the picture's size in art/home/. gold: bought at the Land office. garden: a floor piece that may also
// stand in the garden (pet things). step: the step that must be bought first (garden pieces need the garden).
// sw: a switch that must be on (pet things need pets). tp: a holder's top spot, px down from the picture's top.
// craft: [workshop, tier, materials, gold fee] for the pieces made at the workshops (H2).
// art: a delivered picture that stands in until this piece's own is drawn. per: 'room' = one in each indoor room.
// ps: where the pots of a plant shelf stand (plan 39): the bottom middle of each pot, px across from the
// picture's middle and down from its top, back to front (measured on art/home/plant_shelf.png's three steps).
// sw: 'nursery' pieces are sold only while that switch is on.
const P = (n, k, w, h, o = {}) => ({ n, k, w, h, ...o });
export const PIECES = {
  // bought, the plain set (H1)
  bed_plain: P('Plain bed', 'floor', 96, 96, { sz: 'bed', gold: 100 }),
  table_plain: P('Plain table', 'floor', 64, 64, { sz: 'mid', gold: 75, tp: 15 }),
  chair_plain: P('Plain chair', 'floor', 48, 48, { sz: 'small', gold: 50 }),
  stool: P('Stool', 'floor', 32, 32, { sz: 'small', gold: 25 }),
  shelf_plain: P('Plain shelf', 'floor', 64, 96, { sz: 'side', gold: 90, tp: 32 }),
  chest_plain: P('Storage chest', 'floor', 48, 48, { sz: 'small', gold: 75 }),
  rug_plain: P('Rag rug', 'rug', 96, 48, { gold: 50 }),
  candle: P('Candle', 'top', 32, 32, { gold: 25 }),
  plant_pot: P('Potted plant', 'top', 32, 32, { gold: 25 }),
  wall_picture: P('Hill painting', 'wall', 48, 48, { gold: 65 }),
  wall_shelf: P('Wall shelf', 'wall', 48, 48, { gold: 65, tp: 14 }),
  // the plant shelf (docs/plans/39-plant-nursery.md): holds three pots; plants.js draws and tends them
  plant_shelf: P('Plant shelf', 'floor', 64, 80, {
    sz: 'side',
    gold: 100,
    sw: 'nursery',
    per: 'room',
    ps: [
      [8, 28],
      [-1, 46],
      [-9, 65],
    ],
  }),
  // bought once she has the garden (H3)
  g_flowers: P('Flower bed', 'garden', 64, 64, { sz: 'side', gold: 65, step: 4 }),
  g_veg: P('Vegetable patch', 'garden', 64, 64, { sz: 'side', gold: 75, step: 4 }),
  g_lamp: P('Garden lamp', 'garden', 48, 80, { sz: 'small', gold: 75, step: 4 }),
  g_scarecrow: P('Scarecrow', 'garden', 48, 80, { sz: 'small', gold: 90, step: 4 }),
  g_bench: P('Garden bench', 'garden', 64, 64, { sz: 'side', gold: 100, step: 4 }),
  g_birdbath: P('Birdbath', 'garden', 48, 48, { sz: 'small', gold: 100, step: 4 }),
  g_tree: P('Apple tree', 'garden', 64, 96, { sz: 'side', gold: 125, step: 4 }),
  g_pond: P('Pond', 'pond', 64, 32, { gold: 150, step: 4 }),
  // bought while pets are on; they stand indoors or in the garden
  pet_bowl: P('Pet bowl', 'floor', 32, 32, { sz: 'small', gold: 25, garden: 1, sw: 'pets' }),
  pet_toy: P('Pet toy', 'floor', 32, 32, { sz: 'small', gold: 40, garden: 1, sw: 'pets' }),
  pet_bed: P('Pet basket', 'floor', 48, 48, { sz: 'small', gold: 75, garden: 1, sw: 'pets' }),
  // crafted at the workshops (H2). Tier 1 is known from the start and made in Hearthstead; tiers 2 and 3 are
  // taught by a real-life boss step in the workshop's skill (or bought) and made in its speciality town.
  plaque: P('Trophy plaque', 'wall', 48, 48, { craft: ['sawmill', 1, { plank: 1 }, 10] }),
  armour_stand: P('Armour stand', 'floor', 48, 80, { sz: 'small', craft: ['sawmill', 1, { plank: 2 }, 20] }),
  toy_chest: P('Toy chest', 'floor', 64, 64, { sz: 'side', craft: ['sawmill', 1, { plank: 2 }, 20] }),
  desk: P('Writing desk', 'floor', 64, 64, { sz: 'side', tp: 19, craft: ['sawmill', 1, { plank: 3 }, 25] }),
  table_oak: P('Oak table', 'floor', 64, 64, { sz: 'mid', tp: 14, craft: ['sawmill', 1, { plank: 4 }, 25] }),
  rocking_chair: P('Rocking chair', 'floor', 48, 48, {
    sz: 'small',
    craft: ['sawmill', 2, { plank: 3, leather: 1 }, 50],
  }),
  bookcase: P('Bookcase', 'floor', 64, 96, { sz: 'side', craft: ['sawmill', 2, { plank: 5 }, 60] }),
  wardrobe: P('Wardrobe', 'floor', 64, 96, { sz: 'side', craft: ['sawmill', 2, { plank: 6 }, 70] }),
  bed_carved: P('Carved bed', 'floor', 96, 96, { sz: 'bed', craft: ['sawmill', 3, { plank: 6, leather: 2 }, 120] }),
  cushions: P('Cushions', 'floor', 32, 32, { sz: 'small', craft: ['tailor', 1, { leather: 1, herb: 1 }, 15] }),
  banner: P('Star banner', 'wall', 48, 48, { craft: ['tailor', 1, { leather: 1, herb: 1 }, 20] }),
  rug_woven: P('Woven rug', 'rug', 96, 48, { craft: ['tailor', 1, { hide: 2, herb: 2 }, 25] }),
  armchair: P('Armchair', 'floor', 48, 48, { sz: 'small', craft: ['tailor', 2, { leather: 2, plank: 2 }, 60] }),
  tapestry: P('Tapestry', 'wall', 48, 48, { craft: ['tailor', 2, { leather: 2, crystal: 1 }, 70] }),
  lantern_iron: P('Iron lantern', 'top', 32, 32, { craft: ['forge', 1, { ingot: 1 }, 15] }),
  candelabra: P('Candelabra', 'floor', 48, 80, { sz: 'small', craft: ['forge', 1, { ingot: 2 }, 25] }),
  weapon_rack: P('Weapon rack', 'floor', 64, 96, { sz: 'side', craft: ['forge', 2, { plank: 3, ingot: 2 }, 60] }),
  stove: P('Iron stove', 'floor', 64, 64, { sz: 'side', craft: ['forge', 2, { ingot: 5 }, 80] }),
  fishbowl: P('Fishbowl', 'top', 32, 32, { craft: ['glassworks', 1, { crystal: 1, fish: 1 }, 20] }),
  lamp_glass: P('Glass lamp', 'top', 32, 32, { craft: ['glassworks', 1, { crystal: 2 }, 25] }),
  mirror: P('Mirror', 'wall', 48, 48, { craft: ['glassworks', 2, { crystal: 2, ingot: 1 }, 60] }),
  window_stained: P('Stained glass', 'wall', 48, 48, { craft: ['glassworks', 3, { crystal: 3, star: 1 }, 120] }),
  fruit_bowl: P('Fruit bowl', 'top', 32, 32, { craft: ['kitchen', 1, { grain: 1, plank: 1 }, 10] }),
  pie: P('Pie', 'top', 32, 32, { craft: ['kitchen', 1, { grain: 2, herb: 1 }, 10] }),
  herb_bundle: P('Drying herbs', 'wall', 48, 48, { craft: ['herbalist', 1, { herb: 3 }, 10] }),
  potion_shelf: P('Potion shelf', 'wall', 48, 48, {
    craft: ['herbalist', 2, { herb: 3, plank: 1, crystal: 1 }, 50],
  }),
  // earned in the game (H4): never bought. A region's decoration when its story is finished; the cup at the 25th
  // battle won after the home was bought
  deco_vale: P('Hearth lantern', 'floor', 48, 48, { sz: 'small', ks: 'story' }),
  deco_wood: P('Glowing log', 'floor', 48, 48, { sz: 'small', ks: 'story' }),
  deco_coast: P('Ship in a bottle', 'top', 48, 48, { ks: 'story' }),
  deco_plains: P('Harvest wreath', 'wall', 48, 48, { ks: 'story' }),
  deco_crag: P('Crystal geode', 'floor', 48, 48, { sz: 'small', ks: 'story' }),
  deco_ash: P('Obsidian brazier', 'floor', 48, 48, { sz: 'small', ks: 'story' }),
  deco_peaks: P('Star globe', 'top', 48, 48, { ks: 'story' }),
  trophy_cup: P('Trophy cup', 'top', 32, 32, { ks: 'battle' }),
  // one for each different family raid boss beaten (plan 52, R4): the trophy plaque with that boss on it
  boss_plaque: P('Boss trophy', 'wall', 48, 48, { ks: 'raid', art: 'plaque' }),
  // keepsakes from real life (H4): never bought, never crafted. ks: the switch that has to be on.
  books_1: P('My bookshelf', 'floor', 48, 48, { sz: 'small', ks: 'library' }),
  books_2: P('My bookshelf', 'floor', 48, 48, { sz: 'small', ks: 'library' }),
  books_3: P('My bookshelf', 'floor', 48, 48, { sz: 'small', ks: 'library' }),
  family_dish: P('Family dish', 'top', 32, 32, { ks: 'recipes' }),
  ribbon_frame: P('Goal ribbon', 'wall', 48, 48, { ks: 'kidgoals' }),
  reward_frame: P('Reward picture', 'wall', 48, 48, { ks: 'reward' }),
  sill_plant_1: P('My plant', 'top', 32, 32, { ks: 'days' }),
  sill_plant_2: P('My plant', 'top', 32, 32, { ks: 'days' }),
  sill_plant_3: P('My plant', 'top', 32, 32, { ks: 'days' }),
  sill_plant_4: P('My plant', 'top', 32, 32, { ks: 'days' }),
  star_shelf: P('Star jar shelf', 'wall', 48, 48, { ks: 'stars' }),
  lesson_medals_1: P('Medal board', 'wall', 48, 48, { ks: 'lessons' }),
  lesson_medals_2: P('Medal board', 'wall', 48, 48, { ks: 'lessons' }),
  lesson_medals_3: P('Medal board', 'wall', 48, 48, { ks: 'lessons' }),
  path_banner_knight: P('Knight’s banner', 'wall', 48, 48, { ks: 'paths' }),
  path_banner_ranger: P('Ranger’s banner', 'wall', 48, 48, { ks: 'paths' }),
  path_banner_mage: P('Mage’s banner', 'wall', 48, 48, { ks: 'paths' }),
  music_stand: P('Music stand', 'floor', 48, 80, { sz: 'small', ks: 'songbook' }),
  routine_chart: P('Routine chart', 'wall', 48, 48, { ks: 'routines' }),
  reading_lamp: P('Reading lamp', 'top', 32, 32, { ks: 'readtime' }),
};
export const OWN_MAX = 4; // of any bought or crafted piece
export const isHolder = id => !!PIECES[id]?.tp;
// the picture file a piece is drawn with (its own, or a stand-in until its art lands)
export const artOf = id => PIECES[id]?.art || id;

// the words for where a piece goes, for the shop, the workshops and the picker
export const pieceWhere = id => {
  const p = PIECES[id];
  if (!p) return '';
  if (p.k === 'wall') return 'Hangs on a wall';
  if (p.k === 'top') return 'Sits on a table, a shelf or the windowsill';
  if (p.k === 'rug') return 'A rug for the middle of the floor';
  if (p.k === 'pond') return 'For the middle of the garden';
  if (p.k === 'garden') return 'Grows or stands in the garden';
  if (p.ps) return 'Holds three plant pots. One for each room, against a wall';
  const big = { bed: 'Needs the back corner', mid: 'Needs a big spot', side: 'Stands against a wall' }[p.sz];
  return [big || 'Fits any floor spot', p.garden ? 'or in the garden' : ''].filter(Boolean).join(', ');
};

// ---------- the steps ----------
// Six over the year, bought in order at the Land office. lv: the hero level as she sees it. Every number is a
// starting value: home.js passes the live ones from settings (levelKey(i), homeGold1-6).
export const STEPS = [
  { room: 'm', lv: 10, gold: 150, pic: 'home_1' },
  { room: 'k', lv: 28, gold: 200, pic: 'home_2' },
  { room: 'b', lv: 36, gold: 300, pic: 'home_3' },
  { room: 'g', lv: 42, gold: 200, pic: 'home_3' },
  { room: 's', lv: 48, gold: 400, pic: 'home_3' },
  { room: 't', lv: 54, gold: 600, pic: 'home_4' },
];
// The level at which the "for sale" card and the Land office's sign appear, two before the cottage
export const TEASE_LV = 8;
// The settings key for a step's level. Admin saves every setting at once, so a family that has saved anything
// holds the old cottage level (20) under homeLv1, and the old card level under homeTeaseLv. When the cottage
// moved to level 10 both got new names (cottageLv, cottageTeaseLv), so the new level reaches everyone.
export const levelKey = i => (i ? 'homeLv' + (i + 1) : 'cottageLv');
export const stepsWith = (cfg = {}) =>
  STEPS.map((s, i) => ({
    ...s,
    lv: Number.isFinite(+cfg.lv?.[i]) && cfg.lv[i] !== '' ? +cfg.lv[i] : s.lv,
    gold: Number.isFinite(+cfg.gold?.[i]) && cfg.gold[i] !== '' ? +cfg.gold[i] : s.gold,
  }));

// ---------- the rooms and their spots ----------
// Every backdrop is 384×216 on one room box: a floor diamond 8 tiles along the right-hand wall and 6 along the
// left-hand wall, a tile a 32×16 diamond. A floor point is (a, b): a tiles along the left wall from the back
// corner, b along the right wall. On screen it is (BX − 16a + 16b, BY + 8a + 8b) (art-src/requests/isocheck.py).
export const BX = 192,
  BY = 97;
export const pt = (a, b) => [BX - 16 * a + 16 * b, BY + 8 * a + 8 * b];
// sill: the bottom middle of a top piece on the windowsill, measured on each backdrop
export const ROOMS = {
  m: { n: 'Main room', bg: 'room_main', walls: ['w1', 'w2', 'w3'], sill: [287, 113] },
  k: { n: 'Kitchen', bg: 'room_kitchen', walls: ['w1', 'w2', 'w3'], sill: [289, 111] },
  b: { n: 'Bedroom', bg: 'room_bed', walls: ['w1', 'w2'], sill: [248, 99] },
  g: { n: 'Garden', bg: 'garden', garden: true },
  s: { n: 'Study', bg: 'room_study', walls: ['w1', 'w2', 'w3'], sill: [279, 119] },
  t: { n: 'Tower room', bg: 'room_tower', walls: ['w1', 'w2'], sill: [285, 111] },
};
export const ROOM_ORDER = STEPS.map(s => s.room);
// Floor spots: (a, b) the spot's back corner; al its length along the wall it backs onto, ou how far it comes out;
// m: backs onto the right wall (the picture is mirrored); c: stands free, the piece centred both ways.
const SIZE = { small: [1, 1], side: [2, 1], mid: [2, 2], bed: [2, 4] };
const RANK = { small: 1, side: 2, mid: 3, bed: 4 };
const FLOOR = {
  f1: { a: 0, b: 0, al: 2, ou: 4, max: 'bed', say: 'In the back corner' },
  f2: { a: 2.5, b: 0, al: 2, ou: 1, max: 'side', say: 'By the left wall' },
  f3: { a: 0, b: 4.5, al: 2, ou: 1, max: 'side', m: 1, say: 'By the right wall' },
  f4: { a: 2.5, b: 5, al: 2, ou: 2, max: 'mid', c: 1, say: 'In the middle' },
  f5: { a: 3, b: 3.7, al: 1, ou: 1, max: 'small', c: 1, say: 'Beside the middle' },
  f6: { a: 4.8, b: 6.8, al: 1, ou: 1, max: 'small', m: 1, c: 1, say: 'In the front corner' },
};
// wall spots: the middle of the piece, `at` tiles along its wall, `up` px above the floor line
const WALL = {
  w1: { side: 'L', at: 1.25, up: 52, say: 'Left wall, at the back' },
  w2: { side: 'L', at: 3.45, up: 52, say: 'Left wall, at the front' },
  w3: { side: 'R', at: 2.25, up: 52, m: 1, say: 'Right wall' },
};
// the spots of one room, back to front where order matters (rug first, then walls, then the floor)
export function roomSpots(r) {
  const R = ROOMS[r];
  if (!R) return [];
  const out = [];
  if (R.garden) {
    out.push({ id: r + '.pond', room: r, k: 'pond', a: 4.5, b: 4.5, say: 'The middle of the garden' });
    for (const [k, f] of Object.entries(FLOOR))
      out.push({ ...f, id: `${r}.${k}`, room: r, k: 'garden', ...(k === 'f1' ? { c: 1 } : {}) });
    return out;
  }
  out.push({ id: r + '.rug', room: r, k: 'rug', a: 5, b: 5, say: 'The middle of the floor' });
  for (const w of R.walls) out.push({ ...WALL[w], id: `${r}.${w}`, room: r, k: 'wall' });
  out.push({ id: r + '.sill', room: r, k: 'top', sill: 1, say: 'On the windowsill' });
  for (const [k, f] of Object.entries(FLOOR)) out.push({ ...f, id: `${r}.${k}`, room: r, k: 'floor' });
  return out;
}

// ---------- the save ----------
// state.home: { t: steps bought (0-6), own: {piece: count}, put: {spot: piece}, fr: [], n: {}, ks: {} }.
// H4: ks = keepsakes and earned pieces she has ({piece: count}, never shrinks); fr = the reward of each reward
// frame ({p: picture, i: emoji}); n = tallies counted from when the home was bought ({win, star, rt, rtd, at}).
export const HOME_DEFAULTS = () => ({ t: 0, own: {}, put: {}, fr: [], n: {}, ks: {} });
export function homeOf(s) {
  let h = s && s.home;
  if (!h || typeof h !== 'object' || Array.isArray(h)) h = HOME_DEFAULTS();
  h.t = Math.max(0, Math.min(STEPS.length, Math.floor(+h.t || 0)));
  if (!h.own || typeof h.own !== 'object' || Array.isArray(h.own)) h.own = {};
  if (!h.put || typeof h.put !== 'object' || Array.isArray(h.put)) h.put = {};
  if (!Array.isArray(h.fr)) h.fr = [];
  if (!h.n || typeof h.n !== 'object' || Array.isArray(h.n)) h.n = {};
  if (!h.ks || typeof h.ks !== 'object' || Array.isArray(h.ks)) h.ks = {};
  if (s) s.home = h;
  return h;
}
// plants growing on a plant shelf at this spot (state.home.pl.at, plan 39): it can't be taken away until they move
export const plantsOn = (h, spotId) => Object.keys(h?.pl?.at || {}).filter(k => k.startsWith(spotId + '.p')).length;
const indoor = h => roomsOf(h).filter(r => !ROOMS[r].garden);
// how many of a piece she may own: 4, or one for each indoor room for a per-room piece
export const maxOwn = (h, id) => (PIECES[id]?.per === 'room' ? Math.max(1, indoor(h).length) : OWN_MAX);
export const roomsOf = h => ROOM_ORDER.slice(0, Math.max(0, Math.min(STEPS.length, +h?.t || 0)));
const base = v => String(v || '').split(':')[0];
export const placedCount = (h, id) => Object.values(h?.put || {}).filter(v => base(v) === id).length;
// what she has of a piece: bought or crafted (own) plus keepsakes earned (ks)
export const ownCount = (h, id) =>
  Math.max(0, Math.floor(+h?.own?.[id] || 0)) + Math.max(0, Math.floor(+h?.ks?.[id] || 0));
// owned minus placed, never below zero
export const freeCount = (h, id) => Math.max(0, ownCount(h, id) - placedCount(h, id));

// the spots she has: every room she owns, plus the top spot of each holder placed in them
export function spotsOf(h) {
  const out = [];
  for (const r of roomsOf(h))
    for (const s of roomSpots(r)) {
      out.push(s);
      const v = base(h.put?.[s.id]);
      if (isHolder(v))
        out.push({ id: s.id + '.t', room: r, k: 'top', on: s.id, m: s.m, say: `On the ${PIECES[v].n.toLowerCase()}` });
    }
  return out;
}
export const spotOf = (h, id) => spotsOf(h).find(s => s.id === id) || null;

export function fits(id, spot) {
  const p = PIECES[id];
  if (!p || !spot) return false;
  if (spot.k === 'floor' || spot.k === 'garden') {
    const kindOk = spot.k === 'floor' ? p.k === 'floor' : p.k === 'garden' || !!p.garden;
    return kindOk && (RANK[p.sz] || 9) <= (RANK[spot.max] || 0);
  }
  return p.k === spot.k;
}

// Take away what is on a spot; a holder's top piece comes off with it. Returns the spot ids emptied.
// A plant shelf with plants growing on it stays where it is ("Move the plants first"), unless force is set
// (tidy, after a room or a piece was cleared in the Test lab: its plants go with it).
export function takeAway(h, spotId, force) {
  const gone = [];
  if (plantsOn(h, spotId)) {
    if (!force) return gone;
    for (const k of Object.keys(h.pl.at)) if (k.startsWith(spotId + '.p')) delete h.pl.at[k];
  }
  if (h.put[spotId + '.t'] !== undefined) {
    delete h.put[spotId + '.t'];
    gone.push(spotId + '.t');
  }
  if (h.put[spotId] !== undefined) {
    delete h.put[spotId];
    gone.push(spotId);
  }
  return gone;
}
// Put a piece on a spot she has, swapping out what was there. False if it doesn't fit or none is free.
// bosses: the raid bosses she has beaten, for a boss trophy.
export function place(h, spotId, id, bosses = []) {
  const spot = spotOf(h, spotId);
  if (!spot || !fits(id, spot)) return false;
  const was = base(h.put[spotId]);
  if (was === id) return true;
  if (freeCount(h, id) < 1 || plantsOn(h, spotId)) return false;
  // a per-room piece: not a second one in the same room
  if (
    PIECES[id].per === 'room' &&
    Object.keys(h.put).some(k => k !== spotId && k.split('.')[0] === spot.room && base(h.put[k]) === id)
  )
    return false;
  // a holder swapped for another holder keeps what was on top of it
  const top = isHolder(was) && isHolder(id) ? h.put[spotId + '.t'] : undefined;
  takeAway(h, spotId);
  const fr = id === 'reward_frame' ? nextFrame(h) : -1,
    x = id === 'boss_plaque' ? nextBoss(h, bosses) : fr >= 0 ? fr : '';
  h.put[spotId] = x === '' ? id : `${id}:${x}`;
  if (top !== undefined) h.put[spotId + '.t'] = top;
  return true;
}
// Drop anything placed that no longer has its spot, its piece or a fit (a room or a piece cleared in the Test lab)
export function tidy(h) {
  const ok = Object.fromEntries(spotsOf(h).map(s => [s.id, s]));
  let n = 0;
  for (const k of Object.keys(h.put))
    if (h.put[k] !== undefined && (!ok[k] || !fits(base(h.put[k]), ok[k]))) {
      takeAway(h, k, true);
      n++;
    }
  for (const id of Object.keys(h.own))
    while (placedCount(h, id) > ownCount(h, id)) {
      const k = Object.keys(h.put)
        .reverse()
        .find(s => base(h.put[s]) === id);
      takeAway(h, k, true);
      n++;
    }
  return n;
}

// ---------- buying ----------
// {ok, step, why: 'done' | 'level' | 'gold', need}. lv: her hero level as she sees it.
export function canBuyStep(h, lv, gold, cfg) {
  const st = stepsWith(cfg),
    t = +h?.t || 0;
  if (t >= st.length) return { ok: false, why: 'done' };
  const step = st[t];
  if ((+lv || 0) < step.lv) return { ok: false, step, why: 'level', need: step.lv };
  if ((+gold || 0) < step.gold) return { ok: false, step, why: 'gold', need: step.gold };
  return { ok: true, step };
}
// The next step: one more room. The cottage comes with a plain bed and a candle, already in place.
export function buyStep(h) {
  if (h.t >= STEPS.length) return null;
  h.t++;
  if (h.t === 1) {
    h.own.bed_plain = ownCount(h, 'bed_plain') + 1;
    h.own.candle = ownCount(h, 'candle') + 1;
    if (!h.put['m.f1']) h.put['m.f1'] = 'bed_plain';
    if (!h.put['m.sill']) h.put['m.sill'] = 'candle';
  }
  return ROOM_ORDER[h.t - 1];
}
// What the Land office sells to this home: the plain set, garden pieces once she has the garden, pet things
// while pets are on. o.pets: the pets switch.
export const shopPieces = (h, o = {}) =>
  Object.keys(PIECES).filter(id => {
    const p = PIECES[id];
    return p.gold && (!p.step || (+h?.t || 0) >= p.step) && (!p.sw || !!o[p.sw]);
  });
export const priceOf = (id, pct = 100) =>
  Math.max(1, Math.round(((PIECES[id]?.gold || 0) * (Number.isFinite(+pct) ? +pct : 100)) / 100));
// '' when it can be bought; otherwise why not: 'cottage', 'step', 'max', 'gold', 'unknown'
export function buyPieceWhy(h, id, gold, price) {
  const p = PIECES[id];
  if (!p || !p.gold) return 'unknown';
  if (!(+h?.t > 0)) return 'cottage';
  if (p.step && h.t < p.step) return 'step';
  if (ownCount(h, id) >= maxOwn(h, id)) return 'max';
  if ((+gold || 0) < price) return 'gold';
  return '';
}
export const addPiece = (h, id) => {
  h.own[id] = ownCount(h, id) + 1;
  return h.own[id];
};

// ---------- crafted pieces (H2) ----------
// The recipes, in CRAFT's shape (shop.js), marked kind 'home': made like any recipe, but the piece goes to the
// home instead of the pack. skills: the profession skill each tier needs (shop.js CRAFT_SKILL).
export function homeRecipes(workshops, skills = [0, 0, 20, 45]) {
  const out = {};
  for (const [id, p] of Object.entries(PIECES)) {
    if (!p.craft) continue;
    const [ws, tier, mats, gold] = p.craft;
    out['h-' + id] = {
      id: 'h-' + id,
      n: p.n,
      ws,
      tier,
      out: id,
      cnt: 1,
      mats: { ...mats },
      gold,
      how: tier === 1 ? 'start' : 'boss',
      prof: workshops?.[ws]?.prof || '',
      skill: skills[tier] || 0,
      kind: 'home',
    };
  }
  return out;
}

// ---------- drawing ----------
// Where a piece's footprint has its lowest corner, on a floor spot: along the spot's wall, centred, flush to the
// wall (or centred both ways for a spot that stands free)
export function anchor(spot, id) {
  const p = PIECES[id];
  if (spot.k === 'rug' || spot.k === 'pond') return [spot.a, spot.b];
  const [fa, fo] = SIZE[p?.sz] || SIZE.small;
  const along = (spot.al + fa) / 2,
    out = spot.c ? (spot.ou + fo) / 2 : fo;
  return spot.m ? [spot.a + out, spot.b + along] : [spot.a + along, spot.b + out];
}
// Where the companion is at home (H5): on its basket in whichever room that stands (the first one, in room order),
// or by the main room's door when it has none. {room, bed: spot id or '', at: [a, b] when it stands on the floor}
export const PET_AT = [5.7, 1];
export const PET_UP = 8; // how far above the basket's lowest corner its feet are
export function petPlace(h) {
  const bed = spotsOf(h).find(s => base(h.put[s.id]) === 'pet_bed');
  return bed ? { room: bed.room, bed: bed.id, at: null } : { room: ROOM_ORDER[0], bed: '', at: PET_AT };
}
// Another hero's home, to look at (H5): a tidied copy of what their save holds, or null when they have none.
// A copy, because homeOf() and tidy() write to what they are given and a visit never changes anyone's save.
export function visitHome(theirs) {
  if (!theirs || typeof theirs !== 'object') return null;
  const h = homeOf({ home: JSON.parse(JSON.stringify(theirs)) });
  if (!h.t) return null;
  tidy(h);
  return h;
}
// The pieces of one room as pictures to draw, in order: {spot, id, x, y, w, h, m, shadow?}. x, y: the picture's
// top left in the 384×216 room. Floor pieces are drawn back to front by their lowest corner; the hero (hero: [a, b])
// is drawn among them as {spot: 'hero', x, y} at the bottom middle of the sprite, and so is the companion
// (pet: petPlace()'s answer) as {spot: 'pet', x, y}: on its basket, or standing on the floor.
export function layout(h, room, hero, pet) {
  const spots = spotsOf(h).filter(s => s.room === room),
    byId = Object.fromEntries(spots.map(s => [s.id, s])),
    flat = [],
    walls = [],
    floor = [],
    tops = {};
  const R = ROOMS[room];
  const draw = s => {
    const id = base(h.put[s.id]),
      p = PIECES[id];
    if (!p) return null;
    if (s.k === 'rug' || s.k === 'pond') {
      const [x, y] = pt(...anchor(s, id));
      return { spot: s.id, id, x: x - p.w / 2, y: y - p.h, w: p.w, h: p.h, m: 0 };
    }
    if (s.k === 'wall') {
      const [x, y] = s.side === 'R' ? pt(0, s.at) : pt(s.at, 0);
      return { spot: s.id, id, x: x - p.w / 2, y: y - s.up - p.h / 2, w: p.w, h: p.h, m: s.m ? 1 : 0 };
    }
    if (s.sill) {
      const [x, y] = R.sill || [0, 0];
      return { spot: s.id, id, x: x - p.w / 2, y: y - p.h, w: p.w, h: p.h, m: 0 };
    }
    const [a, b] = anchor(s, id),
      [x, y] = pt(a, b),
      [fa, fo] = SIZE[p.sz] || SIZE.small,
      [ea, eb] = s.m ? [fo, fa] : [fa, fo];
    // the shadow: the footprint's diamond on the floor
    const sh = [pt(a - ea, b - eb), pt(a - ea, b), pt(a, b), pt(a, b - eb)];
    return { spot: s.id, id, x: x - p.w / 2, y: y - p.h, w: p.w, h: p.h, m: s.m ? 1 : 0, z: a + b, shadow: sh };
  };
  for (const s of spots) {
    if (s.on) continue;
    const d = draw(s);
    if (!d) continue;
    if (s.k === 'rug' || s.k === 'pond') flat.push(d);
    else if (s.k === 'wall') walls.push(d);
    else if (s.sill) walls.push(d);
    else floor.push(d);
  }
  // a holder's top piece sits on the holder's top, centred, and flips with it
  const topAt = {};
  for (const s of spots) {
    if (!s.on) continue;
    const under = [...walls, ...floor].find(d => d.spot === s.on);
    if (!under) continue;
    const top = under.y + (PIECES[under.id].tp || 0),
      cx = under.x + under.w / 2;
    topAt[s.id] = [cx, top];
    const id = base(h.put[s.id]),
      p = PIECES[id];
    if (p) tops[s.on] = { spot: s.id, id, x: cx - p.w / 2, y: top - p.h, w: p.w, h: p.h, m: under.m };
  }
  if (hero) {
    const [x, y] = pt(...hero);
    floor.push({ spot: 'hero', x, y, z: hero[0] + hero[1] });
  }
  if (pet?.room === room) {
    const bed = floor.find(d => d.spot === pet.bed);
    // a hair in front of its basket, so nothing is drawn between the two
    if (bed) floor.push({ spot: 'pet', x: bed.x + bed.w / 2, y: bed.y + bed.h - PET_UP, z: bed.z + 0.01 });
    else {
      const [x, y] = pt(...pet.at);
      floor.push({ spot: 'pet', x, y, z: pet.at[0] + pet.at[1] });
    }
  }
  floor.sort((p, q) => p.z - q.z);
  const out = [...flat];
  for (const d of [...walls, ...floor]) {
    out.push(d);
    if (tops[d.spot]) out.push(tops[d.spot]);
  }
  return { list: out, spots: byId, topAt };
}
// The outline a spot shows on the picture (an empty spot is a soft dashed diamond; a wall spot a slanted square),
// as SVG polygon points in the 384×216 room
// topAt: layout()'s holder tops, for a top spot
export function spotShape(spot, topAt = {}) {
  const R = ROOMS[spot.room] || {};
  const pts = q => q.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' ');
  const small = ([x, y]) =>
    pts([
      [x - 10, y - 4],
      [x, y - 9],
      [x + 10, y - 4],
      [x, y + 1],
    ]);
  if (spot.on) return topAt[spot.id] ? small(topAt[spot.id]) : '';
  if (spot.k === 'rug') return pts([pt(2, 2), pt(2, 5), pt(5, 5), pt(5, 2)]);
  if (spot.k === 'pond') return pts([pt(2.5, 2.5), pt(2.5, 4.5), pt(4.5, 4.5), pt(4.5, 2.5)]);
  if (spot.k === 'wall') {
    const [x, y] = spot.side === 'R' ? pt(0, spot.at) : pt(spot.at, 0),
      s = spot.side === 'R' ? -1 : 1,
      cy = y - spot.up;
    // 32 px wide, 32 tall, its top and bottom edges running with the wall (1 down for 2 across)
    return pts([
      [x - 16, cy - 16 + 8 * s],
      [x + 16, cy - 16 - 8 * s],
      [x + 16, cy + 16 - 8 * s],
      [x - 16, cy + 16 + 8 * s],
    ]);
  }
  if (spot.sill) return small(R.sill || [0, 0]);
  const a0 = spot.a,
    b0 = spot.b,
    [ea, eb] = spot.m ? [spot.ou, spot.al] : [spot.al, spot.ou];
  return pts([pt(a0, b0), pt(a0, b0 + eb), pt(a0 + ea, b0 + eb), pt(a0 + ea, b0)]);
}

// ---------- keepsakes and earned pieces (H4) ----------
// One piece that grows: she has only its newest stage, and a placed older stage turns into it
export const SERIES = [
  ['books_1', 'books_2', 'books_3'],
  ['sill_plant_1', 'sill_plant_2', 'sill_plant_3', 'sill_plant_4'],
  ['lesson_medals_1', 'lesson_medals_2', 'lesson_medals_3'],
];
const seriesOf = id => SERIES.find(l => l.includes(id)) || null;
// starting values, in settingDefaults (home.js) under these names
export const KEEP_DEFAULTS = {
  homeBooks: [1, 4, 10], // finished books for each bookshelf stage
  homeDays: [1, 10, 30, 60], // active days for each plant stage
  homeMedalRungs: 5, // rungs up a lesson ladder for a subject's medal
  homeStarShelf: 25, // Stars from real life after the home was bought
  homeCupWins: 25, // battles won after the home was bought
  homeRoutineDays: 20, // days with a finished morning or evening routine
  homeReadMin: 600, // reading minutes in all
  homeGoalFrames: 4, // ribbon frames at most
  homeRewardFrames: 6, // reward frames at most
};
const stage = (n, steps) => steps.filter(x => (+n || 0) >= x).length; // 0 = none yet
const kcfg = c => ({ ...KEEP_DEFAULTS, ...Object.fromEntries(Object.entries(c || {}).filter(([, v]) => v != null)) });
const arr = (v, d) =>
  Array.isArray(v) && v.length === d.length && v.every(x => Number.isFinite(+x)) ? v.map(Number) : d;
// What the save says she has earned, worked out fresh: {piece: count}. on(switch) says which switches are on.
// x: what the save can't say by itself: {rungs: {subject: rung index}} (lessons work out their rung with a grown-up's
// pick from Admin), {classes: [ids]} for the banners.
export function keepsakes(s, h, on = () => true, c = {}, x = {}) {
  const C = kcfg(c),
    out = {},
    n = h?.n || {};
  const books = arr(c.homeBooks, KEEP_DEFAULTS.homeBooks),
    days = arr(c.homeDays, KEEP_DEFAULTS.homeDays);
  if (on('library')) {
    const b = stage((s?.books || []).filter(x => x && x.done).length, books);
    if (b) out['books_' + b] = 1;
  }
  if (on('recipes') && Object.values(s?.cooked || {}).some(v => +v > 0)) out.family_dish = 1;
  if (on('kidgoals')) {
    const fin = new Set(s?.fin || []);
    const g = Math.min(+C.homeGoalFrames, (s?.accepted || []).filter(id => fin.has(id)).length);
    if (g) out.ribbon_frame = g;
  }
  if ((h?.fr || []).length) out.reward_frame = Math.min(+C.homeRewardFrames, h.fr.length);
  if (on('activedays')) {
    const p = stage(Object.keys(s?.days || {}).length, days);
    if (p) out['sill_plant_' + p] = 1;
  }
  if ((+n.star || 0) >= +C.homeStarShelf) out.star_shelf = 1;
  if ((+n.win || 0) >= +C.homeCupWins) out.trophy_cup = 1;
  if (on('raid')) {
    const b = Object.keys(bossWins(s)).length;
    if (b) out.boss_plaque = b;
  }
  if (on('story')) for (const r of s?.map?.story?.done || []) if (PIECES['deco_' + r]) out['deco_' + r] = 1;
  if (on('lessons')) {
    const m = Object.values(x.rungs || {}).filter(i => (+i || 0) >= +C.homeMedalRungs).length;
    if (m) out['lesson_medals_' + Math.min(3, m)] = 1;
  }
  if (on('paths'))
    for (const k of ['knight', 'ranger', 'mage']) if ((+s?.paths?.[k]?.ch || 0) >= 1) out['path_banner_' + k] = 1;
  if (on('songbook') && (s?.songs || []).some(x => x && x.st === 'perf')) out.music_stand = 1;
  if (on('routines') && (+n.rt || 0) >= +C.homeRoutineDays) out.routine_chart = 1;
  if (on('readtime') && (+s?.read?.all || 0) >= +C.homeReadMin) out.reading_lamp = 1;
  return out;
}
// Add what she has earned to h.ks. Nothing is taken back: a count only grows, and a piece that grows (SERIES)
// keeps its newest stage, with any placed older stage turned into it. Returns the pieces that are new.
export function earn(h, got) {
  const fresh = [];
  const ks = h.ks || (h.ks = {});
  for (const [id, n] of Object.entries(got || {})) {
    if (!PIECES[id]) continue;
    const L = seriesOf(id);
    if (L) {
      const have = L.findIndex(x => ks[x] > 0),
        want = L.indexOf(id);
      if (have >= want) continue;
      for (const x of L) delete ks[x];
      ks[id] = 1;
      for (const [k, v] of Object.entries(h.put)) if (L.includes(base(v))) h.put[k] = id;
      fresh.push(id);
      continue;
    }
    if ((+ks[id] || 0) < n) {
      ks[id] = n;
      fresh.push(id);
    }
  }
  return fresh;
}
export const isKeepsake = id => !!PIECES[id]?.ks;
// what a placed piece shows on top: 'plaque:<monster>', 'armour_stand:<region>', 'reward_frame:<i>',
// 'boss_plaque:<raid boss>'
export const extraOf = v => String(v || '').split(':')[1] || '';
// the reward frame a newly placed one shows: the first reward not already in a placed frame
export function nextFrame(h) {
  const used = new Set(
    Object.values(h.put)
      .filter(v => base(v) === 'reward_frame')
      .map(extraOf),
  );
  for (let i = 0; i < (h.fr || []).length; i++) if (!used.has(String(i))) return i;
  return -1;
}
// the boss a newly hung trophy shows: the first one beaten that isn't on a wall yet
export function nextBoss(h, bosses) {
  const used = new Set(
    Object.values(h.put)
      .filter(v => base(v) === 'boss_plaque')
      .map(extraOf),
  );
  return (bosses || []).find(id => !used.has(id)) || '';
}
