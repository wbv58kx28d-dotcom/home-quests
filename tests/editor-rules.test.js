import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEF_ART, parseImport, worldText } from '../editor-rules.js';

const REGIONS = [
  { id: 'vale', n: 'Emberhollow Vale' },
  { id: 'crag', n: 'Ironcrag Highlands' },
];
const world = () => ({
  places: [
    { id: 'hearth', n: 'Hearthstead', r: 'vale', k: 'town', x: 170, y: 500 },
    { id: 'mill', n: 'The Old Mill', r: 'vale', k: 'mark', x: 282, y: 530 },
  ],
  roads: [['hearth', 'mill', 4]],
});
const readBack = t =>
  JSON.parse(
    t
      .slice(t.indexOf('\nconst WORLD=') + 13)
      .trim()
      .replace(/;$/, ''),
  );

test('worldText: what Publish sends reads back whole, painted terrain included', () => {
  const w = {
    ...world(),
    props: [],
    spots: [],
    marks: [],
    paint: { cell: 4, w: 251, h: 161, ter: '5G40406.', hi: '40411.' },
  };
  const back = readBack(worldText(w));
  assert.deepEqual(back.paint, w.paint);
  assert.deepEqual(back.places, w.places);
  assert.deepEqual(back.roads, w.roads);
  assert.equal('paint' in readBack(worldText(world())), false);
});

test('parseImport: places with and without a level or a spot, and trails by name', () => {
  const r = parseImport(
    `# new places
Gearlock Pass, camp, crag, 12, 655, 265 | A windy saddle, cold all year.
Deepvein Mine, landmark, Ironcrag, 690, 160
Quiet Pond, mark, vale
Hearthstead > Gearlock Pass, 12
old mill > Quiet Pond`,
    world(),
    REGIONS,
  );
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.places[0], {
    id: 'gearlockpa',
    n: 'Gearlock Pass',
    r: 'crag',
    k: 'camp',
    x: 655,
    y: 265,
    d: 'A windy saddle, cold all year.',
    art: 'gearlock_1',
    lv: 12,
  });
  assert.equal(r.places[1].lv, undefined);
  assert.deepEqual([r.places[1].x, r.places[1].y, r.places[1].k], [690, 160, 'mark']);
  assert.deepEqual(r.auto, ['Quiet Pond']);
  assert.deepEqual(r.roads, [
    ['hearth', 'gearlockpa', 12],
    ['mill', 'quietpond', 0],
  ]);
});

test('parseImport: lines it cannot read are reported and skipped, the rest still go in', () => {
  const r = parseImport(
    `Hearthstead, town, vale, 100, 100
Nowhere, castle, vale
Lost, camp, moon
Fine Camp, camp, vale, 300, 300
Hearthstead > The Old Mill, 4
Hearthstead > Atlantis`,
    world(),
    REGIONS,
  );
  assert.equal(r.places.length, 1);
  assert.equal(r.roads.length, 0);
  assert.equal(r.errors.length, 5);
});

test('parseImport: a pasted place with a sprite of its own gets it by name', () => {
  const r = parseImport(
    [
      'Gearlock Pass, camp, crag, 12, 655, 268',
      'The Sleeping Caldera, landmark, crag',
      'Nowhere Much, camp, vale',
    ].join('\n'),
    world(),
    REGIONS,
  );
  assert.deepEqual(r.errors, []);
  assert.deepEqual(
    r.places.map(p => p.art),
    ['gearlock_1', 'volcano_1', DEF_ART.camp],
  );
});

test('applyList: the place list and its by-hand steps, safe to run twice', async () => {
  const { applyList } = await import('../editor-rules.js');
  const md = [
    '# Places',
    '```',
    'Gearlock Pass, camp, crag, 12, 655, 268 | Windy.',
    'Hearthstead > Gearlock Pass, 8',
    '```',
    '```after',
    'remove Hearthstead > The Old Mill',
    'level Gearlock Pass, 14',
    '```',
  ].join('\n');
  const one = applyList(md, world(), REGIONS);
  assert.deepEqual(one.errors, []);
  assert.equal(one.world.places.length, 3);
  assert.deepEqual(one.world.roads, [['hearth', 'gearlockpa', 8]]);
  assert.equal(one.world.places[2].lv, 14);
  const two = applyList(md, one.world, REGIONS);
  assert.deepEqual(two.errors, []);
  assert.deepEqual(two.changes, []);
  assert.deepEqual(two.world, one.world);
  const bad = applyList(md.replace('remove', 'delete'), world(), REGIONS);
  assert.equal(bad.errors.length, 1);
});

test('applyList: the real docs/MAP-PLACES.md reads clean against world.js', async () => {
  const { applyList } = await import('../editor-rules.js');
  const { readFileSync } = await import('node:fs');
  const t = readFileSync(new URL('../world.js', import.meta.url), 'utf8');
  const w = readBack(t);
  const m = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  const at = m.indexOf('const REGIONS=[');
  const regions = (0, eval)('(' + m.slice(at + 14, m.indexOf('\n];', at) + 2) + ')');
  const r = applyList(readFileSync(new URL('../docs/MAP-PLACES.md', import.meta.url), 'utf8'), w, regions);
  assert.deepEqual(r.errors, []);
  assert.ok(r.world.places.length >= 28);
});
