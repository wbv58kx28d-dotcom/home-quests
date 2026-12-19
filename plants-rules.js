// The plant shelf (docs/plans/39-plant-nursery.md, phase N1): the kinds, the pots, growing by watered days, and
// what happens to a plant nobody waters. Pure: no DOM, no Firebase, no globals. plants.js imports these;
// tests/plants.test.js checks them. Nothing here costs or pays Stars or XP.
//
// The save is state.home.pl (inside the home's key, so no STATE_V bump):
//   at:    {slot: {k: kind, p: pot, g: watered days grown, w: last watered day, b: day planted, d: dry days in a
//           row, s: 1 if sick, m: watered days in a row while sick, x: sizes lost in this dry spell}}
//   seeds: {kind: count}     pots: {pot: count} not in use     book: {kind: {d: day first at its best, n: times}}
//   day:   the last game day the dry days were counted up to     gift: 1 once the first shelf's free pot is given
// A slot is "<the shelf's spot>.p1" to ".p3".

// ---------- the kinds ----------
// r: rarity (1 common, 2 uncommon, 3 rare, 4 showpiece). days: watered days to its best size. gold: the seed's
// price at the Land office. leafy: grown for its leaves, so its last size is "at its best", not "in bloom".
// N1 sells the seven common kinds; the others arrive with N2 (wild seeds, the market) and are listed here so
// the plant book and the art have one list.
const K = (n, r, o = {}) => ({ n, r, days: [0, 7, 21, 42, 90][r], ...o });
export const PLANTS = {
  succulent: K('Succulent', 1, { gold: 10 }),
  snake: K('Snake plant', 1, { gold: 10, leafy: 1 }),
  aloe: K('Aloe', 1, { gold: 10 }),
  philodendron: K('Philodendron', 1, { gold: 10, leafy: 1 }),
  fern: K('Fern', 1, { gold: 10, leafy: 1 }),
  daisy: K('Daisy', 1, { gold: 10 }),
  mint: K('Mint', 1, { gold: 10 }),
  sunflower: K('Sunflower', 2, { later: 1 }),
  peacelily: K('Peace lily', 2, { later: 1 }),
  scindapsus: K('Scindapsus', 2, { later: 1, leafy: 1 }),
  rubber: K('Rubber plant', 2, { later: 1, leafy: 1 }),
  prayer: K('Red prayer plant', 2, { later: 1, leafy: 1 }),
  pearls: K('String of pearls', 2, { later: 1, leafy: 1 }),
  lavender: K('Lavender', 2, { later: 1 }),
  pine: K('Little pine', 2, { later: 1, leafy: 1 }),
  thrift: K('Sea thrift', 2, { later: 1 }),
  monstera: K('Monstera', 3, { later: 1, leafy: 1 }),
  fiddle: K('Fiddle leaf fig', 3, { later: 1, leafy: 1 }),
  paradise: K('Bird of paradise', 3, { later: 1 }),
  moonflower: K('Moonflower', 3, { later: 1 }),
  ember: K('Ember bloom', 3, { later: 1 }),
  starlily: K('Star lily', 4, { later: 1 }),
  heartwood: K('Heartwood tree', 4, { later: 1 }),
};
export const RARITY = ['', 'Common', 'Uncommon', 'Rare', 'Showpiece'];
export const POTS = {
  clay: { n: 'Clay pot', gold: 10 },
  painted: { n: 'Painted pot', gold: 20 },
};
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
};
const cfg = c => ({ ...PLANT_DEFAULTS, ...Object.fromEntries(Object.entries(c || {}).filter(([, v]) => v != null)) });
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = v => Math.max(0, Math.floor(+v || 0));

// ---------- the save ----------
export const PL_DEFAULTS = () => ({ at: {}, seeds: {}, pots: {}, book: {}, day: '', gift: 0 });
// h: state.home. Returns h.pl, made whole.
export function plOf(h) {
  let pl = h && h.pl;
  if (!obj(pl)) pl = PL_DEFAULTS();
  for (const k of ['at', 'seeds', 'pots', 'book']) if (!obj(pl[k])) pl[k] = {};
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
  const was = stageOf(p);
  p.g = Math.min(PLANTS[p.k].days, int(p.g) + 1);
  const now = stageOf(p);
  if (now === was) return '';
  if (now === 4) {
    const b = pl.book[p.k] || (pl.book[p.k] = { d: day, n: 0 });
    b.n = int(b.n) + 1;
    return 'best';
  }
  return 'grew';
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
    const was = stageOf(p);
    p.g = Math.min(PLANTS[p.k].days, int(p.g) + int(p.d));
    p.d = 0;
    p.x = 0;
    if (was < 4 && stageOf(p) === 4) {
      const b = pl.book[p.k] || (pl.book[p.k] = { d: today, n: 0 });
      b.n = int(b.n) + 1;
      out.best.push(p.k);
    }
  }
  return out;
}

// ---------- seeds, pots, planting ----------
export const priceOf = (gold, pct = 100) =>
  Math.max(1, Math.round(((+gold || 0) * (Number.isFinite(+pct) ? +pct : 100)) / 100));
export const seedShop = () => Object.keys(PLANTS).filter(k => PLANTS[k].gold && !PLANTS[k].later);
export const SEED_MAX = 9,
  POT_MAX = 19;
// The first shelf comes with a clay pot and a daisy seed, once.
export function gift(pl) {
  if (pl.gift) return false;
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
