// Home Quests: the pure parts of easier quest making (docs/plans/27-easy-quest-editing.md, switch `questkit`).
// Who a quest is for, the Easy/Medium/Hard difficulty chips, copies of a quest or a built-in, and the list search.
import { buildsOf } from './builds-rules.js';
import { color } from './rules.js';

// ---------- who a quest is for ----------
// A quest's "who" as one value for a <select>: 'me' (the hero playing), 'hero:<id>' (one other hero),
// 'offer' or 'house'. On the quest it is scope plus cid: scope 'me' with cid naming the hero it belongs to.
export function whoOptions(chars, active) {
  const others = Object.entries(chars || {})
    .filter(([id]) => id !== active)
    .sort((a, b) => (b[1]?.kid ? 1 : 0) - (a[1]?.kid ? 1 : 0) || String(a[1]?.name).localeCompare(String(b[1]?.name)))
    .map(([id, c]) => ['hero:' + id, 'Just ' + String(c?.name || 'them')]);
  return [['me', 'Just me'], ...others, ['offer', 'Offer to the family'], ['house', 'Household board']];
}
// the value for a quest already made
export function whoOf(q, active) {
  if (!q) return 'me';
  if (q.scope === 'offer' || q.scope === 'house') return q.scope;
  return q.cid && q.cid !== active ? 'hero:' + q.cid : 'me';
}
// the fields to write for a value
export function whoSave(value, active) {
  const v = String(value || 'me');
  if (v.startsWith('hero:') && v.length > 5) return { scope: 'me', cid: v.slice(5) };
  if (v === 'offer' || v === 'house') return { scope: v };
  return { scope: 'me', cid: active };
}
// a few words for the quest list: "for Mia", "household board"
export function whoLabel(q, chars, meUid) {
  if (q.scope === 'offer') return 'offered to the family';
  if (q.scope === 'house') return 'household board';
  const c = q.cid && chars?.[q.cid];
  if (c) return 'for ' + String(c.name || 'them');
  return q.uid === meUid ? 'just you' : 'just the maker';
}
// the hero a "who" value points at, for the difficulty chips: one hero, or the one playing
export const whoHero = (value, active) => (String(value).startsWith('hero:') ? String(value).slice(5) : active);

// ---------- Easy / Medium / Hard ----------
// Difficulty is on the 1 to 100 skill scale. The chips are relative to the skill of the hero it's for, so they
// match the colours on the board: Easy is green (+1 skill), Medium yellow (+2), Hard orange (+3).
const clampD = n => Math.max(1, Math.min(100, Math.round(n)));
export function diffPresets(skill) {
  const s = Math.max(1, Math.round(+skill || 1));
  return { easy: clampD(s - 15), med: clampD(s - 5), hard: clampD(s + 3) };
}
export function diffBand(diff, skill) {
  const [c] = color(+diff || 1, Math.max(1, Math.round(+skill || 1)));
  return c === 'or' ? 'hard' : c === 'ye' ? 'med' : 'easy';
}
export const MIN_CHIPS = [10, 20, 30, 60];

// ---------- copies ----------
const stepsOf = q =>
  (q.steps || [])
    .filter(s => s && !s.x)
    .map(s => ({ n: String(s.n || ''), min: +s.min || 20, diff: +s.diff || 1, boss: !!s.boss }));
// "Copy" on one of your quests: the same quest as a new one, for the same people
export function copyDraft(q, active) {
  return {
    n: (String(q.n || 'Quest') + ' (copy)').slice(0, 120),
    prof: q.prof,
    type: q.type,
    who: whoOf(q, active),
    party: q.party ? 1 : 0,
    ...(buildsOf(q) ? { st: buildsOf(q) } : {}),
    steps: stepsOf(q),
  };
}
// "Make my copy" on a built-in quest: kid built-ins go to a kid (her board), the grown-up repeatables to the
// household board, the grown-up chains are offered to the family, as the built-in itself is
export function builtinDraft(q, { kid, kidId, stars } = {}) {
  const who = kid ? (kidId ? 'hero:' + kidId : 'house') : q.type === 'repeat' ? 'house' : 'offer';
  return {
    n: String(q.n || 'Quest').slice(0, 120),
    prof: q.prof,
    type: q.type,
    who,
    party: 0,
    steps: stepsOf(q),
    stars,
  };
}
// a quick chore: one step, a repeatable, easy for the hero it's for
export function quickChore(n, skill) {
  const name = String(n || '')
    .trim()
    .slice(0, 120);
  if (!name) return null;
  return {
    n: name,
    prof: 'hearth',
    type: 'repeat',
    steps: [{ n: name, min: 15, diff: diffPresets(skill).easy, boss: false }],
  };
}

// ---------- search ----------
export function matches(text, query) {
  const words = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const t = String(text || '').toLowerCase();
  return words.every(w => t.includes(w));
}
