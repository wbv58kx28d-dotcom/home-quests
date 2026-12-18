// Plan 28: Paths. The class gate (levels hold under 10, 20, 30 until the chapter is done), the Iron Path
// keys, profession chapters, and that every path is fully written for a kid and a grown-up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASS_XP, CLASS_ORDER } from '../class-rules.js';
import {
  CLASS_PATHS,
  PROF_PATHS,
  chapterFor,
  chapterState,
  classCap,
  classChapter,
  classPath,
  heldLv,
  ironKeys,
  pathRec,
  profChapter,
} from '../paths-rules.js';

const xpFor = l => CLASS_XP[l - 1];

test('a class holds under its gate until the chapter is done', () => {
  assert.equal(classCap(0), 9);
  assert.equal(classCap(1), 19);
  assert.equal(classCap(2), 29);
  assert.equal(classCap(3), 30);
  const L = heldLv(xpFor(14), 9);
  assert.equal(L.l, 9);
  assert.ok(L.held);
  assert.equal(L.real, 14);
  assert.ok(!heldLv(xpFor(8), 9).held);
});

test('a class chapter opens two levels before its gate', () => {
  assert.equal(classChapter(xpFor(7), 0), -1);
  assert.equal(classChapter(xpFor(8), 0), 0);
  assert.equal(classChapter(xpFor(17), 1), -1);
  assert.equal(classChapter(xpFor(18), 1), 1);
  assert.equal(classChapter(xpFor(30), 3), -1);
});

test('finishing the chapter lets banked XP show at once', () => {
  const xp = xpFor(13);
  assert.equal(classPath('ranger', xp, { paths: {} }).lv.l, 9);
  assert.equal(classPath('ranger', xp, { paths: { ranger: { ch: 1, done: [] } } }).lv.l, 13);
});

test('a grown-up Knight with the Iron Path uses its bosses as keys', () => {
  assert.equal(ironKeys({ tier: 1, ch: 0 }), 0);
  assert.equal(ironKeys({ tier: 1, ch: 2 }), 2);
  assert.equal(ironKeys({ tier: 1, ch: 3 }), 3);
  assert.equal(ironKeys({ tier: 2, ch: 0 }), 3);
  const cp = classPath('knight', xpFor(25), { iron: { tier: 1, ch: 2 }, paths: {} });
  assert.ok(cp.useIron);
  assert.equal(cp.open, -1);
  assert.equal(cp.lv.l, 25);
  // a kid knight never uses the Iron Path
  assert.ok(!classPath('knight', xpFor(25), { iron: { tier: 2, ch: 0 }, kid: true }).useIron);
});

test('a profession chapter opens 5 under the cap and stops at Master', () => {
  assert.equal(profChapter(19, 25), -1);
  assert.equal(profChapter(20, 25), 0);
  assert.equal(profChapter(46, 50), 1);
  assert.equal(profChapter(75, 75), 2);
  assert.equal(profChapter(100, 100), -1);
});

test('a saved record resets when the chapter moves on', () => {
  assert.deepEqual(pathRec({ lore: { ch: 0, done: [0, 1] } }, 'lore', 1), { ch: 1, done: [] });
  assert.deepEqual(pathRec({ lore: { ch: 1, done: [0] } }, 'lore', 1).done, [0]);
});

test('every path is written: three chapters, kid and grown-up sessions with steps, a boss', () => {
  const all = [
    ...CLASS_ORDER.map(k => [k, CLASS_PATHS[k], true]),
    ...Object.entries(PROF_PATHS).map(([k, P]) => [k, P, false]),
  ];
  assert.equal(all.length, 9);
  for (const [k, P, isClass] of all) {
    assert.equal(P.chapters.length, 3, k);
    P.chapters.forEach((C, ch) => {
      assert.ok(C.open && C.done, `${k} ${ch} lines`);
      for (const kid of [true, false]) {
        const V = chapterFor(P, ch, kid, 'the trial');
        assert.ok(V.s.length >= 2, `${k} ${ch} sessions`);
        for (const s of V.s) {
          assert.ok(s.t && s.min > 0 && s.steps.length, `${k} ${ch} ${s.t}`);
          for (const st of s.steps) assert.ok(typeof st[0] === 'string' && st.length === 3, `${k} ${s.t} step`);
        }
        assert.ok(V.b.n && V.b.min > 0 && V.b.obj.length, `${k} ${ch} boss`);
        if (!isClass && !kid) assert.deepEqual(V.b.obj, ['the trial'], `${k} grown-up boss is the trial`);
      }
    });
  }
});

test('the boss is ready once every session is done', () => {
  const C = chapterFor(CLASS_PATHS.mage, 0, true);
  assert.ok(!chapterState(C, [0, 1]).bossReady);
  assert.ok(chapterState(C, [0, 1, 2]).bossReady);
});
