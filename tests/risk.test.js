// Which changes the robot players run on (tests/play/risk.mjs, plan 61).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FILES, risks } from './play/risk.mjs';

const diff = (file, ...lines) =>
  [`diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`, ...lines].join('\n');

test('payouts, the save and the day turning over are high risk', () => {
  for (const [file, line] of [
    ['asks-rules.js', '+const ASKS_MAX = 200;'],
    ['board.js', '-    award({ xp: q.xp, stars: 1 });'],
    ['home.js', '+  state.gold -= price;'],
    ['home.js', '+  state.gold = Math.max(0, state.gold - price);'],
    ['home.js', '+  stateDefaults({ home: {} });'],
    ['core.js', '+  if (state.daily.day !== gameDay()) state.daily = { day: gameDay(), done: [] };'],
    ['tests/play/robot.mjs', '+// a new screen'],
  ])
    assert.equal(risks(diff(file, line)).length, 1, `${file}: ${line}`);
});
test('looks, words, comments, docs and other tests are not', () => {
  for (const [file, line] of [
    ['style.css', '+.stars { color: gold; }'],
    ['home.js', "+  const t = 'You have a new chair';"],
    ['home.js', '+  if (state.gold === 0) return;'],
    ['home.js', '+  // award() pays this later'],
    ['rules.js', '-// the old words'],
    ['docs/plans/61-robot-players.md', '+award( state.gold += 1'],
    ['tests/rules.test.js', '+award({ xp: 1 })'],
  ])
    assert.deepEqual(risks(diff(file, line)), [], `${file}: ${line}`);
});
test('every file on the list exists', () => {
  for (const f of Object.keys(FILES)) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
});
test('the Checks workflow asks risk.mjs', () => {
  assert.match(
    readFileSync(new URL('../.github/workflows/checks.yml', import.meta.url), 'utf8'),
    /tests\/play\/risk\.mjs/,
  );
});
