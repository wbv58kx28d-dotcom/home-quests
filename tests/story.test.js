import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FINALE,
  STORIES,
  isRealQuest,
  storyEvent,
  storyOpen,
  storyPick,
  storyPos,
  storyState,
  storySteps,
  storyXp,
} from '../story-rules.js';
import { mergeState } from '../rules.js';
import { loadSite } from './load.js';

const { g } = loadSite();
const REGIONS = g('REGIONS'),
  PLACES = g('PLACES');
const steps = (id, on = { places: true }, places = PLACES) => storySteps(id, REGIONS, places, on);
// the event that moves a step on by one
const evFor = (st, step, prof = '') =>
  step.k === 'real'
    ? { k: 'real', prof }
    : step.k === 'fight'
      ? { k: 'fight', region: st.id }
      : { k: step.k === 'act' ? 'act' : 'arrive', place: step.at };
function play(s, st) {
  let r,
    n = 0;
  while (!s.done.includes(st.id) && n++ < 99) r = storyEvent(s, st, evFor(st, storyPos(s, st).step));
  return r;
}

test('every region on the live map has a story that resolves and ends at a real place', () => {
  for (const R of REGIONS) {
    assert.ok(STORIES[R.id], `${R.id} has no story`);
    for (const on of [{ places: true }, { places: false }]) {
      const st = steps(R.id, on);
      assert.ok(st.steps.length >= 3, R.id);
      assert.ok(!/[{}]/.test(st.intro + st.end + st.steps.map(x => x.t).join('')), `${R.id}: a name was not filled in`);
      const last = st.steps.at(-1);
      assert.ok(last.last && PLACES.some(p => p.id === last.at && p.r === R.id), `${R.id} ends at a place in it`);
      assert.equal(last.k, on.places ? 'act' : 'go');
      for (const x of st.steps)
        if (x.at)
          assert.ok(
            PLACES.some(p => p.id === x.at),
            `${R.id}: ${x.at}`,
          );
      assert.ok(st.steps.some(x => x.k === 'real') && st.steps.some(x => x.k === 'fight'), `${R.id} mixes both halves`);
    }
  }
  assert.equal(Object.keys(STORIES).length, REGIONS.length);
});

test('a region with no town, no camp or one place still gets a story that can be finished', () => {
  const only = k => PLACES.filter(p => p.r !== 'vale' || p.k === k);
  for (const places of [only('mark'), only('town'), only('camp'), PLACES.filter(p => p.r !== 'vale')]) {
    const st = steps('vale', { places: true }, places),
      s = storyState(null);
    assert.ok(st.steps.every(x => !x.at || places.some(p => p.id === x.at)));
    play(s, st);
    assert.deepEqual(s.done, ['vale']);
  }
});

test('a story walks to its end in order, and only the right event moves it', () => {
  const st = steps('vale'),
    s = storyState(null);
  const [go, real, fight] = st.steps;
  assert.equal(go.k, 'go');
  assert.equal(storyEvent(s, st, { k: 'real', prof: 'cook' }), null, 'a quest during a go step');
  assert.equal(storyEvent(s, st, { k: 'arrive', place: 'cross' }), null, 'the wrong place');
  assert.equal(storyEvent(s, st, { k: 'arrive', place: go.at }).stepDone, true);
  assert.equal(storyEvent(s, st, { k: 'fight', region: 'vale' }), null, 'a fight during a real-life step');
  for (let i = 0; i < real.n - 1; i++) assert.equal(storyEvent(s, st, { k: 'real', prof: 'cook' }).stepDone, false);
  assert.deepEqual(s.at.vale, [1, real.n - 1]);
  const r = storyEvent(s, st, { k: 'real', prof: 'cook' });
  assert.equal(r.stepDone, true);
  assert.equal(r.next, fight);
  assert.equal(storyEvent(s, st, { k: 'fight', region: 'wood' }), null, 'a fight in another region');
  const end = play(s, st);
  assert.equal(end.done, true);
  assert.equal(end.next, null);
  assert.deepEqual(s.done, ['vale']);
  assert.equal(s.at.vale, undefined);
  assert.equal(storyEvent(s, st, { k: 'real' }), null, 'a finished story stays finished');
});

