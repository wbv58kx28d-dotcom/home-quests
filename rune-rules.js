// Pure rules for the rune board (docs/plans/50-rune-board.md, switch `runes`): no DOM, no Firebase, no globals.
// runes.js draws the board and combat.js runs the fight; tests/rune.test.js checks these and plays whole fights.
// A rune fight is a class battle where one board of element runes lasts the whole fight. A turn is one chain
// dragged through touching runes of one element: its length is the grade (2 glancing, 3 to 5 solid, 6 or more a
// critical) and its element is the attack. Tougher monsters spoil the board.
import {
  CRIT,
  ELEMENTS,
  ELEMENT_ORDER,
  GLANCE,
  SOLID,
  damage,
  monsterHit,
  strongAgainst,
  tierOf,
} from './class-rules.js';

// Admin numbers, with their starting values
export const RUNE_DEFAULTS = {
  runeToughPct: 25, // chance in % that a monster is Tough in a rune fight
  runeToughXp: 50, // extra class XP in % for each Tough or Elite monster beaten on the board
  runeParXp: 25, // extra class XP in % for a win in par turns or fewer
};
export const runeSet = (settings, k) => {
  const v = settings?.[k];
  return v === undefined || v === null || v === '' || !isFinite(+v) ? RUNE_DEFAULTS[k] : +v;
};

export const RN = 6; // the board is RN x RN
export const CELLS = RN * RN;
export const SOLID_AT = 3,
  CRIT_AT = 6;
export const WILD = 'wild', // a Spark: links any runes
  ASH = 'ash'; // a burnt rune: can't be chained, swept away by a chain that passes beside it
// rune kinds on the board for each challenge: fewer kinds make longer chains
export const KINDS = { easy: 4, medium: 5, hard: 6 };

// ---------- who plays what ----------
// Admin picks the games a hero fights with: the rune board, the mini-games, or both (a pick at the start of
// each fight). A hero nobody has set plays the default for their kind.
export const GAMES = ['runes', 'mini', 'both'];
export const GAMES_NAME = { runes: 'Rune board', mini: 'Mini-games', both: 'Both: pick at the start of a fight' };
export const GAMES_DEFAULT = { kid: 'mini', grown: 'runes' };
export const gamesOf = c => (GAMES.includes(c?.games) ? c.games : c?.kid ? GAMES_DEFAULT.kid : GAMES_DEFAULT.grown);
// how the next fight is played: 'runes', 'mini', or 'ask' (show the two buttons). With the switch off it is
// always the mini-games.
export const fightStyle = (c, on) => {
  if (!on) return 'mini';
  const g = gamesOf(c);
  return g === 'both' ? 'ask' : g;
};

// ---------- the board ----------
// The rune kinds of a fight. Only elements the class has opened go on the board, so every rune on it is one
// she can use at full strength: a board of greyed, locked runes read as "nothing to play" (Josh, 2026-12-21).
// The element that is strong against each monster comes first (when she has it), then the rest in the order
// they open, until there are n. A new class has three elements, so its first boards hold three kinds and grow
// as she levels. With no class level given, every element counts as opened.
export function boardKinds(foeEls, n = 5, lv = Infinity) {
  const has = el => tierOf(el, lv) > 0;
  const out = [];
  for (const el of foeEls) {
    const s = strongAgainst(el);
    if (s && has(s) && !out.includes(s)) out.push(s);
  }
  for (const k of ELEMENT_ORDER) if (out.length < n && has(k) && !out.includes(k)) out.push(k);
  return out.slice(0, Math.max(2, n));
}
export const rowOf = i => Math.floor(i / RN),
  colOf = i => i % RN;
