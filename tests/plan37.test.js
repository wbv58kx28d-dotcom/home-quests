// Plan 37: the starting weapon pick. A hero with no weapon picks one free tier 1 weapon, which starts the class.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { START_WEAPON, PICK_ORDER, ownsWeapon, pickDue, pickWeapon } from '../firstweapon-rules.js';
import { CLASSES, classOf, weaponType } from '../class-rules.js';
import { RESET_GROUPS, STATE_V, fresh, resetState } from '../rules.js';

const ITEMS = {
  sword: { id: 'sword', slot: 'weapon' },
  bow: { id: 'bow', slot: 'weapon' },
  staff: { id: 'staff', slot: 'weapon' },
  longsword: { id: 'longsword', slot: 'weapon' },
  cap: { id: 'cap', slot: 'head' },
};
const hero = (o = {}) => ({ inv: [], equip: { weapon: '' }, wpick: '', ...o });

test('each class starts with its own tier 1 weapon, and that weapon makes the class', () => {
  assert.deepEqual(PICK_ORDER, ['knight', 'ranger', 'mage']);
  for (const k of PICK_ORDER) {
    assert.ok(CLASSES[k]);
    assert.equal(classOf(weaponType(START_WEAPON[k])), k);
  }
});
test('the pick is due only with no weapon and no pick yet', () => {
  assert.equal(pickDue(hero(), ITEMS), true);
  assert.equal(pickDue(hero({ inv: ['cap'] }), ITEMS), true);
  assert.equal(pickDue(hero({ inv: ['longsword'] }), ITEMS), false);
  assert.equal(pickDue(hero({ inv: [{ uid: 'bow#1', id: 'bow', r: 1 }] }), ITEMS), false);
  assert.equal(pickDue(hero({ equip: { weapon: 'sword' } }), ITEMS), false);
  assert.equal(pickDue(hero({ wpick: 'mage' }), ITEMS), false);
  assert.equal(ownsWeapon(hero(), ITEMS), false);
});
test('picking gives the weapon in hand, once', () => {
  const s = hero({ inv: ['cap'] });
  assert.equal(pickWeapon(s, 'ranger', ITEMS), 'bow');
  assert.deepEqual(s.inv, ['cap', 'bow']);
  assert.equal(s.equip.weapon, 'bow');
  assert.equal(s.wpick, 'ranger');
  assert.equal(pickWeapon(s, 'mage', ITEMS), '');
  assert.deepEqual(s.inv, ['cap', 'bow']);
});
test('an unknown class or a missing weapon gives nothing', () => {
  const s = hero();
  assert.equal(pickWeapon(s, 'pirate', ITEMS), '');
  assert.equal(pickWeapon(s, 'mage', { sword: ITEMS.sword }), '');
  assert.deepEqual(s, hero());
});
test('the save key: STATE_V 18, and the Gear reset clears it so a reset hero picks again', () => {
  assert.ok(STATE_V >= 18);
  const gear = RESET_GROUPS.find(g => g[0] === 'gear');
  assert.ok(gear[3].includes('wpick'));
  const old = { ...fresh(), wpick: 'knight', inv: ['sword'], equip: { ...fresh().equip, weapon: 'sword' } };
  const out = resetState(old, ['gear']);
  assert.ok(!out.wpick);
  assert.equal(pickDue(out, ITEMS), true);
});
