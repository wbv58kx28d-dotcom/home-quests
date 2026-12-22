// Plan 71: the purse bar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { purseHtml, purseItems } from '../purse-rules.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('gold, AP out of the pool, and Stars, in that order', () => {
  const p = purseItems({ gold: 1234, stars: 1, map: { ap: 7.25 } }, 20.5);
  assert.deepEqual(
    p.map(i => i.say),
    ['1,234 gold', '7.3 of 20.5 Action Points', '1 Star'],
  );
  assert.match(purseHtml(p), /<b>7\.3<\/b><small>\/ 20\.5 AP<\/small>/);
});
test('a save without the numbers shows zeros', () => {
  assert.deepEqual(
    purseItems({}, 20).map(i => i.n),
    ['0', '0', '0'],
  );
});
test('its pictures are in the repo', () => {
  for (const i of purseItems({}, 20))
    assert.ok(existsSync(new URL(`../art/icons/${i.pic}.png`, import.meta.url)), i.pic);
});
test('every layer that fills the screen makes room for the bar', () => {
  const css = read('purse.css');
  for (const id of ['town', 'battle', 'placeOverlay', 'petOverlay', 'storyOv', 'c31', 'ov', 'cookOv'])
    assert.match(css, new RegExp(`#${id}\\b`), id);
});
