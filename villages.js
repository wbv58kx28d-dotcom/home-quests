// Main towns and villages (docs/plans/69-towns-villages.md, switch `villages`). Every main town gets all seven workshops,
// and a camp or landmark near something to gather gets the one workshop that uses it. Both make tier 1 only; tiers 2
// and 3 stay with the speciality towns (WORKSHOP_AT in shop.js, beside VILLAGES).
import { withBasics, workshopsIn } from './craft-rules.js';
import { feature, flag } from './core.js';

export const villagesOn = () => flag('villages') && flag('craft');
// a village's workshops, or null when the place isn't one (or the switch is off)
export const villageAt = id => (villagesOn() && PLACE[id] && PLACE[id].k !== 'town' && VILLAGES[id]) || null;
// the workshops at a place and the highest recipe tier each makes there: {kitchen: 1, forge: 3}
export const benches = id =>
  withBasics(
    workshopsIn(id, WORKSHOP_AT),
    villagesOn() && PLACE[id]?.k === 'town' ? Object.keys(WORKSHOPS) : villageAt(id) || [],
  );

export function init() {
  feature(
    'villages',
    'All seven workshops in every main town, and small villages with the workshop that suits what is gathered nearby (plan 69)',
  );
}
