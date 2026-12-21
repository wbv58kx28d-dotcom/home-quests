// Pure rules for class battles (docs/plans/C1-battle-classes.md): no DOM, no Firebase, no globals. combat.js
// imports these; tests/class.test.js checks them. The weapon in hand is the class, every class has every
// element, each element plays one mini-game, and the mini-game's grade decides how well the ability lands.

// Admin numbers, with their starting values
export const CLASS_DEFAULTS = {
  classXpPct: 100, // class XP from a win, in % of the table's
  critTime: 50, // a right answer with at least this much of the timer left (in %) is a critical
  partPct: 25, // chance in % that a win drops the monster's own part
  encMax: 5, // wandering monsters on the map at once, with the classes switch on
  encNew: 2, // new wandering monsters a day (one more half the time)
};

// The seven elements. game: the mini-game it plays (a global in battle.js). beats: the element it is strong
// against. Fire burns Leaf, Leaf cracks Stone, Stone grounds Storm, Storm shocks Water, Water douses Fire;
// Light and Shadow are each strong against the other.
export const ELEMENTS = {
  fire: { id: 'fire', n: 'Fire', game: 'mgDuel', beats: 'leaf', c: '#e2622b', does: 'Maths' },
  leaf: { id: 'leaf', n: 'Leaf', game: 'mgWord', beats: 'stone', c: '#4f9a4a', does: 'Spelling' },
  water: { id: 'water', n: 'Water', game: 'mgPairs', beats: 'fire', c: '#3d84c6', does: 'Memory' },
  stone: { id: 'stone', n: 'Stone', game: 'mgPath', beats: 'storm', c: '#8c7b68', does: 'Planning' },
  storm: { id: 'storm', n: 'Storm', game: 'mgRhythm', beats: 'water', c: '#c9a227', does: 'Rhythm' },
  light: { id: 'light', n: 'Light', game: 'mgRiddle', beats: 'shadow', c: '#d9b64a', does: 'Riddles' },
  shadow: { id: 'shadow', n: 'Shadow', game: 'mgRune', beats: 'light', c: '#6b5a9c', does: 'Patterns' },
};
// the order they open in, and the order of the tiles
export const ELEMENT_ORDER = ['fire', 'leaf', 'water', 'stone', 'storm', 'light', 'shadow'];
// the element that is strong against this one
export const strongAgainst = el => ELEMENT_ORDER.find(k => ELEMENTS[k].beats === el) || '';

// Each monster's element (plan section 7). Every region has at least two different elements that are strong
// against its monsters, so one favourite mini-game never carries a region.
export const MONSTER_ELEMENT = {
  wolf: 'shadow',
  boar: 'stone',
  goblin: 'fire',
  spider: 'shadow',
  treant: 'leaf',
  bandit: 'storm',
  crab: 'water',
  pirate: 'storm',
  gnoll: 'stone',
  harpy: 'storm',
  golem: 'stone',
  troll: 'leaf',
  imp: 'fire',
  salamander: 'stone',
  wyvern: 'water',
  wraith: 'light',
};

// The three classes. wt: the weapon type that makes you one. stat: the hero stat that adds power.
// moves: the ability word at tiers 1, 2 and 3 ("Fire Strike", "Leaf Arrow Rain").
export const CLASSES = {
  knight: {
    id: 'knight',
    n: 'Knight',
    wt: 'sword',
    stat: 'STR',
    moves: ['Strike', 'Cleave', 'Whirl'],
    bonus: '20% more health, and normal hits hurt 15% less',
  },
  ranger: {
    id: 'ranger',
    n: 'Ranger',
    wt: 'bow',
    stat: 'FLX',
    moves: ['Arrow', 'Piercing Arrow', 'Arrow Rain'],
    bonus: 'A critical does double damage',
  },
  mage: {
    id: 'mage',
    n: 'Mage',
    wt: 'staff',
    stat: 'INT',
    moves: ['Bolt', 'Blast', 'Tempest'],
    bonus: 'A strong element hits even harder',
  },
};
export const CLASS_ORDER = ['knight', 'ranger', 'mage'];
// the class a weapon type makes; no weapon (or one with no type yet) is a Knight with a practice sword
export const classOf = wt => CLASS_ORDER.find(k => CLASSES[k].wt === wt) || 'knight';
export const abilityName = (cls, el, tier) =>
  `${ELEMENTS[el]?.n || ''} ${(CLASSES[cls] || CLASSES.knight).moves[Math.max(1, Math.min(3, tier)) - 1]}`.trim();

