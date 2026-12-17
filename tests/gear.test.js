import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GEAR_SLOTS,
  RARITY,
  SLOT_STAT,
  avgIlvl,
  compare,
  gearPoints,
  piecePoints,
  emptyEquip,
  migrateEquip,
  newPiece,
  ownPieceFx,
  ownedPieces,
  piece,
  sortPieces,
  wornPieces,
} from '../gear-rules.js';
import { mergeState, fresh, STATE_V, statParts, statFromXP } from '../rules.js';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadSite } from './load.js';

const ITEMS = {
  sword: { id: 'sword', n: 'Sword', slot: 'weapon', ic: 'sword', lv: 1, tier: 1, r: 0, fx: { iron: 5 } },
  chain: { id: 'chain', n: 'Chain', slot: 'chest', ic: 'chain', lv: 8, tier: 2, r: 1, fx: { all: 3 } },
  jerkin: { id: 'jerkin', n: 'Jerkin', slot: 'chest', ic: 'jerkin', lv: 1, tier: 1, r: 0, fx: { hearth: 5 } },
  ring: { id: 'ring', n: 'Ring', slot: 'trinket', ic: 'ring', lv: 1, tier: 1, r: 0, fx: { fellow: 8 } },
};

test('migrateEquip: nine slots, old armor moves to chest', () => {
  const e = migrateEquip({ weapon: 'sword', armor: 'chain', feet: '' });
  assert.deepEqual(Object.keys(e).sort(), GEAR_SLOTS.map(s => s[0]).sort());
  assert.equal(e.chest, 'chain');
  assert.equal(e.weapon, 'sword');
  assert.ok(!('armor' in e));
  // chest already set (a newer tab wrote it): keep it
  assert.equal(migrateEquip({ armor: 'jerkin', chest: 'chain' }).chest, 'chain');
  assert.deepEqual(migrateEquip(undefined), emptyEquip());
});

test('mergeState carries an old save over: worn stays worn, owned stays owned', () => {
  const W = { PLACE: { hearth: {} }, PLACES: [{ id: 'hearth' }], roadLen: () => 0, GOLD_XP: 5 };
  const old = {
    v: 1,
    gold: 10,
    inv: ['sword', 'chain'],
    equip: { weapon: 'sword', offhand: '', armor: 'chain', trinket: '', feet: '' },
  };
  const s = mergeState(old, W);
  assert.equal(s.equip.chest, 'chain');
  assert.equal(s.equip.weapon, 'sword');
  assert.ok(!('armor' in s.equip));
  assert.deepEqual(s.inv, ['sword', 'chain']);
  assert.equal(s.v, STATE_V);
  assert.ok(STATE_V >= 2);
  assert.deepEqual(fresh().equip, emptyEquip());
});

test('piece: catalogue ids and pieces of their own', () => {
  const a = piece('chain', ITEMS);
  assert.equal(a.key, 'chain');
  assert.equal(a.r, 1);
  assert.equal(a.ilvl, 8);
  assert.equal(a.need, 8);
  const b = piece({ uid: 'chain#x', id: 'chain', r: 3, ilvl: 12 }, ITEMS);
  assert.equal(b.key, 'chain#x');
  assert.equal(b.r, 3);
  assert.equal(b.ilvl, 12);
  assert.equal(piece('gone', ITEMS), null);
  assert.equal(piece({ uid: 'x', id: 'gone' }, ITEMS), null);
  assert.equal(piece({ uid: 'c', id: 'chain', r: 99 }, ITEMS).r, RARITY.length - 1);
});

test('owned and worn pieces', () => {
  const own = newPiece('chain', 3, 12, 'abc');
  const st = {
    inv: ['sword', 'sword', 'chain', own, 'gone'],
    equip: { ...emptyEquip(), weapon: 'sword', chest: own.uid, trinket: 'ring' },
  };
  const keys = ownedPieces(st, ITEMS).map(p => p.key);
  assert.deepEqual(keys, ['sword', 'chain', 'chain#abc', 'ring']);
  const w = wornPieces(st, ITEMS);
  assert.equal(w.chest.key, 'chain#abc');
  assert.equal(w.head, null);
  assert.equal(avgIlvl(st, ITEMS), Math.floor((1 + 12 + 1) / 3));
  // only pieces of their own add fx through fxSource; catalogue items are already counted by fxSum()
  assert.deepEqual(ownPieceFx(st, ITEMS), { all: 3 });
  assert.equal(avgIlvl({ inv: [], equip: emptyEquip() }, ITEMS), 0);
});

test('compare: item level first, then rarity, then bonuses', () => {
  const chain = piece('chain', ITEMS),
    jerkin = piece('jerkin', ITEMS);
  assert.equal(compare(chain, jerkin).dir, 'up');
  assert.equal(compare(jerkin, chain).dir, 'down');
  assert.equal(compare(jerkin, null).dir, 'up');
  assert.equal(compare(chain, chain).dir, 'same');
  const rare = piece({ uid: 'r', id: 'chain', r: 2, ilvl: 8 }, ITEMS);
  assert.equal(compare(rare, chain).dir, 'up');
  const ring = piece('ring', ITEMS),
    otherRing = { ...piece('ring', ITEMS), key: 'o', fx: { cook: 8 } };
  assert.equal(compare(otherRing, ring).dir, 'side');
  assert.deepEqual(
    compare(chain, jerkin).lines.map(l => [l.k, l.a, l.b]),
    [
      ['all', 3, 0],
      ['hearth', 0, 5],
    ],
  );
});

