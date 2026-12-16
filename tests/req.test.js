import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meets, heroFrom, STAT_KEYS } from '../req-rules.js';
import { apAtLeast } from '../rules.js';
import { makeBus } from '../util.js';

const hero = {
  lv: 8,
  st: { STR: 4, END: 4, FLX: 9, INT: 9, CRE: 9, CHA: 9 },
  ilvl: 12,
  prof: { tink: 30, cook: 5 },
  tool: 1,
};

test('meets: no requirement is always met', () => {
  for (const r of [undefined, null, {}, 'x']) assert.equal(meets(hero, r).ok, true);
});

test('meets: lists what is met and what is missing', () => {
  const r = meets(hero, { lv: 5, st: { END: 6 }, ilvl: 20, prof: { tink: 25, cook: 10 }, tool: 2 });
  assert.equal(r.ok, false);
  assert.deepEqual(
    r.missing.map(m => [m.k, m.key, m.need, m.have]),
    [
      ['ilvl', '', 20, 12],
      ['tool', '', 2, 1],
      ['st', 'END', 6, 4],
      ['prof', 'cook', 10, 5],
    ],
  );
  assert.deepEqual(
    r.met.map(m => [m.k, m.key]),
    [
      ['lv', ''],
      ['prof', 'tink'],
    ],
  );
});

test('meets: exactly enough is enough', () => {
  assert.equal(meets(hero, { lv: 8, st: { END: 4 }, prof: { tink: 30 } }).ok, true);
});

test('meets: st.all checks every stat', () => {
  const r = meets(hero, { st: { all: 8 } });
  assert.equal(r.ok, false);
  assert.deepEqual(
    r.missing.map(m => m.key),
    ['STR', 'END'],
  );
  assert.equal(r.met.length, STAT_KEYS.length - 2);
});

test('meets: a hero missing a field has 0 of it', () => {
  const r = meets({}, { lv: 1, prof: { bard: 1 } });
  assert.equal(r.ok, false);
  assert.equal(r.missing.length, 2);
  assert.equal(r.missing[0].have, 0);
});

test('meets: unknown parts are reported, never lock; malformed numbers are skipped', () => {
  const r = meets(hero, { lv: 'ten', pet: 'dragon', st: { END: NaN } });
  assert.equal(r.ok, true);
  assert.deepEqual(r.unknown, ['pet']);
  assert.equal(r.met.length + r.missing.length, 0);
});

test('heroFrom: level, stats and skills from a save', () => {
  const h = heroFrom({ xp: 350, statXP: { STR: 0, END: 300, FLX: 149 }, skill: { tink: 12 } }, { ilvl: 7, tool: 2 });
  assert.equal(h.lv, 3);
  assert.deepEqual(h.st, { STR: 1, END: 3, FLX: 1, INT: 1, CRE: 1, CHA: 1 });
  assert.deepEqual(h.prof, { tink: 12 });
  assert.equal(h.ilvl, 7);
  assert.equal(h.tool, 2);
  assert.deepEqual(heroFrom(null).st.STR, 1);
});

test('apAtLeast: compares to the nearest tenth', () => {
  assert.equal(apAtLeast(0.1 + 0.2, 0.3), true);
  assert.equal(apAtLeast(4.4999999, 4.5), true);
  assert.equal(apAtLeast(4.4, 4.5), false);
  assert.equal(apAtLeast(undefined, 0), true);
  assert.equal(apAtLeast(0.7 + 0.1 + 0.1, 0.9), true);
  assert.equal(0.7 + 0.1 + 0.1 >= 0.9, false);
});

test('event bus: listeners run in order, can be removed, and one failing does not stop the rest', () => {
  const bus = makeBus(),
    got = [];
  const off = bus.on('arrive', d => got.push('a' + d.place));
  bus.on('arrive', () => {
    throw new Error('boom');
  });
  bus.on('arrive', d => got.push('c' + d.place));
  const err = console.error;
  console.error = () => {};
  try {
    bus.emit('arrive', { place: 'x' });
    off();
    bus.emit('arrive', { place: 'y' });
    bus.emit('nobody', {});
  } finally {
    console.error = err;
  }
  assert.deepEqual(got, ['ax', 'cx', 'cy']);
});
