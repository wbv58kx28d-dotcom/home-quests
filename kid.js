// Home Quests: Kid mode (stream A, kid rewards step 5): a simpler board for a kid's hero (big pictures,
// few words, the savings bar up top) and a parent PIN on the grown-up screens while a kid's hero is played.
//
// The PIN is a speed bump for a 7-year-old on a shared tablet, not security. Its hash sits in meta/settings,
// which everyone on the family list can read. The real lock is the Firestore rules (isOwner()): only a
// grown-up's account can change settings, the shop or answer requests, whatever this screen shows.
import { kidTiles, hashPin, pinMatches, pinValid, unlockUntil, unlockedNow } from './kid-rules.js';
import { needsCheck } from './rules.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  adminCard,
  chars,
  feature,
  flag,
  fs,
  houseQuests,
  isKid,
  isOwner,
  lab,
  labAct,
  labCard,
  labFlags,
  loaded,
  myQuests,
  onLoadChar,
  onReady,
  onRender,
  render,
  sceneLine,
  setLabFlags,
  settingDefaults,
  settings,
  stars,
  state,
  toast,
  views,
} from './core.js';
import { chainAvail, dailyList } from './board.js';
import { kidGoalInfo } from './treasure.js';

// ---------- lock state ----------
const KEY = 'hq-kid-unlock';
let unlockT = 0,
  full = false,
  lastCid = '';
try {
  unlockT = +sessionStorage.getItem(KEY) || 0;
} catch (e) {}
// kid mode: the feature is on and the hero being played is ticked as a kid
export const kidOn = () => !!loaded && flag('kid') && isKid();
// grown-up screens wait for the PIN: kid mode is on and nobody has unlocked lately
export const kidLocked = () => kidOn() && !unlockedNow(unlockT, Date.now());
// owner-only views plus the Quest Creator (custom quests pay Stars; kid-proposed quests come later)
const grownViews = () => ['admin', 'lab', 'mapedit', 'creator', ...views.filter(v => v.owner).map(v => v.id)];

function setUnlock(t) {
  unlockT = t;
  try {
    if (t) sessionStorage.setItem(KEY, String(t));
    else sessionStorage.removeItem(KEY);
  } catch (e) {}
}
function unlock() {
  const min = Math.round(+settings.kidUnlockMin) || 30;
  setUnlock(unlockUntil(Date.now(), min));
  render();
  toast(`Grown-up screens are open for ${min} minutes.`);
}
function lockNow(quiet) {
  setUnlock(0);
  full = false;
  render();
  guard();
  if (!quiet) toast('Locked for kids.');
}
// leaving a grown-up screen's hash for the board when it's locked; the PIN takes you back
function guard() {
  if (!kidLocked()) return;
  const h = location.hash.slice(1);
  if (!grownViews().includes(h) || (h === 'lab' && lab)) return;
  location.hash = 'board';
  askPin(() => (location.hash = h));
}

// ---------- the PIN box ----------
let pinThen = null,
  fails = 0,
  waitTill = 0;
function pinBox() {
  if ($('kidPin')) return $('kidPin');
  const d = document.createElement('div');
  d.id = 'kidPin';
  d.className = 'kidpin';
  d.hidden = true;
  d.innerHTML = `<form class="card" role="dialog" aria-modal="true" aria-labelledby="kidPinH" novalidate>
 <header><span aria-hidden="true">🔒</span><h2 id="kidPinH">Grown-ups only</h2></header>
 <div class="body"><p class="sub" id="kidPinMsg"></p>
  <input id="kidPinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Grown-up PIN">
  <div class="row"><button class="go" id="kidPinGo">Unlock</button><button type="button" class="ghost" data-kidpinx>Cancel</button></div>
 </div></form>`;
  document.body.append(d);
  d.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const msg = $('kidPinMsg');
    if (Date.now() < waitTill) {
      msg.textContent = `Too many tries. Wait ${Math.ceil((waitTill - Date.now()) / 1000)} seconds.`;
      return;
    }
    const v = $('kidPinIn').value.trim();
    if (await pinMatches(v, settings.kidPin)) {
      fails = 0;
      const then = pinThen;
      closePin();
      unlock();
      then?.();
      return;
    }
    $('kidPinIn').value = '';
    if (++fails >= 3) {
      fails = 0;
      waitTill = Date.now() + 30e3;
      msg.textContent = 'That PIN is not right. Wait 30 seconds before trying again.';
    } else msg.textContent = 'That PIN is not right. Try again.';
    d.querySelector('form').classList.remove('shake');
    void d.offsetWidth;
    d.querySelector('form').classList.add('shake');
  };
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-kidpinx]')) closePin();
  });
  d.addEventListener('keydown', e => {
    if (e.key === 'Escape') closePin();
  });
  return d;
}
function askPin(then) {
  const d = pinBox(),
    has = !!settings.kidPin;
  pinThen = then || null;
  $('kidPinMsg').textContent = has
    ? 'Type the grown-up PIN to open this.'
    : 'No grown-up PIN is set yet, so this opens without one. Set a PIN in Admin, on the Kid mode card.';
  $('kidPinIn').hidden = !has;
  $('kidPinIn').value = '';
  d.hidden = false;
  (has ? $('kidPinIn') : $('kidPinGo')).focus();
}
function closePin() {
  const d = $('kidPin');
  if (d) d.hidden = true;
  pinThen = null;
}

