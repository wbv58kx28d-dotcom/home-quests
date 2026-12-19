// Pure rules for the "Make your hero" card (docs/plans/38-make-your-hero.md): no DOM, no Firebase, no globals.
// A brand new hero is asked to make her hero (name and look) once, before the starting weapon pick and the tour.
// The save key is state.made (STATE_V 20): 0 until she has made her hero, then the time she did.

// the card is due: not made yet, and a hero with no XP (heroes already playing are never asked)
export const makeDue = state => !!state && !state.made && !(+state.xp > 0);
// marks the hero made; returns false when it wasn't due
export function markMade(state, now = Date.now()) {
  if (!makeDue(state)) return false;
  state.made = now;
  return true;
}
// a typed name, tidied: trimmed, inside spaces folded, at most 30 characters; '' keeps the old name
export const cleanName = s =>
  String(s || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
