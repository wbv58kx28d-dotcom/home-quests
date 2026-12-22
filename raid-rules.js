// Home Quests: family boss raids (docs/plans/52-family-raids.md, switch `raid`). Pure rules: no DOM, no Firebase.
// One boss a week with one health bar for the whole family, worn down only by real-life quests. The week's record is
// raids/{the Monday}: { wk, boss, max, dmg: { hero: total }, at: { hero: when they last took part }, fin: { hero: true
// once they won their finishing battle } }.
import { dayAdd, weekOf } from './rules.js';

export const RAID_DEFAULTS = {
  raidPer: 500, // the boss's health for each hero who played last week
  raidDay: 120, // the most one hero's quests can hit for in a day, so one long session can't finish it alone
  raidGold: 100, // gold for a hero who wins the finishing battle, before their difficulty
  raidMats: 3, // and materials from the boss's region
};
export const RAID_FIELDS = [
  ['raidPer', 'Boss health for each hero who played last week', 50, 5000, 50],
  ['raidDay', 'The most one hero can hit for in a day', 10, 1000, 10],
  ['raidGold', 'Gold for each hero who wins the finishing battle', 0, 1000, 5],
  ['raidMats', 'Materials from the boss’s region for each hero who wins it', 0, 20, 1],
];
export const raidSet = (settings, k) => {
  const v = settings?.[k];
  return v === undefined || v === null || v === '' || !isFinite(+v) ? RAID_DEFAULTS[k] : +v;
};

// One boss for each region, in turn. mon: the monster whose picture stands in, with a crown, until art/mon/<pic>.png
// is drawn (docs/ART-REQUESTS-COMBAT.md section 7); then add its `pic`. crown: where it sits on that picture, in %.
export const BOSSES = [
  {
    id: 'vale',
    n: 'The Bramble King',
    mon: 'boar',
    crown: [28, 28],
    line: 'He has come to eat every berry in Hearthstead.',
  },
  {
    id: 'wood',
    n: 'Old Mother Oak',
    mon: 'treant',
    crown: [33, 9],
    line: 'She is looking for a quiet square to put down roots.',
  },
  {
    id: 'coast',
    n: 'Captain Clatterclaw',
    mon: 'crab',
    crown: [53, 32],
    line: 'He says the fountain is his ship now.',
  },
  { id: 'plains', n: 'The Gale Queen', mon: 'harpy', crown: [32, 14], line: 'Hats are flying off all over town.' },
  {
    id: 'crag',
    n: 'The Iron Colossus',
    mon: 'golem',
    crown: [25, 14],
    line: 'Every step he takes rattles the windows.',
  },
  {
    id: 'ash',
    n: 'Cinderback',
    mon: 'salamander',
    crown: [22, 40],
    line: 'He curled up on the warm bakery roof and won’t move.',
  },
  {
    id: 'peaks',
    n: 'The Winter Wyrm',
    mon: 'wyvern',
    crown: [14, 16],
    line: 'There is frost on the lanterns, indoors too.',
  },
];
const FIRST = '2026-12-21'; // the first boss's Monday
export const bossOfWeek = wk => {
  const n = Math.round((Date.parse(wk) - Date.parse(FIRST)) / (7 * 864e5));
  return BOSSES[((n % 7) + 7) % 7].id;
};
export const bossOf = id => BOSSES.find(b => b.id === id) || BOSSES[0];
// the name inside a sentence: "You hit the Bramble King"
export const inLine = n => n.replace(/^The /, 'the ');

const num = n => (Number.isFinite(+n) ? +n : 0);

// How big this week's boss is: per hero who played last week. A boss that turns up late in the week (nobody opened
// the game before, or the switch was just turned on) is smaller to match. heroes: their saves' `days`.
export function bossMax(heroes, today, settings) {
  const wk = weekOf(today),
    last = dayAdd(wk, -7),
    n = heroes.filter(days => Object.keys(days || {}).some(d => d >= last && d < wk && days[d] > 0)).length;
  return Math.max(1, Math.round((raidSet(settings, 'raidPer') * Math.max(1, n) * daysLeft(today)) / 7));
}
export const newRaid = (wk, max) => ({ wk, boss: bossOfWeek(wk), max, dmg: {}, at: {} });
export const daysLeft = today => {
  const end = dayAdd(weekOf(today), 7);
  return Math.round((Date.parse(end) - Date.parse(today)) / 864e5);
};

// ---------- a hero's own part, kept in the save ----------
// state.raid = { wk, n, day, dn, in, got, hail, won }: this week's damage in all, today's, whether the hero took part, the
// weeks whose loot was won, the last week whose empty bar was celebrated, and how often each boss was beaten. The total (not each hit) is what goes to the shared record, so sending it twice, or a
// day late from a phone with no signal, can never count a quest twice.
export const RAID_STATE = () => ({ wk: '', n: 0, day: '', dn: 0, in: false, got: [], hail: '', won: {} });
export const GOT_KEEP = 12;

// Real life only: a quest with a skill. Game play is paid quietly, and thank-yous and steps say `nohit`. A tick list
// pays its other skills quietly too, but those are daily quests (`day`).
export const raidHits = ctx => !!ctx && !!ctx.prof && !ctx.nohit && (!ctx.quiet || !!ctx.real || !!ctx.day);

