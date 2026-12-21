// Home Quests: routines (docs/plans/24-real-life-bridges.md, roadmap 2.19 "Hearthkeeping chore chart"). Pure rules.
// A routine is one daily quest whose objectives are picture tick boxes: "Morning routine", "Evening routine".
// What is in each is set per hero by a grown-up (chars/<id>.routines) from a fixed catalogue, so every item has
// a picture. Each item: [id, words, emoji shown until its picture is drawn (art/kid/rt-<id>.png)].
export const ROUTINE_ITEMS = [
  ['bed', 'Make your bed', '🛏️'],
  ['teeth', 'Brush your teeth', '🪥'],
  ['dress', 'Get dressed', '👕'],
  ['hair', 'Brush your hair', '💇'],
  ['breakfast', 'Eat breakfast', '🥣'],
  ['bag', 'Backpack ready', '🎒'],
  ['shoes', 'Shoes on', '👟'],
  ['toys', 'Tidy your toys', '🧸'],
  ['table', 'Set the table', '🍽️'],
  ['plate', 'Clear your plate', '🧽'],
  ['bath', 'Bath or shower', '🛁'],
  ['pj', 'Pyjamas on', '🌙'],
  ['basket', 'Clothes in the basket', '🧺'],
  ['pet', 'Feed the pet', '🐾'],
  ['tomorrow', "Pack tomorrow's bag", '📚'],
  ['lights', 'Lights out on time', '💡'],
];
// Good-day dailies (docs/plans/36-good-day-dailies.md, switch `goodday`): more tick lists, each a pillar of a
// baseline good day, with its own catalogue. Items have no picture yet, so they show their emoji. `kid` is a kid
// hero's starter list, `grown` a grown-up's; the other side starts empty and a grown-up can tick any item in.
// Only things that are done once a day go here (Josh, 2026-12-19): reading, moving, making things and the like
// stay repeatable quests, so doing more of them always pays. Each item: [id, words, emoji, skill, stat]: a tick
// pays its share of the list's XP to that skill (and stat, if given), so a tick still grows the matching stat.
export const GOOD_ITEMS = [
  ['water', 'Finish your water bottle', '💧', 'hearth'],
  ['fruit', 'Eat a fruit and a veggie', '🍎', 'cook'],
  ['hands', 'Wash your hands before meals', '🧼', 'hearth'],
  ['highlow', 'Share the best and hardest part of your day', '💬', 'fellow'],
  ['grateful', 'Tell someone one thing you are thankful for', '🙏', 'fellow'],
  ['water2', 'Drink two bottles of water', '💧', 'hearth'],
  ['daylight', 'Get outside for 10 minutes of daylight', '☀️', 'hearth', 'END'],
  ['sleep', 'Lights out on time', '😴', 'hearth'],
  ['oneone', '15 minutes one-on-one with your kid', '🧸', 'fellow'],
  ['meal', 'A phone-down family meal', '🍽️', 'fellow'],
  ['reset', '10-minute house reset', '🧹', 'hearth'],
  ['priority', 'Get your one priority task done', '🎯', 'tink'],
  ['plan', 'Plan tomorrow (5 minutes)', '📝', 'lore'],
];
const GOOD = GOOD_ITEMS.map(i => i[0]);
// an item's picture, and a routine's own (art/kid/rt-<id>.png, d-morning.png, d-evening.png; ART-REQUESTS-REALLIFE 7).
// '' for what has no picture yet (good-day items and groups): the caller shows the emoji or the drawn sprite.
export const routinePic = id =>
  GOOD.includes(id) || GOOD_IDS.includes(id) || isCustom(id) ? '' : `art/kid/${ITEM[id] ? 'rt-' + id : id}.png`;
