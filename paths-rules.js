// Home Quests: Paths, the pure rules (docs/plans/28-paths.md). No DOM, no state: tests/plan28.test.js.
// A class path's chapter is the key to class level 10, 20 or 30: the chapter opens two levels early and the
// class level holds just under the gate until it is done, while class XP keeps banking. A profession path's
// chapter opens 5 skill points under the cap and ends in the rank trial.
import { CLASS_CAP, CLASS_XP, classLv } from './class-rules.js';
import { CLASS_PATHS, PROF_PATHS } from './paths-data.js';

export { CLASS_PATHS, PROF_PATHS };
export const CLASS_GATES = [10, 20, 30];
export const OPEN_EARLY = 2; // a class chapter opens this many levels under its gate
export const PROF_EARLY = 5; // a profession chapter opens this many skill points under the cap
export const PROF_RANK = 25; // skill cap per rank, as today's trials

// the keys a grown-up's Iron Path has earned: Re-entry, Build and Push bosses (chapters 0 to 2); a hero on a
// later tier has all three
export const ironKeys = iron => (!iron ? 0 : (+iron.tier || 1) > 1 ? 3 : Math.max(0, Math.min(3, +iron.ch || 0)));
// the highest class level a number of keys allows
export const classCap = keys => (keys >= CLASS_GATES.length ? CLASS_CAP : CLASS_GATES[Math.max(0, keys)] - 1);
// classLv, held at the cap: the bar shows full and `held` says why
export function heldLv(xp, cap = CLASS_CAP) {
  const L = classLv(xp);
  if (L.l <= cap) return L;
  const need = CLASS_XP[cap] - CLASS_XP[cap - 1];
  return { l: cap, into: need, need, held: true, real: L.l };
}
// the chapter of a class path open now (0 to 2), or -1: none left, or the class isn't near its gate yet
export function classChapter(xp, keys) {
  if (keys >= CLASS_GATES.length) return -1;
  return classLv(xp).l >= CLASS_GATES[keys] - OPEN_EARLY ? keys : -1;
}
// the chapter of a profession path open now (0 to 2), or -1
export function profChapter(skill, cap) {
  cap = +cap || PROF_RANK;
  if (cap >= 4 * PROF_RANK) return -1;
  return (+skill || 0) >= cap - PROF_EARLY ? Math.floor((cap - 1) / PROF_RANK) : -1;
}
// a path's saved record, made fresh when the chapter it holds is not the one open now
export function pathRec(paths, id, ch) {
  const r = paths?.[id];
  return r && r.ch === ch && Array.isArray(r.done) ? r : { ch, done: [] };
}
// the version of a chapter a hero plays: { s: sessions, b: boss }. A grown-up profession boss is its trial.
export function chapterFor(path, ch, kid, trial) {
  const C = path?.chapters?.[ch];
  if (!C) return null;
  const v = (kid ? C.kid : C.adult) || C.kid;
  return { ...C, s: v.s, b: v.b || { n: 'Rank trial', min: 30, obj: [trial || 'The rank trial'] } };
}
// sessions left in a chapter and whether its boss is ready
export function chapterState(C, done) {
  const d = new Set(done || []);
  const left = C.s.map((s, i) => i).filter(i => !d.has(i));
  return { left, doneN: C.s.length - left.length, bossReady: !left.length };
}
// what one class's path looks like for a hero: keys, cap, the open chapter (or -1) and the level shown
export function classPath(cls, xp, { paths, iron, kid } = {}) {
  const useIron = cls === 'knight' && !kid && !!iron;
  const keys = useIron ? ironKeys(iron) : Math.max(0, Math.min(3, +paths?.[cls]?.ch || 0));
  const cap = classCap(keys);
  return { keys, cap, useIron, open: useIron ? -1 : classChapter(xp, keys), lv: heldLv(xp, cap) };
}
// the trainer's line on the Classes card and victory screen when a class is held at its gate
export const gateLine = (cls, kid, iron) => {
  const P = CLASS_PATHS[cls];
  return iron
    ? 'The next Iron Path boss opens the next level'
    : `Visit a trainer: the ${kid && P.kidN ? P.kidN : P.n} opens the next level`;
};
