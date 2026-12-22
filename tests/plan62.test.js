// Plan 62: the shared celebration (cheer-rules.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LASTS, SIZES, STARS_SHOWN, awardCheer, mergeCheers, tuneOf } from '../cheer-rules.js';

test('what one quest sets off is one celebration, the size of its biggest part', () => {
  const c = mergeCheers([{ size: 'quest' }, { size: 'star', n: 2 }, { size: 'level', l: 5 }, { size: 'star', n: 1 }]);
  assert.deepEqual(c, { size: 'level', stars: 3, level: 5 });
  const w = mergeCheers([{ size: 'win', head: 'Down!', pic: '<i></i>' }, { size: 'tick' }]);
  assert.deepEqual([w.size, w.head, w.sub], ['win', 'Down!', '']);
  assert.equal(mergeCheers([]), null);
  assert.equal(mergeCheers([null, { size: 'huge' }]), null);
});

test('a tick is small, the last tick and a helper’s pay are a quest, and a game is nothing', () => {
  assert.equal(awardCheer({ solo: true, day: true }, true).size, 'tick');
  assert.equal(awardCheer({ solo: true, day: true, check: { stars: 1 } }, true).size, 'quest');
  assert.equal(awardCheer({ solo: true, day: true, joined: '2026-12-21' }, true).size, 'quest');
  assert.equal(awardCheer({ day: true, src: { kind: 'rep' } }, true).size, 'quest');
  assert.deepEqual(awardCheer({ stars: 2 }, false), { size: 'star', n: 2 });
  assert.equal(awardCheer({ quiet: true }, false), null);
});

test('every tune ends before its show does, and a Star rings once each, five at most', () => {
  for (const size of SIZES)
    for (const [, at, len] of tuneOf({ size, stars: 9 })) assert.ok((at + len) * 1000 <= LASTS[size] + 900, size);
  const rings = n => tuneOf({ size: 'star', stars: n }).length - tuneOf({ size: 'quest' }).length;
  assert.equal(rings(1), 1);
  assert.equal(rings(50), STARS_SHOWN);
});
