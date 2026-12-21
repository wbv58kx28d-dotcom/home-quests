// Quest tabs (switch `questtabs`, docs/plans/45-quest-tabs.md): the layout pick, the open tab and the tab labels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUTS, TYPE_ORDER, layoutRead, pickTab, tabCount, tabName } from '../questtypes-rules.js';

test('layout: side rail unless the device picked top', () => {
  assert.deepEqual(LAYOUTS, ['side', 'top']);
  assert.equal(layoutRead(null), 'side');
  assert.equal(layoutRead('top'), 'top');
  assert.equal(layoutRead('side'), 'side');
  assert.equal(layoutRead('left'), 'side');
});

test('open tab: her pick if still there, else the first due, else the first', () => {
  const list = [{ id: 'fest' }, { id: 'rep', due: true }, { id: 'offer', due: true }];
  assert.equal(pickTab(list, 'offer'), 'offer');
  assert.equal(pickTab(list, 'need'), 'need');
  assert.equal(pickTab(list, 'daily'), 'rep');
  assert.equal(pickTab(list, ''), 'rep');
  assert.equal(pickTab([{ id: 'fest' }, { id: 'rep' }], ''), 'fest');
  assert.equal(pickTab([], ''), '');
});

test('tab count comes from the status line', () => {
  assert.equal(tabCount('5 of 5 left'), '5');
  assert.equal(tabCount('8 quests'), '8');
  assert.equal(tabCount('12 new'), '12');
  assert.equal(tabCount('All done'), '');
  assert.equal(tabCount(''), '');
  assert.equal(tabCount(undefined), '');
});

test('every type has a tab name that fits the rail', () => {
  for (const k of TYPE_ORDER) assert.ok(tabName(k).length && tabName(k).length <= 11, k + ' ' + tabName(k));
  assert.equal(tabName('fest'), 'Festival');
  assert.equal(tabName('chain'), 'Chains');
});