// ---------- the kid board ----------
// pictures, first that exists: kid-mode art for this quest (art/kid/<quest id>.png), kid-mode art for its
// kind (art/kid/<icon>.png), the matching Pixel Lab icon, the board's little drawn sprite.
// docs/KID-MODE-ART.md lists the art; add each file's name here when it lands in art/kid/.
const KID_ART = new Set([
  'hearth',
  'fellow',
  'lore',
  'bard',
  'tink',
  'cook',
  'iron',
  'walk',
  'road',
  'dish',
  'boss',
  'board',
  's-k',
  's-b',
  's-l',
  's-bd',
  's-g',
  's-bg',
  's-pz',
  's-art',
]);
const ICON = {
  lore: 'book',
  bard: 'lute',
  cook: 'pot',
  tink: 'gear',
  fellow: 'heart',
  walk: 'boots',
  iron: 'fist',
  road: 'compass',
  boss: 'dragon',
};
function pic(icon, prof, qid) {
  if (qid && KID_ART.has(qid))
    return `<img class="pix kidpic" src="art/kid/${esc(qid)}.png" alt="" width="64" height="64">`;
  if (KID_ART.has(icon)) return `<img class="pix kidpic" src="art/kid/${icon}.png" alt="" width="64" height="64">`;
  if (ICON[icon]) return `<img class="pix kidpic" src="art/icons/${ICON[icon]}.png" alt="" width="64" height="64">`;
  return `<span class="kidpic">${spr(ART[icon] ? icon : 'board', 56, PROF[prof]?.c)}</span>`;
}
const BTN = { daily: 'data-daily', rep: 'data-rep', step: 'data-step' };
// a quest row (docs/UI-STYLE.md "Kid board"): picture, name, Star line and a big round button on the right.
// waiting = done but its Stars wait for a grown-up's check
const rowState = (t, waiting) => (t.done ? (t.check ? 'wait' : 'ok') : waiting.has(t.n) ? 'wait' : '');
function rowHtml(t, st) {
  const pic_ = pic(t.icon, t.prof, t.qid);
  if (st === 'wait')
    return `<div class="krow wait">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span><span class="km">A grown-up will check</span></span><span class="kbtn" aria-label="Waiting for a check"></span></div>`;
  if (st === 'ok')
    return `<div class="krow done">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span><span class="km">Done${t.stars ? ` · ★ ${t.stars} earned` : ''}</span></span><span class="kbtn" aria-label="Done">✓</span></div>`;
  const star = t.stars ? `★ ${t.stars}${t.check ? ' after a check' : ''}` : t.of ? esc(t.of) : 'Tap when done';
  return `<button type="button" class="krow" ${BTN[t.kind]}="${esc(t.id)}">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span><span class="km">${star}</span></span><span class="kbtn" aria-hidden="true">✓</span></button>`;
}
function savingsHtml() {
  const g = kidGoalInfo();
  const coming = g.checkN ? `<p class="kidwait">${g.checkN} ★ coming after a grown-up checks</p>` : '';
  if (!g.item)
    return `<div class="card kidcard kidsave"><div class="body kgoal"><span class="kidgic kstarpic" aria-hidden="true">★</span>
 <div class="kgt"><div class="kgl">Your Stars</div><div class="kidbig">${g.stars.toLocaleString()}</div>
 <a class="btnlink go" href="#treasure">Pick a treasure to save for</a>${coming}</div></div></div>`;
  return `<a class="card kidcard kidsave" href="#treasure"><div class="body kgoal"><span class="kidgic" aria-hidden="true">${esc(g.item.icon || '🎁')}</span>
 <div class="kgt"><div class="kgl">Saving for</div><div class="kidgnm">${esc(g.item.name)}</div>
 <div class="kgrow"><div class="bar kidbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.pct}" aria-label="Savings for ${esc(g.item.name)}"><i style="width:${g.pct}%"></i></div><span class="kidbig">${Math.min(g.stars, g.cost)}/${g.cost}</span></div>
 <p class="kidleft">${g.ready ? 'You did it! Go get it' : `${g.left} more ★ to go!`}</p>${coming}</div></div></a>`;
}
function renderKid() {
  const box = $('kidBoard');
  if (!box) return;
  const on = kidOn();
  box.hidden = !on;
  if (!on) {
    box.innerHTML = '';
    return;
  }
  const lockBtn = !isOwner
    ? ''
    : kidLocked()
      ? '<button type="button" class="ghost mini" data-kidunlock>🔒 Grown-ups</button>'
      : '<button type="button" class="ghost mini" data-kidlock>Lock for kids</button>';
  const foot = `<div class="kidfoot"><button type="button" class="linkish" data-kidfull>${full ? 'Back to the big pictures' : 'Show the whole board'}</button>${lockBtn}</div>`;
  if (full) {
    box.innerHTML = foot;
    return;
  }
  const all = [...myQuests(), ...houseQuests()];
  const chains = all
    .filter(q => (q.type === 'chain' || q.type === 'once') && (state.prog[q.id] || []).length < q.steps.length)
    .map(q => {
      const { next, boss, nonBoss } = chainAvail(q);
      return next.length ? { q, step: next[0] } : boss && !nonBoss.length ? { q, step: boss, boss: true } : null;
    })
    .filter(Boolean);
  const dailies = dailyList().map(d =>
    d.road ? { ...d, n: 'March to ' + (PLACE[state.map.to]?.n || 'the next town') } : d,
  );
  const tiles = kidTiles({
    dailies,
    repeats: all.filter(q => q.type === 'repeat'),
    chains,
    done: state.daily.done,
    stars,
    check: prof => needsCheck(prof, isKid()),
  });
  const waiting = new Set(kidGoalInfo().checkNames || []);
  const st = tiles.map(t => rowState(t, waiting));
  const doneN = st.filter(x => x === 'ok').length,
    waitN = st.filter(x => x === 'wait').length,
    left = tiles.length - doneN - waitN;
  // the pet's nudge on the banner; a generic line until a pet says something
  $('sceneBubble').textContent =
    sceneLine() ||
    (!tiles.length
      ? 'Ask a grown-up for a quest!'
      : left
        ? `${left} more quest${left > 1 ? 's' : ''} today. You've got this!`
        : 'All done today! Time for an adventure?');
  box.innerHTML = `${savingsHtml()}
 <div class="khead"><h2 class="kidh">Today</h2><span class="kcount">${doneN + waitN} of ${tiles.length}</span></div>
 ${tiles.length ? `<div class="segbar" aria-hidden="true">${st.map(x => `<i class="${x}"></i>`).join('')}</div>` : ''}
 <div class="krows">${tiles.map((t, i) => rowHtml(t, st[i])).join('') || '<p class="empty">Nothing to do yet. Ask a grown-up for a quest!</p>'}</div>
 <h2 class="kidh">Play</h2>
 <div class="kplay">
  <a class="kplaycard" href="#map">${pic('road')}<span class="kn">Adventure</span></a>
  <a class="kplaycard" href="#treasure"><span class="kidpic kidstar" aria-hidden="true">★</span><span class="kn">Treasure</span></a>
 </div>${foot}`;
}

