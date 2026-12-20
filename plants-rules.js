// The plant shelf (docs/plans/39-plant-nursery.md, phase N1): the kinds, the pots, growing by watered days, and
// what happens to a plant nobody waters. Pure: no DOM, no Firebase, no globals. plants.js imports these;
// tests/plants.test.js checks them. Nothing here costs or pays Stars or XP.
//
// The save is state.home.pl (inside the home's key, so no STATE_V bump):
//   at:    {slot: {k: kind, p: pot, g: watered days grown, w: last watered day, b: day planted, d: dry days in a
//           row, s: 1 if sick, m: watered days in a row while sick, x: sizes lost in this dry spell,
//           f: the day it was last fed, h: watered days at its best since the last picking}}
//   seeds: {kind: count}     pots: {pot: count} not in use     sup: {food, tonic}     book: {kind: {d: day first at its best, n: times}}
//   day:   the last game day the dry days were counted up to     gift: 1 once the first shelf's free pot is given
// A slot is "<the shelf's spot>.p1" to ".p3".

// ---------- the kinds ----------
// r: rarity (1 common, 2 uncommon, 3 rare, 4 showpiece). days: watered days to its best size. gold: the seed's
// price at the Land office. mkt: its price at the Crossroads Keep market (never found). wild: the material whose
// gathering can turn its seed up. give: what a plant at its best gives when picked. leafy: grown for its leaves,
// so its last size is "at its best", not "in bloom". later: not in the game yet (the Heartwood tree needs the
// garden planter, N3).
const K = (n, r, o = {}) => ({ n, r, days: [0, 7, 21, 42, 90][r], give: 'herb', ...o });
export const PLANTS = {
  succulent: K('Succulent', 1, { gold: 25 }),
  snake: K('Snake plant', 1, { gold: 25, leafy: 1 }),
  aloe: K('Aloe', 1, { gold: 25 }),
  philodendron: K('Philodendron', 1, { gold: 25, leafy: 1 }),
  fern: K('Fern', 1, { gold: 25, leafy: 1 }),
  daisy: K('Daisy', 1, { gold: 25 }),
  mint: K('Mint', 1, { gold: 25 }),
  sunflower: K('Sunflower', 2, { gold: 100, wild: 'grain', give: 'grain' }),
  peacelily: K('Peace lily', 2, { gold: 100, wild: 'herb' }),
  scindapsus: K('Scindapsus', 2, { gold: 100, wild: 'herb', leafy: 1 }),
  rubber: K('Rubber plant', 2, { gold: 100, wild: 'wood', give: 'wood', leafy: 1 }),
  prayer: K('Red prayer plant', 2, { gold: 100, wild: 'wood', give: 'wood', leafy: 1 }),
  pearls: K('String of pearls', 2, { gold: 100, wild: 'fish', leafy: 1 }),
  lavender: K('Lavender', 2, { gold: 100, wild: 'herb' }),
  pine: K('Little pine', 2, { gold: 100, wild: 'wood', give: 'wood', leafy: 1 }),
  thrift: K('Sea thrift', 2, { gold: 100, wild: 'fish' }),
  monstera: K('Monstera', 3, { mkt: 300, leafy: 1 }),
  fiddle: K('Fiddle leaf fig', 3, { mkt: 300, leafy: 1 }),
  paradise: K('Bird of paradise', 3, { mkt: 300 }),
  moonflower: K('Moonflower', 3, { wild: 'crystal', give: 'crystal' }),
  ember: K('Ember bloom', 3, { wild: 'obsidian', give: 'obsidian' }),
  starlily: K('Star lily', 4, { wild: 'star', give: 'star' }),
  heartwood: K('Heartwood tree', 4, { later: 1, give: 'wood' }),
};
// where a kind's seed comes from, for the plant book. spots: {material: place name} for the found ones.
export function seedFrom(k, spots = {}) {
  const p = PLANTS[k];
  if (!p) return '';
  if (p.later) return 'Coming with the garden planter';
  const found = p.wild ? `Found while gathering ${spots[p.wild] || p.wild}` : '';
  if (p.mkt) return 'Sold at the market in Crossroads Keep';
  if (p.gold && found) return `${found}, or sold at the Land office`;
  return found || 'Sold at the Land office';
}
export const RARITY = ['', 'Common', 'Uncommon', 'Rare', 'Showpiece'];
// gold: sold at the Land office. make: [workshop, materials, gold fee] for the two made at a workshop.
export const POTS = {
  clay: { n: 'Clay pot', gold: 25 },
  painted: { n: 'Painted pot', gold: 50 },
  carved: { n: 'Carved pot', make: ['sawmill', { plank: 1 }, 5] },
  glazed: { n: 'Glazed pot', make: ['glassworks', { crystal: 1 }, 10] },
};
// What herbs are for (N2), made at the Herbalist: plant food (a watered day counts double) and plant tonic
// (cures a sick plant at once). Kept with her seeds (pl.sup), not in the pack.
export const SUPPLIES = {
  food: { n: 'Plant food', make: ['herbalist', { herb: 1, grain: 1 }, 1], cnt: 3 },
  tonic: { n: 'Plant tonic', make: ['herbalist', { herb: 2 }, 2], cnt: 1 },
};
export const SUP_MAX = 30;
// everything made at a workshop for the plants: [{id, kind: 'sup' | 'pot', n, ws, mats, gold, cnt}]
export const MAKES = [
  ...Object.entries(SUPPLIES).map(([id, x]) => ({
    id,
    kind: 'sup',
    n: x.n,
    ws: x.make[0],
    mats: x.make[1],
    gold: x.make[2],
    cnt: x.cnt,
  })),
  ...Object.entries(POTS)
    .filter(([, x]) => x.make)
    .map(([id, x]) => ({ id, kind: 'pot', n: x.n, ws: x.make[0], mats: x.make[1], gold: x.make[2], cnt: 1 })),
];
// '' when it can be made; otherwise 'mat:<material>', 'gold' or 'max'
export function makeWhy(pl, m, mats, gold, pct = 100) {
  for (const [k, n] of Object.entries(m.mats)) if (int(mats?.[k]) < n) return 'mat:' + k;
  if ((+gold || 0) < priceOf(m.gold, pct)) return 'gold';
  if (m.kind === 'sup' && int(pl.sup[m.id]) + m.cnt > SUP_MAX) return 'max';
  if (m.kind === 'pot' && potCount(pl) >= POT_MAX) return 'max';
  return '';
}
// Make it: takes the materials from mats (changed in place) and returns the gold fee to take.
export function make(pl, m, mats, pct = 100) {
  for (const [k, n] of Object.entries(m.mats)) {
    mats[k] = int(mats[k]) - n;
    if (mats[k] <= 0) delete mats[k];
  }
  const bag = m.kind === 'sup' ? pl.sup : pl.pots;
  bag[m.id] = int(bag[m.id]) + m.cnt;
  return priceOf(m.gold, pct);
}
// every pot she has, planted or not
export const potCount = pl =>
  Object.values(pl?.pots || {}).reduce((a, n) => a + int(n), 0) + Object.keys(pl?.at || {}).length;
