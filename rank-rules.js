// Pure rules for monster ranks (docs/plans/64-ranks-legendary.md, switch `ranks`, needs `classes`): no DOM, no
// Firebase, no globals. Three ranks everywhere: Normal, Tough and Elite. The rune board's own side of a rank (what it
// does to the board) is in rune-rules.js; this file has the roll-free part every fight shares, what a rank does in a
// mini-game fight, and the seven Elites that stand on the map. combat.js uses it; tests/plan64.test.js plays fights.
import { windsUp } from './class-rules.js';

// Admin numbers, with their starting values
export const RANK_DEFAULTS = {
  eliteDays: 7, // days until a beaten Elite is back at its place
  eliteTrophies: 1, // Guardian trophies an Elite carries
};
export const rankSet = (settings, k) => {
  const v = settings?.[k];
  return Math.max(0, v === undefined || v === null || v === '' || !isFinite(+v) ? RANK_DEFAULTS[k] : +v);
};

// ---------- a rank in a mini-game fight ----------
// A Tough monster hits 15% harder (rankAtk in rune-rules.js, the same number as on the rune board) and winds up its
// big hit every second turn instead of every third. An Elite winds up as often and is also on guard: an element used
// twice in a row lands at GUARD of its hit, so a fight takes two games and not one.
export const GUARD = 0.6;
export const rankWindsUp = (rank, turn) => (rank ? turn > 0 && turn % 2 === 0 : windsUp(turn));
export const guardMul = (rank, el, last) => (rank === 'elite' && el && el === last ? GUARD : 1);
// what a rank does, in a line for the fight and the monster rows
export const RANK_SAYS = {
  tough: 'Hits harder and winds up a big hit every second turn.',
  elite: 'Winds up a big hit every second turn, and is ready for an element you use twice in a row.',
};

// ---------- the Elites on the map ----------
// One a region, standing at a place outside a town. m: the monster it is (its picture and element); ilvl: the average
// item level it asks for (economy G4, switch `needs`), on the content scale, a little under the region's own set.
// Raid bosses (plan 52) are made from the other monster of each region, so the two never look alike.
export const ELITES = {
  vale: { n: 'Old Greymuzzle', m: 'wolf', at: 'mill', ilvl: 0 },
  wood: { n: 'Nightsilk', m: 'spider', at: 'moon', ilvl: 3 },
  coast: { n: 'Saltbeard', m: 'pirate', at: 'tide', ilvl: 5 },
  plains: { n: 'Baron Hackle', m: 'gnoll', at: 'windmillro', ilvl: 7 },
  crag: { n: 'Grumbledeep', m: 'troll', at: 'deepveinmi', ilvl: 10 },
  ash: { n: 'Sparkwick', m: 'imp', at: 'rift', ilvl: 15 },
  peaks: { n: 'The Pale Lantern', m: 'wraith', at: 'stargazers', ilvl: 21 },
};
export const ELITE_HP = 1.5; // times the monster's own health
export const eliteReq = r => (ELITES[r]?.ilvl ? { ilvl: ELITES[r].ilvl } : null);
// where a region's Elite stands: its own place, or, if the Map editor took that away, another outside the towns
export function elitePlace(r, places) {
  const E = ELITES[r];
  if (!E) return '';
  const mine = (places || []).filter(p => p.r === r && p.k !== 'town');
  return (mine.find(p => p.id === E.at) || mine[0])?.id || '';
}
// the monster a fight against it starts with: full health every time
export function eliteFoe(r, monsters, at) {
  const E = ELITES[r],
    M = monsters[E?.m];
  if (!M) return null;
  const hp = Math.round(M.hp * ELITE_HP);
  return { id: 'elite0', m: M.id, at, hp, max: hp, rank: 'elite', n: E.n };
}
const dayNo = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
// days until it is back: 0 when it is there now. beaten: {region: the game day it was last beaten}
export function eliteBack(r, beaten, today, days) {
  const d = beaten?.[r];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return 0;
  // a day in the future (a clock that was wrong) never locks it for longer than the usual wait
  return Math.min(Math.max(0, Math.round(days)), Math.max(0, dayNo(d) + Math.round(days) - dayNo(today)));
}
// what a win holds, before gold: two of the monster's own part and the trophies
export const eliteLoot = (part, trophy, n) => ({ ...(part ? { [part]: 2 } : {}), ...(n > 0 ? { [trophy]: n } : {}) });
