// Home Quests: quests done together (plan 53, switch `together`). Pure rules: no DOM, no Firebase.
// The hero who finishes a quest picks everyone who joined in. Each of them gets a note in the `helps` collection
// (marked k: 'quest'; the kitchen helper's notes have no k), and that hero's own game pays it the next time it
// is played, so no device ever writes another hero's save.
export const TOGETHER_DAYS = 30; // a note is good for this long
export const PAID_KEEP = 300; // paid note ids kept in state.helped: more than the notes a game listens to

const num = n => (Number.isFinite(+n) ? +n : 0);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, num(n)));
const line = (t, n) => String(t ?? '').slice(0, n);

// "Dad, Mia" in the log's party field
export const joinNames = names => [...new Set((names || []).filter(Boolean))].join(', ');
// The family heroes named in a party line: ids, never the hero playing. A name that itself holds a comma still
// matches, and "Someone else" names nobody.
export function heroesIn(party, chars, active) {
  const p = `, ${String(party || '')}, `,
    seen = new Set();
  return Object.keys(chars || {})
    .sort()
    .filter(id => {
      const n = chars[id]?.name;
      if (id === active || !n || seen.has(n) || !p.includes(`, ${n}, `)) return false;
      seen.add(n);
      return true;
    });
}
// "Mia", "Mia and Sam", "Mia, Sam and Jo"
export const andList = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] || '');

// The XP before anything of the finisher's own: not their party or rested bonus (the helper's own apply)
export const plainXP = (xp, { partyMul = 1, rested } = {}) =>
  Math.max(0, Math.round(num(xp) / (partyMul > 0 ? partyMul : 1) / (rested ? 2 : 1)));

// The note for one helper. names: everyone on the quest, so the helper's log can say who with.
export function questNote(ctx, { from, by, to, toName, names, day, ts }) {
  const src = ctx.src || {};
  return {
    k: 'quest',
    from,
    by: line(by, 40),
    to,
    n: line(ctx.txt, 120),
    xp: Math.round(clamp(ctx.plain, 0, 5000)),
    stars: Math.round(clamp(ctx.rawStars, 0, 50)),
    prof: ctx.prof || '',
    st: ctx.st || '',
    diff: ctx.diff == null ? null : num(ctx.diff),
    boss: !!ctx.boss,
    day: !!ctx.day,
    capped: !!ctx.capped,
    ap: 0,
    with: line(joinNames([by, ...(names || [])].filter(n => n !== toName)), 200),
    src: { kind: String(src.kind || ''), id: String(src.id || ''), step: Number.isInteger(src.step) ? src.step : -1 },
    gday: String(day || ''),
    ts,
  };
}

// a note is another device's word: its numbers are clamped before they are paid
export function notePay(h, profs) {
  return {
    n: line(h?.n, 120) || 'A quest together',
    xp: Math.round(clamp(h?.xp, 0, 5000)),
    stars: Math.round(clamp(h?.stars, 0, 50)),
    ap: clamp(h?.ap, 0, 20),
    prof: profs?.[h?.prof] ? h.prof : null,
    st: h?.st ? String(h.st) : undefined,
    diff: h?.diff == null ? undefined : clamp(h.diff, 1, 100),
  };
}

// The notes a hero is still owed, oldest first
export function questsDue(notes, { to, done, now }) {
  const paid = new Set(done || []);
  return (notes || [])
    .filter(
      h =>
        h &&
        h.k === 'quest' &&
        h.id &&
        h.to === to &&
        h.from !== to &&
        !paid.has(h.id) &&
        Number.isFinite(+h.ts) &&
        now - h.ts < TOGETHER_DAYS * 864e5 &&
        h.ts < now + 864e5,
    )
    .sort((a, b) => a.ts - b.ts);
}