export const SHELF = 'plant_shelf'; // the home piece that holds the pots (home-rules.js PIECES)
export const SHELF_POTS = 3;
// starting values, in settingDefaults (plants.js) under these names
export const PLANT_DEFAULTS = {
  plantSickDays: 4, // dry days in a row before a plant is sick
  plantMendDays: 5, // watered days in a row that cure a sick plant
  plantShrinkDays: 10, // dry days in a row before it shrinks back a size
  plantShrinkEvery: 7, // and every this many dry days after
  plantCatchDays: 3, // how many missed days can be made up
  plantCatchAP: 0.5, // AP a plant a missed day
  plantCatchGold: 3, // or gold a plant a missed day
  plantPricePct: 100, // seed and pot prices, % of the list price
  plantSeedPctHerb: 6, // chance a gathered unit of herbs turns up a seed, %
  plantSeedPct: 4, // the same at every other spot, %
  plantPickSeedPct: 10, // chance a picking gives one more seed of its kind, %
};
const cfg = c => ({ ...PLANT_DEFAULTS, ...Object.fromEntries(Object.entries(c || {}).filter(([, v]) => v != null)) });
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = v => Math.max(0, Math.floor(+v || 0));

// ---------- the save ----------
export const PL_DEFAULTS = () => ({ at: {}, seeds: {}, pots: {}, sup: {}, book: {}, day: '', gift: 0 });
// h: state.home. Returns h.pl, made whole.
export function plOf(h) {
  let pl = h && h.pl;
  if (!obj(pl)) pl = PL_DEFAULTS();
  for (const k of ['at', 'seeds', 'pots', 'sup', 'book']) if (!obj(pl[k])) pl[k] = {};
  if (typeof pl.day !== 'string') pl.day = '';
  for (const [slot, p] of Object.entries(pl.at)) if (!obj(p) || !PLANTS[p.k]) delete pl.at[slot];
  if (h) h.pl = pl;
  return pl;
}

