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
        el.remove(); // detached timers stop themselves
      }
    });
  }
}

// Calm focus on a clock the test turns, 20 frames a second. play(seconds, big word) says if the finger is down.
function calm(lv, play, secs = 60) {
  const was = [w.performance.now, w.requestAnimationFrame];
  let ms = 1000,
    next = null;
  w.performance.now = () => ms;
  w.requestAnimationFrame = f => ((next = f), 1);
  const el = w.document.createElement('div');
  w.document.body.append(el);
  g('mgCalm')(el, lv, () => {});
  const orb = el.querySelector('.orb'),
    pad = el.querySelector('.mgcalm'),
    text = s => el.querySelector(s).textContent,
    says = new Set();
  let down = false;
  for (let i = 0; i < secs * 20 && !orb.disabled; i++) {
    const want = play(i / 20, text('.cue'));
    if (want !== down) pad.dispatchEvent(new w.Event(want ? 'pointerdown' : 'pointerup', { cancelable: true }));
    down = want;
    ms += 50;
    const f = next;
    next = null;
    if (f) f(ms);
    says.add(text('.calmsay'));
  }
  const out = { over: orb.disabled, cue: text('.cue'), says: [...says] };
  el.remove();
  [w.performance.now, w.requestAnimationFrame] = was;
  return out;
}

for (const lv of ['easy', 'medium', 'hard']) {
  test(`Calm focus (${lv}) waits for the first press`, () => {
    const r = calm(lv, () => false);
    assert.equal(r.over, false);
    assert.equal(r.cue, 'Press and hold');
  });
  test(`Calm focus (${lv}) is won by doing what the big word says`, () => {
    const r = calm(lv, (t, cue) => cue !== 'Let go');
    assert.equal(r.cue, 'Calm');
    assert.ok(!r.says.some(s => /Press the circle|Lift your finger/.test(s)));
  });
  test(`Calm focus (${lv}) says what to do when the finger is wrong`, () => {
    const tapped = calm(lv, t => t < 0.2),
      stuck = calm(lv, () => true);
    assert.equal(tapped.cue, 'Out of time');
    assert.ok(tapped.says.includes('Press the circle and keep holding'));
    assert.equal(stuck.cue, 'Out of time');
    assert.ok(stuck.says.includes('Lift your finger off the screen'));
  });
}
