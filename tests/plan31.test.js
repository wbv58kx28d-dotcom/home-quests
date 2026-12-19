// Plan 31: seasons, time of day, today's weather, the weather bonus and festivals.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FESTIVALS,
  FEST_KEEP,
  WEATHERS,
  WEATHER_ODDS,
  dayPhase,
  festMark,
  festivalOn,
  madeUpWeather,
  seasonOf,
  skyLine,
  weatherElement,
  weatherFromCode,
  weatherMul,
} from '../sky-rules.js';

const D = (y, m, d, h = 12, mi = 0) => new Date(y, m - 1, d, h, mi);

test('season by month, northern hemisphere', () => {
  assert.equal(seasonOf(D(2026, 12, 19)).season, 'winter');
  assert.equal(seasonOf(D(2027, 1, 10)).season, 'winter');
  assert.equal(seasonOf(D(2027, 4, 2)).season, 'spring');
  assert.equal(seasonOf(D(2027, 7, 4)).season, 'summer');
  assert.equal(seasonOf(D(2027, 10, 31)).season, 'autumn');
});
test('the last week of a season blends into the next', () => {
  assert.equal(seasonOf(D(2027, 2, 10)).blend, 0);
  const late = seasonOf(D(2027, 2, 27));
  assert.equal(late.next, 'spring');
  assert.ok(late.blend > 0 && late.blend < 1);
  assert.ok(seasonOf(D(2027, 2, 28)).blend > late.blend);
  assert.equal(seasonOf(D(2027, 1, 31)).blend, 0, 'January is mid-winter: no blend');
});
test('time of day: night, dawn, day, dusk; summer evenings are lighter', () => {
  assert.equal(dayPhase(D(2026, 12, 19, 2)).phase, 'night');
  assert.equal(dayPhase(D(2026, 12, 19, 12)).phase, 'day');
  assert.equal(dayPhase(D(2026, 12, 19, 20)).phase, 'night');
  assert.equal(dayPhase(D(2027, 6, 21, 20)).phase, 'dusk');
  assert.equal(dayPhase(D(2027, 6, 21, 19)).phase, 'day');
  assert.equal(dayPhase(D(2026, 12, 19, 7, 30)).phase, 'dawn');
  assert.deepEqual(dayPhase(D(2026, 12, 19, 2), true), { phase: 'day', dark: 0, warm: 0 });
  const a = dayPhase(D(2026, 12, 19, 16, 30)),
    b = dayPhase(D(2026, 12, 19, 17, 15));
  assert.ok(a.dark < b.dark, 'dusk darkens as it goes');
});
test('made-up weather: the same answer for the same day, snow only in winter', () => {
  for (const s of Object.keys(WEATHER_ODDS))
    assert.equal(
      Object.values(WEATHER_ODDS[s]).reduce((a, b) => a + b, 0),
      100,
      s,
    );
  assert.equal(madeUpWeather('2026-12-19', 'winter'), madeUpWeather('2026-12-19', 'winter'));
  const seen = new Set();
  for (let i = 1; i <= 200; i++) {
    const day = `2027-07-${String((i % 28) + 1).padStart(2, '0')}-${i}`;
    const w = madeUpWeather(day, 'summer');
    assert.ok(WEATHERS.includes(w));
    assert.notEqual(w, 'snow');
    seen.add(w);
  }
  assert.ok(seen.size >= 4, 'summer has some variety');
  const winter = new Set(Array.from({ length: 200 }, (_, i) => madeUpWeather('w' + i, 'winter')));
  assert.ok(winter.has('snow'));
});
test('real weather codes', () => {
  assert.equal(weatherFromCode(0), 'clear');
  assert.equal(weatherFromCode(3), 'cloudy');
  assert.equal(weatherFromCode(45), 'fog');
  assert.equal(weatherFromCode(61), 'rain');
  assert.equal(weatherFromCode(81), 'rain');
  assert.equal(weatherFromCode(73), 'snow');
  assert.equal(weatherFromCode(86), 'snow');
  assert.equal(weatherFromCode(95), 'storm');
  assert.equal(weatherFromCode(1, 40), 'windy');
  assert.equal(weatherFromCode(61, 40), 'rain', 'rain stays rain in wind');
});
test('weather helps one element by 15%, never hurts', () => {
  assert.equal(weatherElement('rain'), 'water');
  assert.equal(weatherElement('clear', false), 'light');
  assert.equal(weatherElement('clear', true), 'shadow');
  assert.equal(weatherElement('cloudy'), '');
  assert.equal(weatherMul('water', 'rain'), 1.15);
  assert.equal(weatherMul('fire', 'rain'), 1);
  for (const w of WEATHERS)
    for (const el of ['fire', 'water', 'leaf', 'stone', 'storm', 'light', 'shadow', ''])
      assert.ok(weatherMul(el, w, false) >= 1);
});
test('festivals: dates across the new year belong to the year they start', () => {
  assert.equal(festivalOn(D(2026, 12, 19)).key, 'frostfire-2026');
  assert.equal(festivalOn(D(2027, 1, 5)).key, 'frostfire-2026');
  assert.equal(festivalOn(D(2027, 1, 6)), null);
  assert.equal(festivalOn(D(2027, 3, 25)).id, 'blossom');
  assert.equal(festivalOn(D(2027, 10, 31)).id, 'harvest');
  assert.equal(festivalOn(D(2027, 8, 1)), null);
  assert.equal(festivalOn(D(2026, 12, 19), { fest: { frostfire: { off: true } } }), null);
  assert.equal(festivalOn(D(2027, 8, 1), { fest: { midsummer: { from: [7, 25], to: [8, 5] } } }).id, 'midsummer');
  for (const f of FESTIVALS) assert.equal(f.quests.length, 5, f.id);
});
test('three of five keeps the keepsake once', () => {
  const st = {},
    f = festivalOn(D(2026, 12, 20));
  assert.deepEqual(festMark(st, f, 'cocoa'), { fresh: true, keep: false });
  assert.deepEqual(festMark(st, f, 'cocoa'), { fresh: false, keep: false });
  assert.deepEqual(festMark(st, f, 'nope'), { fresh: false, keep: false });
  festMark(st, f, 'walk');
  assert.deepEqual(festMark(st, f, 'flake'), { fresh: true, keep: true });
  assert.equal(FEST_KEEP, 3);
  assert.deepEqual(festMark(st, f, 'card'), { fresh: true, keep: false });
  assert.equal(st.fest['frostfire-2026'].kept, true);
});
test('the map line', () => {
  assert.equal(skyLine('snow', { phase: 'dawn' }, 'the Hearthlands'), 'Snowy morning in the Hearthlands');
});