// touching, corners too
export const adj = (a, b) => a !== b && Math.abs(rowOf(a) - rowOf(b)) <= 1 && Math.abs(colOf(a) - colOf(b)) <= 1;
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
// g: the rune in each cell (an element id, WILD or ASH). h: a mark on a cell, or null: {k, n} where k is
// 'hex' (bursts when n runs out), 'frost' (can't be chained), 'shock' (hurts when chained) or 'glare' (its
// symbol is hidden), and n the turns it has left.
export function newBoard(kinds, rnd = Math.random) {
  const B = { kinds: [...kinds], g: [], h: Array(CELLS).fill(null) };
  do B.g = Array.from({ length: CELLS }, () => pick(kinds, rnd));
  while (!hasMove(B));
  return B;
}
const blocked = (B, i) => B.g[i] === ASH || B.h[i]?.k === 'frost';
const fits = (a, b) => a === b || a === WILD || b === WILD;
// the element a chain is made of: its first rune that is not a Spark ('' for Sparks only)
export const chainKind = (B, chain) => {
  for (const i of chain) if (B.g[i] !== WILD) return B.g[i];
  return '';
};
// may cell i be added to the end of the chain?
export function canLink(B, chain, i) {
  if (!(i >= 0 && i < CELLS) || blocked(B, i) || chain.includes(i)) return false;
  if (!chain.length) return true;
  if (!adj(i, chain[chain.length - 1])) return false;
  const k = chainKind(B, chain);
  return !k || B.g[i] === WILD || B.g[i] === k;
}
// a whole chain, as the fight accepts it: two or more cells, each a legal link
export function validChain(B, chain) {
  if (!Array.isArray(chain) || chain.length < 2) return false;
  for (let n = 0; n < chain.length; n++) if (!canLink(B, chain.slice(0, n), chain[n])) return false;
  return true;
}
export function hasMove(B) {
  for (let i = 0; i < CELLS; i++)
    for (let j = i + 1; j < CELLS; j++)
      if (adj(i, j) && !blocked(B, i) && !blocked(B, j) && fits(B.g[i], B.g[j])) return true;
  return false;
}

// ---------- a chain's worth ----------
export const gradeOf = n => (n >= CRIT_AT ? CRIT : n >= SOLID_AT ? SOLID : GLANCE);
// each rune past the grade's first adds 12%
export const lenMul = n => 1 + 0.12 * Math.max(0, n - (n >= CRIT_AT ? CRIT_AT : SOLID_AT));
// Focus from a chain: 1 for solid, 2 for a critical (the same as a tier 1 ability)
export const focusGain = g => (g === CRIT ? 2 : g === SOLID ? 1 : 0);
// What a chain of n runes of element `att` does to one monster. The maths is a class battle's tier 1 hit
// (class-rules damage) times the chain's length; each tier of that element the class has opened past the
// first adds 10%. An element the class has not opened yet is a dull rune: it hits, but never as a strong one.
export function runeDamage({ pow, n, cls, att, monEl, lv, monLv, wx = 1 }) {
  const top = tierOf(att, lv);
  const d = damage({ pow, tier: 1, g: gradeOf(n), cls, att: top ? att : '', monEl, lv, monLv });
  return Math.max(1, Math.round(d * lenMul(n) * (1 + 0.1 * Math.max(0, top - 1)) * wx));
}
export const isDull = (el, lv) => !!ELEMENTS[el] && !tierOf(el, lv);

// ---------- after a chain ----------
// Take the chain off the board, sweep away ash beside it, drop what is above and fill from the top. A critical
// leaves a Spark at the top of the column the chain ended in. Returns what happened:
// fresh (cells that changed), swept (ash cleared), shocks (shock runes chained), hexes (hexed runes broken).
export function clearChain(B, chain, rnd = Math.random) {
  const gone = new Set(chain);
  let swept = 0,
    shocks = 0,
    hexes = 0;
  for (const i of chain) {
    if (B.h[i]?.k === 'shock') shocks++;
    if (B.h[i]?.k === 'hex') hexes++;
  }
  for (let i = 0; i < CELLS; i++)
    if (B.g[i] === ASH && chain.some(j => adj(i, j))) {
      gone.add(i);
      swept++;
    }
  const sparkCol = chain.length >= CRIT_AT ? colOf(chain[chain.length - 1]) : -1;
  const fresh = new Set();
  for (let c = 0; c < RN; c++) {
    const keep = [];
    for (let r = RN - 1; r >= 0; r--) if (!gone.has(r * RN + c)) keep.push([B.g[r * RN + c], B.h[r * RN + c]]);
    const missing = RN - keep.length;
    for (let k = 0; k < missing; k++) keep.push([c === sparkCol && k === 0 ? WILD : pick(B.kinds, rnd), null]);
    for (let r = RN - 1, k = 0; r >= 0; r--, k++) {
      const i = r * RN + c;
      if (B.g[i] !== keep[k][0] || B.h[i] !== keep[k][1] || gone.has(i)) fresh.add(i);
      B.g[i] = keep[k][0];
      B.h[i] = keep[k][1];
    }
  }
  return { fresh, swept, shocks, hexes };
}
// The end of a turn: every mark counts down. A hex that runs out bursts (and is gone); the others just fade.
// Returns the cells that burst and the cells that changed.
export function tickMarks(B) {
  const burst = [],
    changed = [];
  for (let i = 0; i < CELLS; i++) {
    const m = B.h[i];
    if (!m) continue;
    changed.push(i);
    if (--m.n > 0) continue;
    if (m.k === 'hex') burst.push(i);
    B.h[i] = null;
  }
  return { burst, changed };
}
// a dead board (no two runes that link) is dealt again, marks and all
export function reshuffleIfStuck(B, rnd = Math.random) {
  if (hasMove(B)) return false;
  const nb = newBoard(B.kinds, rnd);
  B.g = nb.g;
  B.h = nb.h;
  return true;
}

