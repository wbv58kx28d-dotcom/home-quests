// What must hold on every day of play, worked out from the stored documents and not from the game's own sums.

const HEROES = s => Object.keys(s).filter(k => k.startsWith('chars/'));
const id = k => k.slice(6);

// Stars counted a second way: approved checks, minus treats bought and not turned down, plus the Stars paid
// straight away. Those are read from the reward log each day, since the log only keeps its newest lines.
export class Ledger {
  constructor() {
    this.paid = {};
  }
  add(store) {
    for (const k of HEROES(store)) {
      const seen = (this.paid[id(k)] = this.paid[id(k)] || new Map());
      for (const l of store[k].state.log || [])
        if (l.stars && !/^Checked: /.test(l.t)) seen.set(`${l.ts}|${l.t}`, l.stars);
    }
  }
  check(store) {
    this.add(store);
    const out = [],
      asks = Object.keys(store)
        .filter(k => k.startsWith('asks/'))
        .map(k => store[k]);
    for (const k of HEROES(store)) {
      const h = id(k),
        s = store[k].state,
        mine = asks.filter(a => a.cid === h),
        sum = l => l.reduce((n, a) => n + (a.stars || 0), 0);
      // answered since this hero was last played: the Stars land the next time the hero is opened
      const waiting = mine.filter(a => a.answeredAt > (s.last || 0));
      const checks = mine.filter(a => a.kind === 'check' && a.status === 'given' && !waiting.includes(a)),
        buys = mine.filter(a => a.kind === 'buy' && (a.status !== 'declined' || waiting.includes(a))),
        want =
          [...(this.paid[h] || new Map()).values()].reduce((a, b) => a + b, 0) +
          sum(checks) -
          sum(buys) -
          gifts(store, h);
      if (s.stars !== want && s.stars !== want + sum(waiting.filter(a => a.kind === 'check')))
        out.push(`${store[k].name} has ${s.stars} Stars, but earned and spent add up to ${want}`);
    }
    return out;
  }
}

// Stars this hero gave to family pots (plan 52), with what the save hasn't sent yet
const gifts = (store, h) => {
  const mine = store[`chars/${h}`].state.pot || {},
    pots = Object.keys(store).filter(k => k.startsWith('pot/'));
  return pots.reduce((n, k) => {
    const sent = store[k].got[h] || 0;
    return n + (k === `pot/${mine.id}` ? Math.max(sent, mine.n) : sent);
  }, 0);
};
// what each family pot holds, and Stars the raids should have put in: one lot for each finishing battle won
export const potsIn = store =>
  Object.keys(store)
    .filter(k => k.startsWith('pot/'))
    .sort()
    .map(k => ({
      ...store[k],
      total: [store[k].start, ...Object.values(store[k].got), ...Object.values(store[k].raid)].reduce(
        (a, b) => a + b,
        0,
      ),
    }));

// the family's raid bosses (plan 52), oldest first: what is left of each, and what each hero did
export const raidsIn = store =>
  Object.keys(store)
    .filter(k => k.startsWith('raids/'))
    .sort()
    .map(k => ({ ...store[k], left: store[k].max - Object.values(store[k].dmg).reduce((a, b) => a + b, 0) }));
const RAID_WEEK = 7 * 120; // the most one hero can do to a boss in a week

export function problemsIn(store) {
  const out = [];
  for (const r of raidsIn(store))
    for (const [h, n] of Object.entries(r.dmg))
      if (!Number.isInteger(n) || n < 0 || n > RAID_WEEK) out.push(`${h} hit the boss of ${r.wk} for ${n}`);
  // each finishing battle won puts 5 Stars in a pot, once; they may still be waiting for one to be opened
  const raidIn = potsIn(store).reduce((n, p) => n + Object.values(p.raid).reduce((a, b) => a + b, 0), 0),
    raidWon = 5 * HEROES(store).reduce((n, k) => n + (store[k].state.raid?.got || []).length, 0);
  if (raidIn > raidWon) out.push(`the family pots hold ${raidIn} raid Stars, but only ${raidWon} were won`);
  // chore monsters (plan 67): never more Stars in a week than the hero's number, which the robots leave at 15
  for (const k of Object.keys(store).filter(k => k.startsWith('chmons/')))
    if (!(store[k].spent >= 0 && store[k].spent <= 15)) out.push(`${k} gave out ${store[k].spent} Stars in a week`);
  for (const k of HEROES(store)) {
    const c = store[k],
      s = c.state,
      size = JSON.stringify(c).length;
    for (const n of ['xp', 'gold', 'stars'])
      if (!Number.isInteger(s[n]) || s[n] < 0) out.push(`${c.name} has ${n} of ${s[n]}`);
    if (!(s.map.ap >= 0)) out.push(`${c.name} has ${s.map.ap} AP`);
    // the save is one document and Firestore refuses one over 1 MB
    if (size > 400e3) out.push(`${c.name}'s save is ${Math.round(size / 1024)} KB`);
  }
  return out;
}
