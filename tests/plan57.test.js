// The lasting record of Treasure requests (docs/plans/57-request-record.md): weeks of play, not one call.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATE_V, canBuy, fresh, priceNow, resetState } from '../rules.js';
import { ASKS_MAX, BUYS_KEEP, settleAsks, withBuys } from '../asks-rules.js';

const DAY = 864e5;
const WINDOW = 300; // what treasure.js listens to
const T0 = Date.UTC(2027, 0, 1);
const newest = all => [...all].sort((a, b) => b.at - a.at).slice(0, WINDOW);
// a small repeatable random, so a failure can be run again
const rng = seed => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed / 0x7fffffff);
const check = (id, at, o = {}) => ({ id, cid: 'k', kind: 'check', stars: 1, status: 'asked', at, ...o });

test('the save keys: STATE_V 24', () => {
  assert.ok(STATE_V >= 24);
  assert.deepEqual(fresh().asked.done, {});
  assert.deepEqual(fresh().bought.list, {});
});

for (const perDay of [8, 16, 30])
  test(`120 days, two kids, ${perDay} checks a day each: every approval pays exactly once`, () => {
    const rnd = rng(perDay),
      all = [],
      late = [],
      kids = { k: fresh(), j: fresh() },
      due = { k: 0, j: 0 };
    let n = 0;
    const settle = () => {
      for (const c in kids) {
        kids[c] = JSON.parse(JSON.stringify(kids[c])); // saved and loaded again
        settleAsks(kids[c], newest(all), c);
        assert.equal(kids[c].stars, due[c], `${c} after ${n} requests`);
      }
    };
    for (let d = 0; d < 120; d++) {
      for (let i = 0; i < perDay; i++)
        for (const cid of ['k', 'j']) {
          const buy = rnd() < 0.1;
          const a = check('a' + n++, T0 + d * DAY + i * 6e4, { cid, kind: buy ? 'buy' : 'check', ref: 'toy' });
          if (buy) ((kids[cid].stars -= 1), (due[cid] -= 1));
          all.push(a);
          late.push(a);
        }
      settle();
      // a grown-up answers most of them that evening, some days later
      for (const a of late.splice(0)) {
        if (rnd() < 0.15 && all.length - all.indexOf(a) < WINDOW / 2) {
          late.push(a);
          continue;
        }
        a.status = rnd() < 0.9 ? 'given' : 'declined';
        a.answeredAt = T0 + d * DAY + DAY / 2;
        if ((a.kind === 'check') === (a.status === 'given')) due[a.cid] += 1;
        if (!newest(all).includes(a)) assert.fail('the test answered a request nobody can see');
      }
      settle();
      settle();
    }
    assert.ok(Object.keys(kids.k.asked.done).length <= ASKS_MAX);
    assert.ok(JSON.stringify(kids.k.asked).length < 20000, 'the record stays small');
  });

test('requests dropped from the record never pay again, even when they come back into sight', () => {
  const s = fresh(),
    all = Array.from({ length: 900 }, (_, i) => check('a' + i, T0 + i * 36e5, { status: 'given', answeredAt: T0 }));
  for (let i = 1; i <= all.length; i++) settleAsks(s, newest(all.slice(0, i)), 'k');
  assert.equal(s.stars, 900);
  assert.ok(s.asked.floor > 0);
  settleAsks(s, all.slice(0, 300), 'k'); // newer ones were deleted, so the oldest are listened to again
  assert.equal(s.stars, 900);
});

test('one that waited a very long time still pays when it is answered', () => {
  const s = fresh(),
    old = check('old', T0);
  settleAsks(s, [old], 'k');
  for (let i = 0; i < 900; i++) settleAsks(s, [check('a' + i, T0 + (i + 1) * 36e5, { status: 'given' })], 'k');
  assert.ok(s.asked.floor > old.at);
  settleAsks(s, [{ ...old, status: 'given' }], 'k');
  settleAsks(s, [{ ...old, status: 'given' }], 'k');
  assert.equal(s.stars, 901);
});

test('a save whose old list had overflowed: nothing old pays again, the next approval does', () => {
  const all = Array.from({ length: 280 }, (_, i) =>
    check('p' + i, T0 + i * 36e5, { status: 'given', answeredAt: T0 + i * 36e5 + 6e4 }),
  );
  const s = { ...fresh(), stars: 20, asksDone: all.slice(-200).map(a => a.id) };
  delete s.asked;
  settleAsks(s, [], 'k'); // the hero loads before the requests arrive
  settleAsks(s, all, 'k');
  assert.equal(s.stars, 20);
  // the old bug also left the list holding old ids instead of the newest
  const t = {
    ...fresh(),
    stars: 20,
    asksDone: all
      .slice(0, 199)
      .concat(all[279])
      .map(a => a.id),
  };
  settleAsks(t, all, 'k');
  assert.equal(t.stars, 20);
  for (const x of [s, t]) {
    settleAsks(x, [...all, check('new', T0 + 281 * 36e5, { status: 'given', answeredAt: T0 + 282 * 36e5 })], 'k');
    assert.equal(x.stars, 21);
  }
});

test('a save whose old list was not full pays an approval it has not seen', () => {
  const s = { ...fresh(), asksDone: ['a'] };
  settleAsks(
    s,
    [check('b', T0, { status: 'given', answeredAt: 1 }), check('a', T0, { status: 'given', answeredAt: 9 })],
    'k',
  );
  assert.equal(s.stars, 1);
});

test('a level gift stays claimed and a repeat price is remembered after the request is out of sight', () => {
  const s = fresh(),
    gift = { id: 'g', cost: 0, lvl: 5, active: true },
    toy = { id: 'toy', cost: 150, every: 30, active: true },
    now = T0 + 25 * DAY;
  const buys = [
    { id: 'b1', cid: 'k', kind: 'buy', ref: 'g', stars: 0, status: 'given', at: T0 },
    { id: 'b2', cid: 'k', kind: 'buy', ref: 'toy', stars: 150, status: 'given', at: T0 },
  ];
  settleAsks(s, buys, 'k');
  assert.equal(canBuy(gift, { stars: 0, asks: withBuys(s, [], 'k'), cid: 'k', since: {}, level: 9 }).ok, false);
  assert.equal(priceNow(toy, withBuys(s, [], 'k'), 'k', now).cost, 188);
  assert.equal(priceNow(toy, withBuys(s, buys, 'k'), 'k', now).cost, 188, 'still in sight: counted once');
  settleAsks(s, [{ ...buys[1], id: 'b3', status: 'asked' }], 'k');
  settleAsks(s, [{ ...buys[1], id: 'b3', status: 'declined' }], 'k');
  assert.equal(s.bought.list.b3, undefined, 'a "not now" is no buy');
  for (let i = 0; i < 40; i++) settleAsks(s, [{ ...buys[1], id: 'c' + i, at: T0 + i }], 'k');
  assert.equal(Object.values(s.bought.list).filter(x => x[0] === 'toy').length, BUYS_KEEP);
  assert.ok(s.bought.list.b1);
});

test('a Stars reset starts the buys over, while its old requests are still being deleted', () => {
  const s = fresh(),
    buy = { id: 'b1', cid: 'k', kind: 'buy', ref: 'g', stars: 5, status: 'declined', at: T0 },
    gift = { ...buy, id: 'b2', status: 'given' };
  settleAsks(s, [buy, gift], 'k');
  const r = resetState(s, ['stars'], T0 + DAY);
  settleAsks(r, [buy, gift], 'k');
  assert.equal(r.stars, 0);
  assert.deepEqual(r.bought.list, {});
});
