import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GEAR_SLOTS,
  RARITY,
  avgIlvl,
  compare,
  emptyEquip,
  migrateEquip,
  newPiece,
  ownPieceFx,
  ownedPieces,
  piece,
  sortPieces,
  wornPieces,
} from '../gear-rules.js';
import { mergeState, fresh, STATE_V } from '../rules.js';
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