// ---------- slots ----------
const base = v => String(v || '').split(':')[0];
// the pot places she has: three for each plant shelf standing in her home. put: state.home.put.
export const slotsOf = put =>
  Object.keys(put || {})
    .filter(spot => base(put[spot]) === SHELF)
    .sort()
    .flatMap(spot => Array.from({ length: SHELF_POTS }, (_, i) => `${spot}.p${i + 1}`));
export const shelfOf = slot => String(slot).replace(/\.p\d+$/, '');
export const slotsOn = (pl, spot) => Object.keys(pl?.at || {}).filter(s => shelfOf(s) === spot);
// Plants whose shelf is gone (cleared in the Test lab): the plant goes, its pot comes back. Returns how many.
export function tidyPlants(pl, put) {
  const ok = new Set(slotsOf(put));
  let n = 0;
  for (const [slot, p] of Object.entries(pl.at))
    if (!ok.has(slot)) {
      if (POTS[p.p]) pl.pots[p.p] = int(pl.pots[p.p]) + 1;
      delete pl.at[slot];
      n++;
    }
  return n;
}

// ---------- sizes ----------
// 1 sprout, 2 young, 3 grown, 4 at its best. The changes come at 30%, 60% and 100% of the kind's days.
export const stageStart = (kind, stage) => {
  const days = PLANTS[kind]?.days || 7;
  return stage >= 4 ? days : stage === 3 ? Math.ceil(days * 0.6) : stage === 2 ? Math.ceil(days * 0.3) : 0;
};
export function stageOf(p) {
  const g = +p?.g || 0;
  for (const s of [4, 3, 2]) if (g >= stageStart(p?.k, s)) return s;
  return 1;
}
export const STAGE_NAMES = ['', 'Sprout', 'Young', 'Grown', 'In bloom'];
export const stageName = p => {
  const s = stageOf(p);
  return s === 4 && PLANTS[p.k]?.leafy ? 'At its best' : STAGE_NAMES[s];
};
// watered days still to go to the next size; 0 at its best
export const daysToNext = p => {
  const s = stageOf(p);
  return s >= 4 ? 0 : Math.max(1, stageStart(p.k, s + 1) - int(p.g));
};
// 'ok' | 'thirsty' (2 dry days or more) | 'sick'
export const health = p => (p?.s ? 'sick' : int(p?.d) >= 2 ? 'thirsty' : 'ok');

// ---------- days ----------
const pad = n => String(n).padStart(2, '0');
// the game day after `day` ('2026-12-19' -> '2026-12-20')
export function nextDay(day) {
  const [y, m, d] = String(day).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v));

