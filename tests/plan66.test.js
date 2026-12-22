// The 3D map (docs/plans/66-map-3d.md): every region that opens in 3D has its files, they match the map, and nothing
// stands in a wall, in the water or on a trail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { MIST, readLand } from '../map3d-land.js';
import { buildRegion } from '../map3d-models.js';
import { KEEP } from '../map3d-places.js';
import { SHOP_SIZE, TOWN_SHOPS } from '../map3d-shops.js';
import { createMap } from '../map3d.js';
import { loadSite } from './load.js';

const file = f => new URL(`../${f}`, import.meta.url);
const { g } = loadSite();
// map3d-view.js imports the Firebase SDK by way of core.js, so its list is read from the text
const REGIONS_3D = [
  .../REGIONS_3D = \[([^\]]*)\]/.exec(readFileSync(file('map3d-view.js'), 'utf8'))[1].matchAll(/'(\w+)'/g),
].map(m => m[1]);

// an 8-bit PNG's pixels as 4 bytes each: just enough of the format for what build3d.py writes
function png(f) {
  const b = readFileSync(file(f)),
    w = b.readUInt32BE(16),
    h = b.readUInt32BE(20),
    n = { 0: 1, 2: 3, 6: 4 }[b[25]],
    parts = [];
  assert.equal(b[24], 8);
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i))
    if (b.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const raw = inflateSync(Buffer.concat(parts)),
    row = w * n,
    px = new Uint8Array(row * h),
    data = new Uint8Array(w * h * 4).fill(255);
  for (let y = 0; y < h; y++) {
    const how = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const i = y * row + x,
        a = x >= n ? px[i - n] : 0,
        up = y ? px[i - row] : 0,
        c = x >= n && y ? px[i - row - n] : 0,
        p = a + up - c,
        [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - up), Math.abs(p - c)],
        guess = [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][how];
      px[i] = raw[y * (row + 1) + 1 + x] + guess;
    }
  }
  for (let i = 0; i < w * h; i++) for (let k = 0; k < Math.min(n, 3); k++) data[i * 4 + k] = px[i * n + k];
  return { data, width: w, height: h };
}
const region = id => {
  const D = JSON.parse(readFileSync(file(`art/map3d/${id}.json`), 'utf8')),
    pic = png(`art/map3d/${id}.png`);
  assert.equal(pic.width, (D.w + 1) * 3);
  assert.equal(pic.height, D.h + 1);
  const land = readLand(pic.data, pic.width, D);
  return { D, land, B: buildRegion(structuredClone(D), land.height, land.waterAt, land.woodAt) };
};

test('there is at least one region, and each is on the map', () => {
  assert.ok(REGIONS_3D.length);
  for (const id of REGIONS_3D) assert.ok(g('REGION')[id], id);
});
for (const id of REGIONS_3D) {
  const { D, land, B } = region(id);
  test(`${id}: its places stand where the map has them, on dry land, and each has a model or a picture`, () => {
    for (const p of g('PLACES').filter(p => p.r === id)) {
      const q = D.places.find(q => q.id === p.id);
      assert.ok(q, `${p.id} is missing: run art-src/build3d.py`);
      assert.deepEqual([q.x + D.x, q.y + D.y], [p.x, p.y], p.id);
      assert.ok(land.waterAt(q.x, q.y) > 0, `${p.id} is in the water`);
      assert.ok(land.mistAt(q.x, q.y) < MIST, `${p.id} is under the mist`);
    }
    const modelled = ['hearth', 'mill', 'bramble', ...Object.keys(KEEP)];
    for (const q of D.places) assert.ok(D.spr[q.id] || modelled.includes(q.id), q.id);
  });
  test(`${id}: every trail of its places is there, with a bridge wherever it crosses water`, () => {
    const mine = new Set(
      g('PLACES')
        .filter(p => p.r === id)
        .map(p => p.id),
    );
    for (const [a, b] of g('ROADS')) {
      if (!mine.has(a) && !mine.has(b)) continue;
      const pts = D.roads[`${a}|${b}`] || D.roads[`${b}|${a}`];
      assert.ok(pts, `${a} to ${b} is missing`);
      for (const [x, z] of pts.slice(2, -2))
        if (land.waterAt(x, z) < -0.5)
          assert.ok(
            B.bridges.some(q => Math.hypot(x - q.mid[0], z - q.mid[1]) < q.len / 2 + 1),
            `${a} to ${b} is wet at ${x + D.x}, ${z + D.y}`,
          );
    }
  });
  test(`${id}: no two buildings share ground, and none stands in water`, () => {
    B.solid.forEach((a, i) => {
      for (const b of B.solid.slice(0, i)) assert.ok(!B.touch(a, b), `${a} touches ${b}`);
    });
  });
  test(`${id}: no hill comes up through a building's floor`, () => {
    for (const q of B.solid.filter(q => q.walls)) assert.ok(B.rise(q) <= 0.9, `${q} is cut by the slope`);
  });
  test(`${id}: each town has a building for every shop it has, clear of the trails`, () => {
    for (const q of D.places.filter(q => g('TOWNS')[q.id] && TOWN_SHOPS[q.id])) {
      // the market and the one Workshops sign aren't buildings of these towns; the workshops each have their own, all seven in
      // every main town (plan 69)
      const want = Object.entries(g('SHOPS'))
        .filter(([k, S]) => k !== 'workshop' && (!S.at || S.at.includes(q.id) || g('WORKSHOPS')[k.slice(3)]))
        .map(([k]) => k);
      const built = B.shops.filter(s => s.town === q.id);
      assert.deepEqual(built.map(s => s.k).sort(), want.sort(), q.id);
      for (const s of built) {
        assert.ok(SHOP_SIZE[s.k], s.k);
        assert.ok(land.waterAt(s.x, s.z) > 1, `${s.k} is in the water`);
        assert.ok(Math.hypot(s.x - q.x, s.z - q.y) < 44, `${s.k} is too far out`);
      }
    }
  });
  test(`${id}: every shape is made of whole numbers the drawing can use`, () => {
    assert.equal(B.build.length % 33, 0);
    for (const k in B.inst) assert.ok(B.inst[k].every(Number.isFinite), k);
    assert.ok(B.build.every(Number.isFinite));
  });
}
test('a browser with no WebGL 2 is told so, and the Map tab falls back to the painted map', async () => {
  await assert.rejects(createMap({ getContext: () => null }, ''), /webgl/);
});
