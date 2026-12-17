// Plan 22: the shared household board's rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { houseFull, houseLine, houseRecord, houseSteps, houseToday, limitOk, stepBy } from '../house-rules.js';

const mum = { cid: 'm', name: 'Mum', ts: 100 },
  dad = { cid: 'd', name: 'Dad', ts: 200 };

test('a finish is recorded for the day, and the day restarts the count', () => {
  const a = houseRecord(null, mum, 'D1');
  assert.deepEqual(a, { day: 'D1', today: [mum], last: mum });
  const b = houseRecord(a, dad, 'D1');
  assert.equal(houseToday(b, 'D1').length, 2);
  const c = houseRecord({ ...b, limit: 2 }, mum, 'D2');
  assert.deepEqual(c.today, [mum]);
  assert.equal('limit' in c, false, 'only day, today, last and steps are written');
  let x = null;
  for (let i = 0; i < 30; i++) x = houseRecord(x, { ...mum, ts: i }, 'D1');
  assert.equal(x.today.length, 20);
});

test('the line under a chore', () => {
  assert.equal(houseLine(null, 'D1'), '');
  const one = houseRecord(null, mum, 'D1');
  assert.equal(houseLine(one, 'D1'), 'Last done today by Mum');
  assert.equal(houseLine(houseRecord(one, dad, 'D1'), 'D1'), 'Last done today by Dad (2 times today)');
  assert.equal(
    houseLine(one, 'D2', () => 'Tue'),
    'Last done Tue by Mum',
  );
});

test('a daily limit, off by default', () => {
  const two = houseRecord(houseRecord(null, mum, 'D1'), dad, 'D1');
  assert.equal(houseFull(two, 'D1'), null);
  assert.deepEqual(houseFull({ ...two, limit: 2 }, 'D1'), { n: 2, limit: 2 });
  assert.equal(houseFull({ ...two, limit: 3 }, 'D1'), null);
  assert.equal(houseFull({ ...two, limit: 2 }, 'D2'), null, 'a new day');
  assert.equal(limitOk('x'), 0);
  assert.equal(limitOk(99), 20);
});

test('house chain steps are shared, with who did each', () => {
  const a = houseRecord(null, mum, 'D1', 0);
  const b = houseRecord(a, dad, 'D2', 2);
  assert.deepEqual(houseSteps(b).sort(), [0, 2]);
  assert.equal(stepBy(b, 2).name, 'Dad');
  assert.equal(stepBy(b, 1), null);
  assert.deepEqual(houseSteps({ steps: { x: mum } }), []);
});