// ---------- class levels ----------
// XP in all to reach each class level, CLASS_XP[n - 1] for level n: the hero curve's shape, sized so the top
// takes about 600 wins against monsters of the class's own level.
export const CLASS_XP = [
  0, 30, 80, 160, 280, 440, 650, 900, 1210, 1580, 2000, 2480, 3030, 3650, 4330, 5080, 5910, 6810, 7780, 8830, 9970,
  11180, 12480, 13860, 15320, 16880, 18520, 20250, 22080, 24000,
];
export const CLASS_CAP = CLASS_XP.length;
export function classLv(xp) {
  const v = Math.max(0, +xp || 0);
  let l = 1;
  while (l < CLASS_CAP && v >= CLASS_XP[l]) l++;
  if (l >= CLASS_CAP) return { l: CLASS_CAP, into: 1, need: 1, cap: true };
  return { l, into: v - CLASS_XP[l - 1], need: CLASS_XP[l] - CLASS_XP[l - 1] };
}
// Class XP for beating one monster: 10 + 2 x its content level, times the challenge picked. A monster more
// than 5 levels under the class gives a quarter, so a high class can't be ground on wolves.
export function classXpWin(monLv, lv, mul = 1, pct = 100) {
  const base = 10 + 2 * Math.max(1, +monLv || 1);
  const low = lv - monLv > 5 ? 0.25 : 1;
  return Math.max(1, Math.round((base * low * mul * Math.max(0, pct)) / 100));
}

// The class level that opens each element's tier: tier 1 at 1, 1, 1, 2, 3, 5, 7; tier 2 from 10, one a
// level; tier 3 from 20, one a level. The same 10 and 20 open tier 2 and tier 3 weapons.
const T1_AT = [1, 1, 1, 2, 3, 5, 7];
export const tierAt = (el, tier) => {
  const i = ELEMENT_ORDER.indexOf(el);
  if (i < 0) return Infinity;
  return tier <= 1 ? T1_AT[i] : tier === 2 ? 10 + i : 20 + i;
};
// the highest tier of an element a class level has (0 = not yet)
export const tierOf = (el, lv) => (lv >= tierAt(el, 3) ? 3 : lv >= tierAt(el, 2) ? 2 : lv >= tierAt(el, 1) ? 1 : 0);
// the class level a weapon tier needs
export const weaponClassLv = tier => (tier >= 3 ? 20 : tier === 2 ? 10 : 1);
// what a class level opens, as lines for the victory screen and the Classes card
export function opensAt(cls, lv) {
  const out = [];
  for (const el of ELEMENT_ORDER)
    for (const t of [1, 2, 3]) if (tierAt(el, t) === lv && !(t === 1 && lv === 1)) out.push(abilityName(cls, el, t));
  if (lv === 10 || lv === 20) out.push(`Tier ${lv === 10 ? 2 : 3} ${CLASSES[cls].wt}s`);
  if (lv === CLASS_CAP) out.push(`The title Master ${CLASSES[cls].n}`);
  return out;
}
// the next level above lv that opens something, or 0
export function nextOpen(cls, lv) {
  for (let l = lv + 1; l <= CLASS_CAP; l++) if (opensAt(cls, l).length) return l;
  return 0;
}

// ---------- a turn ----------
export const GLANCE = 0,
  SOLID = 1,
  CRIT = 2;
// The grade of a mini-game: wrong or out of time is a glancing hit, right is solid, right with at least
// critAt of the timer left (or flawless, for games with no countdown) is a critical.
export function grade(win, left, flawless, critAt = 0.5) {
  if (!win) return GLANCE;
  return flawless || (+left || 0) >= critAt ? CRIT : SOLID;
}
export const GRADE_TXT = ['Glancing hit', 'Solid hit', 'Critical!'];
const GRADE_MUL = [0.35, 1, 1.5];
export const gradeMul = (g, cls) => (g === CRIT && cls === 'ranger' ? 2 : (GRADE_MUL[g] ?? 1));

