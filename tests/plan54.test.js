import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LED_DEFAULTS, STAR_KEEP, rewardsView, settle, todayIn } from '../rewards-rules.js';

const D = 864e5,
  T = Date.UTC(2026, 11, 21, 12),
  dayOf = ts => new Date(ts).toISOString().slice(0, 10),
  monthOf = ts => dayOf(ts).slice(0, 7);
const go = (L, st, o = {}) => settle(L, st, { now: T, monthOf, ...o });
const save = o => ({ stars: 0, gold: 0, xp: 0, mats: {}, log: [], ...o });

test('the first look reads the log the save already holds, and makes nothing up for the rest', () => {
  const L = LED_DEFAULTS();
  go(
    L,
    save({
      stars: 40,
      gold: 300,
      xp: 900,
      log: [
        { t: 'Dishes', prof: 'hearth', xp: 20, gold: 2, stars: 1, ts: T },
        { t: 'Read', prof: 'lore', xp: 30, stars: 2, ts: T - D, party: 'Mia' },
      ],
    }),
  );
  assert.deepEqual(
    L.e.map(e => [e.t, e.s]),
    [
      ['Dishes', 1],
      ['Read', 2],
    ],
  );
  assert.equal(L.e[1].w, 'Mia');
  assert.deepEqual(L.mo['2026-12'].s, { lore: 2, hearth: 1 });
});
test('each change is counted once, loot joins its battle, and a purchase is named', () => {
  const L = LED_DEFAULTS(),
    st = save({ stars: 12, gold: 10 });
  go(L, st);
  st.log.unshift({ t: 'Defeated Wolf in battle', prof: null, xp: 20, gold: 2, ts: T });
  Object.assign(st, { xp: 20, gold: 17, mats: { hide: 2 } });
  assert.equal(go(L, st), 1);
  assert.deepEqual({ ...L.e[0] }, { a: T, t: 'Defeated Wolf in battle', k: 'battle', x: 20, g: 7, m: { hide: 2 } });
  assert.equal(go(L, st), 0);
  st.stars = 2;
  go(L, st, { why: { t: 'Treasure: Movie', k: 'treasure' } });
  assert.deepEqual([L.e[0].t, L.e[0].s], ['Treasure: Movie', -10]);
  assert.equal(L.mo['2026-12'].out.s, 10);
  st.stars = 12; // a grown-up said not now
  go(L, st, { why: { t: 'Stars back: Movie', k: 'treasure' } });
  assert.equal(L.mo['2026-12'].out.s, 0);
  assert.equal(L.mo['2026-12'].s, undefined);
});
test('an admin grant dated earlier is still read; a reset seen on load adds nothing', () => {
  const L = LED_DEFAULTS(),
    st = save({ log: [{ t: 'Dishes', prof: 'hearth', xp: 20, ts: T }], xp: 20 });
  go(L, st);
  st.log.unshift({ t: 'Snowman', xp: 50, prof: null, ts: T - 2 * D });
  st.xp = 70;
  assert.equal(go(L, st), 1);
  assert.equal(L.e[0].x, 50);
  assert.equal(go(L, save({}), { quiet: true }), 0);
  assert.equal(go(L, save({})), 0);
});
test('Star entries outlive the rest, and the view groups by day with whole-day totals', () => {
  const L = LED_DEFAULTS(),
    st = save({});
  go(L, st);
  for (let i = 0; i < 1000; i++) {
    st.log = [{ t: 'q' + i, prof: 'hearth', xp: 1, stars: i % 2, ts: T - 1000 + i }];
    st.xp++;
    st.stars += i % 2;
    go(L, st);
  }
  assert.equal(L.e.filter(e => e.s).length, 500);
  assert.ok(500 < STAR_KEEP);
  assert.equal(L.e.length, 800);
  const v = rewardsView(L, 's', { today: '2026-12-21', dayOf, show: 5 });
  assert.deepEqual([v.days.length, v.days[0].list.length, v.days[0].in, v.more], [1, 5, 500, 495]);
  assert.equal(todayIn(L, '2026-12-21', dayOf).s, 500);
});
