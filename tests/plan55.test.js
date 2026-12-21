import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recapHear, recapStart, recapView } from '../recap-rules.js';

const save = o => ({ xp: 100, gold: 10, stars: 3, skill: { iron: 5, lore: 2 }, mats: { wood: 1 }, ...o });
const paid = o => ({ txt: 'Dishes', xp: 0, stars: 0, held: 0, quiet: false, why: [], notes: [], ...o });

test('a quest becomes one row per thing earned, with the new total', () => {
  const r = recapStart(save());
  r.awards.push(
    paid({ xp: 40, stars: 1, why: ['region bonus', 'boosts +5%'], notes: ['Pip +1 ♥', 'Gray Wolf took 20'] }),
  );
  r.ap.push({ n: 2, sub: '6 AP ready' });
  const v = recapView(r, save({ xp: 140, gold: 18, stars: 4, skill: { iron: 6, lore: 2 }, mats: { wood: 3 } }));
  assert.equal(v.name, 'Dishes');
  assert.deepEqual(
    v.rows.map(x => [x.k, x.n, x.have]),
    [
      ['stars', 1, 4],
      ['xp', 40, 140],
      ['gold', 8, 18],
      ['ap', 2, undefined],
      ['skill', 1, 6],
      ['heart', 1, undefined],
      ['mat', 2, 3],
    ],
  );
  assert.equal(v.rows[1].sub, 'region bonus, boosts +5%');
  assert.deepEqual(v.notes, ['Gray Wolf took 20']);
});
test('Stars waiting for a grown-up are their own row, never counted as earned', () => {
  const r = recapStart(save());
  r.awards.push(paid({ xp: 10, held: 2, notes: ['2 ★ after a grown-up checks'] }));
  const v = recapView(r, save({ xp: 110 }));
  assert.deepEqual(
    v.rows.map(x => [x.k, x.n]),
    [
      ['held', 2],
      ['xp', 10],
    ],
  );
  assert.deepEqual(v.notes, []);
});
test('toast text the rows already show is dropped, the rest is kept once', () => {
  const r = recapStart(save()),
    m1 = '+40 XP · +8 gold',
    m2 = '+15 XP · +3 gold';
  r.awards.push(paid({ xp: 40 }), paid({ txt: 'Discovered Mill', xp: 15 }));
  r.said.push(m1, '+2 AP', m2);
  recapHear(r, m1, '');
  recapHear(r, `${m1} · +2 AP`, m1);
  recapHear(r, m2, `${m1} · +2 AP`);
  recapHear(r, `${m1} · +2 AP · Discovered Mill! ${m2}`, m2);
  recapHear(r, 'no more quest AP today', '');
  const v = recapView(r, save({ xp: 155, gold: 21 }));
  assert.deepEqual(v.notes, ['Discovered Mill (15 XP)', 'no more quest AP today']);
});
test('a boss is named without its prefix', () => {
  const r = recapStart(save());
  r.awards.push(paid({ txt: 'Boss defeated: The Attic (The Attic complete)', xp: 150 }));
  const v = recapView(r, save({ xp: 250 }));
  assert.equal(v.boss, true);
  assert.equal(v.name, 'The Attic');
});
