// Travel maths (stream D). Pure: no DOM, no Firebase, no globals.
import { meets } from './req-rules.js';
import { chainDone } from './rules.js';

// The level a place needs: its own (map review M1, set in the Map editor) or its region's, whichever is higher.
export const placeLv = (place, regionLv) => Math.max(+regionLv || 1, +(place && place.lv) || 0);

// Can this hero go there? Today only the level counts; G4 adds place req (stats) through the same meets().
export const enterCheck = (hero, place, regionLv) => meets(hero, { lv: placeLv(place, regionLv) });

// Map quest markers (decided 2026-12-16): a marker pays a small arrival bonus at most, capped at about a
// discovery's worth (settings qmXp and qmGold), and may point at a real-life quest where the big reward is.
// Values set higher in the Map editor before the cap are clamped here, when they are read.
export const QM_CAP = { xp: 120, gold: 25 };
const clampN = (v, max) => Math.max(0, Math.min(Math.max(0, +max || 0), Math.round(+v || 0)));
export const qmReward = (mark, cap = QM_CAP) => ({
  xp: clampN(mark && mark.xp, cap.xp ?? QM_CAP.xp),
  gold: clampN(mark && mark.gold, cap.gold ?? QM_CAP.gold),
});

// Where a marker's linked real quest stands for this hero: '' (no link, or not one this hero can see),
// 'offer' (can be accepted), 'board' (on the hero's or the house board) or 'done' (a finished chain).
// lists: { mine, house, offers } arrays of quests; prog: state.prog; fin: state.fin.
export function qmLink(mark, lists, prog = {}, fin = []) {
  const id = mark && mark.q;
  if (!id) return { st: '', quest: null };
  const has = a => (a || []).find(q => q.id === id);
  const q = has(lists.mine) || has(lists.house);
  if (q) {
    const chain = q.type === 'chain' || q.type === 'once';
    const done = chain && chainDone(q, prog[q.id], fin);
    return { st: done ? 'done' : 'board', quest: q };
  }
  const o = has(lists.offers);
  return o ? { st: 'offer', quest: o } : { st: '', quest: null };
}
