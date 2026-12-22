// Home Quests: the pure parts of the chore library and favourites (docs/plans/29-chore-library.md, switch
// `chorelib`). The library itself is chorelib-data.js; the screens are chorelib.js.
import { CATS, LIB } from './chorelib-data.js';
import { diffPresets, matches } from './questkit-rules.js';

export { CATS, LIB };
export const libEntry = id => LIB.find(e => e.id === id) || null;

// ---------- which days ----------
// A quest may carry days: weekdays it shows on, 0 Sunday to 6 Saturday (as Date.getDay). None means every day.
export const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const DAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// the weekday of a game day key ('2026-12-16' is a Wednesday): read as a date, not a time, so no time zone moves it
export function weekdayOf(dkey) {
  const [y, m, d] = String(dkey || '')
    .split('-')
    .map(Number);
  if (!y || !m || !d) return new Date().getDay();
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
export function cleanDays(days) {
  const s = [...new Set([].concat(days || []).map(Number))].filter(n => Number.isInteger(n) && n >= 0 && n <= 6);
  s.sort((a, b) => a - b);
  return s.length && s.length < 7 ? s : [];
}
export const dueOn = (q, wd) => !cleanDays(q?.days).length || cleanDays(q.days).includes(wd);
export function daysLabel(days) {
  const d = cleanDays(days);
  if (!d.length) return '';
  if (d.join() === '1,2,3,4,5') return 'weekdays';
  if (d.join() === '0,6') return 'weekends';
  if (d.length === 1) return DAY_NAME[d[0]] + 's';
  return d.map(i => DAY_SHORT[i]).join(', ');
}
// the next day it shows, for "next: Wednesday"
export function nextDue(days, wd) {
  const d = cleanDays(days);
  if (!d.length) return wd;
  for (let i = 1; i <= 7; i++) if (d.includes((wd + i) % 7)) return (wd + i) % 7;
  return wd;
}

// ---------- favourites ----------
// A hero's favourites (state.favs) hold quest ids and library ids ('lib:<id>'). A quest added from the library
// counts as a favourite when its library entry is one, so a heart set in the library follows it to the board.
export const libKey = id => 'lib:' + id;
export const isFav = (q, favs) => {
  const f = favs || [];
  return !!q && (f.includes(q.id) || (!!q.lib && f.includes(libKey(q.lib))));
};
export function toggleFav(favs, key) {
  const f = [].concat(favs || []);
  const i = f.indexOf(key);
  if (i >= 0) f.splice(i, 1);
  else f.push(key);
  return f.slice(-200);
}
// favourites first, otherwise the order it came in
export function favFirst(list, favs) {
  const a = [],
    b = [];
  for (const q of list || []) (isFav(q, favs) ? a : b).push(q);
  return [...a, ...b];
}

// ---------- the library ----------
// the quest an entry makes, for the hero it's for (skill sets Easy/Medium/Hard as the Quest Creator's chips do)
export function libDraft(e, skill, days) {
  if (!e) return null;
  const p = diffPresets(skill);
  const diff = e.d === 'h' ? p.hard : e.d === 'm' ? p.med : p.easy;
  const d = cleanDays(days === undefined ? e.days : days);
  return {
    n: e.n,
    prof: e.prof,
    type: e.type,
    lib: e.id,
    ...(d.length ? { days: d } : {}),
    steps: [{ n: e.n, min: e.min, diff, boss: false }],
  };
}
const searchText = e => `${e.n} ${CATS.find(c => c.id === e.cat)?.n || ''}`;
// the library as the screen shows it: favourites, then each category, all narrowed by a search.
// kidOnly keeps the entries a young kid can do alone; skip: categories left out (their switch is off).
export function libView({ query = '', favs = [], kidOnly = false, skip = [] } = {}) {
  const keep = e => !skip.includes(e.cat) && (!kidOnly || e.kid) && (!query || matches(searchText(e), query));
  const fav = LIB.filter(e => (favs || []).includes(libKey(e.id)) && keep(e));
  const cats = CATS.map(c => ({ ...c, items: LIB.filter(e => e.cat === c.id && keep(e)) })).filter(c => c.items.length);
  return { fav, cats, count: cats.reduce((n, c) => n + c.items.length, 0) };
}
// the live quests already made from an entry, for "On the board"
export const madeFrom = (id, live) => (live || []).filter(q => q && q.lib === id && !q.gone);
