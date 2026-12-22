// Home Quests: the purse bar (plan 71, switch `purse`): gold, AP and Stars along the top of every screen, towns,
// shops, fights and dialogs included. purse.css makes the room for it.
import { $ } from './util.js';
import { feature, flag, loaded, onRender, onSave, state } from './core.js';
import { AP } from './travel.js';
import { purseHtml, purseItems } from './purse-rules.js';

let shown = '';
function draw() {
  const on = loaded && flag('purse');
  document.body.classList.toggle('purse', on);
  $('purse').hidden = !on;
  if (!on) return;
  const html = purseHtml(purseItems(state, AP.cap()));
  if (html === shown) return;
  $('purse').innerHTML = shown = html;
}

export function init() {
  feature('purse', 'Gold, AP and Stars always showing along the top');
  onRender(draw);
  // some screens (a fight, a shop) save without drawing the page behind them
  onSave(draw);
}
