// Plan 73: fight scenes with depth.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENES, groundAt } from '../scene-depth-rules.js';
import { towerBackdrop } from '../tower-rules.js';
import { loadSite } from './load.js';

const { g } = loadSite();
// a PNG's width and height are bytes 16 to 23
const size = f => {
  const b = readFileSync(new URL('../' + f, import.meta.url));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test('every fight backdrop has its layers', () => {
  const need = [...g('REGIONS').map(r => r.id), ...[1, 31, 61].map(towerBackdrop)];
  for (const id of need) assert.ok(SCENES[id], id);
});
test('the layered picture matches the flat one and the list of layers', () => {
  for (const [id, S] of Object.entries(SCENES)) {
    assert.deepEqual(size(`art/battle/${id}.png`), [S.w, S.h], `${id}: repainted? run art-src/scene-depth/cut.py`);
    assert.deepEqual(size(`art/battle/depth/${id}.png`), [S.w, S.h * S.layers.length], id);
    assert.ok(S.layers.length <= 8, `${id}: the shader holds eight layers`);
  }
});
test('the ground slides more the nearer it is, and with the fighters at their feet', () => {
  for (const [id, S] of Object.entries(SCENES)) {
    assert.equal(groundAt(S, 0), S.top, id);
    assert.ok(Math.abs(groundAt(S, S.h * 0.88) - 1) < 1e-9, id);
    for (let y = 1; y < S.h; y++) assert.ok(groundAt(S, y) >= groundAt(S, y - 1), id);
  }
});
