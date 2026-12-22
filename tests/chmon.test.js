// Plan 67: chore monsters (chmon-rules.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  CHMON_STATE,
  KINDS,
  adopt,
  beaten,
  hitKey,
  hitsOn,
  jobWords,
  kindPic,
  live,
  newMon,
  sentOff,
  spentToday,
  strike,
  weekLeft,
  weekMax,
} from '../chmon-rules.js';
import { RESET_GROUPS } from '../rules.js';

const WK = '2026-12-21',
  NEXT = '2026-12-28',
  D = '2026-12-22';
const draft = o => ({
  name: 'The Toy Troll',
  pic: 'toys',
  hits: 3,
  stars: 5,
  jobs: [{ id: 'k-room', n: 'Tidy' }],
  ...o,
});
const make = (d, o, at = {}) => newMon(d, draft(o), { wk: WK, max: 15, ...at });
const quest = (id, o) => ({ prof: 'hearth', txt: 'Tidy your room', day: true, src: { kind: 'rep', id }, ...o });

test('every monster has a picture', () => {
  for (const k of KINDS) assert.ok(existsSync(new URL('../' + kindPic(k), import.meta.url)), k.id);
});

test('a hero has their own week, or the family number, and 0 means none', () => {
  assert.equal(weekMax({}, 'mia'), 15);
  assert.equal(weekMax({ chmonWeek: 10 }, 'mia'), 10);
  assert.equal(weekMax({ chmonWeek: 10, chmonWeeks: { mia: 0 } }, 'mia'), 0);
  assert.equal(weekMax({ chmonWeeks: { mia: 20 } }, 'dad'), 15);
});

test('monsters share the week’s Stars, and a new week starts full', () => {
  const a = make(null, { stars: 10 }).mon;
  assert.deepEqual([a.no, a.spent, weekLeft(a, WK, 15)], [1, 10, 5]);
  assert.equal(make(a, { stars: 6 }).ok, false);
  const b = make(a, { stars: 5 }).mon;
  assert.deepEqual([b.no, b.spent, weekLeft(b, WK, 15)], [2, 15, 0]);
  assert.equal(make(b, { stars: 1 }).ok, false, 'used up');
  assert.equal(weekLeft(b, NEXT, 15), 15);
  assert.equal(make(b, { stars: 15 }, { wk: NEXT }).mon.spent, 15);
  assert.equal(weekLeft(b, WK, 5), 0, 'a week made smaller never goes below 0');
});

test('one sent away gives its Stars back to its own week only', () => {
  const a = make(make(null, { stars: 4 }).mon, { stars: 6 }).mon,
    off = { ...a, ...sentOff(a, WK) };
  assert.equal(live(off, null), false);
  assert.equal(weekLeft(off, WK, 15), 11, 'the first one’s 4 stay spent');
  assert.equal(weekLeft({ ...a, ...sentOff(a, NEXT) }, NEXT, 15), 15);
});

test('the form is checked', () => {
  for (const o of [{ name: ' ' }, { jobs: [] }, { hits: 0 }, { hits: 21 }, { stars: 0 }, { stars: 'x' }])
    assert.equal(make(null, o).ok, false, JSON.stringify(o));
  assert.deepEqual(make(null, { prof: 'hearth' }).mon.jobs, [], 'a whole skill needs no jobs');
});

test('the job hits once each time it is done, once a day, and the last hit beats it once', () => {
  let r = adopt(null, make(null).mon);
  const go = (ctx, day) => {
    const x = strike(r, ctx, day);
    r = x.rec;
    return x;
  };
  assert.equal(go(quest('k-dish'), D).hit, false, 'another chore');
  assert.equal(go(quest('k-room'), D).hit, true);
  assert.equal(go(quest('k-room'), D).again, true);
  assert.equal(r.n, 1);
  assert.equal(spentToday(r, D), true);
  assert.equal(spentToday(r, '2026-12-23'), false);
  go(quest('k-room'), '2026-12-23');
  const last = go(quest('k-room'), '2026-12-24');
  assert.equal(last.down.stars, 5);
  assert.deepEqual([r.m, r.won, r.wins], [null, 1, 1]);
  assert.equal(go(quest('k-room'), '2026-12-25').hit, false);
});

test('a beaten monster never comes back, whatever arrives late', () => {
  const d = make(null).mon,
    r = { ...CHMON_STATE(), won: 1, wins: 1 };
  assert.equal(beaten(d, r), true);
  assert.equal(adopt(r, d), null);
  assert.equal(adopt(r, make(d).mon).m.no, 2);
  for (const [, , , keys] of RESET_GROUPS) assert.ok(!keys.includes('chmon'), 'Admin’s reset must not pay it again');
});

test('the copy in the save follows the document and keeps its hits', () => {
  const d = make(null).mon,
    r = { ...adopt(null, d), n: 2 };
  assert.equal(adopt(r, d), null);
  assert.equal(hitsOn(d, r), 2);
  assert.equal(adopt(r, { ...d, stars: 9 }).n, 2);
  assert.equal(adopt(r, { ...d, gone: true }).m, null);
  assert.equal(adopt(r, { ...d, no: 2 }).n, 0);
  assert.equal(adopt(null, undefined), null);
});

test('what counts: a finished list, not one tick; any quest of a skill; never game play or its own Stars', () => {
  const list = { jobs: [{ id: 'd-evening', n: 'Evening routine' }], prof: '' },
    hearth = { jobs: [], prof: 'hearth' };
  const tick = { prof: 'hearth', day: true, solo: true, txt: 'Evening routine: 2 of 5' };
  assert.equal(hitKey(list, tick), '');
  assert.equal(hitKey(hearth, tick), '');
  const done = { ...tick, prof: 'lore', src: { kind: 'daily', id: 'd-evening', prof: 'hearth' } };
  assert.equal(hitKey(list, done), 'd-evening');
  assert.equal(hitKey(hearth, done), 'd-evening', 'the list’s own skill, not the last tick’s');
  assert.equal(hitKey(hearth, quest('x', { prof: 'lore' })), '');
  assert.equal(hitKey(hearth, quest('x', { nohit: true })), '');
  assert.equal(hitKey(hearth, quest('x', { quiet: true, day: false })), '');
  assert.equal(hitKey(hearth, quest('1', { src: { kind: 'chmon', id: '1' } })), '');
  assert.equal(hitKey({ jobs: [{ id: 'q' }] }, quest('q', { src: { kind: 'step', id: 'q', step: 0 } })), 'q:0');
  const lore = { jobs: [], prof: 'lore' };
  assert.equal(
    hitKey(lore, { prof: 'lore', txt: 'Read for 15 minutes', day: true }),
    hitKey(lore, { prof: 'lore', txt: 'Read for 20 minutes', day: true }),
  );
});

test('what hurts it, in words', () => {
  const P = { hearth: { n: 'Hearthkeeping' } },
    m = (...l) => ({ jobs: l.map(n => ({ id: n, n })) });
  assert.equal(jobWords({ prof: 'hearth' }, P), 'any Hearthkeeping quest');
  assert.equal(jobWords(m('A'), P), 'A');
  assert.equal(jobWords(m('A', 'B', 'C'), P), 'A, B or C');
  assert.equal(jobWords(m('A', 'B', 'C', 'D'), P), 'A, B or 2 more');
});
