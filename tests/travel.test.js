import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QM_CAP, qmLink, qmReward } from '../travel-rules.js';

test('qmReward: old big values are clamped to the cap when read', () => {
  assert.deepEqual(qmReward({ xp: 2000, gold: 2000 }), { xp: QM_CAP.xp, gold: QM_CAP.gold });
  assert.deepEqual(qmReward({ xp: 50, gold: 10 }), { xp: 50, gold: 10 });
  assert.deepEqual(qmReward({ xp: 300, gold: 40 }, { xp: 200, gold: 0 }), { xp: 200, gold: 0 });
  assert.deepEqual(qmReward({ xp: -5, gold: 'x' }), { xp: 0, gold: 0 });
  assert.deepEqual(qmReward({}), { xp: 0, gold: 0 });
  assert.deepEqual(qmReward({ xp: 500 }, {}), { xp: QM_CAP.xp, gold: 0 }, 'a missing setting uses the default cap');
});

test('qmLink: where the linked real quest stands for this hero', () => {
  const chain = { id: 'c', type: 'chain', steps: [{}, {}] };
  const rep = { id: 'r', type: 'repeat', steps: [{}] };
  const off = { id: 'o', type: 'chain', steps: [{}] };
  const lists = { mine: [chain], house: [rep], offers: [off] };
  assert.equal(qmLink({}, lists).st, '');
  assert.equal(qmLink({ q: 'gone' }, lists).st, '', 'a removed or hidden quest shows no link');
  assert.equal(qmLink({ q: 'c' }, lists).st, 'board');
  assert.equal(qmLink({ q: 'c' }, lists, { c: [0] }).st, 'board');
  assert.equal(qmLink({ q: 'c' }, lists, { c: [0, 1] }).st, 'done');
  assert.equal(qmLink({ q: 'r' }, lists, { r: [0, 0, 0] }).st, 'board', 'a repeatable is never done');
  const o = qmLink({ q: 'o' }, lists);
  assert.equal(o.st, 'offer');
  assert.equal(o.quest, off);
});
