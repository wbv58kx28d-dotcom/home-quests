// Home Quests: the starting weapon pick (docs/plans/37-first-weapon.md). Behind flag('firstweapon'), and it
// needs flag('classes'): bows and staffs only exist with class battles on. A hero who owns no weapon gets a
// "Choose your weapon" card once on load: sword, bow or staff, shown in her own hero's hands. The pick is the
// class (Knight, Ranger, Mage); the tier 1 weapon is free and goes straight into her hand. Rules in
// firstweapon-rules.js; the save key is state.wpick (STATE_V 19).
import { stateDefaults } from './rules.js';
import { esc } from './util.js';
import { CLASSES } from './class-rules.js';
import { active, feature, feed, flag, lab, onLoadChar, onRender, profile, render, save, state, toast } from './core.js';
import { mo, ov } from './board.js';
import { heroDue } from './herostart.js';
import { PICK_LINE, PICK_ORDER, START_WEAPON, pickDue, pickWeapon } from './firstweapon-rules.js';

const on_ = () => flag('firstweapon') && flag('classes');
// put off without a pick: not again until the hero is loaded again
const later = new Set();
let open = false;

// her hero holding the weapon (the battle idle loop), or the weapon's icon while the art loads
function holding(id) {
  const url = typeof heroBattleStrip === 'function' ? heroBattleStrip(profile.look, id) : null;
  return url
    ? `<div class="bhero fwhero" style="background-image:url(${url})" role="img" aria-label=""></div>`
    : `<img class="pix fwicon" src="art/icons/${id}.png" alt="" width="96" height="96">`;
}
function draw() {
  mo.innerHTML = `<header><h2>Choose your weapon</h2></header><div class="body">
  <p>Every hero starts with one. The weapon you hold makes you a Knight, a Ranger or a Mage.</p>
  <div class="fwpick">${PICK_ORDER.map(k => {
    const C = CLASSES[k],
      id = START_WEAPON[k];
    return `<button type="button" class="pkind fwbtn" data-fwpick="${k}">${holding(id)}<b><img class="pix" src="art/icons/class_${k}.png" alt="" width="24" height="24"> ${esc(C.n)}</b><span class="fwwhat">${esc(ITEMS[id]?.n || id)}</span><span class="sub">${esc(PICK_LINE[k])}</span></button>`;
  }).join('')}</div>
  <p class="sub">You can try the others later: buy or craft another weapon and hold it to switch.</p>
 </div>`;
}
const busy = () =>
  heroDue() ||
  document.body.classList.contains('whoon') ||
  ov.classList.contains('on') ||
  !!document.getElementById('tourSpot')?.classList.contains('on') ||
  ['town', 'battle', 'cookOv'].some(id => document.getElementById(id) && !document.getElementById(id).hidden);
function maybe() {
  if (open || !on_() || !active || !state || later.has(active) || !pickDue(state, ITEMS) || busy()) return;
  open = true;
  draw();
  ov.classList.add('on');
  ov.querySelector('[data-fwpick]')?.focus();
}
function pick(k) {
  const id = pickWeapon(state, k, ITEMS);
  close();
  if (!id) return;
  save();
  feed(`picked up ${/^[aeiou]/i.test(ITEMS[id].n) ? 'an' : 'a'} ${ITEMS[id].n} and became a ${CLASSES[k].n}`, 0);
  toast(`${ITEMS[id].n} in hand. You're a ${CLASSES[k].n}!${lab ? ' (Test lab)' : ''}`);
  render();
}
function close() {
  open = false;
  ov.classList.remove('on');
}

export function init() {
  feature('firstweapon', 'Starting weapon: a new hero picks a free sword, bow or staff (needs Battles: classes)');
  stateDefaults({ wpick: '' });
  onLoadChar(cid => {
    open = false;
    later.delete(cid);
    setTimeout(maybe, 300);
  });
  onRender(() => {
    if (open && !ov.classList.contains('on')) open = false; // closed by moving to another screen: comes back
    maybe();
  });
  // put off by the player (a tap beside the card, Escape): not again until the hero is loaded again
  const putOff = () => {
    if (!open) return;
    if (!mo.querySelector('[data-fwpick]')) return void (open = false); // another card had taken its place
    later.add(active);
    close();
  };
  ov.addEventListener('click', e => e.target === ov && putOff());
  document.addEventListener('keydown', e => e.key === 'Escape' && putOff());
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fwpick]');
    if (b && open) pick(b.dataset.fwpick);
  });
  // her hero in the three poses once the battle art has loaded
  document.addEventListener('hq-battleheroes', () => open && draw());
}
