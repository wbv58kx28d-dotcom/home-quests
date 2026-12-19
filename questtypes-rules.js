// Home Quests: quest type rules (docs/plans/35-quest-types.md, switch `questtypes`). Pure: no DOM, no Firebase.
// Every kind of quest has one name, one meaning and one place in the order. The board draws a folding card for
// each type that has something in it for the hero being played.

// id -> [name, the one-line meaning, picture]. The order here is the order on the board: due today first, then
// pick-your-own, then long projects, then what waits on someone.
export const TYPES = {
  daily: ['Dailies', 'Once a day. Resets at {reset}.', 'art/kid/d-morning.png'],
  fest: ['Festival quests', 'Only while a festival is on.', 'art/icons/flame.png'],
  rep: ['Repeatables', 'Do it as often as you like.', 'art/kid/hearth.png'],
  read: ['Reading', 'Read your book.', 'art/kid/lore.png'],
  lesson: ['Lessons', 'Learn, practise, take the test.', 'art/kid/lesson-math.png'],
  song: ['Songbook', 'Practise a song, then perform it.', 'art/kid/song-book.png'],
  cook: ['Recipes', 'Cook a real dish from the recipe book.', 'art/kid/recipebook.png'],
  chain: ['Quest chains', 'Steps in order, then a boss.', 'art/icons/scroll.png'],
  path: ['Paths', 'Training for your class or a skill.', 'art/icons/class_knight.png'],
  pet: ['Pet quest', 'Earn your pet and help it grow.', 'art/icons/egg_dragon.png'],
  offer: ['Offers', 'New quests you can accept.', 'art/icons/feather.png'],
};
export const TYPE_ORDER = Object.keys(TYPES);

// Fold memory, kept on the device: {typeId: true (open) | false (folded)}. A type she has never touched is open
// when something in it is due today and folded otherwise.
export const foldRead = raw => {
  try {
    const o = JSON.parse(raw || '{}');
    return o && typeof o === 'object' && !Array.isArray(o)
      ? Object.fromEntries(Object.entries(o).filter(([k, v]) => TYPES[k] && typeof v === 'boolean'))
      : {};
  } catch (e) {
    return {};
  }
};
export const isOpen = (store, id, due) => (id in (store || {}) ? !!store[id] : !!due);
export const foldSet = (store, id, open) => (TYPES[id] ? { ...(store || {}), [id]: !!open } : { ...(store || {}) });
export const foldAll = open => Object.fromEntries(TYPE_ORDER.map(k => [k, !!open]));

// "2 of 5 left" for a type that is counted, "All done" when nothing is left, '' when there is nothing to count.
export const leftLine = (left, total) => (total > 0 ? (left > 0 ? `${left} of ${total} left` : 'All done') : '');
export const countLine = (n, one, many = one + 's') => (n > 0 ? `${n} ${n === 1 ? one : many}` : '');

// Sub-categories inside a type (Repeatables by skill): [[key, items]], in the order given; keys not in the order go
// last. One group is no grouping: the caller leaves the sub-headings off.
export function subGroups(items, keyOf, order = []) {
  const m = new Map();
  for (const it of items || []) {
    const k = keyOf(it);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(it);
  }
  const at = k => (order.indexOf(k) < 0 ? order.length : order.indexOf(k));
  return [...m.entries()].sort((a, b) => at(a[0]) - at(b[0]));
}

// The cards to draw, in order: parts is {typeId: {body, status, due}}; a type with no body is left out.
export function typeList(parts) {
  return TYPE_ORDER.filter(k => parts && parts[k] && parts[k].body).map(k => ({
    id: k,
    name: TYPES[k][0],
    mean: TYPES[k][1],
    pic: TYPES[k][2],
    status: parts[k].status || '',
    due: !!parts[k].due,
    body: parts[k].body,
  }));
}
