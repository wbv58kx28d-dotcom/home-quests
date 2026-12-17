// Plan 19: offline-tolerant saves (the outbox rules) and one Firebase SDK version everywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { offlineError, outboxEntry, outboxKey, outboxPick, sameState } from '../offline-rules.js';

test('outbox: used when nobody saved since, dropped when they did or the save is newer code', () => {
  const box = outboxEntry(7, { xp: 10 }, 123);
  assert.deepEqual(box, { base: 7, state: { xp: 10 }, ts: 123 });
  assert.equal(outboxKey('u1'), 'hq-outbox-u1');
  assert.equal(outboxPick(box, 7), 'use');
  assert.equal(outboxPick(box, 8), 'drop');
  assert.equal(outboxPick(box, 7, true), 'drop');
  assert.equal(outboxPick(null, 7), '');
  assert.equal(outboxPick({ base: 7 }, 7), '');
  assert.equal(outboxPick('junk', 7), '');
});

test('outbox: the same save in any key order', () => {
  assert.ok(sameState({ a: 1, b: { c: [1, { d: 2, e: 3 }] } }, { b: { c: [1, { e: 3, d: 2 }] }, a: 1 }));
  assert.ok(!sameState({ a: 1 }, { a: 2 }));
  assert.ok(!sameState({ a: [1, 2] }, { a: [2, 1] }));
});

test('a lost connection is told apart from a refused save', () => {
  assert.ok(offlineError({ code: 'unavailable' }));
  assert.ok(offlineError({ code: 'firestore/unavailable' }));
  assert.ok(offlineError({ code: 'deadline-exceeded' }));
  assert.ok(offlineError({ code: 'permission-denied' }, false)); // the browser says it is offline
  assert.ok(!offlineError({ code: 'permission-denied' }));
  assert.ok(!offlineError(null));
});

test('every Firebase import in the site names the same SDK version', () => {
  const root = new URL('../', import.meta.url);
  const seen = new Set();
  for (const f of readdirSync(root).filter(f => f.endsWith('.js'))) {
    for (const m of readFileSync(new URL(f, root), 'utf8').matchAll(/gstatic\.com\/firebasejs\/([\d.]+)\//g))
      seen.add(m[1]);
  }
  assert.deepEqual([...seen], ['13.5.1']);
});