// One more dry day for one plant: sick at plantSickDays, a size smaller at plantShrinkDays and every
// plantShrinkEvery after. Never below a sprout, never lost. Returns 'sick', 'shrunk' or ''.
export function dryDay(p, c) {
  const C = cfg(c);
  p.d = int(p.d) + 1;
  p.m = 0;
  let what = '';
  if (!p.s && p.d >= +C.plantSickDays) {
    p.s = 1;
    what = 'sick';
  }
  const due =
    p.d >= +C.plantShrinkDays ? 1 + Math.floor((p.d - +C.plantShrinkDays) / Math.max(1, +C.plantShrinkEvery)) : 0;
  while (int(p.x) < due) {
    p.x = int(p.x) + 1;
    const s = stageOf(p);
    if (s > 1) {
      p.g = stageStart(p.k, s - 1);
      what = 'shrunk';
    }
  }
  return what;
}
// Count the dry days since the plants were last looked at. A day is dry for a plant only if somebody in the
// family played that day (played: a Set or an object of game days) and it wasn't watered; days nobody played
// don't count (Josh, 2026-12-19). Today is never counted: she can still water. Returns {sick, shrunk}: the
// plants that changed, for a toast.
export function settle(pl, today, played, c) {
  const out = { sick: [], shrunk: [] };
  if (!isDay(today)) return out;
  if (!isDay(pl.day) || pl.day > today) {
    pl.day = today;
    return out;
  }
  const has = d => (played instanceof Set ? played.has(d) : !!played?.[d]);
  let day = pl.day,
    guard = 0;
  while (day < today && guard++ < 800) {
    if (has(day))
      for (const [slot, p] of Object.entries(pl.at)) {
        if (p.w === day || !(isDay(p.b) && p.b < day)) continue; // watered that day, or planted that day or later
        const what = dryDay(p, c);
        if (what) out[what].push(slot);
      }
    day = nextDay(day);
  }
  pl.day = today;
  return out;
}

// ---------- watering ----------
export const needsWater = (p, today) => p.w !== today;
export const anyToWater = (pl, today) => Object.values(pl?.at || {}).some(p => needsWater(p, today));
// Water one plant for one day: it grows a day, unless it is sick, when the day counts toward mending.
// Returns 'grew' (a new size), 'mended', 'best' (first reached its best size) or ''.
function waterOne(pl, p, day, c) {
  const C = cfg(c);
  p.w = day;
  p.d = 0;
  p.x = 0;
  if (p.s) {
    p.m = int(p.m) + 1;
    if (p.m < +C.plantMendDays) return '';
    p.s = 0;
    p.m = 0;
    return 'mended';
  }
  return growBy(pl, p, 1, day);
}
// n more days of growth. At its best, the days count toward the next picking instead.
function growBy(pl, p, n, day) {
  const was = stageOf(p);
  if (was === 4) {
    p.h = int(p.h) + n;
    return '';
  }
  p.g = Math.min(PLANTS[p.k].days, int(p.g) + n);
  const now = stageOf(p);
  if (now === was) return '';
  if (now === 4) {
    const b = pl.book[p.k] || (pl.book[p.k] = { d: day, n: 0 });
    b.n = int(b.n) + 1;
    p.h = 0;
    return 'best';
  }
  return 'grew';
}

// ---------- plant food and tonic (N2) ----------
// '' when this plant can be fed today; otherwise 'none' (no food), 'dry' (water it first), 'fed', 'sick', 'best'
export function feedWhy(pl, slot, today) {
  const p = pl.at[slot];
  if (!p) return 'none';
  if (int(pl.sup.food) < 1) return 'none';
  if (p.s) return 'sick';
  if (stageOf(p) === 4) return 'best';
  if (p.w !== today) return 'dry';
  if (p.f === today) return 'fed';
  return '';
}
// Feed one plant: today's watered day counts double. Returns 'grew', 'best' or '' (false if it can't be fed).
export function feed(pl, slot, today) {
  if (feedWhy(pl, slot, today)) return false;
  const p = pl.at[slot];
  pl.sup.food--;
  if (!pl.sup.food) delete pl.sup.food;
  p.f = today;
  return growBy(pl, p, 1, today);
}
// Tonic cures a sick plant at once, and its dry spell is over.
export function cure(pl, slot) {
  const p = pl.at[slot];
  if (!p || !p.s || int(pl.sup.tonic) < 1) return false;
  pl.sup.tonic--;
  if (!pl.sup.tonic) delete pl.sup.tonic;
  p.s = 0;
  p.m = 0;
  p.d = 0;
  p.x = 0;
  return true;
}