// the grown-up links follow the lock (nav.js hides the owner-only ones from everyone else already)
function renderLock() {
  const on = kidOn(),
    lk = kidLocked();
  document.body.classList.toggle('kid', on);
  document.body.classList.toggle('kidlock', lk);
  document.body.classList.toggle('kidfull', on && full);
  document.querySelectorAll('#navAdmin,#navLab,#navEdit,#nav a[data-owner]').forEach(a => (a.hidden = !isOwner || lk));
  const cr = document.querySelector('#nav a[href="#creator"]');
  if (cr) cr.hidden = lk;
}

// ---------- Admin ----------
function drawAdmin(body) {
  if (!body.dataset.init) {
    body.dataset.init = '1';
    body.innerHTML = `<p class="sub">Heroes ticked "This is a kid" in Characters get a simple board: big pictures, few words and their savings bar on top. While a kid's hero is being played, grown-up screens (Admin, Test lab, Map editor, Quest Creator, answering requests, switching to a grown-up's hero) ask for this PIN.</p>
 <p class="sub">The PIN is a speed bump for a shared tablet, not a lock: only grown-ups' accounts can change anything, whatever the screen shows.</p>
 <p id="aKidState" style="margin:10px 0"></p>
 <form id="aKidPin" class="row" novalidate><label>New PIN (4 to 6 digits)<input id="aKidPinIn" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"></label><button class="go">Set PIN</button><button type="button" class="ghost" id="aKidPinDel">Remove PIN</button></form>
 <div class="row" style="margin-top:10px"><label>Grown-up screens stay open for (minutes)<input id="aKidMin" type="number" min="1" max="240"></label></div>`;
    $('aKidPin').onsubmit = async e => {
      e.preventDefault();
      const v = $('aKidPinIn').value.trim();
      if (!pinValid(v)) {
        toast('Use 4 to 6 digits.');
        return;
      }
      saveSet({ kidPin: await hashPin(v) }, 'PIN set.');
      $('aKidPinIn').value = '';
    };
    $('aKidPinDel').onclick = () => saveSet({ kidPin: '' }, 'PIN removed.');
    $('aKidMin').onchange = e =>
      saveSet({ kidUnlockMin: Math.max(1, Math.min(240, Math.round(+e.target.value) || 30)) }, 'Saved.');
  }
  const kids = Object.values(chars)
    .filter(c => c.kid)
    .map(c => c.name);
  $('aKidState').innerHTML = [
    flag('kid') ? '<b>Kid mode is on.</b>' : '<b>Kid mode is off.</b> Turn it on in Features.',
    settings.kidPin ? 'A PIN is set.' : 'No PIN yet.',
    kids.length ? `Kids: ${kids.map(esc).join(', ')}.` : 'No hero is ticked as a kid yet.',
  ].join(' ');
  if (document.activeElement !== $('aKidMin')) $('aKidMin').value = Math.round(+settings.kidUnlockMin) || 30;
}
function saveSet(o, msg) {
  if (!isOwner) return;
  setDoc(doc(fs, 'meta', 'settings'), o, { merge: true })
    .then(() => toast(msg))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature('kid', 'Kid mode: a simple board for kids and a PIN on grown-up screens');
  settingDefaults({ kidPin: '', kidUnlockMin: 30 });
  const box = document.createElement('div');
  box.id = 'kidBoard';
  box.className = 'kidboard';
  box.hidden = true;
  $('v-board').prepend(box);
  onRender(renderLock, 'before');
  onRender(renderKid);
  adminCard('aKid', 'Kid mode', drawAdmin);
  addEventListener('hashchange', guard);
  onReady(guard);
  // switching to a kid's hero locks again; a reload of the same hero doesn't
  onLoadChar(cid => {
    if (cid !== lastCid && chars[cid]?.kid && unlockT) setUnlock(0);
    if (cid !== lastCid) full = false;
    lastCid = cid;
  });
  // switching from a kid's hero to a grown-up's asks for the PIN (capture: runs before creator.js's handler)
  document.addEventListener(
    'change',
    e => {
      const s = e.target;
      if (s.id !== 'switchSel' || !kidLocked() || chars[s.value]?.kid) return;
      const to = s.value;
      e.stopImmediatePropagation();
      s.value = active;
      askPin(() => {
        s.value = to;
        s.dispatchEvent(new Event('change', { bubbles: true }));
      });
    },
    true,
  );
  document.addEventListener('click', e => {
    if (!loaded) return;
    if (e.target.closest('[data-kidfull]')) {
      full = !full;
      render();
      if (!full) $('kidBoard')?.scrollIntoView({ block: 'start' });
    } else if (e.target.closest('[data-kidunlock]')) askPin();
    else if (e.target.closest('[data-kidlock]')) lockNow();
  });
  labCard(
    'Kid mode',
    `<p class="sub">See the game the way a kid does: kid mode on in this tab, this hero treated as a kid. Lock and unlock try the PIN box without waiting for the timer.</p>
 <div class="row"><button type="button" data-labact="kidme">Play this hero in kid mode</button><button type="button" data-labact="kidlocknow">Lock grown-up screens</button><button type="button" class="ghost" data-labact="kidopen">Unlock without the PIN</button></div>`,
  );
  labAct('kidme', labDo =>
    labDo(() => {
      setLabFlags({ ...labFlags, kid: true });
      const c = chars[active];
      if (c) c.kid = true;
      setUnlock(0);
    }, 'Kid mode on for this hero in this tab. Grown-up screens are locked; the Test lab stays open.'),
  );
  labAct('kidlocknow', () => lockNow());
  labAct('kidopen', () => {
    setUnlock(unlockUntil(Date.now(), 30));
    render();
    toast('Unlocked for 30 minutes');
  });
}
