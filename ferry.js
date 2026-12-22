// Home Quests: the ferry (economy G5, docs/plans/68-tools-ferry-gems.md). Behind flag('ferry'). A boat between Port
// Brine, Tidewatch Lighthouse and the Ember Rift, for a little AP and some gold. It only goes where she has already been
// by road, and it lands at once: nothing about a crossing is saved. The maths is in ferry-rules.js.
import { esc } from './util.js';
import { feature, flag, labAct, labCard, loaded, settingDefaults, settings, state, toast, withUndo } from './core.js';
import { r1 } from './rules.js';
import { closeTown, coin, ico, townExtra } from './town.js';
import { apf, arrive, canEnter } from './travel.js';
import { stopKeep } from './gather.js';
import { FERRY_STOPS, ferryFare, ferryOpen, ferryWhy, rounded } from './ferry-rules.js';

const on_ = () => flag('ferry') && FERRY_STOPS.every(id => PLACE[id]);
const pct = () => +(settings.ferryPct ?? 100) || 0;
const nameOf = id => PLACE[id]?.n || id;
const whyNot = to => {
  const m = state.map;
  const w = ferryWhy({ from: m.at, to, moving: !!m.to, visited: m.visited, ap: m.ap, gold: state.gold, pct: pct() });
  return w || (canEnter(to) ? '' : 'new');
};
const whyTxt = (w, f) =>
  ({
    road: 'Finish your current journey first.',
    new: 'Reach it by road once, then the ferry will take you.',
    ap: `You have ${apf(state.map.ap)} AP.`,
    gold: `You have ${state.gold.toLocaleString()} gold.`,
  })[w] || (f ? '' : 'The ferry does not sail there.');
const sailBtn = to => {
  const f = ferryFare(state.map.at, to, pct()),
    w = whyNot(to);
  return `<button class="qb ghost" data-sail="${to}" ${w ? 'disabled' : ''}>Sail · ${apf(f.ap)} AP + ${coin(f.gold)}</button>`;
};

// The trips from where she stands, one row a stop
function trips() {
  return FERRY_STOPS.filter(id => id !== state.map.at)
    .map(id => {
      const w = whyNot(id),
        found = state.map.visited.includes(id);
      return `<div class="srow">${ico('ferry')}<div class="si"><b>${esc(found ? nameOf(id) : '???')}</b><span>${esc(w ? whyTxt(w, 1) : 'The boat is ready')}</span></div>${found ? sailBtn(id) : ''}</div>`;
    })
    .join('');
}
// The card on the Map tab at each stop (Port Brine also has it in the town, on its docks)
export function ferryCard() {
  if (
    !loaded ||
    !on_() ||
    state.map.to ||
    !ferryFare(
      state.map.at,
      FERRY_STOPS.find(id => id !== state.map.at),
    )
  )
    return '';
  return `<div class="card fcard"><header>${ico('ferry', 24)}<h2>The ferry</h2></header><div class="body">${trips()}</div></div>`;
}
// On the card of a place she is looking at: the boat, when it goes there from here
export function ferryLine(id) {
  const f = loaded && on_() && ferryFare(state.map.at, id, pct());
  if (!f || state.map.to || !state.map.visited.includes(id)) return '';
  const w = whyNot(id);
  return `<div class="ferryline"><p class="sub">${ico('ferry', 18)} The ferry sails there.${w ? ` ${esc(whyTxt(w, f))}` : ''}</p>${sailBtn(id)}</div>`;
}
// Its way over the water, on the painted map: [[x, y], ...] a hop, once both ends are found
export const ferryWays = () => (loaded && on_() ? ferryOpen(state.map.visited).map(h => rounded(h.sea)) : []);

function sail(to) {
  if (!loaded || !on_()) return;
  const m = state.map,
    f = ferryFare(m.at, to, pct()),
    w = whyNot(to);
  if (w) return toast(whyTxt(w, f));
  withUndo(() => {
    stopKeep(); // leaving a gathering spot: AP put toward the next unit go back to the pool first
    m.ap = r1(Math.max(0, m.ap - f.ap));
    state.gold -= f.gold;
    state.log.unshift({ t: `Took the ferry to ${nameOf(to)}`, xp: 0, prof: null, ts: Date.now(), gold: -f.gold });
    m.route = [];
    m.to = to;
    m.prog = 0;
    m.off = 0;
    closeTown();
    arrive();
  });
}

export function init() {
  feature('ferry', 'Map: a ferry between Port Brine, Tidewatch and the Ember Rift, for places already found (plan 68)');
  settingDefaults({ ferryPct: 100 });
  townExtra(({ town, here }) =>
    on_() && here && FERRY_STOPS.includes(town) ? `<h3>The ferry</h3><div class="srows">${trips()}</div>` : '',
  );
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sail]');
    if (b && !b.disabled) sail(b.dataset.sail);
  });
  labCard(
    'The ferry',
    `<p class="sub">Turn on the ferry under Features in this tab first.</p><div class="row"><button class="ghost" data-labact="ferryAll">Find all three stops</button></div>`,
  );
  labAct('ferryAll', labDo =>
    labDo(() => {
      for (const id of FERRY_STOPS) if (PLACE[id] && !state.map.visited.includes(id)) state.map.visited.push(id);
      state.map.ap = 20;
      state.gold += 200;
    }, 'Port Brine, Tidewatch and the Ember Rift found, with 20 AP and 200 gold'),
  );
}
