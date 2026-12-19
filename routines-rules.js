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
export const GOOD_ITEMS = [
  ['water', 'Finish your water bottle', '💧'],
  ['move', 'Move your body for 30 minutes', '🤸'],
  ['fruit', 'Eat a fruit and a veggie', '🍎'],
  ['read15', 'Read for 15 minutes', '📖'],
  ['kind', 'Do something kind for someone', '💛'],
  ['highlow', 'Share the best and hardest part of your day', '💬'],
  ['create', 'Make something: draw, build or play music', '🎨'],
  ['water2', 'Drink two bottles of water', '💧'],
  ['daylight', 'Get outside for 10 minutes of daylight', '☀️'],
  ['sleep', 'Lights out on time', '😴'],
  ['oneone', '15 minutes one-on-one with your kid', '🧸'],
  ['meal', 'A phone-down family meal', '🍽️'],
  ['reset', '10-minute house reset', '🧹'],
  ['priority', 'Get your one priority task done', '🎯'],
  ['plan', 'Plan tomorrow (5 minutes)', '📝'],
  ['learn', 'Read or learn for 15 minutes', '📚'],
];
const GOOD = GOOD_ITEMS.map(i => i[0]);
// an item's picture, and a routine's own (art/kid/rt-<id>.png, d-morning.png, d-evening.png; ART-REQUESTS-REALLIFE 7).
// '' for what has no picture yet (good-day items and groups): the caller shows the emoji or the drawn sprite.
export const routinePic = id =>
  GOOD.includes(id) || GOOD_IDS.includes(id) ? '' : `art/kid/${ITEM[id] ? 'rt-' + id : id}.png`;
const ITEM = Object.fromEntries([...ROUTINE_ITEMS, ...GOOD_ITEMS].map(i => [i[0], i]));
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
    min: 35,
    prof: 'fellow',
    flag: 'goodday',
    items: ['water', 'move', 'fruit', 'daylight', 'water2', 'sleep'],
    kid: ['water', 'move', 'fruit'],
  },
  {
    k: 'mind',
    id: 'd-mind',
    n: 'Mind and heart',
    icon: '💛',
    min: 25,
    prof: 'lore',
    flag: 'goodday',
    items: ['read15', 'kind', 'highlow', 'create', 'learn'],
    kid: ['read15', 'kind', 'highlow'],
  },
  {
    k: 'self',
    id: 'd-self',
    n: 'Take care of you',
    icon: '☀️',
    min: 15,
    prof: 'fellow',
    flag: 'goodday',
    items: ['water2', 'daylight', 'sleep', 'move', 'fruit'],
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
    items: ['oneone', 'meal', 'highlow', 'kind'],
    grown: ['oneone', 'meal'],
  },
  {
    k: 'home',
    id: 'd-home',
    n: 'Home and head',
    icon: '🏠',
    min: 45,
    prof: 'hearth',
    flag: 'goodday',
    items: ['reset', 'priority', 'plan', 'learn'],
    grown: ['reset', 'priority', 'plan'],
  },
];
const GOOD_IDS = ROUTINES.filter(r => r.flag === 'goodday').map(r => r.id);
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