// ---------- picking (N2) ----------
// A plant at its best has something to pick every 7 watered days (10 rare, 21 showpiece).
export const pickEvery = k => [0, 7, 7, 10, 21][PLANTS[k]?.r || 1];
export const canPick = p => !!p && !p.s && stageOf(p) === 4 && int(p.h) >= pickEvery(p.k);
export const daysToPick = p => Math.max(0, pickEvery(p.k) - int(p.h));
// Pick it: {mat, n, seed}. rnd: a number from 0 to 1 for the extra seed. The caller puts mat in the pack.
export function pick(pl, slot, rnd = 1, c) {
  const p = pl.at[slot];
  if (!canPick(p)) return null;
  const C = cfg(c),
    K0 = PLANTS[p.k];
  p.h = 0;
  const seed = rnd * 100 < +C.plantPickSeedPct && int(pl.seeds[p.k]) < SEED_MAX;
  if (seed) pl.seeds[p.k] = int(pl.seeds[p.k]) + 1;
  return { mat: K0.give, n: p.k === 'heartwood' ? 2 : 1, seed };
}

// ---------- wild seeds (N2) ----------
// Gathering n units of a material: each has a small chance of turning up a seed that grows where that material
// does. Where a material has several kinds, the ones not in her plant book yet are three times as likely.
// rnd(): a number from 0 to 1. Returns the kinds found (added to pl.seeds).
export function seedRoll(pl, mat, n, rnd = Math.random, c) {
  const C = cfg(c),
    kinds = Object.keys(PLANTS).filter(k => PLANTS[k].wild === mat && !PLANTS[k].later),
    pct = mat === 'herb' ? +C.plantSeedPctHerb : +C.plantSeedPct,
    found = [];
  if (!kinds.length) return found;
  for (let i = 0; i < int(n); i++) {
    if (rnd() * 100 >= pct) continue;
    const pool = kinds.flatMap(k => (pl.book[k] || int(pl.seeds[k]) ? [k] : [k, k, k]));
    const k = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
    if (int(pl.seeds[k]) >= SEED_MAX) continue;
    pl.seeds[k] = int(pl.seeds[k]) + 1;
    found.push(k);
  }
  return found;
}
// Water everything that hasn't been watered today. Returns {n, grew, mended, best}: n plants watered and the
// slots that changed.
export function waterAll(pl, today, c) {
  const out = { n: 0, grew: [], mended: [], best: [] };
  for (const [slot, p] of Object.entries(pl.at)) {
    if (!needsWater(p, today)) continue;
    out.n++;
    const what = waterOne(pl, p, today, c);
    if (what) out[what].push(slot);
  }
  return out;
}
// Making up missed days: plants with 1 to plantCatchDays dry days that aren't sick. Returns {n: plants,
// days: plant-days, ap, gold}: what it costs either way. Nothing to make up gives days 0.
export function catchUp(pl, c) {
  const C = cfg(c);
  const list = Object.values(pl?.at || {}).filter(p => !p.s && int(p.d) >= 1 && int(p.d) <= +C.plantCatchDays);
  const days = list.reduce((a, p) => a + int(p.d), 0);
  return {
    n: list.length,
    days,
    ap: Math.round(days * +C.plantCatchAP * 10) / 10,
    gold: Math.ceil(days * +C.plantCatchGold),
    list,
  };
}
// Pay for it (the caller takes the AP or gold): each plant grows the days it missed and is no longer dry.
export function doCatchUp(pl, today, c) {
  const { list } = catchUp(pl, c);
  const out = { n: list.length, best: [] };
  for (const p of list) {
    const what = growBy(pl, p, int(p.d), today);
    p.d = 0;
    p.x = 0;
    if (what === 'best') out.best.push(p.k);
  }
  return out;
}

// ---------- seeds, pots, planting ----------
export const priceOf = (gold, pct = 100) =>
  Math.max(1, Math.round(((+gold || 0) * (Number.isFinite(+pct) ? +pct : 100)) / 100));
export const seedShop = () => Object.keys(PLANTS).filter(k => PLANTS[k].gold && !PLANTS[k].later);
// the three big house plants, sold only at the market in Crossroads Keep
export const marketSeeds = () => Object.keys(PLANTS).filter(k => PLANTS[k].mkt && !PLANTS[k].later);
export const SEED_MAX = 9,
  POT_MAX = 19;
