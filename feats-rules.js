// Pure rules for Legendary gear and the real-life feat behind it (docs/plans/64-ranks-legendary.md, switch
// `legendary`): no DOM, no Firebase, no globals. A grown-up picks one year-sized feat per hero in Admin. When it is
// reached she picks one region's set, and from then on Epic pieces of that set can be improved to Legendary; the first
// feat also opens her Epic weapons. The next feat counts from where the last one ended, so a new one is a new year.
// Nothing here ever holds back a real-life quest.
import { SET_REGIONS, upgradeId } from './sets-rules.js';

const n0 = v => Math.max(0, Math.floor(+v || 0));
const sum = o => Object.values(o || {}).reduce((a, v) => a + n0(v), 0);

// [id, what it counts (one, many), the starting number, the most Admin can ask]
export const FEATS = Object.fromEntries(
  [
    ['days', 'real-life day', 'real-life days', 100, 1000],
    ['quests', 'real-life quest', 'real-life quests', 500, 10000],
    ['books', 'finished book', 'finished books', 25, 500],
    ['steps', 'step', 'steps', 1500000, 20000000],
    ['paths', 'finished class path', 'finished class paths', 1, 3],
  ].map(([id, one, many, def, max]) => [id, { id, one, many, def, max }]),
);
// what a hero nobody has set works towards
export const FEAT_DEFAULT = { kid: { k: 'days', n: 100 }, grown: { k: 'days', n: 150 } };
// the feat of a hero, from the characters list (Admin writes `feat` there)
export function featOf(c) {
  const d = FEAT_DEFAULT[c?.kid ? 'kid' : 'grown'],
    F = FEATS[c?.feat?.k];
  return F ? { k: F.id, n: featNum(F.id, c.feat.n) } : { ...d };
}
export const featNum = (k, n) => Math.min(FEATS[k].max, n0(n) || FEATS[k].def);

// Everything a feat can count, from her save. pathsDone: class paths finished (paths-rules.js knows).
export function featCounts(s, pathsDone = 0) {
  return {
    days: sum(s?.life?.days),
    quests: sum(s?.life?.q),
    books: (Array.isArray(s?.books) ? s.books : []).filter(b => b && b.done).length,
    steps: sum(s?.life?.steps),
    paths: n0(pathsDone),
  };
}
// The feats she has reached and used: [{k, n, set, day, at}] in state.craft.feats. at: every count on that day.
export const featsUsed = s => (Array.isArray(s?.craft?.feats) ? s.craft.feats.filter(f => f && f.set) : []);
// {k, n, have, done}: how far she is. It counts from the last feat she used.
export function featProgress(feat, counts, used) {
  const from = n0(used?.[used.length - 1]?.at?.[feat.k]),
    have = Math.max(0, n0(counts[feat.k]) - from);
  return { ...feat, have: Math.min(have, feat.n), done: have >= feat.n };
}
export const featWords = f => `${f.n.toLocaleString('en-US')} ${f.n === 1 ? FEATS[f.k].one : FEATS[f.k].many}`;

// the sets she may pick now: their story told, their Legendary step not open yet
export const featChoices = (told, known) =>
  SET_REGIONS.filter(s => (told || []).includes(s.id) && !(known || []).includes(upgradeId(s.id, 4)));
// Use a reached feat on a region's set. Returns the new state.craft, or null when it can't be done.
export function featUse(craft, region, { progress, counts, told, day }) {
  const c = { ...(craft || {}), known: [...(craft?.known || [])] };
  if (!progress?.done || !featChoices(told, c.known).some(s => s.id === region)) return null;
  c.known.push(upgradeId(region, 4));
  if (!c.known.includes(ARMS_UP)) c.known.push(ARMS_UP);
  c.feats = [...featsUsed({ craft }), { k: progress.k, n: progress.n, set: region, day, at: { ...counts } }];
  return c;
}
// the step that makes an Epic weapon Legendary (sets-rules.js armsCost)
export const ARMS_UP = 'up-arms-4';