// One finished quest. xp: its worth before anything of the hero's own (ctx.plain). joined: the day of a quest the
// hero helped with, which someone else's hit already counted. hp: what the boss has left, null when not known.
// Returns the hero's new record and how hard it hit.
export function raidHit(rec, { today, xp, joined, hp = null, settings }) {
  const wk = weekOf(today),
    r = { ...RAID_STATE(), ...rec };
  if (joined && weekOf(joined) !== wk) return { rec: r, dealt: 0 }; // last week's boss has gone
  if (r.wk !== wk) Object.assign(r, { wk, n: 0, day: '', dn: 0, in: false });
  if (r.day !== today) Object.assign(r, { day: today, dn: 0 });
  r.in = true;
  if (joined) return { rec: r, dealt: 0 };
  const room = Math.max(0, raidSet(settings, 'raidDay') - r.dn),
    dealt = Math.max(0, Math.min(Math.round(num(xp)), room, hp ?? Infinity));
  r.n += dealt;
  r.dn += dealt;
  return { rec: r, dealt };
}
// what a hero can still hit for today
export const roomToday = (rec, today, settings) =>
  Math.max(0, raidSet(settings, 'raidDay') - (rec?.day === today ? num(rec.dn) : 0));

// ---------- the shared record ----------
// does the shared record still miss something of this hero's
export const unsent = (raid, id, rec) =>
  !!rec && !!rec.wk && rec.wk === raid?.wk && ((rec.n || 0) > num(raid.dmg?.[id]) || (!!rec.in && !raid.at?.[id]));

// The record with this hero's own total put in: for drawing it before the server has it
export const withMine = (raid, id, rec) =>
  raid && rec?.wk === raid.wk && rec.in
    ? {
        ...raid,
        dmg: { ...raid.dmg, [id]: Math.max(num(raid.dmg?.[id]), rec.n || 0) },
        at: { ...raid.at, [id]: raid.at?.[id] || 1 },
      }
    : raid;
export const hpLeft = raid =>
  Math.max(0, num(raid?.max) - Object.values(raid?.dmg || {}).reduce((a, n) => a + Math.max(0, num(n)), 0));
export const beaten = raid => !!raid && num(raid.max) > 0 && hpLeft(raid) === 0;
export const tookPart = (raid, id) => !!raid?.at?.[id];

// the staggered bosses this hero helped with and still has to finish, oldest first
export const raidsDue = (raids, id, rec) =>
  Object.values(raids || {})
    .filter(r => beaten(r) && tookPart(r, id) && !(rec?.got || []).includes(r.wk))
    .sort((a, b) => (a.wk < b.wk ? -1 : 1));
// finished by this hero, and the shared record hasn't heard it
export const finUnsent = (raids, id, rec) =>
  Object.values(raids || {}).find(
    r => beaten(r) && tookPart(r, id) && !r.fin?.[id] && (rec?.got || []).includes(r.wk),
  ) || null;

// ---------- the finishing battle ----------
// The boss at the hero's own level, so whoever helped can win it: tougher than a plain monster of that level (the
// line the map's monsters sit on, as in tower-rules.js) and an Elite, but it is already staggered. lv: the class's
// level, or the hero's without classes. tests/plan52.test.js plays it in all three classes.
const FIN_HP = 1.1;
export function raidFoe(raid, lv) {
  const b = bossOf(raid.boss),
    l = Math.max(1, Math.min(30, Math.round(num(lv)) || 1)),
    hp = Math.round((50 + 10.5 * l) * FIN_HP);
  return { id: 'raid0', m: b.mon, n: b.n, lv: l, hp, max: hp, atk: Math.round(9.5 + 0.9 * l), rank: 'elite' };
}
// what a win holds besides gold. mat: the region's own material, part: the monster's (class battles)
export const raidLoot = (mat, part, settings) => {
  const n = raidSet(settings, 'raidMats');
  return { ...(mat && n > 0 ? { [mat]: n } : {}), ...(part ? { [part]: 2 } : {}) };
};

// ---------- what a hero keeps (R4) ----------
// how often this hero beat each boss: { vale: 2 }. `got` only keeps the last weeks; wins from before `won` was
// kept are read from the bestiary's boss pages.
export function bossWins(s) {
  const out = {};
  for (const { id } of BOSSES) {
    const n = Math.max(num(s?.raid?.won?.[id]), num(s?.bestiary?.['raid_' + id]));
    if (n > 0) out[id] = n;
  }
  return out;
}
export const bossTotal = s => Object.values(bossWins(s)).reduce((a, n) => a + n, 0);
export const RAID_TITLES = [
  [5, 'Boss Buster'],
  [20, 'Shield of Hearthstead'],
];
// the title that win number n earns, or ''
export const titleAt = n => RAID_TITLES.find(t => t[0] === n)?.[1] || '';

// ---------- the feed ----------
// The mark a hit took the bar past: 'three quarters', 'half', 'a quarter', 'none' when it is empty, or ''. Only the
// lowest one counts, so one big hit writes one line.
export function markPast(max, before, after) {
  const past = f => before > max * f && after <= max * f;
  if (past(0)) return 'none';
  return past(0.25) ? 'a quarter' : past(0.5) ? 'half' : past(0.75) ? 'three quarters' : '';
}
export const markLine = (raid, mark) => {
  const n = inLine(bossOf(raid.boss).n);
  return mark === 'none'
    ? `landed the hit that staggered ${n}! Everyone who helped can finish it`
    : `hit ${n}: ${mark} of its health is left`;
};