// ---------- tougher monsters ----------
// Three ranks. A normal monster leaves the board alone. A Tough one (a roll, runeToughPct) hits 15% harder and
// has its element's board ability. An Elite (a tower Guardian today) has that and a second one.
export const RANK_NAME = { tough: 'Tough', elite: 'Elite' };
// What each ability does to the board. n: runes it touches. turns: how long a mark lasts.
export const ABILITY = {
  ash: { n: 'Scorch', what: 'burns runes to ash', cells: 2 },
  frost: { n: 'Freeze', what: 'freezes runes for a while', cells: 3, turns: 2 },
  grow: { n: 'Overgrow', what: 'turns runes into its own element', cells: 3 },
  quake: { n: 'Rumble', what: 'shakes a row of runes into a new order', cells: RN },
  shock: { n: 'Static', what: 'charges runes that sting when chained', cells: 3, turns: 3 },
  glare: { n: 'Glare', what: 'hides the symbols of runes', cells: 4, turns: 2 },
  hex: { n: 'Hex', what: 'hexes a rune that bursts if it is left', cells: 1, turns: 3 },
};
// a monster's own ability, by its element, and the second one an Elite adds
export const ABILITY_OF = {
  fire: 'ash',
  water: 'frost',
  leaf: 'grow',
  stone: 'quake',
  storm: 'shock',
  light: 'glare',
  shadow: 'hex',
};
const SECOND = {
  fire: 'hex',
  water: 'shock',
  leaf: 'frost',
  stone: 'ash',
  storm: 'quake',
  light: 'hex',
  shadow: 'glare',
};
export const abilitiesOf = (rank, monEl) =>
  !rank || !ABILITY_OF[monEl] ? [] : rank === 'elite' ? [ABILITY_OF[monEl], SECOND[monEl]] : [ABILITY_OF[monEl]];
// The roll for Tough, the same every time for one monster: seed is the map encounter's id, or the day and the
// monster for a hunt, so leaving and coming back doesn't change it.
export function rollRank(seed, pct) {
  let h = 11;
  for (const ch of String(seed)) h = (h * 33 + ch.charCodeAt(0)) % 1000003;
  return h % 100 < Math.max(0, Math.min(100, +pct || 0)) ? 'tough' : '';
}
export const rankAtk = (atk, rank) => (rank === 'tough' ? Math.max(1, Math.round(atk * 1.15)) : atk);
// The ability a monster uses after the hero's turn `turn` (1 is her first), or ''. A Tough monster acts on
// turns 1, 3, 5...; an Elite on every turn, its two abilities taking turns.
export function abilityDue(rank, monEl, turn) {
  const list = abilitiesOf(rank, monEl);
  if (!list.length || turn < 1) return '';
  if (rank === 'elite') return list[(turn - 1) % list.length];
  return turn % 2 === 1 ? list[0] : '';
}
// Use an ability on the board. Returns the cells it touched (for the flash). It never touches a Spark, ash,
// or a rune that already has a mark.
export function castAbility(B, kind, monEl, rnd = Math.random) {
  const A = ABILITY[kind];
  if (!A) return [];
  if (kind === 'quake') {
    // one row, dealt into a new order (marks travel with their runes)
    const r = Math.floor(rnd() * RN),
      idx = Array.from({ length: RN }, (_, c) => r * RN + c),
      cells = idx.map(i => [B.g[i], B.h[i]]);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    idx.forEach((i, k) => ([B.g[i], B.h[i]] = cells[k]));
    return idx;
  }
  const free = [];
  for (let i = 0; i < CELLS; i++)
    if (B.g[i] !== WILD && B.g[i] !== ASH && !B.h[i] && !(kind === 'grow' && B.g[i] === monEl)) free.push(i);
  const out = [];
  for (let k = 0; k < A.cells && free.length; k++) {
    const i = free.splice(Math.floor(rnd() * free.length), 1)[0];
    if (kind === 'ash') B.g[i] = ASH;
    else if (kind === 'grow') B.g[i] = B.kinds.includes(monEl) ? monEl : B.g[i];
    else B.h[i] = { k: kind, n: A.turns };
    out.push(i);
  }
  return out;
}
// what a burst hex and a chained shock rune take from the hero, from the attack of the monster that made them
export const hexDamage = atk => Math.max(1, Math.round(atk * 0.6));
export const shockDamage = atk => Math.max(1, Math.round(atk * 0.3));
// a monster's hit on a rune turn: the chain she just made is her block against a big hit
export const runeMonsterHit = (atk, cls, big, g) => monsterHit(atk, cls, big, g);