const ITEM = Object.fromEntries([...ROUTINE_ITEMS, ...GOOD_ITEMS].map(i => [i[0], i]));
// a family's own ticks and lists (plan 48) carry ids that start with c- (a list's daily id: d-c-...)
export const isCustom = id => /^(d-)?c-/.test(String(id));
export const ROUTINE_MAX = 6;
// the tick lists, in the order they show. `flag` is the switch each needs; `items` its catalogue (item ids).
// `kid` / `grown`: the starter list a kid's / a grown-up's hero gets until a grown-up sets one.
const RT = ROUTINE_ITEMS.map(i => i[0]);
export const ROUTINES = [
  {
    k: 'morning',
    id: 'd-morning',
    n: 'Morning routine',
    icon: '🌅',
    min: 10,
    flag: 'routines',
    items: RT,
    kid: ['bed', 'teeth', 'dress', 'bag', 'pet'],
  },
  {
    k: 'evening',
    id: 'd-evening',
    n: 'Evening routine',
    icon: '🌙',
    min: 10,
    flag: 'routines',
    items: RT,
    kid: ['toys', 'table', 'pj', 'teeth', 'pet'],
  },
  {
    k: 'body',
    id: 'd-body',
    n: 'Healthy body',
    icon: '💪',
    min: 10,
    prof: 'hearth',
    flag: 'goodday',
    items: ['water', 'fruit', 'hands', 'daylight', 'water2', 'sleep'],
    kid: ['water', 'fruit', 'hands'],
  },
  {
    k: 'mind',
    id: 'd-mind',
    n: 'Share your day',
    icon: '💬',
    min: 10,
    prof: 'fellow',
    flag: 'goodday',
    items: ['highlow', 'grateful'],
    kid: ['highlow', 'grateful'],
  },
  {
    k: 'self',
    id: 'd-self',
    n: 'Take care of you',
    icon: '☀️',
    min: 15,
    prof: 'fellow',
    flag: 'goodday',
    items: ['water2', 'daylight', 'sleep', 'fruit', 'hands'],
    grown: ['water2', 'daylight', 'sleep'],
  },
  {
    k: 'family',
    id: 'd-family',
    n: 'Family time',
    icon: '👨‍👧',
    min: 45,
    prof: 'fellow',
    flag: 'goodday',
    items: ['oneone', 'meal', 'highlow', 'grateful'],
    grown: ['oneone', 'meal', 'highlow'],
  },
  {
    k: 'home',
    id: 'd-home',
    n: 'Home and head',
    icon: '🏠',
    min: 45,
    prof: 'hearth',
    flag: 'goodday',
    items: ['reset', 'priority', 'plan'],
    grown: ['reset', 'priority', 'plan'],
  },
];
export const GOOD_IDS = ROUTINES.filter(r => r.flag === 'goodday').map(r => r.id);

