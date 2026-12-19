// Plan 38: the Make your hero card (herostart-rules.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATE_V, fresh, resetState } from '../rules.js';
import { cleanName, makeDue, markMade } from '../herostart-rules.js';
import { FEATURE_GROUPS } from '../feature-groups.js';

test('state.made is a registered save key (STATE_V 20)', () => assert.ok(STATE_V >= 20));

test('due for a brand new hero only', () => {
  assert.equal(makeDue({ ...fresh(), made: 0 }), true);
  assert.equal(makeDue({ ...fresh() }), true, 'a save from before plan 38 with no XP');
  assert.equal(makeDue({ ...fresh(), xp: 40 }), false, 'a hero already playing is never asked');
  assert.equal(makeDue({ ...fresh(), made: 1 }), false);
  assert.equal(makeDue(null), false);
});

test('markMade marks once', () => {
  const s = { ...fresh(), made: 0 };
  assert.equal(markMade(s, 123), true);
  assert.equal(s.made, 123);
  assert.equal(markMade(s, 456), false);
  assert.equal(s.made, 123);
});

test('Admin reset of the level group asks again', () => {
  const r = resetState({ ...fresh(), made: 5, xp: 900 });
  assert.ok(!r.made);
  assert.equal(makeDue(r), true);
});

test('names are tidied', () => {
  assert.equal(cleanName('  Lily   Rose '), 'Lily Rose');
  assert.equal(cleanName(''), '');
  assert.equal(cleanName('x'.repeat(40)).length, 30);
});

test('the switch sits in a feature group', () => assert.ok(FEATURE_GROUPS.some(g => g.flags.includes('herostart'))));
