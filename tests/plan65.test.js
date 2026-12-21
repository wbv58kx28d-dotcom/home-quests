// The 3D reward chest (docs/plans/65-chest-3d.md): every picture a chest can be asked for exists and fits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { REGION_MAT } from '../craft-rules.js';
import { towerBackdrop } from '../tower-rules.js';
import { createChest } from '../chest3d.js';
import { loadSite } from './load.js';

const file = f => new URL(`../${f}`, import.meta.url);
const { g } = loadSite();
// a PNG's width and height are bytes 16 to 23
const size = f => {
  const b = readFileSync(file(f));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test('every region and tower part has a backdrop, and a region material to drop', () => {
  for (const { id } of g('REGIONS')) {
    assert.ok(existsSync(file(`art/battle/${id}.png`)), id);
    assert.ok(g('MATS')[REGION_MAT[id]], `${id} has no material`);
  }
  for (const n of [1, 31, 61, 100]) assert.ok(existsSync(file(`art/battle/${towerBackdrop(n)}.png`)), `floor ${n}`);
});
test('everything a chest can hold has an icon no bigger than 48 x 48', () => {
  const ics = new Set([
    ...Object.keys(g('MATS')).map(k => g('matIc')(k)),
    ...Object.values(g('ITEMS')).map(x => x.ic),
    ...['coin', 'scroll', 'rw_star', 'rw_xp', 'crystal', 'trophy'],
  ]);
  for (const ic of ics) {
    const [w, h] = size(`art/icons/${ic}.png`);
    assert.ok(w <= 48 && h <= 48, `${ic} is ${w} x ${h}`);
  }
});
test('a browser with no WebGL is told so, and the caller falls back to the list', async () => {
  await assert.rejects(createChest({ getContext: () => null }, {}), /webgl/);
});
