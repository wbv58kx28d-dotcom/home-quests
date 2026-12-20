// Pure rules for Cloudclimb Tower (docs/plans/40-tower.md, switch `tower`): no DOM, no Firebase, no globals.
// combat.js imports these; tests/tower.test.js checks them. The tower is a free practice arena on top of class
// battles: a fight there costs no AP, every floor is one level harder than the one below, a new floor pays a
// chest once, and a cleared floor can be fought again for small rewards. Only the first few wins of a day pay
// anything, so the tower stays a game to play and never replaces real-life quests. It never pays Stars or hero XP.
import { packHp } from './class-rules.js';

export const TOWER_NAME = 'Cloudclimb Tower';
// The top floor: one floor for each class level today. An expansion that raises the class cap adds floors by
// raising this number alone: every rule below works for any floor, and the floors already built stay as they are.
export const TOWER_TOP = 30;
// the floors the sixteen monsters are spread over; floors above it meet the last regions' monsters, tougher
const SPREAD = 30;

// Admin numbers, with their starting values
export const TOWER_DEFAULTS = {
  towerDaily: 5, // tower wins a day that pay rewards (0 = the tower pays nothing)
  towerXpPct: 50, // class XP from a paid tower win, in % of a hunt's
  towerGoldPct: 100, // gold from the tower, in % of the table's
  towerRecipePct: 3, // chance in % that a paid win on a cleared floor (10 and up) teaches a crafting recipe
};
export const towerSet = (settings, k) => {
  const v = settings?.[k];
  return v === undefined || v === null || v === '' || !isFinite(+v) ? TOWER_DEFAULTS[k] : Math.max(0, +v);
};

// the monsters in the order their regions open, so low floors meet the valley's and high floors the peaks'
export const TOWER_MONSTERS = [
  'wolf',
  'boar',
  'goblin',
  'spider',
  'treant',
  'bandit',
  'crab',
  'pirate',
  'gnoll',
  'harpy',
  'golem',
  'troll',
  'imp',
  'salamander',
  'wyvern',
  'wraith',
];
const N = TOWER_MONSTERS.length;
const clampFloor = n => Math.max(1, Math.min(TOWER_TOP, Math.round(+n) || 1));
// every fifth floor is a Guardian: one big monster with a bigger chest
export const isGuardian = n => clampFloor(n) % 5 === 0;
// how many monsters stand on a floor: a pair on floors 13, 18, 23, 28 and three on 24 and 29
export function floorPack(n) {
  n = clampFloor(n);
  if (n >= 20 && n % 5 === 4) return 3;
  if (n >= 10 && n % 5 === 3) return 2;
  return 1;
}
// One monster's health and attack at a floor's level, on the line the map's own monsters sit on (a Gray Wolf at
// level 1 has 60 and 10, a Frost Wyvern at 25 has 320 and 30).
export const floorHp = n => Math.round(50 + 10.5 * clampFloor(n));
export const floorAtk = n => Math.round(9.5 + 0.9 * clampFloor(n));
const GUARD_HP = 1.4,
  GUARD_ATK = 1.1;
// The floor's monsters, the same every time: [{m, lv, hp, max, atk}]. The lead climbs through TOWER_MONSTERS
// with a little wobble, so two floors in a row rarely share an element; pack mates are its neighbours.
export function floorFoes(n) {
  n = clampFloor(n);
  const at = Math.round(((Math.min(n, SPREAD) - 1) / (SPREAD - 1)) * (N - 1)) + [0, -2, 1, -1, 2][n % 5];
  const idx = i => Math.max(0, Math.min(N - 1, i));
  const pack = floorPack(n),
    guard = isGuardian(n);
  return Array.from({ length: pack }, (_, i) => {
    const hp = guard ? Math.round(floorHp(n) * GUARD_HP) : packHp(floorHp(n), pack);
    return {
      m: TOWER_MONSTERS[idx(at + (i === 1 ? -1 : i === 2 ? 1 : 0))],
      lv: n,
      hp,
      max: hp,
      atk: Math.round(floorAtk(n) * (guard ? GUARD_ATK : 1)),
    };
  });
}

