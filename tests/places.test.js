import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACTS, PROF_GAME, actAt, actDay, actStart, actState, actWin, actXp, restOff } from '../places-rules.js';
import { fresh, mergeState } from '../rules.js';
import { loadSite } from './load.js';

const battle = readFileSync(new URL('../battle.js', import.meta.url), 'utf8');
const hasGame = n => new RegExp(`^function ${n}\\(`, 'm').test(battle);

test('every landmark and camp on the live map has something to do, with a mini-game that exists', () => {
  const { g } = loadSite();
  const REGION = Object.fromEntries(g('REGIONS').map(r => [r.id, r]));
  for (const p of g('PLACES')) {
    const a = actAt(p, REGION[p.r]);
    if (p.k === 'town') {
      assert.equal(a, null, p.id);
      continue;
    }
    assert.ok(a && a.n, p.id);
    assert.ok(hasGame(a.game), `${p.id}: no mini-game ${a.game}`);
    assert.equal(a.rest, p.k === 'camp', p.id);
    if (!a.rest) assert.equal(a.prof, REGION[p.r].bonus, `${p.id} pays into its region's profession`);
  }
  for (const k in PROF_GAME) assert.ok(hasGame(PROF_GAME[k]), k);
  for (const k in ACTS) assert.ok(hasGame(ACTS[k].game), k);
});
test('a place added later needs no code', () => {
  assert.deepEqual(actAt({ id: 'newmark', k: 'mark', n: 'The Tall Oak' }, { bonus: 'lore', lv: 4 }), {
    n: 'Explore The Tall Oak',
    game: 'mgRiddle',
    prof: 'lore',
    rest: false,
  });
  assert.equal(actAt({ id: 'newcamp', k: 'camp', n: 'Ford Camp' }, { bonus: 'cook' }).rest, true);
  assert.equal(actAt({ id: 'x', k: 'mark' }, undefined).game, 'mgPath');
  assert.equal(actAt(null), null);
  // a place that changed kind in the Map editor doesn't keep the other kind's activity
  assert.equal(actAt({ id: 'bramble', k: 'mark', n: 'Bramble' }, { bonus: 'hearth' }).rest, false);
  assert.equal(actAt({ id: 'mill', k: 'camp', n: 'Mill' }, { bonus: 'hearth' }).rest, true);
});
test('once a day: pay once, try until you win, then closed until tomorrow', () => {
  let act = actDay(undefined, 'd1');
  assert.deepEqual(act, { day: 'd1', open: [], done: [], rest: '' });
  assert.equal(actState(act, 'mill'), 'new');
  assert.deepEqual(actStart(act, 'mill', 0.5, {}), { ok: false, why: 'ap', cost: 1 });
  let r = actStart(act, 'mill', 3, {});
  assert.equal(r.ok, true);
  assert.equal(r.ap, 2);
  assert.equal(r.cost, 1);
  act = r.act;
  assert.equal(actState(act, 'mill'), 'open');
  // a second go the same day is free
  r = actStart(act, 'mill', 2, {});
  assert.deepEqual([r.ok, r.ap, r.cost], [true, 2, 0]);
  assert.equal(r.act, act);
  act = actWin(act, 'mill', false);
  assert.equal(actState(act, 'mill'), 'done');
  assert.deepEqual(actStart(act, 'mill', 9, {}), { ok: false, why: 'done', cost: 0 });
  // another place is its own once a day
  assert.equal(actStart(act, 'moon', 2, {}).ok, true);
  // a win can't be claimed for a place that wasn't started
  assert.equal(actWin(act, 'tide', false), act);
  // tomorrow everything is open again
  assert.deepEqual(actDay(act, 'd2'), { day: 'd2', open: [], done: [], rest: '' });
  assert.deepEqual(actDay(act, 'd1'), act);
  assert.deepEqual(actDay({ day: 'd1', open: 'bad', done: [3, 'a'] }, 'd1'), {
    day: 'd1',
    open: [],
    done: ['a'],
    rest: '',
  });
});
test('the cost comes from settings, and 0 makes it free', () => {
  const act = actDay(null, 'd');
  assert.equal(actStart(act, 'mill', 1.5, { placeAP: 2 }).ok, false);
  assert.equal(actStart(act, 'mill', 2, { placeAP: 2 }).ap, 0);
  assert.deepEqual((r => [r.ok, r.ap, r.cost])(actStart(act, 'mill', 0, { placeAP: 0 })), [true, 0, 0]);
  assert.equal(actStart(act, 'mill', 1, { placeAP: 'x' }).cost, 1);
});
test('landmark XP grows with the region and is cut on the year curve like battle XP', () => {
  assert.equal(actXp(1, {}, false), 23);
  assert.equal(actXp(25, {}, false), 95);
  assert.equal(actXp(25, {}, true), 48);
  assert.equal(actXp(1, { placeXp: 40, battleXpPct: 100 }, true), 43);
  assert.equal(actXp(8, { battleXpPct: 0 }, true), 0);
  assert.equal(actXp(undefined, {}, false), 23);
});
test("a camp's rest takes AP off the next trip from that camp only, never below 1 AP", () => {
  let act = actStart(actDay(null, 'd'), 'bramble', 1, {}).act;
  act = actWin(act, 'bramble', true);
  assert.equal(act.rest, 'bramble');
  assert.equal(restOff(act, 'bramble', 5, 0, {}), 2);
  assert.equal(restOff(act, 'hearth', 5, 0, {}), 0);
  assert.equal(restOff(act, 'bramble', 1, 0, {}), 0);
  assert.equal(restOff(act, 'bramble', 1.5, 0, {}), 0.5);
  assert.equal(restOff(act, 'bramble', 5, 3.5, {}), 0.5); // a pet already took most of it
  assert.equal(restOff(act, 'bramble', 9, 0, { campRest: 1 }), 1);
  assert.equal(restOff(act, 'bramble', 5, 4, {}), 0);
  assert.equal(restOff(act, 'bramble', 9, 0, { campRest: 3 }), 3);
  assert.equal(restOff(actDay(act, 'next'), 'bramble', 5, 0, {}), 0);
  assert.equal(restOff(undefined, 'bramble', 5, 0, {}), 0);
});
test("today's record is in the save and survives a merge", () => {
  assert.deepEqual(fresh().map.act, { day: '' });
  const W = { PLACE: { hearth: {}, mill: {} }, roadLen: () => 3 };
  const s = mergeState(
    { map: { at: 'mill', visited: ['hearth', 'mill'], act: { day: 'd', open: ['mill'], done: [], rest: '' } } },
    W,
  );
  assert.deepEqual(s.map.act, { day: 'd', open: ['mill'], done: [], rest: '' });
});
