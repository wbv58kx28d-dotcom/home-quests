// The scene behind the hero (scene-rules.js): the picture follows the place, the tower page and the hour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TOWN_ART, PLACE_ART, sceneArt, sceneLight } from '../scene-rules.js';
import { dayPhase } from '../sky-rules.js';

const at = p => existsSync(fileURLToPath(new URL('../' + p, import.meta.url)));
const town = { id: 'hearth', k: 'town', r: 'vale' },
  mark = { id: 'newmark', k: 'mark', r: 'vale' },
  camp = { id: 'x', k: 'camp', r: 'crag' };

test('a town shows its own picture, a landmark or camp its region', () => {
  assert.equal(sceneArt({ place: town }).src, 'art/town/hearth.png');
  assert.equal(sceneArt({ place: mark }).src, 'art/battle/vale.png');
  assert.equal(sceneArt({ place: camp }).src, 'art/battle/crag.png');
});
test('a landmark, camp or town with a hero-scene picture shows it, not the region or town page picture', () => {
  assert.equal(sceneArt({ place: { id: 'mill', k: 'mark', r: 'vale' } }).src, 'art/scene/mill.png');
  assert.equal(sceneArt({ place: { id: 'gearlockpa', k: 'camp', r: 'crag' } }).src, 'art/scene/gearlockpa.png');
  assert.equal(sceneArt({ place: { id: 'brine', k: 'town', r: 'coast' } }).src, 'art/scene/brine.png');
  assert.equal(sceneArt({ place: { id: 'mill', k: 'mark', r: 'vale' }, onRoad: true }).src, 'art/battle/vale.png');
});
test('on the road the region shows, not the town she left', () => {
  assert.equal(sceneArt({ place: town, onRoad: true }).src, 'art/battle/vale.png');
});
test('a Map editor town without art shows its region, or the town it borrows', () => {
  assert.equal(sceneArt({ place: { id: 'newt', k: 'town', r: 'wood' } }).src, 'art/battle/wood.png');
  assert.equal(sceneArt({ place: { id: 'newt', k: 'town', r: 'wood', scene: 'moss' } }).src, 'art/town/moss.png');
});
test('no place, or a region that is gone, falls back to the vale', () => {
  assert.equal(sceneArt({ place: null }).src, 'art/battle/vale.png');
  assert.equal(sceneArt({ place: { id: 'q', k: 'mark', r: 'gone' }, regions: { vale: 1 } }).src, 'art/battle/vale.png');
});
test('the tower page shows the hall of her floor, only with the tower on', () => {
  assert.equal(sceneArt({ place: town, view: 'tower', towerOn: true, towerFloor: 0 }).src, 'art/battle/tower_1.png');
  assert.equal(sceneArt({ place: town, view: 'tower', towerOn: true, towerFloor: 45 }).src, 'art/battle/tower_2.png');
  assert.equal(sceneArt({ place: town, view: 'tower', towerOn: true, towerFloor: 80 }).src, 'art/battle/tower_3.png');
  assert.equal(sceneArt({ place: town, view: 'tower', towerOn: false }).src, 'art/town/hearth.png');
  assert.equal(sceneArt({ place: town, view: 'board', towerOn: true }).src, 'art/town/hearth.png');
  assert.ok(sceneArt({ view: 'tower', towerOn: true }).indoor);
});
test('every picture it can pick is on disk', () => {
  for (const t of TOWN_ART) assert.ok(at(`art/town/${t}.png`), t);
  for (const [id, f] of Object.entries(PLACE_ART)) assert.ok(at(`art/${f}`), id);
  for (const r of ['vale', 'wood', 'coast', 'plains', 'crag', 'ash', 'peaks'])
    assert.ok(at(sceneArt({ place: { id: 'm', k: 'mark', r } }).src), r);
  for (const f of [1, 31, 61]) assert.ok(at(sceneArt({ view: 'tower', towerOn: true, towerFloor: f }).src));
});
test('the light: untouched by day, warm at dusk, dark blue with a lantern at night, lighter indoors', () => {
  const day = sceneLight(dayPhase(new Date(2026, 5, 21, 12))),
    dusk = sceneLight({ phase: 'dusk', dark: 0.5, warm: 1 }),
    night = sceneLight(dayPhase(new Date(2026, 11, 20, 23))),
    hall = sceneLight(dayPhase(new Date(2026, 11, 20, 23)), true);
  assert.equal(day.tint, 'rgb(255,255,255)');
  assert.equal(day.glow, 0);
  assert.ok(dusk.rgb[0] > dusk.rgb[2], 'dusk is warm');
  assert.equal(night.phase, 'night');
  assert.ok(night.rgb[2] > night.rgb[0], 'night is blue');
  assert.equal(night.glow, 1);
  assert.ok(hall.rgb[0] > night.rgb[0], 'the tower hall stays lighter');
  assert.equal(sceneLight(dayPhase(new Date(2026, 11, 20, 23), true)).tint, 'rgb(255,255,255)', 'Always daytime');
});
