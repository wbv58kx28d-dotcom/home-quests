// Every mini-game starts and draws at every difficulty, many times over, without throwing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from './load.js';

const { window: w, g } = loadSite();
const games = g('MINIGAMES');
const RUNS = 150;

test('there are mini-games', () => assert.ok(games.length >= 3));

for (const game of games) {
  for (const lv of ['easy', 'medium', 'hard']) {
    test(`${game.name} (${lv}) starts ${RUNS} times without throwing`, () => {
      for (let i = 0; i < RUNS; i++) {
        const el = w.document.createElement('div');
        w.document.body.append(el);
        game(el, lv, () => {});
        assert.ok(el.innerHTML.length > 0, 'drew nothing');
        el.remove();   // detached timers stop themselves
      }
    });
  }
}
