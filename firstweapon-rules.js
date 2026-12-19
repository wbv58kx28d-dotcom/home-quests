// Pure rules for the starting weapon pick (docs/plans/37-first-weapon.md): no DOM, no Firebase, no globals.
// A hero who owns no weapon picks a sword, bow or staff once. The weapon is the class (class-rules.js), so the
// pick starts her as a Knight, Ranger or Mage; she gets the tier 1 weapon free and in hand, and can swap later.
import { CLASSES, CLASS_ORDER } from './class-rules.js';

// the free tier 1 weapon for each class: the catalogue ids in shop.js
export const START_WEAPON = { knight: 'sword', ranger: 'bow', mage: 'staff' };
// what each choice says to a 7 year old
export const PICK_LINE = {
  knight: 'Brave and tough. Takes a hit and keeps on going.',
  ranger: 'Quick and sharp-eyed. Fast answers hit twice as hard.',
  mage: 'Clever with magic. Hits extra hard when the element is right.',
};

const idOf = e => (typeof e === 'string' ? e : e?.id || '');
// she owns a weapon: one in the pack or one in her hand
export function ownsWeapon(state, items) {
  if (state?.equip?.weapon) return true;
  return (state?.inv || []).some(e => items[idOf(e)]?.slot === 'weapon');
}
// the pick is due: not picked yet and no weapon of her own
export const pickDue = (state, items) => !!state && !state.wpick && !ownsWeapon(state, items);

// Gives the class's tier 1 weapon, puts it in her hand and marks the pick done. Returns the weapon id, or ''
// when the class is unknown, the weapon is missing from the catalogue or the pick is not due.
export function pickWeapon(state, cls, items) {
  const id = START_WEAPON[cls];
  if (!CLASSES[cls] || !items[id] || !pickDue(state, items)) return '';
  if (!Array.isArray(state.inv)) state.inv = [];
  if (!state.inv.includes(id)) state.inv.push(id);
  state.equip = { ...(state.equip || {}), weapon: id };
  state.wpick = cls;
  return id;
}
export const PICK_ORDER = CLASS_ORDER;
