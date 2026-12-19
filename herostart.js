// Home Quests: the "Make your hero" card (docs/plans/38-make-your-hero.md). Behind flag('herostart'). A brand new
// hero (no XP, state.made 0) is asked once on load to pick a name and a look, with her hero kept in sight at the
// top of the card while she scrolls the looks. When she taps Next the starting weapon pick (firstweapon.js) comes
// up, and the intro tour (parent.js) after that: both wait while heroDue() is true. Rules in herostart-rules.js.
import { $, esc } from './util.js';
import { stateDefaults, lvlFrom } from './rules.js';
import {
  active,
  feature,
  flag,
  lab,
  onLoadChar,
  onRender,
  profile,
  render,
  save,
  settings,
  state,
  toast,
} from './core.js';
import { mo, ov } from './board.js';
import { looksHtml, setDraft } from './creator.js';
import { cleanName, makeDue, markMade } from './herostart-rules.js';

// put off without finishing (a tap beside the card, Escape): not again until the hero is loaded again
const later = new Set();
let open = false,
  look = null;

// the card is waiting for this hero: other first-run cards hold back until it is done or put off
export const heroDue = () => flag('herostart') && !!active && !!state && !later.has(active) && makeDue(state);

function draw() {
  mo.innerHTML = `<div class="hsmake"><div class="hstop">
   <div class="lprev hsprev" id="hsPrev">${heroSvg(look, 112, false)}</div>
   <div class="hshead"><h2>Make your hero</h2><p class="sub">This is you in the game. Pick how your hero looks. You can change it later on the Me tab.</p>
    <label>Hero name<input id="hsName" maxlength="30" value="${esc(profile.name)}" autocomplete="off"></label>
    <button type="button" class="ghost mini" id="hsRandom">Surprise me</button></div>
  </div>
  <div class="hsopts" id="hsOpts">${opts()}</div>
  <div class="hsfoot"><button type="button" class="go" id="hsDone">${flag('firstweapon') && flag('classes') ? 'Next: choose your weapon' : "That's my hero!"}</button></div></div>`;
}
// first look: free of level locks except for what a new hero has (she is level 1)
const opts = () => looksHtml(look, lvlFrom(state.xp).c, false);
function redraw() {
  $('hsPrev').innerHTML = heroSvg(look, 112, false);
  const box = $('hsOpts'),
    y = box.scrollTop;
  box.innerHTML = opts();
  box.scrollTop = y;
}
const busy = () =>
  document.body.classList.contains('whoon') ||
  ov.classList.contains('on') ||
  !!document.getElementById('tourSpot')?.classList.contains('on') ||
  ['town', 'battle', 'cookOv'].some(id => document.getElementById(id) && !document.getElementById(id).hidden);
function maybe() {
  if (open || !heroDue() || busy()) return;
  open = true;
  look = normLook(profile.look);
  draw();
  ov.classList.add('on', 'hsov');
  $('hsDone').focus({ preventScroll: true });
}
function close() {
  open = false;
  ov.classList.remove('on', 'hsov');
}
function done() {
  const nm = cleanName($('hsName').value);
  if (nm) profile.name = nm;
  profile.look = { ...look };
  setDraft(null); // the Me tab's look editor starts again from the new look
  markMade(state);
  close();
  save();
  toast(`Welcome, ${profile.name}!${lab ? ' (Test lab)' : ''}`);
  render(); // the weapon pick and then the tour come next
}

export function init() {
  feature('herostart', 'Make your hero: a new hero picks a name and look first, then the weapon pick and tour');
  stateDefaults({ made: 0 });
  onLoadChar(cid => {
    open = false;
    later.delete(cid);
    setTimeout(maybe, 150);
  });
  onRender(() => {
    if (open && !ov.classList.contains('on')) close(); // closed by moving to another screen: comes back
    maybe();
  });
  const putOff = () => {
    if (!open) return;
    if (!mo.querySelector('.hsmake')) return close(); // another card had taken its place
    later.add(active);
    close();
    render(); // the weapon pick still comes up
  };
  ov.addEventListener('click', e => e.target === ov && putOff());
  document.addEventListener('keydown', e => e.key === 'Escape' && putOff());
  document.addEventListener('click', e => {
    if (!open || !e.target.closest('.hsmake')) return;
    const b = e.target.closest('[data-look]');
    if (b && !b.disabled) {
      const [slot, id] = b.dataset.look.split(':');
      look = normLook({ ...look, [slot]: id });
      return redraw();
    }
    if (e.target.closest('#hsRandom')) {
      const l = lvlFrom(state.xp).c;
      LOOK_SLOTS.forEach(([slot]) => {
        let ok = LOOK[slot].filter(o => settings.unlockAll || o[2] <= l);
        if (slot === 'skin') ok = ok.filter(o => skinOk(o, look.race));
        look[slot] = ok[Math.floor(Math.random() * ok.length)][0];
      });
      look = normLook(look);
      return redraw();
    }
    if (e.target.closest('#hsDone')) done();
  });
  document.addEventListener('hq-heroes', () => open && redraw());
}
