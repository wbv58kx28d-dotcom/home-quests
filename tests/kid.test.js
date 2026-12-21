import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kidTiles, hashPin, pinMatches, pinValid, unlockUntil, unlockedNow } from '../kid-rules.js';

test('PIN: 4 to 6 digits only', () => {
  for (const p of ['1234', '123456', '0000']) assert.equal(pinValid(p), true);
  for (const p of ['123', '1234567', '12a4', '', null, undefined, ' 1234']) assert.equal(pinValid(p), false);
});

test('PIN: the hash matches the right PIN only; no PIN set lets anyone in', async () => {
  const h = await hashPin('2580');
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.notEqual(h, '2580');
  assert.equal(await pinMatches('2580', h), true);
  assert.equal(await pinMatches('2581', h), false);
  assert.equal(await pinMatches('', h), false);
  assert.equal(await pinMatches('', ''), true);
});

test('unlock: lasts the set minutes, clamped to 1..240, 30 when unreadable', () => {
  const t = 1e12;
  assert.equal(unlockUntil(t, 30), t + 30 * 6e4);
  assert.equal(unlockUntil(t, 0.6), t + 6e4);
  assert.equal(unlockUntil(t, 9999), t + 240 * 6e4);
  assert.equal(unlockUntil(t, 'x'), t + 30 * 6e4);
  assert.equal(unlockedNow(t + 10, t), true);
  assert.equal(unlockedNow(t, t), false);
  assert.equal(unlockedNow(0, t), false);
});

test('kid tiles: open dailies, chores, chain steps, other repeatables, then done', () => {
  const tiles = kidTiles({
    dailies: [
      { id: 'd-dish', prof: 'hearth', n: 'Dishes' },
      { id: 'd-road', prof: 'iron', n: 'March to Oakvale', road: 1 },
    ],
    repeats: [
      { id: 'r-read', prof: 'lore', n: 'Read a chapter' },
      { id: 'r-bed', prof: 'hearth', n: 'Make your bed' },
    ],
    chains: [{ q: { id: 'c1', prof: 'bard', n: 'Learn a song' }, step: { i: 2, s: { n: 'Play the chorus' } } }],
    done: ['d-dish'],
    stars: k => ({ 'd-dish': 1, 'r-bed': 2, c1: 3 })[k] || 0,
    check: prof => prof === 'hearth',
  });
  assert.deepEqual(
    tiles.map(t => [t.kind, t.id, t.done]),
    [
      ['daily', 'd-road', false],
      ['rep', 'r-bed', false],
      ['step', 'c1:2', false],
      ['rep', 'r-read', false],
      ['daily', 'd-dish', true],
    ],
  );
  const bed = tiles.find(t => t.id === 'r-bed');
  assert.equal(bed.stars, 2);
  assert.equal(bed.check, true);
  assert.equal(tiles.find(t => t.id === 'c1:2').check, false);
  assert.equal(tiles.find(t => t.id === 'r-read').check, false, 'no Stars, nothing to check');
  assert.equal(tiles.find(t => t.id === 'd-road').icon, 'road');
  assert.equal(tiles.find(t => t.id === 'd-dish').icon, 'dish');
});

test('kid tiles: a boss step is named as one; nothing in, nothing out', () => {
  const [t] = kidTiles({
    chains: [{ q: { id: 'c', prof: 'tink', n: 'Robot' }, step: { i: 4, s: { n: 'Demo day' } }, boss: true }],
  });
  assert.equal(t.n, 'Boss: Demo day');
  assert.equal(t.icon, 'boss');
  assert.deepEqual(kidTiles({}), []);
});

test('kid tiles: a tick list carries its items so the board can fold it open (switch kidticks)', () => {
  const routine = [
    ['bed', 'Make your bed', '🛏️'],
    ['teeth', 'Brush your teeth', '🪥'],
  ];
  const [t, plain] = kidTiles({
    dailies: [
      { id: 'd-morning', prof: 'hearth', n: 'Morning routine', routine },
      { id: 'd-dish', prof: 'hearth', n: 'Dishes' },
    ],
  });
  assert.deepEqual(t.routine, routine);
  assert.equal(plain.routine, undefined);
});

test('secret pictures: 3 known pictures, order counts, salted per hero', async () => {
  const { PICS, picsValid, hashPics, picsMatch } = await import('../kid-rules.js');
  assert.equal(PICS.length, 9);
  assert.equal(picsValid(['heart', 'star', 'compass']), true);
  assert.equal(picsValid(['heart', 'heart', 'heart']), true);
  for (const s of [['heart', 'star'], ['heart', 'star', 'compass', 'sun'], ['heart', 'star', 'nope'], 'heart', null])
    assert.equal(picsValid(s), false);
  const h = await hashPics('kid1', ['heart', 'star', 'compass']);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.notEqual(h, await hashPics('kid2', ['heart', 'star', 'compass']));
  assert.equal(await picsMatch('kid1', ['heart', 'star', 'compass'], h), true);
  assert.equal(await picsMatch('kid1', ['star', 'heart', 'compass'], h), false);
  assert.equal(await picsMatch('kid2', ['heart', 'star', 'compass'], h), false);
  assert.equal(await picsMatch('kid1', [], h), false);
  assert.equal(await picsMatch('kid1', [], ''), true);
});

test("who's playing: own hero first, then kids, only heroes this sign-in may play", async () => {
  const { whoTiles, whoNeeded } = await import('../kid-rules.js');
  const chars = {
    a: { name: 'Josh', email: 'j@x' },
    b: { name: 'Sam', email: 's@x' },
    c: { name: 'Zoe', kid: true, level: 3 },
    d: { name: 'Ava', kid: true },
    e: { name: 'Grandpa' },
  };
  const t = whoTiles(chars, 'j@x');
  assert.deepEqual(
    t.map(x => x.id),
    ['a', 'd', 'c', 'e'],
  );
  assert.equal(t.find(x => x.id === 'c').level, 3);
  assert.equal(whoNeeded({ kidFlag: true, tiles: t, picked: false }), true);
  assert.equal(whoNeeded({ kidFlag: false, tiles: t, picked: false }), false);
  assert.equal(whoNeeded({ kidFlag: true, tiles: t, picked: true }), false);
  assert.equal(whoNeeded({ kidFlag: true, tiles: whoTiles({ a: chars.a }, 'j@x'), picked: false }), false);
});

test('kid board: a chore at its daily limit sits with the done tiles and says why', () => {
  const repeats = [
    { id: 'r1', prof: 'hearth', n: 'Dishes' },
    { id: 'r2', prof: 'hearth', n: 'Tidy toys' },
    { id: 'r3', prof: 'lore', n: 'Read aloud' },
  ];
  const tiles = kidTiles({ repeats, full: q => (q.id === 'r1' ? 'Done 2 of 2 today' : '') });
  assert.deepEqual(
    tiles.map(t => [t.id, t.full || '']),
    [
      ['r2', ''],
      ['r3', ''],
      ['r1', 'Done 2 of 2 today'],
    ],
  );
  // with no limit set anywhere, nothing changes
  assert.equal(
    kidTiles({ repeats }).some(t => t.full),
    false,
  );
});
