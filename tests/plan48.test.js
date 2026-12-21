// Plan 48: a family's own ticks and tick lists.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_MAX,
  ROUTINES,
  allItems,
  customClean,
  customId,
  customPut,
  isCustom,
  routineIds,
  routinePic,
  routineSave,
  routinesFor,
  setCustom,
} from '../routines-rules.js';
import { boardRows } from '../questboards-rules.js';
import { routineChart } from '../print-rules.js';

afterEach(() => setCustom([], []));
const PIANO = { id: 'c-piano1', n: 'Practise piano', e: '🎹' };
const SCHOOL = { k: 'c-school', n: 'After school', e: '🎒' };

test('a tick the family wrote can be picked in every list', () => {
  const n = ROUTINES.length;
  assert.equal(setCustom([PIANO], []), true);
  assert.equal(setCustom([PIANO], []), false); // nothing changed: nothing rebuilt
  assert.equal(ROUTINES.length, n);
  assert.ok(ROUTINES.every(r => r.items.includes('c-piano1')));
  assert.deepEqual(
    allItems().find(i => i[0] === 'c-piano1'),
    ['c-piano1', 'Practise piano', '🎹'],
  );
  const kid = { kid: true };
  const next = routineSave(kid, 'morning', 'c-piano1', true);
  assert.ok(next.morning.includes('c-piano1'));
  assert.equal(routinesFor({ kid: true, routines: next })[0].routine.at(-1)[1], 'Practise piano');
  assert.equal(routinePic('c-piano1'), ''); // no picture: its emoji is shown
  // taken away again, it leaves every hero's list and the built-in lists are as they were
  setCustom([], []);
  assert.ok(ROUTINES.every(r => !r.items.includes('c-piano1')));
  assert.ok(!routineIds({ kid: true, routines: next }, 'morning').includes('c-piano1'));
});
test('a list the family made is a tick list like the others, empty until ticked', () => {
  const n = ROUTINES.length;
  setCustom([PIANO], [SCHOOL]);
  assert.equal(ROUTINES.length, n + 1);
  const r = ROUTINES.at(-1);
  assert.deepEqual(
    [r.k, r.id, r.n, r.icon, r.flag, r.custom],
    ['c-school', 'd-c-school', 'After school', '🎒', 'routines', true],
  );
  assert.ok(r.items.includes('bed') && r.items.includes('c-piano1'));
  assert.deepEqual(routineIds({ kid: true }, 'c-school'), []);
  const c = { kid: true, routines: routineSave({ kid: true }, 'c-school', 'c-piano1', true) };
  const day = routinesFor(c).find(d => d.id === 'd-c-school');
  assert.deepEqual([day.n, day.emoji, day.routine.length], ['After school', '🎒', 1]);
  assert.equal(routinePic('d-c-school'), '');
  assert.ok(isCustom('d-c-school') && isCustom('c-piano1') && !isCustom('d-morning') && !isCustom('bed'));
  // Quest boards shows it for every hero, off where nothing is ticked
  const ctx = { chars: { k1: c, u1: {} }, flag: () => true, quests: [] };
  assert.equal(boardRows('k1', ctx).find(x => x.key === 'tick:c-school').on, true);
  const dad = boardRows('u1', ctx).find(x => x.key === 'tick:c-school');
  assert.deepEqual([dad.on, dad.custom], [false, true]);
  // and the printed chart has it, with the tick's words
  assert.ok(routineChart(c).some(x => x.n === 'After school' && x.items[0][1] === 'Practise piano'));
});
test('what is saved is cleaned: ids, lengths, doubles and how many', () => {
  const c = customClean(
    [
      PIANO,
      { id: 'bed', n: 'x' },
      { id: 'c-ok', n: '  two   spaces ', e: '' },
      { id: 'c-ok', n: 'again' },
      { id: 'c-none', n: ' ' },
      null,
    ],
    [SCHOOL, { k: 'c-BAD', n: 'x' }, { k: 'c-long', n: 'n'.repeat(99) }],
  );
  assert.deepEqual(c.items, [PIANO, { id: 'c-ok', n: 'two spaces', e: '✅' }]);
  assert.deepEqual(
    c.lists.map(l => [l.k, l.n.length, l.e]),
    [
      ['c-school', 12, '🎒'],
      ['c-long', 40, '📋'],
    ],
  );
  const many = Array.from({ length: 60 }, (_, i) => ({ id: 'c-' + i, n: 'tick ' + i }));
  assert.equal(customClean(many, []).items.length, CUSTOM_MAX);
});
test('adding, renaming and removing an entry of the settings lists', () => {
  const a = customPut([], 'id', PIANO);
  assert.deepEqual(a, [PIANO]);
  const b = customPut([PIANO, { id: 'c-two', n: 'Two' }], 'id', { ...PIANO, n: 'Piano, 10 minutes' });
  assert.deepEqual(
    b.map(x => x.n),
    ['Piano, 10 minutes', 'Two'],
  ); // renamed in place
  assert.deepEqual(customPut(b, 'id', { id: 'c-piano1', n: '' }), [{ id: 'c-two', n: 'Two' }]);
  assert.deepEqual(customPut(undefined, 'k', SCHOOL), [SCHOOL]);
  assert.match(customId(), /^c-[a-z0-9]{6}$/);
  assert.equal(
    customId(() => 0),
    'c-000000',
  );
});
