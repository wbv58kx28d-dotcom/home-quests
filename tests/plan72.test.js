// Plan 72: what a quest builds, and a pool that slows down when full.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, buildOptions, buildsOf, buildsTxt, statShare, statsIn } from '../builds-rules.js';
import { LIB, libDraft, libEntry, libView } from '../chorelib-rules.js';
import { copyDraft } from '../questkit-rules.js';
import { purseHtml, purseItems } from '../purse-rules.js';
import { poolAdd, poolCap } from '../travel-rules.js';

test('one stat takes it all, two share it, anything else is the profession’s own', () => {
  assert.deepEqual(statShare('STR'), { STR: 1 });
  assert.deepEqual(statShare('STR,FLX'), { STR: 0.5, FLX: 0.5 });
  for (const bad of ['', undefined, null, 'LUCK', 'STR,LUCK', 'STR,END,FLX']) assert.equal(statShare(bad), null);
  assert.equal(buildsTxt('STR,END'), 'Strength and Endurance');
});
test('a quest’s own choice wins over its library entry', () => {
  assert.equal(buildsOf({ lib: 'mow' }), 'STR,END');
  assert.equal(buildsOf({ lib: 'mow', st: 'CHA' }), 'CHA');
  assert.equal(buildsOf({ lib: 'mow', st: '' }), '', 'set back to the profession’s own');
  assert.equal(buildsOf({ lib: 'floss' }), '');
  assert.equal(buildsOf({}), '');
  assert.equal(buildsOf(null), '');
  assert.equal(copyDraft({ n: 'x', prof: 'hearth', type: 'repeat', steps: [], lib: 'yoga' }, 'a').st, 'STR,FLX');
});
test('the library: every st is real, the gentle list builds Strength and has plenty a kid can do', () => {
  for (const e of LIB) if (e.st) assert.ok(statsIn(e.st).length, e.id);
  const gentle = LIB.filter(e => e.cat === MOVES);
  for (const e of gentle) assert.ok(statsIn(e.st).includes('STR'), e.id);
  assert.ok(gentle.filter(e => e.kid).length >= 5);
  assert.equal(buildsOf(libDraft(libEntry('meditate'), 1)), 'STR');
  assert.ok(!libView({ skip: [MOVES] }).cats.some(c => c.id === MOVES));
  assert.equal(libView().count - libView({ skip: [MOVES] }).count, gentle.length);
});
test('every choice in the Quest Creator’s menu is one the game pays', () => {
  for (const [v] of buildOptions('Endurance').slice(1)) assert.equal(buildsOf({ st: v }), v);
});
test('a full pool keeps filling, at half', () => {
  assert.deepEqual(poolAdd(5, 3, 20), { ap: 8, got: 3, half: false });
  assert.deepEqual(poolAdd(17, 3, 20), { ap: 20, got: 3, half: false });
  assert.deepEqual(poolAdd(18, 6, 20), { ap: 22, got: 4, half: true }, '2 in full, then 4 at half');
  assert.deepEqual(poolAdd(24, 3, 20), { ap: 25.5, got: 1.5, half: true });
  assert.deepEqual(poolAdd(20, 3, 20, 0), { ap: 20, got: 0, half: true }, '0% is a hard stop');
  assert.deepEqual(poolAdd(24, 3, 20, 0), { ap: 24, got: 0, half: true }, 'and never takes any away');
  assert.deepEqual(poolAdd(24, -2, 20), { ap: 24, got: 0, half: false });
});
test('the purse bar marks a full pool', () => {
  assert.match(purseHtml(purseItems({ map: { ap: 24.5 } }, 20)), /class="a full".*<b>24\.5<\/b><small>\/ 20 AP/);
  assert.doesNotMatch(purseHtml(purseItems({ map: { ap: 19.9 } }, 20)), /full/);
});
test('the pool grows by 1 AP a Strength point', () => {
  assert.equal(poolCap(1), 20);
  assert.equal(poolCap(11), 30);
  assert.equal(poolCap(11, 0.5, 3), 28);
});
