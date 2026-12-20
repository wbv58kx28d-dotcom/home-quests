// Pure rules for Cloudclimb Tower (docs/plans/40-tower.md, switch `tower`): no DOM, no Firebase, no globals.
// combat.js imports these; tests/tower.test.js checks them. The tower is a free practice arena on top of class
// battles: a fight there costs no AP, every floor is harder than the one below, a new floor pays a chest once,
// and a cleared floor can be fought again for small rewards. Only the first few wins of a day pay anything, so
// the tower stays a game to play and never replaces real-life quests. It never pays Stars or hero XP.
// The balance Josh asked for (2026-12-20): a hero clears the floor of her own level with moderate gear and
// moderate play, a level 60 hero in Epic gear clears floor 60 easily, and floors 90 to 100 take the best gear,
// the best abilities and near perfect play. tests/tower.test.js holds each of those with a fight simulation.
import { packHp } from './class-rules.js';

export const TOWER_NAME = 'Cloudclimb Tower';
// The floors. Up to LEVEL_FLOORS a floor is a hero level: floor n is for a hero of level n, and its monsters
// are that level's (on the content scale, 1 to 30, the way CONTENT_AT in rules.js opens the map). Above it
// the monsters stay at the top level and only get tougher, so the last floors ask for the best gear, the
// best abilities and near perfect play. An expansion that raises the level cap raises both numbers.
export const TOWER_TOP = 100;
export const LEVEL_FLOORS = 60;
// the battle backdrop for a floor (art/battle/tower_<1-3>.png): the hall to 30, the hall in the clouds to 60, the
// open platform above them from 61 up
export const towerBackdrop = n => `tower_${n <= 30 ? 1 : n <= 60 ? 2 : 3}`;
// The outside of the tower on its page (docs/ART-REQUESTS-TOWER.md section 4): each of the ten parts (floors 1-10,
// 11-20, ...) has its own set of sections: three plain walls taking turns, a grander one for a Guardian's floor and
// the grandest, with battlements, every tenth.
export const towerSecArt = n => {
  const f = clampFloor(n);
  return `art/tower/z${Math.floor((f - 1) / 10)}_${f % 10 === 0 ? 'ten' : f % 5 === 0 ? 'guard' : 'abc'[f % 3]}.png`;
};
// the hero level that opens each content level (rules.js CONTENT_AT; tests/tower.test.js holds them equal)
export const FLOOR_AT = [
  1, 4, 7, 10, 14, 18, 21, 24, 27, 30, 32, 34, 36, 38, 39, 41, 43, 44, 46, 48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 60,
];
const LV_TOP = FLOOR_AT.length;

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
// the monsters' level on a floor (1 to 30): the level the class-level rule reads
export function floorLv(n) {
  n = clampFloor(n);
  let c = 1;
  while (c < LV_TOP && n >= FLOOR_AT[c]) c++;
  return c;
}
// the same as a smooth number, so every floor is a little harder than the one below even inside one level
export function floorGrade(n) {
  n = clampFloor(n);
  const c = floorLv(n);
  if (c >= LV_TOP) return LV_TOP;
  return c + (n - FLOOR_AT[c - 1]) / (FLOOR_AT[c] - FLOOR_AT[c - 1]);
}
// How much tougher than a map monster of its level a floor's monsters are. It climbs gently to the last
// level floor (a hero there is expected to wear gear of her level) and steeply above it.
export const TOUGH = { at60: 0.45, above: 0.065, atkAt60: 0.25, atkAbove: 0.032 };
export function floorTough(n) {
  n = clampFloor(n);
  const up = Math.min(n, LEVEL_FLOORS) / LEVEL_FLOORS,
    over = Math.max(0, n - LEVEL_FLOORS);
  return { hp: 1 + TOUGH.at60 * up + TOUGH.above * over, atk: 1 + TOUGH.atkAt60 * up + TOUGH.atkAbove * over };
}
// every fifth floor is a Guardian: one big monster with a bigger chest
export const isGuardian = n => clampFloor(n) % 5 === 0;
// How many monsters stand on a floor. Pairs come in at floor 23 (floors ending in 3 and 8) and trios at 44
// (ending in 4 and 9), about when a class's harder single hits and its hit-everyone abilities open. Above the
// level floors the floors ending in 2 and 7 are pairs as well.
export function floorPack(n) {
  n = clampFloor(n);
  if (n >= 44 && n % 5 === 4) return 3;
  if (n >= 23 && n % 5 === 3) return 2;
  if (n > LEVEL_FLOORS && n % 5 === 2) return 2;
  return 1;
}
// One monster's health and attack on a floor: the line the map's own monsters sit on (a Gray Wolf at level 1
// has 60 and 10, a Frost Wyvern at 25 has 320 and 30), times the floor's toughness.
export const floorHp = n => Math.round((50 + 10.5 * floorGrade(n)) * floorTough(n).hp);
export const floorAtk = n => Math.round((9.5 + 0.9 * floorGrade(n)) * floorTough(n).atk);
const GUARD_HP = 1.4,
  GUARD_ATK = 1.1,
  TRIO_HP = 0.55,
  ELITE_HP = 1.3;
