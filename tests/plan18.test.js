// Plan 18: parent tools (level gifts in canBuy, "Make one like it", "Good next quest", the tour cards).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canBuy, giftLevel, giftsUnlocked, nextPick, templateFrom } from '../rules.js';
import { TOUR_TABS, tourKey, tourSteps } from '../tour-rules.js';
import { existsSync } from 'node:fs';

const since = { day: 0, week: 0 };
const gift = { id: 'g1', name: 'Zoo trip', cost: 0, lvl: 5 };

test('level gifts: locked below the level, once per hero, unchanged with the switch off', () => {
  assert.deepEqual(canBuy(gift, { stars: 0, asks: [], cid: 'a', since }), { ok: true }); // no level passed: as before
  const low = canBuy(gift, { stars: 0, asks: [], cid: 'a', since, level: 4 });
  assert.equal(low.ok, false);
  assert.equal(low.why, 'Unlocks at level 5');
  assert.equal(canBuy(gift, { stars: 0, asks: [], cid: 'a', since, level: 5 }).ok, true);
  const asked = [{ cid: 'a', ref: 'g1', status: 'asked', at: 1 }];
  assert.equal(canBuy(gift, { stars: 0, asks: asked, cid: 'a', since, level: 9 }).why, 'Asked for it');
  const given = [{ cid: 'a', ref: 'g1', status: 'given', at: 1 }];
  assert.equal(canBuy(gift, { stars: 0, asks: given, cid: 'a', since, level: 9 }).why, 'Already got it');
  assert.equal(canBuy(gift, { stars: 0, asks: asked, cid: 'b', since, level: 9 }).ok, true);
  const back = [{ cid: 'a', ref: 'g1', status: 'declined', at: 1 }];
  assert.equal(canBuy(gift, { stars: 0, asks: back, cid: 'a', since, level: 9 }).ok, true);
  // an ordinary reward ignores the level
  assert.equal(canBuy({ id: 'x', cost: 3 }, { stars: 5, asks: asked, cid: 'a', since, level: 1 }).ok, true);
  // a gift can still have a price
  assert.equal(canBuy({ ...gift, cost: 10 }, { stars: 2, asks: [], cid: 'a', since, level: 6 }).ok, false);
});

test('level gifts: levels read safely, and a level-up names what unlocked', () => {
  assert.equal(giftLevel({}), 0);
  assert.equal(giftLevel({ lvl: '7' }), 7);
  assert.equal(giftLevel({ lvl: -3 }), 0);
  const items = [
    gift,
    { id: 'g2', name: 'Bike', lvl: 10 },
    { id: 'g3', name: 'Off', lvl: 6, active: false },
    { id: 'n' },
  ];
  assert.deepEqual(
    giftsUnlocked(items, 4, 6).map(i => i.id),
    ['g1'],
  );
  assert.deepEqual(giftsUnlocked(items, 5, 6), []);
  assert.deepEqual(
    giftsUnlocked(items, 4, 12).map(i => i.id),
    ['g1', 'g2'],
  );
});

test('make one like it: steps go up together to the hero skill, capped, Stars not copied', () => {
  const q = {
    id: 'q1',
    n: 'Learn a song',
    prof: 'bard',
    type: 'chain',
    scope: 'me',
    party: 0,
    steps: [
      { n: 'Pick it', min: 10, diff: 5 },
      { n: 'Old', min: 10, diff: 2, x: true },
      { n: 'Play it', min: 30, diff: 15, boss: true },
    ],
  };
  const t = templateFrom(q, 22);
  assert.equal(t.n, 'Learn a song (next)');
  assert.deepEqual(
    t.steps.map(s => [s.n, s.diff, s.boss]),
    [
      ['Pick it', 22, false],
      ['Play it', 32, true],
    ],
  );
  assert.equal('stars' in t, false);
  // already harder than her skill: copied as it is
  assert.deepEqual(
    templateFrom(q, 3).steps.map(s => s.diff),
    [5, 15],
  );
  assert.deepEqual(
    templateFrom(q, 95).steps.map(s => s.diff),
    [95, 100],
  );
});

test('good next quest: best colour, then the lowest skill, the region nudge, then the shorter step', () => {
  const skills = { bard: 20, cook: 5, lore: 5 };
  // orange beats yellow
  assert.equal(
    nextPick(
      [
        { key: 'a', prof: 'bard', diff: 25, min: 30 },
        { key: 'b', prof: 'cook', diff: 0, min: 10 },
      ],
      skills,
    ).key,
    'a',
  );
  // same colour: the lowest skill wins
  assert.equal(
    nextPick(
      [
        { key: 'a', prof: 'bard', diff: 25, min: 10 },
        { key: 'b', prof: 'cook', diff: 6, min: 30 },
      ],
      skills,
    ).key,
    'b',
  );
  // two in the lowest skill: the region's skill, then the shorter one
  const two = [
    { key: 'a', prof: 'cook', diff: 6, min: 10 },
    { key: 'b', prof: 'lore', diff: 6, min: 30 },
  ];
  assert.equal(nextPick(two, skills, 'lore').key, 'b');
  assert.equal(nextPick(two, skills, '').key, 'a');
  assert.equal(nextPick([], skills), null);
});

test('tour: welcome, one step per tab in menu order, Stars after Quests, ends on the first quest', () => {
  const kid = tourSteps(true, ['board', 'map', 'pets', 'treasure', 'character']);
  assert.deepEqual(
    kid.map(s => s[4]),
    ['', 'board', 'stars', 'map', 'pets', 'treasure', 'character', 'first'],
  );
  const grown = tourSteps(false, ['board', 'map', 'family', 'character', 'more']);
  assert.deepEqual(
    grown.map(s => s[4]),
    ['', 'board', 'stars', 'map', 'family', 'character', 'more', 'first'],
  );
  // a tab the tour has no words for is left out; kids have no More
  assert.deepEqual(
    tourSteps(true, ['board', 'nope', 'more']).map(s => s[4]),
    ['', 'board', 'stars', 'first'],
  );
  assert.notEqual(kid[0][2], grown[0][2]);
  for (const t of TOUR_TABS) assert.equal(tourSteps(false, [t]).length, t === 'board' ? 4 : 3, t);
  for (const [pic, t, line, more] of [...tourSteps(true, TOUR_TABS), ...tourSteps(false, TOUR_TABS)]) {
    assert.ok(existsSync(new URL('../art/' + pic, import.meta.url)), pic);
    assert.ok(t && line && more);
  }
  assert.equal(tourKey('abc'), 'hq-tour-abc');
});