// The little intro on My plants (Josh, 2026-12-20): she picks one of three first seeds, and a first shelf and a
// clay pot come with it for free. Due until it is done; a hero who already had the old shelf gift (a daisy) skips it.
export const STARTERS = ['succulent', 'snake', 'sunflower'];
export const introDue = pl => !pl?.intro && !pl?.gift;
// Her pick: a clay pot and the seed go in her things, and the shelf's own gift is used up. The caller gives
// and places the shelf. Returns false when the intro is done or the kind isn't one of the three.
export function startWith(pl, kind) {
  if (!introDue(pl) || !STARTERS.includes(kind)) return false;
  pl.intro = 1;
  pl.gift = 1;
  pl.pots.clay = int(pl.pots.clay) + 1;
  pl.seeds[kind] = int(pl.seeds[kind]) + 1;
  return true;
}
// A clay pot and a daisy seed without the intro, once: the Test lab's kit.
export function gift(pl) {
  if (pl.gift) return false;
  pl.intro = 1;
  pl.gift = 1;
  pl.pots.clay = int(pl.pots.clay) + 1;
  pl.seeds.daisy = int(pl.seeds.daisy) + 1;
  return true;
}
// '' when a seed can go in this slot; otherwise why not: 'slot', 'full', 'seed', 'pot'
export function plantWhy(pl, put, slot, kind, pot) {
  if (!slotsOf(put).includes(slot)) return 'slot';
  if (pl.at[slot]) return 'full';
  if (!PLANTS[kind] || int(pl.seeds[kind]) < 1) return 'seed';
  if (!POTS[pot] || int(pl.pots[pot]) < 1) return 'pot';
  return '';
}
export function plant(pl, put, slot, kind, pot, today) {
  if (plantWhy(pl, put, slot, kind, pot)) return false;
  pl.seeds[kind]--;
  if (!pl.seeds[kind]) delete pl.seeds[kind];
  pl.pots[pot]--;
  if (!pl.pots[pot]) delete pl.pots[pot];
  pl.at[slot] = { k: kind, p: pot, g: 0, w: '', b: today, d: 0 };
  return true;
}
// Clear a slot: the plant goes, the pot comes back. The seed is not returned (it grew).
export function clearSlot(pl, slot) {
  const p = pl.at[slot];
  if (!p) return false;
  if (POTS[p.p]) pl.pots[p.p] = int(pl.pots[p.p]) + 1;
  delete pl.at[slot];
  return true;
}

// ---------- the plant book ----------
// every kind with whether she has brought one to its best size: [{k, n, got, d, times}]
export const bookOf = pl =>
  Object.keys(PLANTS).map(k => ({
    k,
    n: PLANTS[k].n,
    got: !!pl?.book?.[k],
    d: pl?.book?.[k]?.d || '',
    times: int(pl?.book?.[k]?.n),
  }));

// the union of the days anybody in the family played: saves is a list of state objects (state.days)
export function playedDays(saves) {
  const out = new Set();
  for (const s of saves || []) for (const d of Object.keys(s?.days || {})) out.add(d);
  return out;
}

// ---------- the windowsill (My plants, docs/ART-REQUESTS-LOFI-SILL.md) ----------
// Each shelf is shown as a window with its pots on the sill: a 320x180 scene in art/lofi/.
export const SILL = { w: 320, h: 180, floor: 135, xs: [80, 160, 240] };
// the soil point of each sill pot (art/lofi/pots.json): where the plant's bottom centre stands
export const SILL_SOIL = { clay: [20, 12], painted: [20, 13], carved: [20, 14], glazed: [20, 15] };
// the sky out of the window by the hour on the device: morning 6-10, day 10-17, sunset 17-20, night 20-6
export const skyAt = hour =>
  hour >= 6 && hour < 10 ? 'morning' : hour >= 10 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'sunset' : 'night';
// the light laid over the room and its plants (not the sky): a multiply colour, and how strong the window's light shaft is
export const SILL_LIGHT = {
  morning: { mul: '#fff0dc', shaft: 0.1 },
  day: { mul: '', shaft: 0.12 },
  sunset: { mul: '#f7cfb0', shaft: 0.07 },
  night: { mul: '#6f74b0', shaft: 0 },
};
// a place on the sill for each pot on one shelf: [x of its middle, in scene pixels]
export const sillPlaces = n =>
  n <= 3 ? SILL.xs.slice(0, Math.max(0, n)) : Array.from({ length: n }, (_, i) => Math.round(((i + 0.5) * SILL.w) / n));
