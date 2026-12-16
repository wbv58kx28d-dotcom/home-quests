// Home Quests: kid mode (kid reward loop step 5).
// A character flagged `kid` (Admin > Edit > "This is a kid") gets a simpler screen: fewer tabs, bigger
// buttons, the savings goal at the top of the board, and no grown-up screens. On a parent's sign-in the
// grown-up screens (Admin, Test lab, Map editor, Quest Creator) and "Playing as" ask for a 4-digit PIN.
// The PIN is a speed bump for a young child on a shared device, NOT security: anyone can read it in the
// browser's developer tools. firestore.rules (isOwner) is the real lock, and a kid's own login never gets
// the grown-up screens at all.
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $ } from './util.js';
import {
  active,
  adminCard,
  chars,
  fs,
  isKid,
  isOwner,
  labAct,
  loaded,
  onLoadChar,
  onReady,
  onRender,
  settings,
  state,
  toast,
} from './core.js';
import { goalBlock } from './treasure.js';

const GATED = ['admin', 'lab', 'mapedit', 'creator'];
const UNLOCK_MS = 10 * 60e3;
let grownUntil = 0,
  tries = 0,
  lockedUntil = 0,
  pinFor = null; // what to do once the PIN is right

const unlocked = () => Date.now() < grownUntil;
const kidOn = () => isKid() && !unlocked();
async function pinHash(pin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hq-kidpin|' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// ---------- the PIN pad ----------
function askPin(then) {
  pinFor = then;
  const ov = $('pinOv');
  const has = !!settings.kidPin;
  $('pinBody').innerHTML = has
    ? `<p>Grown-ups only. Enter the 4-digit PIN.</p>
       <input id="pinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]*" aria-label="Grown-up PIN">
       <p class="err" id="pinErr" role="alert"></p>
       <div class="row"><button type="button" class="go" id="pinOk">Unlock</button><button type="button" class="ghost" id="pinNo">Cancel</button></div>`
    : `<p>Grown-up screens. No PIN has been set yet, so anyone can open them.</p><p class="sub">Set one in Admin, under Grown-up PIN.</p>
       <div class="row"><button type="button" class="go" id="pinOk">Continue</button><button type="button" class="ghost" id="pinNo">Cancel</button></div>`;
  ov.hidden = false;
  ($('pinIn') || $('pinOk')).focus();
}
function closePin() {
  $('pinOv').hidden = true;
  pinFor = null;
}
async function tryPin() {
  if (!settings.kidPin) return pass();
  if (Date.now() < lockedUntil) {
    $('pinErr').textContent = 'Too many tries. Wait a minute.';
    return;
  }
  const v = $('pinIn').value.trim();
  if ((await pinHash(v)) === settings.kidPin) return pass();
  tries++;
  if (tries >= 5) {
    tries = 0;
    lockedUntil = Date.now() + 60e3;
  }
  $('pinErr').textContent = "That's not it.";
  $('pinIn').value = '';
  $('pinIn').focus();
}
function pass() {
  grownUntil = Date.now() + UNLOCK_MS;
  tries = 0;
  const f = pinFor;
  closePin();
  if (f) f();
  renderKid();
}

// ---------- gate the grown-up screens ----------
function gate() {
  const h = location.hash.slice(1);
  if (!loaded || !GATED.includes(h)) return;
  if (unlocked()) {
    grownUntil = Date.now() + UNLOCK_MS; // using the grown-up screens keeps them open
    return;
  }
  if (!isKid()) return;
  location.hash = 'board';
  if (isOwner) askPin(() => (location.hash = h));
}

function renderKid() {
  const on = kidOn();
  document.documentElement.classList.toggle('kidmode', on);
  $('kidGrown').hidden = !(isOwner && isKid());
  $('kidGrown').textContent = on ? 'Grown-up' : 'Back to kid mode';
  $('kidGoal').hidden = !on;
  if (on)
    $('kidGoal').innerHTML =
      `<div class="body">${goalBlock(state.stars || 0)}<a class="btnlink" href="#treasure">Open the Treasure Shop</a></div>`;
}

function renderPinAdmin(body) {
  if (body.contains(document.activeElement)) return;
  body.innerHTML = `<p class="sub">Asked before Admin, the Test lab, the Map editor, the Quest Creator and "Playing as" while a kid's hero is being played on this sign-in. It keeps a young child out; it is not a password, so don't reuse one.</p>
   <p>${settings.kidPin ? '<b>A PIN is set.</b>' : '<b>No PIN yet.</b> The grown-up screens open without one.'}</p>
   <div class="row"><input id="pinNew" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="4 digits" aria-label="New grown-up PIN" style="max-width:140px"><button type="button" id="pinSave">${settings.kidPin ? 'Change PIN' : 'Set PIN'}</button>${settings.kidPin ? '<button type="button" class="ghost" id="pinClear">Remove PIN</button>' : ''}</div>`;
}
function savePin(hash) {
  setDoc(doc(fs, 'meta', 'settings'), { ...settings, kidPin: hash })
    .then(() => toast(hash ? 'Grown-up PIN saved' : 'Grown-up PIN removed'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}

export function init() {
  // markup this feature adds: the PIN pad, the header button and the goal strip on the board
  const ov = document.createElement('div');
  ov.id = 'pinOv';
  ov.hidden = true;
  ov.innerHTML = `<div class="card pinbox" role="dialog" aria-modal="true" aria-labelledby="pinTitle"><header><h2 id="pinTitle">Grown-up check</h2></header><div class="body" id="pinBody"></div></div>`;
  document.body.append(ov);
  const gb = document.createElement('button');
  gb.type = 'button';
  gb.id = 'kidGrown';
  gb.className = 'ghost mini';
  gb.hidden = true;
  $('switchBox').after(gb);
  const kg = document.createElement('div');
  kg.id = 'kidGoal';
  kg.className = 'card';
  kg.hidden = true;
  $('v-board').prepend(kg);
  const tb = document.createElement('a');
  tb.href = '#treasure';
  tb.className = 'kidonly';
  tb.innerHTML = '<span class="tbstar" aria-hidden="true">★</span>Treasure';
  document.querySelector('#tabbar a[href="#character"]').before(tb);

  onRender(renderKid);
  adminCard('aPinCard', 'Grown-up PIN', renderPinAdmin);
  onLoadChar(cid => {
    if (chars[cid]?.kid) grownUntil = 0; // handing the device to a kid locks the grown-up screens again
  });
  onReady(gate);
  addEventListener('hashchange', gate);
  labAct('kidlock', labDo =>
    labDo(() => {
      grownUntil = 0;
    }, 'Grown-up screens locked again (kid mode shows if this hero is a kid)'),
  );

  // switching heroes away from a kid's needs the PIN (capture runs before the select's own handler)
  document.addEventListener(
    'change',
    e => {
      const t = e.target;
      if (t.id !== 'switchSel' || !kidOn() || !isOwner) return;
      e.stopImmediatePropagation();
      const want = t.value;
      t.value = active;
      askPin(() => {
        t.value = want;
        t.dispatchEvent(new Event('change', { bubbles: true }));
      });
    },
    true,
  );
  document.addEventListener('click', e => {
    const id = e.target.closest('button')?.id;
    if (id === 'pinOk') tryPin();
    else if (id === 'pinNo') closePin();
    else if (id === 'kidGrown') {
      if (kidOn()) askPin(() => toast('Grown-up mode for 10 minutes'));
      else {
        grownUntil = 0;
        renderKid();
        if (GATED.includes(location.hash.slice(1))) location.hash = 'board';
        toast('Kid mode is back on');
      }
    } else if (id === 'pinSave' && isOwner) {
      const v = $('pinNew').value.trim();
      if (!/^\d{4}$/.test(v)) {
        toast('The PIN needs exactly 4 digits');
        return;
      }
      pinHash(v).then(savePin);
    } else if (id === 'pinClear' && isOwner) savePin('');
  });
  document.addEventListener('keydown', e => {
    if ($('pinOv').hidden) return;
    if (e.key === 'Escape') closePin();
    else if (e.key === 'Enter' && e.target.id === 'pinIn') tryPin();
  });
}
