// Active play timer (docs/plans/75-active-play.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PLAYS, clock, playAP, playCfg, playLeft, playNow, playStart, playStop, playing } from '../playtime-rules.js';

const C = playCfg({}),
  D = '2026-12-23',
  MIN = 60000,
  T = 1e12;
const run = (rec, min, day = D, cfg = C) => playStop(playStart(rec, 'bike', T, day, cfg), T + min * MIN, cfg);

test('1 AP for 5 minutes and 30 minutes a day, unless Admin says otherwise', () => {
  assert.deepEqual(C, { per: 5, day: 30 });
  assert.deepEqual(playCfg({ playMin: 10, playDay: 60 }), { per: 10, day: 60 });
  assert.deepEqual(playCfg({ playMin: '', playDay: null }), { per: 5, day: 30 });
  assert.deepEqual(playCfg({ playMin: 0, playDay: 9999 }), { per: 1, day: 240 });
  assert.equal(playAP(30, C), 6);
});
test('AP go by the whole minute', () => {
  assert.deepEqual(run(undefined, 12), { rec: { day: D, min: 12, k: 'bike' }, k: 'bike', min: 12, ap: 2.4 });
  assert.equal(run(undefined, 0.9).ap, 0);
  assert.equal(playNow(playStart(undefined, 'bike', T, D, C), T - 5 * MIN, C).min, 0); // the clock was set back
});
test('the day adds up, stops at its limit, and starts again tomorrow', () => {
  const a = run(undefined, 20),
    b = run(a.rec, 25);
  assert.equal(b.min, 10);
  assert.equal(b.ap, 2);
  assert.equal(playLeft(b.rec, D, C), 0);
  assert.equal(playStart(b.rec, 'tag', T, D, C), null);
  assert.equal(run(b.rec, 5, '2026-12-24').ap, 1);
});
test('many short plays lose nothing to rounding', () => {
  const c = playCfg({ playMin: 30 });
  let rec,
    ap = 0;
  for (let i = 0; i < 30; i++) {
    const s = run(rec, 1, D, c);
    rec = s.rec;
    ap += s.ap;
  }
  assert.equal(Math.round(ap * 10) / 10, 1);
});
test('a forgotten timer fills the day it started on, and leaves the next one whole', () => {
  const rec = playStart({ day: D, min: 10 }, 'dance', T, D, C),
    late = T + 20 * 60 * MIN;
  assert.equal(playNow(rec, late, C).full, true);
  assert.equal(playNow(rec, T + 19 * MIN, C).full, false);
  const s = playStop(rec, late, C);
  assert.equal(s.min, 20);
  assert.equal(playing(s.rec), false);
  assert.equal(playLeft(s.rec, '2026-12-24', C), 30);
});
test('Start twice does nothing, and every picture is there', () => {
  assert.equal(playStart(playStart(undefined, 'tag', T, D, C), 'bike', T, D, C), null);
  assert.equal(playStart(undefined, 'nonsense', T, D, C).k, 'bike');
  for (const [, , src] of PLAYS) assert.ok(existsSync(new URL('../' + src, import.meta.url)), src);
  assert.equal(clock(247000), '4:07');
});
