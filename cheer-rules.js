// Home Quests: one celebration for every good moment (docs/plans/62-celebration.md, switch `cheer`). Pure: no DOM.
// Everything that happens within a moment (a quest that also paid Stars and gained a level) is one celebration,
// the size of its biggest part.
export const SIZES = ['tick', 'quest', 'star', 'level', 'win'];
export const STARS_SHOWN = 5; // stars that fly, and ring, at most

// list: [{size, n?: Stars, l?: level, head?, sub?, pic?}] -> one of them all, or null
export function mergeCheers(list) {
  const known = (list || []).filter(m => SIZES.includes(m?.size));
  if (!known.length) return null;
  const size = SIZES[Math.max(...known.map(m => SIZES.indexOf(m.size)))],
    win = known.find(m => m.size === 'win');
  return {
    size,
    stars: known.reduce((a, m) => a + (m.size === 'star' ? Math.max(0, Math.round(+m.n || 0)) : 0), 0),
    level: Math.max(0, ...known.map(m => (m.size === 'level' ? +m.l || 0 : 0))),
    ...(win ? { head: win.head || '', sub: win.sub || '', pic: win.pic || '' } : {}),
  };
}
// What an award is worth cheering: a real-life quest, one tick of a list, Stars from anywhere; game play has its own
// screens. real: raid-rules.js raidHits, the same "is this real life".
export function awardCheer(ctx, real) {
  if (+ctx?.stars > 0) return { size: 'star', n: ctx.stars };
  if (!real) return null;
  // one tick of a list: it pays only this hero, and it is neither the last tick (whose Stars may wait for a grown-up's
  // check) nor a quest someone else finished
  return { size: ctx.solo && ctx.day && !ctx.joined && !ctx.src && !ctx.check?.stars ? 'tick' : 'quest' };
}

// how many bits of paper: none for the small moments
export const CONFETTI = { tick: 0, quest: 0, star: 0, level: 70, win: 150 };
export const LASTS = { tick: 600, quest: 900, star: 1400, level: 2000, win: 4200 }; // ms

// The tunes: [note, start in seconds, length]. Notes are half steps from middle C, all in C major, so any of them
// sound right together.
const TUNES = {
  tick: [[19, 0, 0.12]],
  quest: [
    [12, 0, 0.16],
    [16, 0.09, 0.16],
    [19, 0.18, 0.32],
  ],
  level: [
    [12, 0, 0.12],
    [12, 0.13, 0.12],
    [12, 0.26, 0.12],
    [19, 0.4, 0.3],
    [16, 0.4, 0.3],
    [24, 0.72, 0.7],
    [19, 0.72, 0.7],
    [16, 0.72, 0.7],
  ],
  win: [
    [7, 0, 0.14],
    [12, 0.15, 0.14],
    [16, 0.3, 0.14],
    [19, 0.45, 0.4],
    [16, 0.45, 0.4],
    [17, 0.9, 0.14],
    [21, 1.05, 0.14],
    [24, 1.2, 0.4],
    [16, 1.2, 0.4],
    [23, 1.65, 0.2],
    [24, 1.88, 1.1],
    [19, 1.88, 1.1],
    [16, 1.88, 1.1],
    [0, 1.88, 1.1],
  ],
};
const RING = [24, 26, 28, 31, 36]; // one for each Star, going up
export function tuneOf(c) {
  const base = TUNES[c.size === 'star' ? 'quest' : c.size] || [],
    end = base.reduce((a, [, t, d]) => Math.max(a, t + (d > 0.4 ? 0.3 : d)), 0),
    n = c.size === 'win' ? 0 : Math.min(STARS_SHOWN, c.stars || 0);
  return [...base, ...RING.slice(0, n).map((k, i) => [k, end + i * 0.12, 0.28])];
}
export const hz = n => 261.63 * 2 ** (n / 12);