// tiers: 1 hits one monster and earns Focus; 2 hits one harder; 3 hits every monster. cost in Focus pips.
export const TIERS = {
  1: { mul: 1, cost: 0, all: false },
  2: { mul: 2, cost: 2, all: false },
  3: { mul: 1.3, cost: 3, all: true },
};
export const PIP_MAX = 5;
export const canUse = (pips, tier) => !!TIERS[tier] && (+pips || 0) >= TIERS[tier].cost;
// Focus after an ability: the cost is paid whatever the grade; only tier 1 earns (1 solid, 2 critical)
export function pipsAfter(pips, tier, g) {
  const t = TIERS[tier] || TIERS[1];
  const gain = tier === 1 ? (g === CRIT ? 2 : g === SOLID ? 1 : 0) : 0;
  return Math.max(0, Math.min(PIP_MAX, (+pips || 0) - t.cost + gain));
}

// 1.5 against the element it beats (a Mage 1.75), 0.5 against its own, 1 otherwise
export function elementMul(att, monEl, cls) {
  if (!att || !monEl) return 1;
  if (ELEMENTS[att]?.beats === monEl) return cls === 'mage' ? 1.75 : 1.5;
  return att === monEl ? 0.5 : 1;
}
// how an element does against a monster's: 1 strong, -1 weak, 0 even (the arrows on the tiles)
export const matchUp = (att, monEl) => (ELEMENTS[att]?.beats === monEl ? 1 : att === monEl ? -1 : 0);

// power: what one solid tier 1 hit does. Class level, the weapon's tier and the class's stat all add.
export const power = (lv, weaponTier, stat) =>
  8 + 2 * Math.max(1, +lv || 1) + 4 * Math.max(1, +weaponTier || 1) + Math.max(0, +stat || 0);
// A class under the monster's level hits 10% softer for each level it is short, down to a fifth, so a new
// class starts in the early regions. Being over the monster's level adds nothing.
export const levelMul = (lv, monLv) => Math.max(0.2, 1 - 0.1 * Math.max(0, (+monLv || 1) - (+lv || 1)));
export function damage({ pow, tier = 1, g = SOLID, cls, att, monEl, lv, monLv }) {
  const m = (TIERS[tier] || TIERS[1]).mul * gradeMul(g, cls) * elementMul(att, monEl, cls) * levelMul(lv, monLv);
  return Math.max(1, Math.round(pow * m));
}
// a glancing hit never lands the last blow of a fight: it leaves the last monster on 1 health
export const landed = (dmg, hp, g, last) => Math.min(dmg, g === GLANCE && last ? Math.max(0, hp - 1) : hp);

// health before gear: level and Endurance, and a Knight's fifth more
export const baseHealth = (lv, end) => 60 + 3 * lv + 2 * end;
export const heroMax = (base, cls) => Math.round(base * (cls === 'knight' ? 1.2 : 1));

