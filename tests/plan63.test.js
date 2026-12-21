import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MONSTER_REQ,
  STAT_KEYS,
  STAT_N,
  WORKOUT_STATS,
  meets,
  monsterReq,
  needOrder,
  needWords,
  scaleReq,
  withStat,
} from '../req-rules.js';
import { wayBlock } from '../travel-rules.js';
import { spotAt } from '../gather-rules.js';
import { craftCheck } from '../craft-rules.js';
import { applyList, worldText } from '../editor-rules.js';
import { CONTENT_AT, LEVEL_XP, STAT_XP } from '../rules.js';
import { loadSite } from './load.js';

const { g } = loadSite();
const REGIONS = g('REGIONS'),
  MONSTERS = g('MONSTERS'),
  WORLD = JSON.parse(JSON.stringify(g('WORLD')));
const list = readFileSync(new URL('../docs/MAP-PLACES.md', import.meta.url), 'utf8');

test('the stat names are the ones the game shows', () => {
  assert.deepEqual(Object.entries(STAT_N), JSON.parse(JSON.stringify(g('STATS'))));
});

test('one monster per region after the first asks for something, and it is the toughest', () => {
  assert.deepEqual(
    Object.keys(MONSTER_REQ).map(id => MONSTERS[id].r),
    [...REGIONS.slice(1).map(r => r.id)],
  );
  for (const id in MONSTER_REQ) {
    const mates = Object.values(MONSTERS).filter(m => m.r === MONSTERS[id].r);
    assert.ok(mates.length > 1, `${MONSTERS[id].n} is not the only one there`);
    assert.ok(
      mates.every(m => m.hp <= MONSTERS[id].hp),
      `${MONSTERS[id].n} is the toughest`,
    );
  }
});

test('nothing asks for a stat only workouts raise, or for more than a fair share of what the level brings', () => {
  const w = applyList(list, WORLD, REGIONS).world;
  const asks = [
    ...Object.entries(MONSTER_REQ).map(([id, req]) => [id, REGIONS.find(r => r.id === MONSTERS[id].r).lv, req]),
    ...w.places.flatMap(p => {
      const lv = Math.max(p.lv || 1, REGIONS.find(r => r.id === p.r).lv);
      return [
        [p.id, lv, p.req],
        [p.id + ' gathering', lv, p.gather?.req],
      ];
    }),
  ].filter(a => a[2]);
  assert.equal(asks.length, 16);
  for (const [id, lv, req] of asks)
    for (const [k, n] of Object.entries(req.st)) {
      assert.ok(STAT_KEYS.includes(k) && !WORKOUT_STATS.includes(k), `${id} asks for ${k}`);
      // the stat she'd have at that level with her XP spread evenly over all six
      const even = 1 + LEVEL_XP[CONTENT_AT[lv - 1] - 1] / 6 / STAT_XP;
      assert.ok(n <= even * (k === 'CHA' ? 0.25 : 0.65), `${id}: ${k} ${n} against ${even.toFixed(1)}`);
    }
});

test('monsterReq: a spot of its own wins over the list', () => {
  assert.equal(monsterReq('troll'), MONSTER_REQ.troll);
  assert.equal(monsterReq('wolf'), null);
  assert.deepEqual(monsterReq('troll', { req: { ilvl: 20 } }), { ilvl: 20 });
  assert.equal(monsterReq('troll', {}), MONSTER_REQ.troll);
});

test('scaleReq: scales stats only, never to 0 by rounding, and 0 percent asks for no stat', () => {
  assert.deepEqual(scaleReq({ st: { END: 30 }, ilvl: 20 }, 50), { st: { END: 15 }, ilvl: 20 });
  assert.deepEqual(scaleReq({ st: { INT: 3 } }, 10), { st: { INT: 1 } });
  assert.deepEqual(scaleReq({ st: { END: 30 }, ilvl: 20 }, 0), { ilvl: 20 });
  assert.equal(scaleReq(null, 50), null);
  assert.equal(meets({ st: { END: 1 } }, scaleReq({ st: { END: 30 } }, 0)).ok, true);
});

