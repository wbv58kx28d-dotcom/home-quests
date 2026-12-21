// Home Quests: quest type rules (docs/plans/35-quest-types.md, switch `questtypes`). Pure: no DOM, no Firebase.
// Every kind of quest has one name, one meaning and one place in the order. The board draws a folding card for
// each type that has something in it for the hero being played.

// id -> [name, the one-line meaning, picture]. The order here is the order on the board: due today first, then
// pick-your-own, then long projects, then what waits on someone.
export const TYPES = {
  daily: ['Dailies', 'Once a day. Resets at {reset}.', 'art/kid/qt-daily.png'],
  fest: ['Festival quests', 'Only while a festival is on.', 'art/kid/qt-fest.png'],
  rep: ['Repeatables', 'Do it as often as you like.', 'art/kid/qt-rep.png'],
  read: ['Reading', 'Read your book.', 'art/kid/lore.png'],
  lesson: ['Lessons', 'Learn, practise, take the test.', 'art/kid/lesson-math.png'],
  song: ['Songbook', 'Practise a song, then perform it.', 'art/kid/song-book.png'],
  cook: ['Recipes', 'Cook a real dish from the recipe book.', 'art/kid/recipebook.png'],
  chain: ['Quest chains', 'Steps in order, then a boss.', 'art/kid/qt-chain.png'],
  path: ['Paths', 'Training for your class or a skill.', 'art/kid/qt-path.png'],
  pet: ['Pet quest', 'Earn your pet and help it grow.', 'art/icons/egg_dragon.png'],
  offer: ['Offers', 'New quests you can accept.', 'art/kid/qt-offer.png'],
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

// ---------- what a type pays (step 3) ----------
// How often a quest of the type can be done: the chip on the header.
export const FREQ = {
  daily: 'Daily',
  fest: 'While it lasts',
  rep: 'Any time',
  read: 'Any time',
  lesson: 'Any time',
  song: 'Any time',
  cook: 'Any time',
  chain: 'Once a step',
  path: 'Once a step',
  pet: 'Once',
  offer: 'Until accepted',
};
// reward id -> [name, symbol]. Stars, XP and AP come with a level (one to three bars); the rest are yes or no.
export const REWARDS = {
  star: ['Stars', 'art/icons/rw_star.png'],
  xp: ['XP', 'art/icons/rw_xp.png'],
  ap: ['AP', 'art/icons/rw_ap.png'],
  gold: ['Gold', 'art/icons/rw_gold.png'],
  gear: ['Gear', 'art/icons/rw_gear.png'],
  abil: ['Abilities', 'art/icons/rw_abil.png'],
  pet: ['Pet', 'art/icons/rw_pet.png'],
};
export const LEVELLED = ['star', 'xp', 'ap'];
// the "I need" chips, in order. No real-life quest pays gold or gear: those two point at the Battle screen.
export const NEED = ['star', 'xp', 'ap', 'gold', 'gear', 'abil'];
export const GAME_ONLY = ['gold', 'gear'];
// A type whose quests are not single rows on the board (a lesson, a song, a dish) is weighed by a typical
// sitting: its minutes and the Star key it pays by. `abil` and `pet` mark what else the type gives.
export const TYPICAL = {
  fest: { min: 20, key: 'fest' },
  read: { min: 15, key: 'book' },
  lesson: { min: 10, key: 'lesson' },
  song: { min: 15, key: 'song' },
  cook: { min: 45, key: 'recipe' },
  path: { min: 25, key: 'path', abil: 1 },
  pet: { pet: 1 },
};
const median = l => {
  const a = l.filter(v => typeof v === 'number' && isFinite(v)).sort((x, y) => x - y);
  return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : 0;
};
// What a type's typical quest pays: the median of its open quests ({type, star, xp, ap, abil, pet}), or the
// typical sitting when it has none on the board. -> {typeId: {star, xp, ap, abil, pet}}
export function typePays(entries, typical = {}) {
  const out = {};
  for (const k of TYPE_ORDER) {
    const mine = (entries || []).filter(e => e.type === k);
    const src = mine.length ? null : typical[k];
    if (!mine.length && !src) continue;
    out[k] = Object.fromEntries(
      Object.keys(REWARDS).map(r => [r, mine.length ? median(mine.map(e => +e[r] || 0)) : +src[r] || 0]),
    );
    // what a type always gives (a path's class tier, the pet) holds whatever today's rows are
    for (const r of ['abil', 'pet']) if (typical[k]?.[r]) out[k][r] = 1;
  }
  return out;
}
// One to three bars for Stars, XP and AP: a type's typical quest against the best-paying type on the board.
// 0 = it does not pay that. The other rewards are 1 (yes) or 0.
export function payLevels(pays) {
  const max = Object.fromEntries(
    LEVELLED.map(r => [r, Math.max(0, ...Object.values(pays || {}).map(p => +p[r] || 0))]),
  );
  const out = {};
  for (const [k, p] of Object.entries(pays || {})) {
    out[k] = {};
    for (const r of Object.keys(REWARDS)) {
      const v = +p[r] || 0;
      out[k][r] = v <= 0 ? 0 : !LEVELLED.includes(r) ? 1 : v >= 0.67 * max[r] ? 3 : v >= 0.34 * max[r] ? 2 : 1;
    }
  }
  return out;
}
// The "I need" list: the open quests that pay a reward, most first; ties keep the board's order.
export const needList = (entries, r) =>
  (entries || [])
    .map((e, i) => ({ e, i }))
    .filter(x => (+x.e[r] || 0) > 0)
    .sort((a, b) => (+b.e[r] || 0) - (+a.e[r] || 0) || a.i - b.i)
    .map(x => x.e);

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

// ---------- sub-tabs (switch `questtabs`) ----------
// One type at a time, picked from a row of tabs, instead of the long scroll of folding cards. Two layouts, picked on
// each device: 'top' (chips you swipe along, over the open type) and 'side' (a rail down the right edge, in thumb
// reach on a big phone). 'need' is the "I need" tab.
export const LAYOUTS = ['side', 'top'];
export const layoutRead = raw => (LAYOUTS.includes(raw) ? raw : LAYOUTS[0]);
// The open tab: the one she picked if it is still on the board, else the first type with something due today,
// else the first type.
export function pickTab(list, cur) {
  if (cur === 'need' || (list || []).some(t => t.id === cur)) return cur;
  return (list || []).find(t => t.due)?.id || list?.[0]?.id || '';
}
// The number on a tab: the count that leads its status line ("5 of 5 left" -> 5, "8 quests" -> 8), or ''.
// "All done" and lines with no number get none.
export const tabCount = status => (String(status || '').match(/^(\d+)\b/) || [])[1] || '';
// The tab's short name, where the type's own name is too long for a rail
export const TAB_NAME = { fest: 'Festival', chain: 'Chains', pet: 'Pet' };
export const tabName = id => TAB_NAME[id] || TYPES[id]?.[0] || '';
