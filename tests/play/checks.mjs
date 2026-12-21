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
        want = [...(this.paid[h] || new Map()).values()].reduce((a, b) => a + b, 0) + sum(checks) - sum(buys);
      if (s.stars !== want && s.stars !== want + sum(waiting.filter(a => a.kind === 'check')))
        out.push(`${store[k].name} has ${s.stars} Stars, but earned and spent add up to ${want}`);
    }
    return out;
  }
}

export function problemsIn(store) {
  const out = [];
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
