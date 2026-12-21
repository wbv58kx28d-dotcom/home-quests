// Home Quests: the lasting record of Treasure requests (docs/plans/57-request-record.md). Pure, no DOM.
// The game listens to the family's newest 300 requests (chore checks, buys, wishes, goals). What was already
// settled or bought must not depend on that window, so the save keeps its own record:
//   state.asked  {done: {id: at}, floor, open: [ids], cut}: requests this hero has settled. Once there are many, the
//                oldest ids are dropped and `floor` (when the newest dropped one was made) stands for them all.
//                `open` holds the ids still waiting for an answer, so one answered long after still pays.
//   state.bought {from, list: {id: [ref, at]}}: Treasure this hero has bought, for level gifts (once per hero)
//                and repeat prices. from: a Stars reset; older buys don't count.
// state.asksDone is the list used before (its last 200 ids). It is only read now.
export const ASKS_MAX = 400; // settled ids held before the oldest are dropped...
export const ASKS_KEEP = 320; // ...down to this many: more than the 300 the game listens to
export const OPEN_KEEP = 300;
export const BUYS_KEEP = 12; // buys remembered per reward
const OLD_FULL = 200; // the old list was cut at this length, so a list this long had forgotten some

const isBuy = a => (a.kind || 'buy') === 'buy';
const answered = a => a.status === 'given' || a.status === 'declined';
const answerAt = a => +a.answeredAt || +a.at || 0;

function record(state) {
  const r = (state.asked = { done: {}, floor: 0, open: [], cut: 0, ...(state.asked || {}) });
  const b = (state.bought = { from: 0, list: {}, ...(state.bought || {}) });
  return { r, b };
}

// Apply requests a parent has answered, once each: "not now" gives the held Stars back, an approved check pays
// its Stars. Returns the requests settled now. Also keeps the record above up to date.
export function settleAsks(state, asks, cid) {
  const { r, b } = record(state),
    mine = (asks || []).filter(a => a && a.id && a.cid === cid),
    old = new Set(state.asksDone || []),
    out = [];
  // A save from before this record whose list was full has forgotten some ids. Every answer in sight was settled
  // at the same moment, so anything answered no later than the last answer it does remember was settled too.
  if (old.size >= OLD_FULL && !r.cut) {
    const seen = mine.filter(a => answered(a));
    if (seen.length) r.cut = Math.max(0, ...seen.filter(a => old.has(a.id)).map(answerAt)) || +state.last || 0;
  }
  const open = new Set(r.open);
  for (const a of mine) {
    if (isBuy(a)) {
      if (a.status === 'declined') delete b.list[a.id];
      else if ((+a.at || 0) >= b.from) b.list[a.id] = [String(a.ref || ''), +a.at || 0];
    }
    if (a.id in r.done || old.has(a.id)) continue;
    if (!answered(a)) {
      if (!a.self) open.add(a.id); // a grown-up's own claim is never answered
      continue;
    }
    const waited = open.delete(a.id);
    const past = (r.floor && (+a.at || 0) <= r.floor && !waited) || (r.cut && answerAt(a) <= r.cut);
    r.done[a.id] = +a.at || 0;
    if (past) continue;
    const back = a.kind === 'check' ? a.status === 'given' : a.status === 'declined';
    if (back) state.stars = (+state.stars || 0) + Math.max(0, Math.round(+a.stars || 0));
    out.push(a);
  }
  r.open = [...open].slice(-OPEN_KEEP);
  const ids = Object.keys(r.done);
  if (ids.length > ASKS_MAX) {
    ids.sort((x, y) => r.done[y] - r.done[x]);
    for (const id of ids.slice(ASKS_KEEP)) {
      r.floor = Math.max(r.floor, r.done[id]);
      delete r.done[id];
    }
  }
  const per = {};
  for (const id of Object.keys(b.list).sort((x, y) => b.list[y][1] - b.list[x][1])) {
    const ref = b.list[id][0];
    per[ref] = (per[ref] || 0) + 1;
    if (per[ref] > BUYS_KEEP) delete b.list[id];
  }
  return out;
}

// The requests in sight plus this hero's recorded buys that are no longer among them, for canBuy() and priceNow()
export function withBuys(state, asks, cid) {
  const seen = new Set(asks.map(a => a && a.id));
  return [
    ...asks,
    ...Object.entries(state.bought?.list || {})
      .filter(([id]) => !seen.has(id))
      .map(([id, [ref, at]]) => ({ id, cid, ref, at, kind: 'buy', status: 'given' })),
  ];
}