test('sortPieces', () => {
  const ps = ['ring', 'jerkin', 'sword', 'chain'].map(id => piece(id, ITEMS));
  assert.deepEqual(
    sortPieces(ps, 'slot').map(p => p.id),
    ['chain', 'jerkin', 'sword', 'ring'],
  );
  assert.equal(sortPieces(ps, 'level')[0].id, 'chain');
  assert.equal(sortPieces(ps, 'rarity')[0].id, 'chain');
});

test('the shop catalogue fits the gear model', () => {
  const { g } = loadSite();
  const items = Object.values(g('ITEMS'));
  const slots = new Set(GEAR_SLOTS.map(s => s[0]));
  assert.ok(items.length >= 22);
  for (const it of items) {
    assert.ok(slots.has(it.slot), `${it.id} slot ${it.slot}`);
    assert.ok(Number.isInteger(it.r) && RARITY[it.r], `${it.id} rarity`);
    const p = piece(it.id, g('ITEMS'));
    assert.ok(p.ilvl >= 1, `${it.id} item level`);
  }
  for (const k of Object.keys(g('SLOTS'))) assert.ok(slots.has(k), `SLOTS.${k}`);
  for (const S of Object.values(g('SHOPS'))) for (const sl of S.slots || []) assert.ok(slots.has(sl), sl);
});

test('head and hands pieces are sold by exactly one shop that lists the slot', () => {
  const { g } = loadSite();
  const SHOPS = g('SHOPS');
  for (const it of Object.values(g('ITEMS')).filter(x => x.slot === 'head' || x.slot === 'hands')) {
    assert.ok(it.at && SHOPS[it.at], `${it.id} shop`);
    assert.ok((SHOPS[it.at].more || []).includes(it.slot), `${it.id} slot listed`);
    assert.ok(it.look && it.type, `${it.id} look`);
  }
});

// ---------- stat points (G3b, docs/plans/03-gear-stats.md) ----------
const pc = (slot, ilvl, r, st) => ({ slot, ilvl, r, st: st || null });
test('piecePoints: the ECONOMY.md table, and Normal gear has none', () => {
  assert.deepEqual(piecePoints(pc('feet', 3, 1)), { FLX: 1 });
  assert.deepEqual(piecePoints(pc('chest', 14, 1)), { END: 3 });
  assert.deepEqual(piecePoints(pc('chest', 14, 3)), { END: 4 });
  assert.deepEqual(piecePoints(pc('chest', 27, 2)), { END: 7 });
  assert.deepEqual(piecePoints(pc('chest', 27, 4)), { END: 11 });
  assert.deepEqual(piecePoints(pc('chest', 27, 0)), {});
  assert.deepEqual(piecePoints(null), {});
  assert.deepEqual(piecePoints(pc('chest', 30, 4)), { END: 12 });
});

test('piecePoints: every slot has a home stat, a piece can name its own, two stats split with the odd point first', () => {
  const keys = new Set(['STR', 'END', 'FLX', 'INT', 'CRE', 'CHA']);
  for (const [sl] of GEAR_SLOTS) {
    assert.ok(SLOT_STAT[sl] && SLOT_STAT[sl].every(k => keys.has(k)), `slot ${sl}`);
    assert.equal(Object.values(piecePoints(pc(sl, 10, 1)))[0], 2);
  }
  assert.deepEqual(new Set(Object.values(SLOT_STAT).flat()), keys); // no stat is left out
  assert.deepEqual(piecePoints(pc('chest', 27, 2, ['STR', 'END'])), { STR: 4, END: 3 });
  assert.deepEqual(piecePoints(pc('chest', 3, 1, ['STR', 'END'])), { STR: 1 });
  assert.deepEqual(piecePoints(pc('chest', 27, 2, ['STR', 'END', 'INT'])), { STR: 4, END: 3 });
});

test('piecePoints: the Admin number tunes it, and 0 switches stat points off', () => {
  assert.deepEqual(piecePoints(pc('weapon', 20, 1), 10), { STR: 2 });
  assert.deepEqual(piecePoints(pc('weapon', 20, 1), 0), {});
});

test('gearPoints: sums what is worn, and nothing that is only stored', () => {
  const s = fresh();
  s.inv = [
    { uid: 'a', id: 'chain', r: 2, ilvl: 10 },
    { uid: 'b', id: 'sword', r: 1, ilvl: 5 },
    { uid: 'c', id: 'chain', r: 4, ilvl: 30 },
  ];
  s.equip.chest = 'a';
  s.equip.weapon = 'b';
  assert.deepEqual(gearPoints(s, ITEMS), { END: 3, STR: 1 });
  assert.deepEqual(gearPoints(s, ITEMS, 0), {});
  assert.deepEqual(gearPoints(fresh(), ITEMS), {});
});

test('statParts: gear counts up to half the real-life stat, and at least 1', () => {
  assert.deepEqual(statParts(6, 3), { real: 6, gear: 3, used: 3, unused: 0, total: 9 });
  assert.deepEqual(statParts(6, 10), { real: 6, gear: 10, used: 3, unused: 7, total: 9 });
  assert.deepEqual(statParts(2, 10), { real: 2, gear: 10, used: 1, unused: 9, total: 3 });
  assert.equal(statParts(1, 5).total, 2);
  assert.equal(statParts(3, 5).total, 4);
  assert.equal(statParts(7, 5).total, 10);
  assert.equal(statParts(7, 0).total, 7);
  assert.equal(statParts(undefined, undefined).total, 1);
  assert.equal(statFromXP(0), 1);
  assert.equal(statFromXP(149), 1);
  assert.equal(statFromXP(150), 2);
});

test('the stat sum lives in one place', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const f of readdirSync(join(here, '..')).filter(f => f.endsWith('.js') && f !== 'rules.js'))
    assert.ok(!/\/ 150\b/.test(readFileSync(join(here, '..', f), 'utf8')), `${f} works a stat out for itself`);
});
