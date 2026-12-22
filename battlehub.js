// Home Quests: the Battle screen (docs/plans/35-quest-types.md step 4, switch `battlehub`).
// Fights are things she does often, so they get a screen of their own: today's bounty, the monsters nearby and
// the hunting ground where she stands, and Cloudclimb Tower (switch `tower`). It opens from a big button on the Map and on the kid board's Play row;
// it is not a tab. With the switch on, "Monsters nearby" leaves the Quests tab and the Map's side panel.
// The rows and their buttons are combat.js's own (monRows, huntCard), so a fight starts the way it always did.
import { $, esc } from './util.js';
import { addView, feature, flag, loaded, onRender, state } from './core.js';
import { eliteCard, huntCard, monRows, towerCard } from './combat.js';
import * as combat from './combat.js';
import { raidFinish } from './raid.js';

export const hubOn = () => !!loaded && flag('battlehub');
const PIC = 'art/kid/qt-battle.png';
let view;

// how many monsters are about, for the button's second line
const nearLine = () => {
  const n = (state.enc || []).length;
  return n ? `${n} monster${n === 1 ? '' : 's'} nearby` : 'Bounty and hunting grounds';
};
// The big button on the Map (a card in the side panel) and the kid board's Play row (kid: a play card).
export function battleBtn(kid = false) {
  if (!hubOn()) return '';
  return kid
    ? `<a class="kplaycard bhplay" href="#battlehub"><img class="pix kidpic" src="${PIC}" alt="" width="64" height="64"><span class="kn">Battle</span></a>`
    : `<a class="card bhbtn" href="#battlehub"><img class="pix" src="${PIC}" alt="" width="48" height="48"><span><b>Battle</b><span class="sub">${esc(nearLine())}</span></span><span class="bhgo" aria-hidden="true">▸</span></a>`;
}

function draw() {
  const on = hubOn();
  // the nav link is there only while the screen is; the Quests tab's own monsters card steps aside
  document.querySelectorAll('#nav a[href="#battlehub"]').forEach(a => (a.hidden = !on));
  const mon = $('monCard');
  if (mon) mon.classList.toggle('bhgone', on);
  if (!on) {
    if (view.innerHTML) view.innerHTML = '';
    return;
  }
  let bounty = null;
  try {
    bounty = typeof combat.bountyBoardLine === 'function' ? combat.bountyBoardLine() : null;
  } catch (e) {
    console.warn('bounty line', e);
  }
  const hunt = flag('classes') ? huntCard() : '';
  view.innerHTML = `<div class="bhwrap">
 <div class="bhhead"><img class="pix" src="${PIC}" alt="" width="64" height="64"><div><h2>Battle</h2><p class="sub">Fights pay XP, gold and gear. They never pay Stars.${bounty ? ` ${esc(bounty.text)}.` : ''}</p></div></div>
 ${raidFinish()}
 <div class="card"><header><img class="pix" src="art/icons/fang.png" alt="" width="24" height="24"><h2>Monsters nearby</h2><span class="badge">${state.wins ? `${state.wins} defeated` : 'New each day'}</span></header><div class="body">${monRows()}</div></div>
 ${eliteCard(true)}
 ${towerCard()}
 ${
   hunt ||
   (flag('classes')
     ? `<div class="card"><header><h2>Hunting ground</h2></header><div class="body"><p class="sub">You can hunt at any place outside a town. Travel to one on the map, then come back here.</p><div class="row"><a class="qb qtlink" href="#map">Open the Map</a></div></div></div>`
     : '')
 }
</div>`;
}

export function init() {
  feature('battlehub', 'Battle screen: bounty, monsters nearby and hunting in a place of their own (plan 35)');
  view = addView('battlehub', 'Battle');
  onRender(draw);
}