test('the furthest need comes first, in words', () => {
  const r = meets({ st: { END: 9, INT: 1 } }, { st: { END: 10, INT: 10 } });
  assert.deepEqual(
    needOrder(r.missing).map(e => e.key),
    ['INT', 'END'],
  );
  assert.deepEqual(needWords(r.missing[0]), { n: 'Endurance', how: 'Walks and chores raise it.' });
  assert.equal(needWords({ k: 'prof', key: 'tink' }, () => 'Tinkering').how, 'Real-life Tinkering quests raise it.');
});

test('withStat: set, change and take away, leaving the rest', () => {
  assert.deepEqual(withStat(null, 'END', 25), { st: { END: 25 } });
  assert.deepEqual(withStat({ st: { END: 25 }, ilvl: 9 }, 'all', 3), { st: { all: 3 }, ilvl: 9 });
  assert.deepEqual(withStat({ st: { END: 25 }, ilvl: 9 }, 'END', 0), { ilvl: 9 });
  assert.equal(withStat({ st: { END: 25 } }, '', 0), null);
  assert.equal(withStat(null, 'LUCK', 5), null);
});

test('wayBlock: names the shut place on the way', () => {
  const roads = [
    ['a', 'b', 3],
    ['b', 'c', 3],
  ];
  const yes = () => true;
  assert.equal(
    wayBlock('a', 'c', roads, yes, id => id !== 'b'),
    'b',
  );
  assert.equal(wayBlock('a', 'c', roads, yes, yes), '');
  assert.equal(wayBlock('a', 'z', roads, yes, yes), '');
});

test('a gathering spot carries what it asks for, a default one too once the editor says so', () => {
  const s = spotAt({ id: 'deepveinmi', gather: { mat: 'ore', req: { st: { END: 22 } } } });
  assert.deepEqual([s.mat, s.ap, s.req], ['ore', 3, { st: { END: 22 } }]);
  assert.equal('req' in spotAt({ id: 'deepveinmi' }), false);
});

test('a recipe asks for its skill through the same check', () => {
  const r = { id: 'x', prof: 'tink', skill: 20, tier: 2, mats: {}, gold: 0, cnt: 1, how: 'start' };
  const ctx = { tierHere: 3, room: 9 };
  assert.deepEqual(craftCheck(r, { ...ctx, skill: { tink: 12 } }), [{ k: 'skill', need: 20, have: 12 }]);
  assert.deepEqual(craftCheck(r, { ...ctx, skill: { tink: 20 } }), []);
});

test('the place list sets and takes away what places and spots ask for, and survives Publish', () => {
  const md = t => '```\n# none\n```\n```after\n' + t + '\n```';
  const one = applyList(md("needs Giant's Stair, Endurance 30\ngather Deepvein Mine, Craft 9"), WORLD, REGIONS);
  assert.deepEqual(one.errors, []);
  const at = (w, id) => w.places.find(p => p.id === id);
  assert.deepEqual(at(one.world, 'giantsstai').req, { st: { END: 30 } });
  assert.deepEqual(at(one.world, 'deepveinmi').gather, { mat: 'ore', req: { st: { CRE: 9 } } });
  const t = worldText(one.world);
  assert.deepEqual(JSON.parse(t.slice(t.indexOf('{"v"')).replace(/;\s*$/, '')).places, one.world.places);
  assert.deepEqual(applyList(md("needs Giant's Stair, Endurance 30"), one.world, REGIONS).changes, []);
  const off = applyList(md("needs Giant's Stair, none"), one.world, REGIONS);
  assert.equal('req' in at(off.world, 'giantsstai'), false);
  const bad = applyList(
    md("needs Giant's Stair, Luck 5\ngather Hearthstead, Mind 5\nneeds Nowhere, Mind 5"),
    WORLD,
    REGIONS,
  );
  assert.equal(bad.errors.length, 3);
});

test('real-life quests never ask for anything: the board and award() do not use the check', () => {
  for (const f of ['core.js', 'board.js', 'kid.js', 'routines.js', 'reading.js', 'lessons.js']) {
    const t = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(t, /needs\.js|req-rules\.js/, f);
  }
});