test("a quest in the region's own skill counts double, and the count never passes the need", () => {
  const st = steps('vale'),
    s = storyState({ at: { vale: [1, 0] } });
  const need = st.steps[1].n;
  storyEvent(s, st, { k: 'real', prof: st.bonus });
  assert.deepEqual(s.at.vale, [1, 2]);
  const r = storyEvent(s, st, { k: 'real', prof: st.bonus });
  assert.equal(r.stepDone, need <= 4);
  assert.ok(s.at.vale[1] <= need);
});

test('a game reward is never a real-life quest', () => {
  assert.equal(isRealQuest({ prof: 'cook', xp: 20 }), true);
  assert.equal(isRealQuest({ stars: 1 }), true);
  assert.equal(isRealQuest({ prof: 'cook', quiet: true }), false, 'a landmark win pays quietly');
  assert.equal(isRealQuest({ prof: 'cook', quiet: true, real: true }), true, "the kitchen helper's reward");
  assert.equal(isRealQuest({ xp: 30, quiet: true, nohit: true }), false, 'a battle');
  assert.equal(isRealQuest({ xp: 30 }), false);
});

test('a story opens with its region, and the finale only after all the others', () => {
  const s = storyState(null);
  assert.equal(storyOpen(s, 'vale', REGIONS, 1), 'open');
  assert.equal(storyOpen(s, 'wood', REGIONS, 1), 'locked');
  assert.equal(storyOpen(s, 'wood', REGIONS, REGIONS.find(r => r.id === 'wood').lv), 'open');
  assert.equal(storyOpen(s, FINALE, REGIONS, 30), 'locked');
  s.done = REGIONS.filter(r => r.id !== FINALE).map(r => r.id);
  assert.equal(storyOpen(s, FINALE, REGIONS, 30), 'open');
  assert.equal(storyOpen(s, FINALE, REGIONS, 1), 'locked');
  assert.equal(storyOpen(s, 'vale', REGIONS, 30), 'done');
});

test('she follows one story: her pick while it is open, else the first open one', () => {
  const s = storyState(null);
  assert.equal(storyPick(s, REGIONS, 1), 'vale');
  s.cur = 'coast';
  assert.equal(storyPick(s, REGIONS, 1), 'vale', 'a pick that is still locked');
  assert.equal(storyPick(s, REGIONS, 30), 'coast');
  const wood = steps('wood');
  storyEvent(s, steps('coast'), evFor(steps('coast'), steps('coast').steps[0]));
  assert.equal(s.at.wood, undefined, 'the other stories did not move');
  assert.ok(wood);
  s.done = REGIONS.map(r => r.id);
  assert.equal(storyPick(s, REGIONS, 30), '');
});

test('a save with no story, or with one from another build, loads clean', () => {
  assert.deepEqual(storyState(undefined), { cur: '', at: {}, done: [] });
  assert.deepEqual(
    storyState({ cur: 'atlantis', at: { atlantis: [2, 1], vale: [1, 2], wood: 'x' }, done: ['vale', 'vale', 'mars'] }),
    {
      cur: '',
      at: { vale: [1, 2] },
      done: ['vale'],
    },
  );
  // a step index past the end of a shorter story is read as its last step
  const st = steps('vale');
  assert.equal(storyPos(storyState({ at: { vale: [99, 5] } }), st).i, st.steps.length - 1);
  // the record lives inside map, which older code carries along untouched
  const story = { cur: 'vale', at: { vale: [1, 2] }, done: [] };
  const W = { PLACE: { hearth: {} }, roadLen: () => 3 };
  assert.deepEqual(mergeState({ map: { at: 'hearth', visited: ['hearth'], story } }, W).map.story, story);
});

test('story XP is cut by the battle XP share on the year curve', () => {
  assert.equal(storyXp({}, false), 120);
  assert.equal(storyXp({}, true), 60);
  assert.equal(storyXp({ storyXp: 200, battleXpPct: 25 }, true), 50);
  assert.equal(storyXp({ storyXp: 0 }, false), 0);
});