// The floor's monsters, the same every time: [{m, lv, hp, max, atk}]. The lead climbs through TOWER_MONSTERS
// with a little wobble, so two floors in a row rarely share an element; pack mates are its neighbours. Above
// the level floors the lead comes from the last six in turn.
export function floorFoes(n) {
  n = clampFloor(n);
  const at =
    n > LEVEL_FLOORS
      ? N - 6 + ((n * 5) % 6)
      : Math.round(((n - 1) / (LEVEL_FLOORS - 1)) * (N - 1)) + [0, -2, 1, -1, 2][n % 5];
  const idx = i => Math.max(0, Math.min(N - 1, i));
  const pack = floorPack(n),
    guard = isGuardian(n);
  // above the level floors a monster standing alone is an elite, so no floor up there is a breather
  const solo = pack === 1 && !guard && n > LEVEL_FLOORS ? ELITE_HP : 1;
  return Array.from({ length: pack }, (_, i) => {
    // three at once hit often, so each of a trio has a little less health than a hunted pack's would
    const hp = guard
      ? Math.round(floorHp(n) * GUARD_HP)
      : pack === 3
        ? Math.round(floorHp(n) * TRIO_HP)
        : Math.round(packHp(floorHp(n), pack) * solo);
    return {
      m: TOWER_MONSTERS[idx(at + (i === 1 ? -1 : i === 2 ? 1 : 0))],
      lv: floorLv(n),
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
// its own part on a Guardian floor, a Guardian trophy from floor 30 up (the Epic step of improving armour
// needs one), and a crafting recipe on every twentieth floor.
export const chestGold = (n, pct = 100) =>
  Math.round(((3 + 0.5 * clampFloor(n)) * (isGuardian(n) ? 2 : 1) * pct) / 100);
export const chestLoot = n => (isGuardian(n) ? 3 : 2); // units of the lead monster's loot
export const chestParts = n => (isGuardian(n) ? 2 : 0); // of the Guardian's own part
export const TROPHY = 'trophy'; // the material key (MATS in battle.js)
export const TROPHY_FLOOR = 30;
export const chestTrophies = n => (isGuardian(n) && n >= TROPHY_FLOOR ? (n > LEVEL_FLOORS ? 2 : 1) : 0);
// the chance in % that a paid win on a cleared Guardian floor (30 and up) finds another trophy
export const replayTrophyPct = n => (isGuardian(n) && n >= TROPHY_FLOOR ? 10 : 0);
// the highest recipe tier a floor's chest teaches (0 = none): Uncommon on floor 20, up to Rare from 40
export const chestRecipeTier = n => (clampFloor(n) % 20 === 0 ? (n >= 40 ? 3 : 2) : 0);
// a paid win on a cleared floor: a quarter of a wandering monster's gold for each monster (half a hunt's),
// counted on the map monsters' own health so the tower's tougher monsters don't pay more
export const replayGold = (n, mul = 1, pct = 100) =>
  Math.round(((50 + 10.5 * floorGrade(n)) * floorPack(n) * mul * pct) / 4000);
// the highest recipe tier a replay may teach by chance: none under floor 20
export const replayRecipeTier = n => (n >= 40 ? 3 : n >= 20 ? 2 : 0);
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
