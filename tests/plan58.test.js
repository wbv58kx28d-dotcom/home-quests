import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matSteps } from '../craft-rules.js';
import { loadSite } from './load.js';

const use = (id, mats, makes = '') => ({ id, mats, makes });
const ids = steps => steps.map(s => [s.mat, s.uses.map(u => u.id)]);

test('hide shows the leather it makes, then what the leather makes', () => {
  const uses = [
    use('leather', { hide: 2 }, 'leather'),
    use('bow', { plank: 2, hide: 1 }),
    use('boots', { leather: 2 }),
    use('sword', { ingot: 2 }),
  ];
  assert.deepEqual(ids(matSteps('hide', uses)), [
    ['hide', ['leather', 'bow']],
    ['leather', ['boots']],
  ]);
  assert.deepEqual(ids(matSteps('leather', uses)), [['leather', ['boots']]]);
});
test('a thing that needs both the material and what it makes is listed once', () => {
  const uses = [use('plank', { wood: 2 }, 'plank'), use('raft', { wood: 1, plank: 1 })];
  assert.deepEqual(ids(matSteps('wood', uses)), [['wood', ['plank', 'raft']]]);
});
test('nothing uses it: no steps; goods that make each other: it still ends', () => {
  assert.deepEqual(matSteps('fang', [use('boots', { leather: 2 })]), []);
  const loop = [use('a', { b: 1 }, 'a'), use('b', { a: 1 }, 'b')];
  assert.deepEqual(ids(matSteps('a', loop)), [
    ['a', ['b']],
    ['b', ['a']],
  ]);
});
test("the game's own recipes: every gathered material leads somewhere", () => {
  const { g } = loadSite();
  const uses = Object.values(g('CRAFT')).map(r => use(r.id, r.mats, r.item ? '' : r.out));
  for (const m of ['wood', 'ore', 'hide', 'fish', 'grain', 'herb', 'crystal']) assert.ok(matSteps(m, uses).length, m);
  const hide = ids(matSteps('hide', uses));
  assert.equal(hide[0][1].includes('leather'), true);
  assert.equal(hide[1][0], 'leather');
  assert.equal(hide[1][1].includes('c-boots'), true);
});