// ---------- what gear is worth in a class battle ----------
// Gear's stat points are capped at half the real-life stat, which leaves a full Epic outfit worth only a few
// percent. So in a class battle the gear itself counts too: the weapon's rarity scales every hit, and each
// piece of armour adds health by its rarity. Normal gear adds nothing, so a hero in plain gear fights as before.
// Index: Normal, Uncommon, Rare, Epic, Legendary.
export const GEAR_DMG = [0, 0.1, 0.2, 0.32, 0.45];
export const GEAR_HP = [0, 0.03, 0.06, 0.09, 0.12];
// the slots that count as armour for health
export const ARMOUR_SLOTS_HP = ['head', 'chest', 'hands', 'feet', 'offhand'];
const rar = r => Math.max(0, Math.min(GEAR_DMG.length - 1, Math.round(+r || 0)));
// An old piece protects less: full worth while its item level is within a fifth of the hero's level (on the
// content scale, 1 to 30), down to a quarter for one far behind.
export const gearFit = (ilvl, lv) => Math.max(0.25, Math.min(1, (+ilvl || 1) / (0.8 * Math.max(1, +lv || 1))));
export const weaponMul = r => 1 + GEAR_DMG[rar(r)];
// worn: {slot: {r, ilvl}} (gear-rules wornPieces); lv: the hero's content level
export function armourMul(worn, lv) {
  let m = 1;
  for (const sl of ARMOUR_SLOTS_HP) {
    const p = worn?.[sl];
    if (p) m += GEAR_HP[rar(p.r)] * gearFit(p.ilvl, lv);
  }
  return Math.round(m * 1000) / 1000;
}
// ---------- the stat sheet on the Gear pane ----------
// How often a decent player lands each grade (glancing, solid, critical). Only the "damage per turn" estimate uses
// it; a real fight goes by her answers.
export const PLAY_MIX = [0.15, 0.55, 0.3];
// The numbers a fight would start with, for the stat sheet. pow and hp come from the same functions the fight uses.
// The estimate is the free tier 1 ability on a monster of her class's level, with no strong or weak element.
export function fightSheet({ cls, pow, hp, plainHp }) {
  const hit = g => damage({ pow, g, cls, lv: 1, monLv: 1 });
  return {
    glance: hit(GLANCE),
    solid: hit(SOLID),
    crit: hit(CRIT),
    perTurn: Math.round(PLAY_MIX.reduce((n, share, g) => n + share * hit(g), 0)),
    hp,
    armour: Math.max(0, hp - plainHp), // the health her armour's rarity adds
  };
}
// the lead monster winds up a big hit on every third monsters' turn
export const windsUp = turn => turn > 0 && turn % 3 === 0;
// What a monster's hit takes. A normal hit lands (a Knight shrugs off 15%). A big hit is 150%, and the block
// game's grade takes half of it (solid) or all of it (critical).
export function monsterHit(atk, cls, big, blockGrade = GLANCE) {
  if (!big) return Math.max(1, Math.round(atk * (cls === 'knight' ? 0.85 : 1)));
  const d = Math.round(atk * 1.5);
  return blockGrade === CRIT ? 0 : blockGrade === SOLID ? Math.round(d / 2) : d;
}
// in a pack each monster has 70% of its health, and hits at 60% (two of them) or 40% (three)
export const packHp = (hp, n) => (n > 1 ? Math.round(hp * 0.7) : hp);
export const packAtk = (atk, n) => Math.max(1, Math.round(atk * (n >= 3 ? 0.4 : n === 2 ? 0.6 : 1)));

// the weapon type of a catalogue weapon; the type is the class (sword: Knight, bow: Ranger, staff: Mage)
export const WEAPON_TYPE = {
  sword: 'sword',
  longsword: 'sword',
  greatsword: 'sword',
  bow: 'bow',
  longbow: 'bow',
  starbow: 'bow',
  staff: 'staff',
  oakstaff: 'staff',
  runestaff: 'staff',
};
export const weaponType = id => WEAPON_TYPE[id] || '';
// a setting with its default
export const classSet = (settings, k) => {
  const v = settings?.[k];
  return v === undefined || v === null || v === '' || !isFinite(+v) ? CLASS_DEFAULTS[k] : +v;
};
export const freshClasses = () => Object.fromEntries(CLASS_ORDER.map(k => [k, 0]));

// ---------- hunting grounds and the daily bounty ----------
// the biggest pack a class level may hunt: one below level 10, two from 10, three from 20
export const packMax = lv => (lv >= 20 ? 3 : lv >= 10 ? 2 : 1);
// gold from one hunted monster: half a wandering monster's (a tenth of its health)
export const huntGold = (hp, mul = 1) => Math.round(((+hp || 0) / 20) * mul);
// Today's bounty: one monster type from `ids` (the monsters of the regions she may enter), the same all day
// and different from day to day. `day` is the game day ("2026-12-17").
export function bountyPick(day, ids) {
  if (!ids?.length) return '';
  let h = 7;
  for (const ch of String(day)) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return [...ids].sort()[h % ids.length];
}

// ---------- monster parts ----------
// Each monster's own part (a material key in MATS): a win drops it partPct% of the time, always on the bounty.
// The "Fine" weapon recipes need them.
export const MONSTER_PART = Object.fromEntries(Object.keys(MONSTER_ELEMENT).map(id => [id, 'p_' + id]));
// the parts a won fight drops: one roll per monster beaten; `sure` (the bounty's monster) always drops its own
export function partDrops(monsters, pct, rnd, sure = '') {
  const got = {};
  let given = false;
  for (const m of monsters) {
    const k = MONSTER_PART[m];
    if (!k) continue;
    const always = m === sure && !given;
    if (always) given = true;
    if (always || rnd() * 100 < pct) got[k] = (got[k] || 0) + 1;
  }
  return got;
}