// ---------- the save: state.tower = { best, day, paid } ----------
// best: the highest floor cleared. day and paid: the game day and how many wins have paid on it.
export const freshTower = () => ({ best: 0, day: '', paid: 0 });
export const towerBest = t => Math.max(0, Math.min(TOWER_TOP, Math.round(+t?.best) || 0));
// paid wins left today
export const paidLeft = (t, day, cap) =>
  Math.max(0, Math.round(cap) - (t?.day === day ? Math.max(0, +t.paid || 0) : 0));
// the next floor to climb, or 0 at the top
export const nextFloor = t => (towerBest(t) >= TOWER_TOP ? 0 : towerBest(t) + 1);
// Why a floor can't be fought now, or ''. A cleared floor is always open (practice). The next new floor needs
// a paid win left today, so its chest is never lost to the cap; floors above it are locked.
export function floorLock(n, t, day, cap) {
  n = Math.round(+n) || 0;
  if (n < 1 || n > TOWER_TOP) return 'There is no such floor';
  const best = towerBest(t);
  if (n <= best) return '';
  if (n > best + 1) return `Clear floor ${best + 1} first`;
  return paidLeft(t, day, cap) > 0 ? '' : 'The stairs up open again tomorrow';
}
// A win on floor n: {paid, first}. first: it is a new floor (its chest opens). paid: this win pays rewards.
export function winKind(n, t, day, cap) {
  const first = n === towerBest(t) + 1;
  return { first, paid: paidLeft(t, day, cap) > 0 };
}
// the save after a win
export function afterWin(n, t, day, paid) {
  const same = t?.day === day;
  return {
    best: Math.max(towerBest(t), Math.min(TOWER_TOP, n)),
    day: paid || same ? day : t?.day || '',
    paid: (same ? Math.max(0, +t.paid || 0) : 0) + (paid ? 1 : 0),
  };
}

// ---------- rewards ----------
// A new floor's chest: gold that grows with the floor (double on a Guardian floor), the lead monster's loot,
// its own part on a Guardian floor, and a crafting recipe on floors 10, 20 and 30.
export const chestGold = (n, pct = 100) => Math.round(((3 + 2 * clampFloor(n)) * (isGuardian(n) ? 2 : 1) * pct) / 100);
export const chestLoot = n => (isGuardian(n) ? 3 : 2); // units of the lead monster's loot
export const chestParts = n => (isGuardian(n) ? 2 : 0); // of the Guardian's own part
// the highest recipe tier a floor's chest teaches (0 = none)
export const chestRecipeTier = n => (clampFloor(n) % 10 === 0 ? (n >= 20 ? 3 : 2) : 0);
// a paid win on a cleared floor: a quarter of a wandering monster's gold for each monster (half a hunt's)
export const replayGold = (foes, mul = 1, pct = 100) =>
  Math.round((foes.reduce((s, f) => s + (+f.max || 0), 0) / 40) * mul * (pct / 100));
// the highest recipe tier a replay may teach by chance: none under floor 10
export const replayRecipeTier = n => (n >= 20 ? 3 : n >= 10 ? 2 : 0);
// class XP from a tower win, from a hunt's
export const towerXp = (huntXp, paid, pct = 50) => (paid ? Math.max(1, Math.round((huntXp * pct) / 100)) : 0);
// A recipe the tower may teach: one she doesn't know yet, taught by a boss step (never a story's), at or under
// the tier. recipes: [{id, tier, how}], the ones the switches allow. The highest tier first, so a Guardian's
// chest is worth the climb. Returns its id or ''.
export function pickRecipe(recipes, known, maxTier, rnd) {
  if (!maxTier) return '';
  const pool = recipes.filter(r => r.how === 'boss' && r.tier <= maxTier && !(known || []).includes(r.id));
  if (!pool.length) return '';
  const top = Math.max(...pool.map(r => r.tier));
  const best = pool.filter(r => r.tier === top);
  return best[Math.min(best.length - 1, Math.floor(rnd() * best.length))].id;
}