// ---------- class powers ----------
// Chains earn Focus, and each class spends it on its own board power.
export const POWERS = {
  knight: { id: 'whirl', n: 'Whirl', cost: 3, what: 'Your next chain hits every monster.' },
  ranger: { id: 'swap', n: 'Quick Swap', cost: 2, what: 'Swap any two runes, then chain as usual.' },
  mage: { id: 'transmute', n: 'Transmute', cost: 3, what: 'Tap a rune. The four runes beside it turn into it.' },
};
export const canPower = (cls, pips) => !!POWERS[cls] && (+pips || 0) >= POWERS[cls].cost;
// Ranger: swap two cells (marks travel with their runes). Ash and frozen runes can be moved too.
export function swapCells(B, a, b) {
  if (a === b || !(a >= 0 && a < CELLS) || !(b >= 0 && b < CELLS)) return false;
  [B.g[a], B.g[b]] = [B.g[b], B.g[a]];
  [B.h[a], B.h[b]] = [B.h[b], B.h[a]];
  return true;
}
// Mage: the four runes beside cell i (not corners) become its kind. Ash can't be the source, but ash beside
// it is turned. Marks stay where they are. Returns the cells changed, or null if it can't be done there.
export function transmute(B, i) {
  if (!(i >= 0 && i < CELLS) || B.g[i] === ASH) return null;
  const out = [];
  for (const [dr, dc] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const r = rowOf(i) + dr,
      c = colOf(i) + dc;
    if (r < 0 || c < 0 || r >= RN || c >= RN) continue;
    B.g[r * RN + c] = B.g[i];
    out.push(r * RN + c);
  }
  return out;
}

// ---------- the turn par ----------
// A win in par turns or fewer is a quick win and pays extra class XP. Par is what a good player needs: about
// 2.1 solid hits' worth of damage a turn, and one more turn for every monster after the first.
export function parTurns(totalHp, pow, nFoes = 1) {
  return Math.max(2, Math.ceil(Math.max(1, +totalHp || 1) / (Math.max(1, +pow || 1) * 2.1)) + Math.max(0, nFoes - 1));
}
export const quickWin = (turns, par) => turns > 0 && turns <= par;

// ---------- a player for the tests and the smoke test ----------
// The best chain on the board for one target by damage, looking `budget` steps deep from every cell. worth(chain)
// scores a chain; the default is its damage as a count of runes with a strong element worth half as much again.
export function bestChain(B, worth, budget = 1500) {
  let best = [],
    score = -Infinity;
  const walk = (chain, left) => {
    if (chain.length >= 2) {
      const s = worth(chain);
      if (s > score) {
        score = s;
        best = [...chain];
      }
    }
    if (left.n-- <= 0) return;
    const last = chain[chain.length - 1];
    for (let i = 0; i < CELLS; i++)
      if (adj(i, last) && canLink(B, chain, i)) {
        chain.push(i);
        walk(chain, left);
        chain.pop();
      }
  };
  for (let i = 0; i < CELLS; i++) if (canLink(B, [], i)) walk([i], { n: budget });
  return best;
}