// ---------- a family's own ticks and tick lists (docs/plans/48-own-routines.md) ----------
// Kept in meta/settings: rtItems = [{id: 'c-…', n, e}] are ticks a grown-up wrote, offered in every list;
// rtLists = [{k: 'c-…', n, e}] are lists a grown-up made ("After school"), empty for a hero until ticked.
// setCustom() folds them into ROUTINES and the item table, so everything that reads those sees them too.
const BASE = ROUTINES.map(r => ({ r, items: [...r.items] }));
const BASE_ITEMS = new Set(Object.keys(ITEM));
const cleanText = (t, max) =>
  String(t ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
const cleanEmoji = (e, fallback) => [...cleanText(e, 8)].slice(0, 2).join('') || fallback;
export const CUSTOM_MAX = 40; // ticks, and lists, a family can add
export function customClean(items, lists) {
  const seen = new Set();
  const ok = (id, n) => /^c-[a-z0-9]{1,12}$/.test(String(id)) && n && !seen.has(id) && seen.add(id);
  return {
    items: []
      .concat(items || [])
      .map(i => ({ id: i?.id, n: cleanText(i?.n, 60), e: cleanEmoji(i?.e, '✅') }))
      .filter(i => ok(i.id, i.n))
      .slice(0, CUSTOM_MAX),
    lists: []
      .concat(lists || [])
      .map(l => ({ k: l?.k, n: cleanText(l?.n, 40), e: cleanEmoji(l?.e, '📋') }))
      .filter(l => ok(l.k, l.n))
      .slice(0, CUSTOM_MAX),
  };
}
let customKey = '[]';
export function setCustom(items, lists) {
  const c = customClean(items, lists);
  const key = JSON.stringify(c);
  if (key === customKey) return false;
  customKey = key;
  for (const id of Object.keys(ITEM)) if (!BASE_ITEMS.has(id)) delete ITEM[id];
  for (const i of c.items) ITEM[i.id] = [i.id, i.n, i.e];
  const own = c.items.map(i => i.id);
  ROUTINES.length = 0;
  for (const b of BASE) {
    b.r.items = [...b.items, ...own];
    ROUTINES.push(b.r);
  }
  for (const l of c.lists)
    ROUTINES.push({
      k: l.k,
      id: 'd-' + l.k,
      n: l.n,
      icon: l.e,
      min: 10,
      flag: 'routines',
      custom: true,
      items: [...RT, ...own],
    });
  return true;
}
// every tick there is, built-in and the family's own: [id, words, emoji, skill, stat]
export const allItems = () => Object.values(ITEM);
// a fresh id for a tick or a list
export const customId = (rnd = Math.random) =>
  'c-' +
  Math.floor(rnd() * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
// the settings lists with one tick or list added, renamed (same id) or removed (n: '')
export function customPut(list, key, entry) {
  const rest = [].concat(list || []).filter(x => x && x[key] !== entry[key]);
  const had = [].concat(list || []).findIndex(x => x && x[key] === entry[key]);
  if (!cleanText(entry.n, 60)) return rest;
  if (had < 0) return [...rest, entry];
  rest.splice(had, 0, entry);
  return rest;
}
const R = k => ROUTINES.find(r => r.k === k);
// a saved list, cleaned: items of that routine's catalogue only (any known item without k), each once, six at most
export const routineClean = (list, k) =>
  [...new Set([].concat(list || []).filter(id => ITEM[id] && (!R(k) || R(k).items.includes(id))))].slice(
    0,
    ROUTINE_MAX,
  );
// the item ids of one routine for a hero: what a grown-up saved (an empty list is "off"), else the starter list
// for a kid's or a grown-up's hero
export function routineIds(char, k) {
  const saved = char?.routines?.[k];
  if (Array.isArray(saved)) return routineClean(saved, k);
  return [...((char?.kid ? R(k)?.kid : R(k)?.grown) || [])];
}
// The routines a hero has today, as dailies for the board: [{id, k, prof, n, min, diff, icon, routine: [[id,
// words, emoji]]}]. A routine with nothing in it is left out, and so is one whose switch is off (on(flag)).
export function routinesFor(char, on = f => f === 'routines') {
  return ROUTINES.filter(r => on(r.flag))
    .map(r => ({
      id: r.id,
      k: r.k,
      prof: r.prof || 'hearth',
      n: r.n,
      min: r.min,
      diff: 1,
      icon: r.id,
      emoji: r.icon,
      routine: routineIds(char, r.k).map(id => ITEM[id]),
    }))
    .filter(r => r.routine.length);
}
export function routineSave(char, k, item, on) {
  const next = {};
  for (const r of ROUTINES) next[r.k] = routineIds(char, r.k);
  if (!ITEM[item] || !(k in next) || !R(k).items.includes(item)) return next;
  const set = new Set(next[k]);
  if (on) set.add(item);
  else set.delete(item);
  // kept in the catalogue's order, so the list reads the same whatever order the boxes were ticked in
  next[k] = R(k)
    .items.filter(id => set.has(id))
    .slice(0, ROUTINE_MAX);
  return next;
}
// A daily with parts (plan 35 step 2, built in plan 36): a tick list can be ticked a few at a time through the
// day. state.daily.part = { [daily id]: [item ids ticked today] }; it goes with the rest of state.daily at the
// reset hour. The daily is done, and pays its Stars, when every item is ticked. What a hero has ticked of d:
export function partsOf(d, part) {
  const ids = (d?.routine || []).map(i => i[0]);
  const ticked = [...new Set([].concat(part?.[d?.id] || []))].filter(id => ids.includes(id));
  return { ticked, n: ticked.length, of: ids.length, all: !!ids.length && ticked.length === ids.length };
}
// the XP for `n` newly ticked items of a list of `of`, from the whole list's XP (rounded so the parts add up)
export const partXP = (full, n, before, of) =>
  of ? Math.round((full * (before + n)) / of) - Math.round((full * before) / of) : 0;

// The Good Day streak (plan 36): a day on which every good-day list a hero has is done is a Good Day. good =
// { last: game day of the last Good Day, run: Good Days in a row }. One the day after `last` adds to the run;
// a gap starts it again at 1 (no penalty beyond that).
const dayAfter = k => {
  const [y, m, d] = String(k).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
};
export function goodDay(good, today) {
  const last = good?.last || '',
    run = +good?.run || 0;
  if (last === today) return { last, run };
  return { last: today, run: last && dayAfter(last) === today ? run + 1 : 1 };
}
// what a run pays on the day it reaches `run`: 3 in a row a bonus Star, 7 in a row 3 Stars and the Good Week
// chest (150 XP); then it goes round again (10 pays like 3, 14 like 7)
export function goodBonus(run) {
  const r = run % 7;
  if (run > 0 && r === 0) return { stars: 3, xp: 150, chest: true };
  if (r === 3) return { stars: 1, xp: 0, chest: false };
  return { stars: 0, xp: 0, chest: false };
}
// Good Days still to go for the next bonus
export const goodToNext = run => (run % 7 < 3 ? 3 - (run % 7) : 7 - (run % 7));
