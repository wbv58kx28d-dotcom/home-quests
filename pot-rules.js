// Home Quests: the family pot (docs/plans/52-family-raids.md, switch `pot`). Pure rules: no DOM, no Firebase.
// One real reward the whole family saves for. pot/{p1, p2, ...}: { no, name, pic, goal, start, got: { hero: Stars they
// gave }, raid: { '{Monday}_{hero}': Stars a won finishing battle added }, done }. One pot is open at a time.
import { rewardPicOk } from './rules.js';

export const POT_DEFAULTS = {
  raidPot: 5, // Stars into the pot for each hero who wins a raid's finishing battle (Josh, 2026-12-21)
  potDay: 3, // the most of her own Stars a kid can give in a day, so one tap can't empty her savings
};
export const POT_FIELDS = [
  ['raidPot', 'Stars for the pot from each hero who beats the raid boss', 0, 50, 1],
  ['potDay', 'The most Stars a kid can give in a day', 0, 50, 1],
];
export const POT_MAX = 999; // the dearest a pot can be, like a reward in the shop
export const potSet = (settings, k) => {
  const v = settings?.[k];
  return v === undefined || v === null || v === '' || !isFinite(+v) ? POT_DEFAULTS[k] : Math.max(0, Math.round(+v));
};
const n0 = v => Math.max(0, Math.round(+v || 0));
const sum = o => Object.values(o || {}).reduce((a, v) => a + n0(v), 0);

export const potTotal = p => n0(p?.start) + sum(p?.got) + sum(p?.raid);
export const potLeft = p => Math.max(0, n0(p?.goal) - potTotal(p));
export const potFull = p => !!p && !p.done && n0(p.goal) > 0 && potLeft(p) === 0;
export const potPct = p => (p?.goal > 0 ? Math.min(100, Math.floor((100 * potTotal(p)) / p.goal)) : 0);
export const raidStars = p => sum(p?.raid);
// the pot the family is filling now, or null. pots: {id: pot}
export const openPot = pots =>
  Object.values(pots || {})
    .filter(p => p && !p.done)
    .sort((a, b) => a.no - b.no)[0] || null;
export const lastPot = pots => Object.values(pots || {}).sort((a, b) => b.no - a.no)[0] || null;

// What a grown-up typed for a pot: {ok, why, name, goal, pic}
export function potCheck(name, goal, pic) {
  const t = String(name || '')
      .trim()
      .slice(0, 80),
    g = Math.round(+goal);
  if (!t) return { ok: false, why: 'Give the pot a reward to save for' };
  if (!(g >= 1 && g <= POT_MAX)) return { ok: false, why: `Set a goal from 1 to ${POT_MAX} Stars` };
  return { ok: true, name: t, goal: g, pic: rewardPicOk(pic) ? pic : '' };
}
// The next pot. What the last one held past its goal goes on into this one.
export const newPot = (last, { name, goal, pic }) => {
  const no = (last?.no || 0) + 1;
  return {
    id: 'p' + no,
    no,
    name,
    goal,
    pic,
    start: last ? Math.max(0, potTotal(last) - n0(last.goal)) : 0,
    got: {},
    raid: {},
    done: false,
  };
};

// ---------- a hero's own part, kept in the save ----------
// state.pot = { id, n, day, dn, owe, hail }: the pot this hero last gave to and all they gave it, today's gifts, the
// raid Stars no pot has taken yet ({Monday: Stars}; they wait for one to be opened), and the last full pot celebrated.
// As in raid-rules.js the total goes to the shared record, so sending it twice never counts a Star twice.
export const POT_STATE = () => ({ id: '', n: 0, day: '', dn: 0, owe: {}, hail: '' });
export const raidKey = (wk, cid) => `${wk}_${cid}`;
// all this hero gave this pot, as the save and the shared record know it
const mine = (pot, cid, rec) => Math.max(n0(pot?.got?.[cid]), rec?.id === pot?.id ? n0(rec?.n) : 0);

// how many Stars this hero can give now
export function giveMax(pot, rec, { stars, kid, today, settings }) {
  if (!pot || pot.done) return 0;
  const room = kid ? Math.max(0, potSet(settings, 'potDay') - (rec?.day === today ? n0(rec.dn) : 0)) : Infinity;
  return Math.min(n0(stars), potLeft(pot), room);
}
export const gave = (rec, pot, cid, n, today) => ({
  ...POT_STATE(),
  ...rec,
  id: pot.id,
  n: mine(pot, cid, rec) + n,
  day: today,
  dn: (rec?.day === today ? n0(rec.dn) : 0) + n,
});
// raid Stars still on their way: not in any pot yet
export const owed = (pots, cid, rec) =>
  Object.fromEntries(
    Object.entries(rec?.owe || {}).filter(
      ([wk, n]) => n0(n) > 0 && !Object.values(pots || {}).some(p => raidKey(wk, cid) in (p.raid || {})),
    ),
  );
// The pot with this hero's own part put in: what it will be once the server has it all
export const withMine = (pots, pot, cid, rec) => {
  if (!pot || pot.done) return pot;
  const n = mine(pot, cid, rec),
    raid = Object.fromEntries(Object.entries(owed(pots, cid, rec)).map(([wk, s]) => [raidKey(wk, cid), n0(s)]));
  return { ...pot, got: n ? { ...pot.got, [cid]: n } : { ...pot.got }, raid: { ...pot.raid, ...raid } };
};
// does the shared pot still miss something of this hero's
export const potUnsent = (pots, pot, cid, rec) =>
  !!pot && !pot.done && (mine(pot, cid, rec) > n0(pot.got?.[cid]) || Object.keys(owed(pots, cid, rec)).length > 0);

// Look at what the server has: forget raid Stars that are in a pot, and give back a gift that reached a pot too late
// (it was handed over while the phone had no signal). Returns { rec, back }, or null when nothing changes.
export function potSettle(pots, cid, rec) {
  const p = rec?.id ? pots?.[rec.id] : null,
    owe = owed(pots, cid, rec),
    cleared = Object.keys(owe).length !== Object.keys(rec?.owe || {}).length,
    back = p?.done ? Math.max(0, n0(rec.n) - n0(p.got?.[cid])) : 0;
  if (!cleared && !p?.done) return null;
  return { rec: { ...rec, owe, ...(p?.done ? { id: '', n: 0 } : {}) }, back };
}
