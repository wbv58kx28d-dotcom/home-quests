// Map pacing (docs/plans/10-map-pacing.md): on the year curve the map lasts the year. A regular week is
// about 1,350 XP as measured (docs/plans/41-slower-leveling.md), played on Easy at 150% (43-difficulty.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTENT_AT, LEVEL_XP, LEVEL_CAP } from '../rules.js';
import { parseImport } from '../editor-rules.js';
import { placeLv } from '../travel-rules.js';
import { loadSite } from './load.js';

const WEEK_XP = 1350 * 1.5;
// the regular-play week in which a content level opens
const weekOf = c => LEVEL_XP[CONTENT_AT[c - 1] - 1] / WEEK_XP;
const { g } = loadSite();

test('CONTENT_AT: one hero level per content level, climbing from 1 to the cap', () => {
  assert.equal(CONTENT_AT.length, 30);
  assert.equal(CONTENT_AT[0], 1);
  assert.equal(CONTENT_AT.at(-1), LEVEL_CAP);
  for (let c = 1; c < CONTENT_AT.length; c++)
    assert.ok(CONTENT_AT[c] > CONTENT_AT[c - 1], `content level ${c + 1} opens after ${c}`);
});

test('no content level is more than four and a half weeks after the one before', () => {
  for (let c = 2; c <= 30; c++)
    assert.ok(weekOf(c) - weekOf(c - 1) <= 4.5, `content level ${c} comes ${weekOf(c) - weekOf(c - 1)} weeks later`);
});

test('the regions open across the year: starters in the first four months, then about a season each', () => {
  const open = Object.fromEntries(g('REGIONS').map(r => [r.id, weekOf(r.lv)]));
  // [region, opens no earlier than week, no later than week]
  const want = [
    ['vale', 0, 0],
    ['wood', 1.5, 3],
    ['coast', 4, 6],
    ['plains', 7, 10],
    ['crag', 13, 18],
    ['ash', 24, 29],
    ['peaks', 39, 44],
  ];
  assert.equal(want.length, g('REGIONS').length, 'a new region needs a week here');
  for (const [id, lo, hi] of want)
    assert.ok(open[id] >= lo && open[id] <= hi, `${id} opens in week ${open[id].toFixed(1)}, wanted ${lo} to ${hi}`);
});

test('with the places list pasted, something new opens at least every five weeks, up to the last quarter', () => {
  const md = readFileSync(new URL('../docs/MAP-PLACES.md', import.meta.url), 'utf8');
  const world = { places: g('PLACES'), roads: g('ROADS') };
  const add = parseImport(md.split('```')[1], world, g('REGIONS'));
  const have = new Set(world.places.map(p => p.n));
  // once the list is in the map, the parser says "already a place" for each: that is fine, they are counted once
  const places = [...world.places, ...add.places.filter(p => !have.has(p.n))];
  assert.ok(places.length >= 28, `${places.length} places`);
  const R = g('REGION');
  const weeks = [...new Set(places.map(p => weekOf(placeLv(p, R[p.r].lv))))].sort((a, b) => a - b);
  for (let i = 1; i < weeks.length; i++)
    assert.ok(
      weeks[i] - weeks[i - 1] <= 5,
      `nothing new between weeks ${weeks[i - 1].toFixed(1)} and ${weeks[i].toFixed(1)}`,
    );
  assert.ok(weeks.at(-1) >= 39, `the last place opens in week ${weeks.at(-1).toFixed(1)}`);
});
