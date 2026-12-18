// Home Quests: thank-you tokens (docs/plans/24-real-life-bridges.md, roadmap 3.11). Pure rules.
// Each hero has one thank-you a day to give to someone else in the family. The giver's game leaves a note in the
// `thanks` collection; the thanked hero's own game pays it once, the next time that hero is played (the kitchen
// helper's pattern: no device writes another hero's save).
//   note: {from, by, to, why, note, day, ts}   from/to: hero ids, by: the giver's name, why: a key of THANK_WHY,
//   note: her own words (optional), day: the giver's game day
export const THANK_WHY = {
  help: ['🤝', 'for helping me'],
  kind: ['💛', 'for being kind'],
  play: ['🎲', 'for playing with me'],
  meal: ['🍲', 'for a yummy meal'],
  work: ['💪', 'for working hard'],
};
export const THANKS_A_DAY = 1;
export const THANK_XP = 15;
const DAY = 864e5;
const text = (v, n) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
// what a thank-you says, after "thanked Mum": "for being kind", then her own words if she wrote any
export function thankWords(n) {
  const why = THANK_WHY[n?.why]?.[1] || 'for being you';
  const own = text(n?.note, 80);
  return own ? `${why}: ${own}` : why;
}
// the note the giver's game writes, or null when it can't be given (to yourself, to nobody)
export function thankNote({ from, by, to, why, note, day, ts } = {}) {
  if (!from || !to || from === to) return null;
  return {
    from: String(from),
    by: text(by, 40) || 'Someone',
    to: String(to),
    why: why in THANK_WHY ? why : 'kind',
    note: text(note, 80),
    day: String(day || ''),
    ts: +ts || 0,
  };
}
// how many thank-yous this hero can still give today, from the notes the family can see
export const thanksLeft = (notes, { from, day }) =>
  Math.max(0, THANKS_A_DAY - (notes || []).filter(n => n && n.from === from && n.day === day).length);
// The notes a hero is owed: for it, not from itself, not paid yet, at most 30 days old, and only the first
// THANKS_A_DAY from each giver on each day (so a changed client can't send a pile). Oldest first.
export function thanksDue(notes, { to, done = [], now }) {
  const paid = new Set(done);
  const seen = {};
  const out = [];
  for (const n of [...(notes || [])].filter(Boolean).sort((a, b) => (+a.ts || 0) - (+b.ts || 0))) {
    if (n.to !== to || !n.from || n.from === to || !n.id) continue;
    const k = `${n.from}|${n.day}`;
    seen[k] = (seen[k] || 0) + 1;
    if (seen[k] > THANKS_A_DAY) continue;
    if (paid.has(n.id) || now - (+n.ts || 0) > 30 * DAY || (+n.ts || 0) > now + DAY) continue;
    out.push(n);
  }
  return out;
}
// What a note pays the thanked hero. Stars only when the giver is a grown-up's hero (Josh, 2026-12-18): a kid's
// thank-you is XP and kind words, because nobody vouched for it. `giverKid` comes from the family list, never
// from the note.
export const thankReward = (price, { giverKid }) => ({
  xp: THANK_XP,
  stars: giverKid ? 0 : Math.max(0, Math.round(+price || 0)),
});
