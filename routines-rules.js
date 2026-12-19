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
// an item's picture, and a routine's own (art/kid/rt-<id>.png, d-morning.png, d-evening.png; ART-REQUESTS-REALLIFE 7)
export const routinePic = id => `art/kid/${ITEM[id] ? 'rt-' + id : id}.png`;
const ITEM = Object.fromEntries(ROUTINE_ITEMS.map(i => [i[0], i]));
export const ROUTINE_MAX = 6;
// the two routines, in the order they show. `kid` is the starter list a kid's hero gets until a grown-up sets one
export const ROUTINES = [
  {
    k: 'morning',
    id: 'd-morning',
    n: 'Morning routine',
    icon: '🌅',
    min: 10,
    kid: ['bed', 'teeth', 'dress', 'bag', 'pet'],
  },
  {
    k: 'evening',
    id: 'd-evening',
    n: 'Evening routine',
    icon: '🌙',
    min: 10,
    kid: ['toys', 'table', 'pj', 'teeth', 'pet'],
  },
];
// a saved list, cleaned: known items only, each once, six at most
export const routineClean = list => [...new Set([].concat(list || []).filter(id => ITEM[id]))].slice(0, ROUTINE_MAX);
// the item ids of one routine for a hero: what a grown-up saved (an empty list is "off"), else the starter list
// for a kid's hero and nothing for a grown-up's
export function routineIds(char, k) {
  const saved = char?.routines?.[k];
  if (Array.isArray(saved)) return routineClean(saved);
  return char?.kid ? [...(ROUTINES.find(r => r.k === k)?.kid || [])] : [];
}
// The routines a hero has today, as dailies for the board: [{id, k, prof, n, min, diff, icon, routine: [[id,
// words, emoji]]}]. A routine with nothing in it is left out.
export function routinesFor(char) {
  return ROUTINES.map(r => ({
    id: r.id,
    k: r.k,
    prof: 'hearth',
    n: r.n,
    min: r.min,
    diff: 1,
    icon: r.id,
    emoji: r.icon,
    routine: routineIds(char, r.k).map(id => ITEM[id]),
  })).filter(r => r.routine.length);
}
// what the Admin card saves after a box is ticked or unticked: the whole routines map for that hero
export function routineSave(char, k, item, on) {
  const next = {};
  for (const r of ROUTINES) next[r.k] = routineIds(char, r.k);
  if (!ITEM[item] || !(k in next)) return next;
  const set = new Set(next[k]);
  if (on) set.add(item);
  else set.delete(item);
  // kept in the catalogue's order, so the list reads the same whatever order the boxes were ticked in
  next[k] = ROUTINE_ITEMS.map(i => i[0])
    .filter(id => set.has(id))
    .slice(0, ROUTINE_MAX);
  return next;
}
