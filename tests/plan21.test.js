// Plan 21: every feature switch in the code has a line in docs/PLAYTEST.md, and no line names a switch that is gone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const names = new Set();
for (const f of readdirSync(root).filter(f => f.endsWith('.js')))
  for (const m of readFileSync(new URL(f, root), 'utf8').matchAll(/\bfeature\(\s*'([a-z0-9]+)'/g)) names.add(m[1]);
const doc = readFileSync(new URL('docs/PLAYTEST.md', root), 'utf8');
const listed = new Set([...doc.matchAll(/^\| `([a-z0-9]+)` \|/gm)].map(m => m[1]));

test('every switch is on the playtest checklist', () => {
  assert.ok(names.size >= 30, 'found the switches');
  assert.deepEqual([...names].filter(n => !listed.has(n)).sort(), []);
});
test('the checklist lists no switch the code no longer has', () => {
  assert.deepEqual([...listed].filter(n => !names.has(n)).sort(), []);
});
