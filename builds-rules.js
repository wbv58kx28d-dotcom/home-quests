// Home Quests: what a quest builds (docs/plans/72-gentle-strength.md, switch `builds`). Pure: no DOM, no Firebase.
// A quest grows its profession's stat (Hearthkeeping: Endurance) unless it says otherwise in `st`: one stat ('STR')
// or two that share its XP evenly ('STR,FLX'). A chore from the library that says nothing takes its entry's.
import { STAT_KEYS, STAT_N } from './req-rules.js';
import { LIB } from './chorelib-data.js';

// the library category only this switch shows
export const MOVES = 'moves';
// the stats a string names, at most two; [] for anything else
export function statsIn(st) {
  const l = [...new Set(String(st || '').split(','))];
  return l.length <= 2 && l.every(k => STAT_KEYS.includes(k)) ? l : [];
}
// how an award's stat XP is shared out: {STR: 0.5, FLX: 0.5}; null when `st` names no stat
export function statShare(st) {
  const l = statsIn(st);
  return l.length ? Object.fromEntries(l.map(k => [k, 1 / l.length])) : null;
}
// the stats a quest document names itself, '' for its profession's own. An empty `st` is a grown-up's choice of
// "the profession's own", so it wins over the library entry.
export function buildsOf(q) {
  const st = q && typeof q.st === 'string' ? q.st : LIB.find(e => q && e.id === q.lib)?.st;
  return statsIn(st).join();
}
export const buildsTxt = st =>
  statsIn(st)
    .map(k => STAT_N[k])
    .join(' and ');
// the Quest Creator's menu: [value, words]. own: the profession's stats in words
export const buildOptions = own => [
  ['', `The profession's own${own ? ` (${own})` : ''}`],
  ...[...STAT_KEYS, 'STR,FLX', 'STR,END'].map(k => [k, buildsTxt(k)]),
];
