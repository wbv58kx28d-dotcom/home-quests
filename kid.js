// Home Quests: Kid mode (stream A, kid rewards step 5): a simpler board for a kid's hero (big pictures,
// few words, the savings bar up top) and a parent PIN on the grown-up screens while a kid's hero is played.
//
// The PIN is a speed bump for a 7-year-old on a shared tablet, not security. Its hash sits in meta/settings,
// which everyone on the family list can read. The real lock is the Firestore rules (isOwner()): only a
// grown-up's account can change settings, the shop or answer requests, whatever this screen shows.
import {
  PICS,
  PICS_LEN,
  hashPics,
  hashPin,
  kidTiles,
  picsMatch,
  picsValid,
  pinMatches,
  pinValid,
  unlockUntil,
  unlockedNow,
  whoNeeded,
  whoTiles,
} from './kid-rules.js';
import { chainDone, paySay, payWords, stepStarKey } from './rules.js';
import { TELL, tellStars } from './reading-rules.js';
import { readLine, readOn } from './reading.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { $, esc } from './util.js';
import {
  active,
  findQuest,
  adminCard,
  auth,
  chars,
  feature,
  flag,
  fs,
  houseQuests,
  isKid,
  checkFor,
  paceNow,
  isOwner,
  lab,
  labAct,
  labCard,
  labFlags,
  loadChar,
  loaded,
  myEmail,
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
  starsNow,
  payNow,
  capNow,
  now,
  dayStart,
  state,
  toast,
  views,
  lookOf,
  lean,
} from './core.js';
import { chainAvail, dailyList, foldOpen, goodLine, questBlocked, ticksOn } from './board.js';
import { partsOf, routinePic } from './routines-rules.js';
import { jar, kidGoalInfo, rewardPic } from './treasure.js';
import { colourOf } from './family.js';
import { raidLine } from './raid.js';
import { chmonLine } from './chmon.js';
import { palLine } from './pal.js';
// a namespace import: petBoardLine() is the pets stream's, and the line stays away until it exists
import * as pets from './pets.js';
// the same way for class battles: bountyBoardLine() is the combat stream's
import * as combat from './combat.js';
import { daysKid } from './days.js';
import { songKid } from './songbook.js';
import { pathsKid } from './paths.js';
const pathsKidSection = () =>
  (r => (r ? `<h2 class="kidh">Your paths</h2><div class="krows">${r}</div>` : ''))(pathsKid());
import { lessonKid } from './lessons.js';
import { thanksKid } from './thanks.js';
import { festKid } from './festival.js';
import { bookCard } from './book.js';
import { bySkill, pay, qtOn, typeCards } from './questtypes.js';
import { AP } from './travel.js';
import { battleBtn, hubOn } from './battlehub.js';
import { countLine, leftLine } from './questtypes-rules.js';
import { nextCard, nextOn } from './kidnext.js';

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

// ---------- Who's playing? (the picture sign-in, docs/UI-STYLE.md "Sign-in") ----------
// A grown-up signs in once on a shared device (Firebase remembers it). On a fresh visit with kid mode on, this
// screen asks who is playing: a kid taps her tile and her 3 secret pictures and plays her hero on the
// grown-up's sign-in; a grown-up's tile asks for the parent PIN. Like the PIN, a speed bump, not security.
const WHO = 'hq-who';
let whoSel = '',
  whoSeq = [],
  whoFails = 0,
  whoWait = 0,
  whoMust = false;
const picked = () => {
  try {
    return !!sessionStorage.getItem(WHO);
  } catch (e) {
    return false;
  }
};
const markPicked = on => {
  try {
    if (on) sessionStorage.setItem(WHO, '1');
    else sessionStorage.removeItem(WHO);
  } catch (e) {}
};
// a shared device: a kid's hero has been played here (or a grown-up ticked it in Admin), so each visit asks
// who's playing; a grown-up's own phone never sees the picker
const DEV = 'hq-kiddev';
const sharedDev = () => {
  try {
    return localStorage.getItem(DEV) === '1';
  } catch (e) {
    return false;
  }
};
const setSharedDev = on => {
  try {
    localStorage.setItem(DEV, on ? '1' : '0');
  } catch (e) {}
};
const kidPics = () => (settings.kidPics && typeof settings.kidPics === 'object' ? settings.kidPics : {});
// pictures, first that exists: the secret picture's own art (art/kid/pin-<id>.png), the matching icon
function picImg(p, size = 56, alt = '') {
  const src = KID_ART.has('pin-' + p[0]) ? `art/kid/pin-${p[0]}.png` : `art/icons/${p[2]}.png`;
  return `<img class="pix" src="${src}" alt="${esc(alt)}" width="${size}" height="${size}">`;
}
const PIC = Object.fromEntries(PICS.map(p => [p[0], p]));
function whoBox() {
  if ($('kidWho')) return $('kidWho');
  const d = document.createElement('div');
  d.id = 'kidWho';
  d.className = 'kidwho splash';
  d.hidden = true;
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-labelledby', 'kidWhoH');
  document.body.append(d);
  d.addEventListener('click', whoClick);
  d.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !whoMust) closeWho();
  });
  return d;
}
function drawWho() {
  const d = whoBox(),
    tiles = whoTiles(chars, myEmail),
    sel = tiles.find(t => t.id === whoSel),
    pics = kidPics();
  const tileHtml = t =>
    `<button type="button" class="whotile${t.id === whoSel ? ' on' : ''}" data-whotile="${esc(t.id)}" style="--mc:${colourOf(t.id)}" aria-pressed="${t.id === whoSel}">${heroSvg(lookOf(t.id), 56, false)}<span class="whonm">${esc(t.name)}</span><span class="wholv">Lv ${t.level}</span></button>`;
  let card = '';
  if (sel && sel.kid && pics[sel.id]) {
    const wait = Date.now() < whoWait;
    card = `<div class="card whopics"><div class="body">
  <p class="whohi" id="kidWhoMsg">${wait ? 'Oops! Wait a little, then try again.' : `Hi ${esc(sel.name)}! Tap your ${PICS_LEN} secret pictures`}</p>
  <div class="whodots" aria-hidden="true">${Array.from({ length: PICS_LEN }, (_, i) => `<i class="${i < whoSeq.length ? 'on' : ''}"></i>`).join('')}</div>
  <div class="whogrid">${PICS.map(p => `<button type="button" class="whopic" data-whopic="${p[0]}" aria-label="${esc(p[1])}" ${wait ? 'disabled' : ''}>${picImg(p)}</button>`).join('')}</div>
 </div></div>`;
  }
  d.innerHTML = `<div class="whoin">
 <div class="splashtop"><img class="splashcrest" src="art/app/crest.png" alt="" width="60" height="119"><h1 class="splashname" id="kidWhoH">Home Quests</h1><p class="splashtag">Real quests. Real rewards.</p></div>
 <h2 class="kidh">Who's playing?</h2>
 <div class="whotiles">${tiles.map(tileHtml).join('')}</div>
 ${card}
 <button type="button" class="linkish wholink" data-whoout>Grown-up with another account? Sign in with Google or email</button>
 ${whoMust ? '' : '<button type="button" class="ghost mini" data-whox>Cancel</button>'}
</div>`;
}
function openWho(must, sel = '') {
  whoMust = !!must;
  whoSel = sel;
  whoSeq = [];
  whoBox().hidden = false;
  document.body.classList.add('whoon');
  drawWho();
  $('kidWho')
    .querySelector(sel ? '.whopic' : '.whotile')
    ?.focus();
}
function closeWho() {
  const d = $('kidWho');
  if (d) d.hidden = true;
  document.body.classList.remove('whoon');
  whoSel = '';
  whoSeq = [];
}
// play this hero: the hero switch's own path (creator.js loads it), past this module's PIN check
let passing = false;
function play(cid) {
  markPicked(true);
  closeWho();
  if (chars[cid]?.kid) setUnlock(0);
  if (cid === active) {
    render();
    return;
  }
  const s = $('switchSel');
  if (s && [...s.options].some(o => o.value === cid)) {
    s.value = cid;
    passing = true;
    try {
      s.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      passing = false;
    }
  } else {
    loadChar(cid);
    render();
  }
}
async function whoClick(e) {
  const t = e.target.closest('[data-whotile]'),
    p = e.target.closest('[data-whopic]');
  if (e.target.closest('[data-whox]')) closeWho();
  else if (e.target.closest('[data-whoout]'))
    askPin(() => {
      markPicked(false);
      closeWho();
      signOut(auth);
    });
  else if (t) {
    const id = t.dataset.whotile,
      c = chars[id];
    if (!c) return;
    if (c.kid && kidPics()[id]) {
      whoSel = id;
      whoSeq = [];
      drawWho();
      $('kidWho').querySelector('.whopic')?.focus();
    } else if (!c.kid && (kidLocked() || (whoMust && settings.kidPin))) askPin(() => play(id));
    else play(id);
  } else if (p && whoSel && whoSeq.length < PICS_LEN && Date.now() >= whoWait) {
    whoSeq.push(p.dataset.whopic);
    drawWho();
    if (whoSeq.length < PICS_LEN) {
      $('kidWho').querySelector(`[data-whopic="${p.dataset.whopic}"]`)?.focus();
      return;
    }
    const id = whoSel;
    if (await picsMatch(id, whoSeq, kidPics()[id])) {
      whoFails = 0;
      play(id);
      toast(`Hi ${chars[id]?.name || 'there'}! Let's go!`);
      return;
    }
    whoSeq = [];
    if (++whoFails >= 3) {
      whoFails = 0;
      whoWait = Date.now() + 30e3;
      setTimeout(() => !$('kidWho')?.hidden && drawWho(), 30e3 + 50);
    }
    drawWho();
    const m = $('kidWhoMsg');
    if (m && Date.now() >= whoWait) m.textContent = 'Not quite! Try again.';
    const card = $('kidWho').querySelector('.whopics');
    card?.classList.add('shake');
    $('kidWho').querySelector('.whopic')?.focus();
  }
}
// on a fresh visit (each new tab), once signed in
function whoOnReady() {
  if (sharedDev() && whoNeeded({ kidFlag: flag('kid'), tiles: whoTiles(chars, myEmail), picked: picked() }))
    openWho(true);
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
  'pin-star',
  'pin-heart',
  'pin-sun',
  'pin-fish',
  'pin-feather',
  'pin-boots',
  'pin-crystal',
  'pin-potion',
  'pin-compass',
  'd-morning', // the routines (plan 24): the board's own row picture
  'd-evening',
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
// daily pace: tell her when today's Stars or XP are past the daily amount, so a smaller reward is no surprise
function paceLine() {
  // the daily Star cap (plan 49) is full: say what more of the same pays, and where Stars still are
  const cap = capNow(),
    full = cap && !cap.left;
  const capped = full
    ? `<p class="kpace">You earned all ${cap.cap} Stars for daily quests and chores today! More of them pay extra XP and gold. Reading, lessons and story quests still pay Stars.</p>`
    : '';
  const p = paceNow();
  // with the cap on, the pace's own Star count stands aside
  if (p && cap) p.starsFull = false;
  if (!p || (!p.starsFull && !p.xpFull)) return capped;
  const what = p.starsFull && p.xpFull ? 'XP and Stars' : p.starsFull ? 'Stars' : 'XP';
  return `${capped}<p class="kpace">Daily goal smashed! More daily quests pay bonus-time ${what} (smaller). Story quests and adventures pay in full.</p>`;
}
// What each open daily and chore pays right now: a Star may be paid somewhere else (a double) or be over the
// daily cap. t.pay is the row's words for it, t.say the sentence Read to me says. One already done shows the
// Stars it did pay (cx on its log entry: Stars that became XP and gold).
function payToday(tiles) {
  const since = dayStart();
  for (const t of tiles) {
    if (t.kind !== 'daily' && (t.kind !== 'rep' || t.note)) continue;
    if (t.done) {
      const over = state.log.find(e => e.ts >= since && e.cx && e.t === t.n)?.cx;
      if (over) t.stars = Math.max(0, t.stars - over);
    } else if (!t.full) {
      const p = payNow(findQuest(t.id) || { id: t.id });
      Object.assign(t, { stars: p.stars, check: t.check && !!p.stars, pay: payWords(p), say: paySay(p) });
    }
  }
  return tiles;
}
const BTN = { daily: 'data-daily', rep: 'data-rep', step: 'data-step' };
// a quest row (docs/UI-STYLE.md "Kid board"): picture, name, Star line and a big round button on the right.
// waiting = done but its Stars wait for a grown-up's check
// a chore at its daily limit (t.full) counts as done for today: nobody can do it again
const rowState = (t, waiting) => (t.full ? 'ok' : t.done ? (t.check ? 'wait' : 'ok') : waiting.has(t.n) ? 'wait' : '');
// Routines on the board (switch `boardticks`): a not-done row shows an empty ring, not an orange ✓ (which read as
// done already), and a tick list folds open right on the board with a big picture per item to tap. board.js keeps
// which are open (foldOpen) and handles the taps (data-rtfold, data-rttick).
function itemPic(id, emoji) {
  const src = routinePic(id);
  return src
    ? `<img class="pix" src="${esc(src)}" alt="" width="48" height="48">`
    : `<span class="ktkemo" aria-hidden="true">${esc(emoji || '')}</span>`;
}
const tickedOf = t => (t.routine ? partsOf({ id: t.id, routine: t.routine }, state.daily.part).ticked : []);
// a tick list's items as tiny pictures
function pipsHtml(t) {
  const ticked = tickedOf(t);
  return `<span class="kpips" aria-hidden="true">${t.routine.map(([id, , emoji]) => `<span class="${ticked.includes(id) ? 'y' : ''}">${itemPic(id, emoji)}</span>`).join('')}</span>`;
}
// and as big picture tiles to tap, with what the whole list pays at the end
function tickTiles(t) {
  const ticked = tickedOf(t);
  const tiles = t.routine
    .map(([id, words, emoji]) => {
      const y = ticked.includes(id);
      return `<button type="button" class="ktk${y ? ' y' : ''}" data-rttick="${esc(t.id)}|${esc(id)}" aria-pressed="${y}"${y ? ' disabled' : ''}>${y ? '' : '<span class="kbx" aria-hidden="true"></span>'}${itemPic(id, emoji)}<span>${esc(words)}</span></button>`;
    })
    .join('');
  const end = t.pay
    ? `<div class="ktk kend">${esc(t.pay)}<br>when all ${t.routine.length} are done</div>`
    : t.stars
      ? `<div class="ktk kend">★ ${t.stars}${t.check ? ' after a check' : ''}<br>when all ${t.routine.length} are done</div>`
      : '';
  return `<div class="ktick">${tiles}${end}</div>`;
}
function foldHtml(t, pic_) {
  const open = foldOpen.has(t.id),
    n = tickedOf(t).length,
    of = t.routine.length;
  const head = `<button type="button" class="krow" data-rtfold="${esc(t.id)}" aria-expanded="${open}" aria-label="${esc(t.n)}: ${n} of ${of} done">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span>${open ? `<span class="km">${n} of ${of} · tap each one you did</span>` : pipsHtml(t)}</span><span class="kbtn kop" aria-hidden="true">${open ? '▴' : '▾'}</span></button>`;
  return open ? `<div class="kfold open">${head}${tickTiles(t)}</div>` : `<div class="kfold">${head}</div>`;
}
const tilePic = t =>
  t.emoji && !KID_ART.has(t.qid)
    ? `<span class="kidpic kemo" aria-hidden="true">${t.emoji}</span>`
    : pic(t.icon, t.prof, t.qid);
function rowHtml(t, st) {
  const pic_ = tilePic(t);
  if (st === 'wait')
    return `<div class="krow wait">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span><span class="km">A grown-up will check</span></span><span class="kbtn" aria-label="Waiting for a check"></span></div>`;
  if (st === 'ok')
    return `<div class="krow done">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span><span class="km">${t.full ? esc(t.full) : `Done${t.stars ? ` · ★ ${t.stars} earned` : ''}`}</span></span><span class="kbtn" aria-label="Done">✓</span></div>`;
  if (ticksOn() && t.routine?.length) return foldHtml(t, pic_);
  const star = t.note
    ? esc(t.note)
    : t.pay
      ? esc(t.pay)
      : t.stars
        ? `★ ${t.stars}${t.check ? ' after a check' : ''}${t.of && flag('kidsplit') ? ` · ${esc(t.of)}` : ''}`
        : t.of
          ? esc(t.of)
          : 'Tap when done';
  return `<button type="button" class="krow" ${BTN[t.kind]}="${esc(t.id)}">${pic_}<span class="kt"><span class="kn">${esc(t.n)}</span><span class="km">${star}</span></span><span class="kbtn${ticksOn() ? ' todo' : ''}" aria-hidden="true">${ticksOn() ? '' : '✓'}</span></button>`;
}
function savingsHtml() {
  const g = kidGoalInfo();
  const coming = g.checkN ? `<p class="kidwait">${g.checkN} ★ coming after a grown-up checks</p>` : '';
  if (!g.item)
    return `<div class="card kidcard kidsave"><div class="body kgoal"><span class="kidgic kstarpic" aria-hidden="true">★</span>
 <div class="kgt"><div class="kgl">Your Stars</div><div class="kidbig">${g.stars.toLocaleString()}</div>
 <a class="btnlink go" href="#treasure">Pick a treasure to save for</a>${coming}</div></div></div>`;
  return `<a class="card kidcard kidsave" href="#treasure"><div class="body kgoal">${rewardPic(g.item, { cls: 'kidgic' })}
 <div class="kgt"><div class="kgl">Saving for</div><div class="kidgnm">${esc(g.item.name)}</div>
 <div class="kgrow"><div class="bar kidbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.pct}" aria-label="Savings for ${esc(g.item.name)}"><i style="width:${g.pct}%"></i></div><span class="kidbig">${Math.min(g.stars, g.cost)}/${g.cost}</span></div>
 <p class="kidleft">${g.ready ? 'You did it! Go get it' : `${g.left} more ★ to go!`}</p>${coming}</div>${jar(g.pct)}</div></a>`;
}
// The top of the board: the savings card, or (switch `dofirst`) her next quest with the savings goal and the
// streak as slim lines beside it. The family's raid boss (raid.js) and her chore monster (chmon.js) have a line there too,
// and a hero in the same town to quest with (pal.js).
function topHtml(tiles, waiting) {
  if (!nextOn()) return savingsHtml() + palLine() + raidLine() + chmonLine();
  const rows = tiles.filter(t => !rowState(t, waiting));
  return nextCard({
    rows,
    dailiesLeft: rows.filter(t => t.kind === 'daily').length,
    h: { pic: tilePic, pips: pipsHtml, tiles: tickTiles, ticked: tickedOf },
    aside: palLine() + raidLine() + chmonLine() + savingsLine() + goodLine(true),
  });
}
function savingsLine() {
  const g = kidGoalInfo();
  const coming = g.checkN ? `<small>${g.checkN} ★ coming after a grown-up checks</small>` : '';
  const star = '<img class="pix" src="art/icons/rw_star.png" alt="" width="32" height="32">';
  if (!g.item)
    return `<a class="knline" href="#treasure">${star}<span class="knlt">Pick a treasure to save for${coming}</span><b>${g.stars.toLocaleString()}</b></a>`;
  return `<a class="knline" href="#treasure">${rewardPic(g.item, { cls: 'knlpic' })}<span class="knlt">${g.ready ? `You did it! Go get ${esc(g.item.name)}` : esc(g.item.name)}${coming}<span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.pct}" aria-label="Savings for ${esc(g.item.name)}"><i style="width:${g.pct}%"></i></span></span><b>${Math.min(g.stars, g.cost)}/${g.cost}</b></a>`;
}
// the pet's line (today's hearts, "ready to grow"), from the pets stream, when pets are on
function petLine() {
  if (!flag('pets') || typeof pets.petBoardLine !== 'function') return '';
  let l = null;
  try {
    l = pets.petBoardLine();
  } catch (e) {
    console.warn('pets line', e);
  }
  if (!l || !l.text) return '';
  return `<a class="krow kpet" href="#pets"><span class="kidpic">${l.sprite || ''}</span><span class="kt"><span class="kn">${esc(l.text)}</span><span class="km">Visit your pet</span></span></a>`;
}
// today's bounty (class battles), in the Play part of the board: it is a game thing, so it sits below her quests
function bountyRow() {
  if (!flag('classes') || typeof combat.bountyBoardLine !== 'function') return '';
  let l = null;
  try {
    l = combat.bountyBoardLine();
  } catch (e) {
    console.warn('bounty line', e);
  }
  if (!l || !l.text) return '';
  return `<a class="krow kpet kbounty" href="#${hubOn() ? 'battlehub' : 'map'}"><img class="pix kidpic" src="${esc(l.img)}" alt="" width="64" height="64"><span class="kt"><span class="kn">${esc(l.text)}</span><span class="km">${esc(l.sub)}</span></span></a>`;
}
function renderKid() {
  const box = $('kidBoard');
  if (!box) return;
  const on = kidOn();
  box.hidden = !on;
  // a kid switches with "Switch player" (and their pictures), not the grown-up's menu
  if (on) $('switchBox').hidden = true;
  if (!on) {
    box.innerHTML = '';
    return;
  }
  const lockBtn = !isOwner
    ? ''
    : kidLocked()
      ? '<button type="button" class="ghost mini" data-kidunlock>🔒 Grown-ups</button>'
      : '<button type="button" class="ghost mini" data-kidlock>Lock for kids</button>';
  const who =
    whoTiles(chars, myEmail).length > 1
      ? '<button type="button" class="ghost mini" data-who>Switch player</button>'
      : '';
  const foot = `<div class="kidfoot">${who}<button type="button" class="linkish" data-kidfull>${full ? 'Back to the big pictures' : 'Show the whole board'}</button>${lockBtn}</div>`;
  if (full) {
    box.innerHTML = foot;
    return;
  }
  const all = [...myQuests(), ...houseQuests()];
  const chains = all
    .filter(q => (q.type === 'chain' || q.type === 'once') && !chainDone(q, state.prog[q.id], state.fin))
    .map(q => {
      const { next, boss, nonBoss } = chainAvail(q);
      return next.length
        ? { q, step: next[0] }
        : boss && !nonBoss.length
          ? { q, step: boss, boss: true, sk: stepStarKey(q.id, true, settings.stars) }
          : null;
    })
    .filter(Boolean);
  const dailies = dailyList().map(d =>
    d.road ? { ...d, n: 'March to ' + (PLACE[state.map.to]?.n || 'the next town') } : d,
  );
  const tiles = payToday(
    kidTiles({
      dailies,
      repeats: all.filter(q => q.type === 'repeat'),
      chains,
      done: state.daily.done,
      // a short repeatable that already paid its Star today shows none (switch `starsize`)
      // and telling a book's story pays what the finished book didn't already
      stars: k =>
        k === TELL + '-boss'
          ? tellStars(state.books, stars(k), stars('book-done'), now()).stars
          : findQuest(k)
            ? starsNow(findQuest(k))
            : stars(k),
      check: checkFor,
      full: questBlocked,
      note: q => (q.read && readOn() ? readLine() : ''),
    }),
  );
  const waiting = new Set(kidGoalInfo().checkNames || []);
  if (qtOn()) return renderTypes(box, tiles, waiting, foot);
  if (flag('kidsplit')) return renderSplit(box, tiles, waiting, foot);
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
  box.innerHTML = `${topHtml(tiles, waiting)}${petLine()}
 <div class="khead"><h2 class="kidh">Today</h2><span class="kcount">${doneN + waitN} of ${tiles.length}</span></div>
 ${paceLine()}${nextOn() ? '' : goodLine(true)}
 ${tiles.length ? `<div class="segbar" aria-hidden="true">${st.map(x => `<i class="${x}"></i>`).join('')}</div>` : ''}
 <div class="krows">${tiles.map((t, i) => rowHtml(t, st[i])).join('') || '<p class="empty">Nothing to do yet. Ask a grown-up for a quest!</p>'}${lessonKid()}${festKid()}${songKid()}${thanksKid()}</div>
 ${daysKid()}
 ${pathsKidSection()}
 <h2 class="kidh">Play</h2>
 ${bountyRow()}
 <div class="kplay">
  <a class="kplaycard" href="#map">${pic('road')}<span class="kn">Adventure</span></a>
  ${battleBtn(true)}
  <a class="kplaycard" href="#treasure"><span class="kidpic kidstar" aria-hidden="true">★</span><span class="kn">Treasure</span></a>
  ${bookCard()}
 </div>${foot}`;
}

// The split board (switch `kidsplit`): Today is the short must-do list (routines and daily quests) and the only
// part the counter and the pet's nudge count. Repeatable chores are Extra quests to pick from (the first few
// shown, the rest folded) and chain steps are Story quests, so a long menu doesn't read as a to-do list.
const EXTRA_SHOWN = 4;
let moreOpen = false;
// Quest types (plan 35, switch `questtypes`): the same tiles, sorted into one folding card per named type.
function renderTypes(box, tiles, waiting, foot) {
  const rows = tiles.map(t => ({ t, st: rowState(t, waiting) }));
  const html = l => l.map(r => rowHtml(r.t, r.st)).join('');
  const of = (kind, f = () => true) => rows.filter(r => r.t.kind === kind && f(r.t));
  const today = of('daily'),
    reps = of('rep', t => !t.note),
    read = of('rep', t => !!t.note),
    steps = of('step');
  const doneN = today.filter(r => r.st).length,
    left = today.length - doneN;
  const openN = l => l.filter(r => !r.st).length;
  const fest = festKid(),
    lesson = lessonKid(),
    song = songKid(),
    paths = pathsKid(),
    pet = petLine(),
    cook = flag('recipes')
      ? `<a class="krow" href="#recipes">${pic('recipebook')}<span class="kt"><span class="kn">The recipe book</span><span class="km">Pick a dish to cook with a grown-up</span></span></a>`
      : '';
  $('sceneBubble').textContent =
    sceneLine() ||
    (!tiles.length
      ? 'Ask a grown-up for a quest!'
      : left
        ? `${left} more for today. You've got this!`
        : 'Dailies are done! Pick another quest, or go on an adventure?');
  const parts = {
    daily: {
      body:
        today.length || thanksKid()
          ? `${today.length ? `<div class="segbar" aria-hidden="true">${today.map(r => `<i class="${r.st}"></i>`).join('')}</div>` : ''}${html(today)}${thanksKid()}`
          : '',
      status: leftLine(left, today.length),
      due: left > 0,
    },
    fest: { body: fest, status: fest ? 'On now' : '', due: !!fest },
    rep: {
      body: bySkill(reps.map(r => ({ prof: r.t.prof, html: rowHtml(r.t, r.st) }))),
      status: countLine(openN(reps), 'quest'),
    },
    read: { body: html(read) },
    lesson: { body: lesson },
    song: { body: song },
    cook: { body: cook },
    chain: { body: html(steps), status: countLine(steps.length, 'open', 'open') },
    path: { body: paths },
    pet: { body: pet },
  };
  // what each open tile pays, for the headers' reward levels and the "I need" list
  const dl = dailyList();
  const tilePay = t => {
    if (t.kind === 'daily') {
      const d = dl.find(x => x.id === t.id);
      return pay(d?.min, null, {
        type: 'daily',
        ...(d?.road ? { ap: AP.road() } : d?.walk ? { xp: Math.round(d.min * 2 * lean('daily').xp) } : {}),
      });
    }
    const q = findQuest(t.qid);
    if (t.kind === 'step') {
      const s = q?.steps?.[+String(t.id).split(':').pop()];
      return pay(s?.min, null, { boss: !!s?.boss, party: q?.party });
    }
    return pay(q?.steps?.[0]?.min, null, { party: q?.party, type: t.note ? 'read' : 'rep' });
  };
  const TYPE_OF = { daily: 'daily', step: 'chain' };
  const entries = rows
    .filter(r => !r.st)
    .map(r => ({
      type: TYPE_OF[r.t.kind] || (r.t.note ? 'read' : 'rep'),
      ...tilePay(r.t),
      star: r.t.stars,
      html: rowHtml(r.t, r.st),
    }));
  const cards = typeCards(parts, { kid: true, entries });
  box.innerHTML = `${topHtml(tiles, waiting)}
 <div class="khead"><h2 class="kidh">Quests</h2>${today.length ? `<span class="kcount">${left ? `${doneN} of ${today.length} today` : 'All done today!'}</span>` : ''}</div>
 ${paceLine()}${nextOn() ? '' : goodLine(true)}
 ${cards || '<p class="empty">Nothing to do yet. Ask a grown-up for a quest!</p>'}
 ${daysKid()}
 <h2 class="kidh">Play</h2>
 ${bountyRow()}
 <div class="kplay">
  <a class="kplaycard" href="#map">${pic('road')}<span class="kn">Adventure</span></a>
  ${battleBtn(true)}
  <a class="kplaycard" href="#treasure"><span class="kidpic kidstar" aria-hidden="true">★</span><span class="kn">Treasure</span></a>
  ${bookCard()}
 </div>${foot}`;
}
function renderSplit(box, tiles, waiting, foot) {
  const rows = tiles.map(t => ({ t, st: rowState(t, waiting) }));
  const html = l => l.map(r => rowHtml(r.t, r.st)).join('');
  const today = rows.filter(r => r.t.kind === 'daily'),
    extra = rows.filter(r => r.t.kind === 'rep'),
    story = rows.filter(r => r.t.kind === 'step');
  const doneN = today.filter(r => r.st).length,
    left = today.length - doneN,
    extraDone = extra.filter(r => r.st).length;
  $('sceneBubble').textContent =
    sceneLine() ||
    (!tiles.length
      ? 'Ask a grown-up for a quest!'
      : left
        ? `${left} more for today. You've got this!`
        : extra.length || story.length
          ? "Today's list is done! Pick an extra quest, or go on an adventure?"
          : 'All done today! Time for an adventure?');
  // open extras first (kidTiles already puts them first); the fold keeps what doesn't fit and the finished ones
  const top = extra.filter(r => !r.st).slice(0, EXTRA_SHOWN),
    rest = extra.filter(r => !top.includes(r));
  const lesson = lessonKid(), // a lesson is a once-a-day thing: it sits with Today, uncounted
    bonus = `${festKid()}${songKid()}${thanksKid()}`;
  box.innerHTML = `${topHtml(tiles, waiting)}${petLine()}
 <div class="khead"><h2 class="kidh">Today</h2>${today.length ? `<span class="kcount">${left ? `${doneN} of ${today.length}` : 'All done!'}</span>` : ''}</div>
 ${paceLine()}${nextOn() ? '' : goodLine(true)}
 ${today.length ? `<div class="segbar" aria-hidden="true">${today.map(r => `<i class="${r.st}"></i>`).join('')}</div>` : ''}
 <div class="krows">${html(today)}${lesson}${tiles.length || lesson ? '' : '<p class="empty">Nothing to do yet. Ask a grown-up for a quest!</p>'}</div>
 ${
   extra.length || bonus
     ? `<div class="khead"><h2 class="kidh">Extra quests</h2>${extraDone ? `<span class="kcount ksmall">${extraDone} done</span>` : ''}</div>
 <p class="ksub">Pick any you like.</p>
 <div class="krows">${html(top)}${bonus}</div>
 ${rest.length ? `<details class="kmore" id="kMore" ${moreOpen ? 'open' : ''}><summary>More quests (${rest.length})</summary><div class="krows">${html(rest)}</div></details>` : ''}`
     : ''
 }
 ${story.length ? `<h2 class="kidh">Story quests</h2><div class="krows">${html(story)}</div>` : ''}
 ${daysKid()}
 ${pathsKidSection()}
 <h2 class="kidh">Play</h2>
 ${bountyRow()}
 <div class="kplay">
  <a class="kplaycard" href="#map">${pic('road')}<span class="kn">Adventure</span></a>
  ${battleBtn(true)}
  <a class="kplaycard" href="#treasure"><span class="kidpic kidstar" aria-hidden="true">★</span><span class="kn">Treasure</span></a>
  ${bookCard()}
 </div>${foot}`;
  const d = $('kMore');
  if (d) d.ontoggle = () => (moreOpen = d.open);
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
 <div class="row" style="margin-top:10px"><label>Grown-up screens stay open for (minutes)<input id="aKidMin" type="number" min="1" max="240"></label></div>
 <h3 style="margin-top:16px">Secret pictures</h3>
 <p class="sub">On a shared device a grown-up signs in once. Each new visit then opens "Who's playing?": a kid taps their tile and their ${PICS_LEN} secret pictures (in order) and plays their hero; a grown-up's tile asks for the PIN. A kid with no pictures set comes straight in.</p>
 <label class="check"><input type="checkbox" id="aKidDev"> This device is shared: ask "Who's playing?" on each visit (set by itself once a kid plays here)</label>
 <div id="aKidPics"></div>`;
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
    $('aKidDev').onchange = e => {
      setSharedDev(e.target.checked);
      toast(e.target.checked ? 'This device will ask who is playing.' : 'This device will not ask who is playing.');
    };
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
  drawPicsAdmin();
  $('aKidDev').checked = sharedDev();
  if (document.activeElement !== $('aKidMin')) $('aKidMin').value = Math.round(+settings.kidUnlockMin) || 30;
}
// setting a kid's secret pictures: tap 3 in order, then Save
let picsFor = '',
  picsSeq = [];
function drawPicsAdmin() {
  const box = $('aKidPics');
  if (!box) return;
  const pics = kidPics(),
    kids = Object.entries(chars).filter(([, c]) => c.kid && !c.email);
  box.innerHTML =
    (kids.length
      ? kids
          .map(
            ([id, c]) =>
              `<div class="q"><span class="sic" aria-hidden="true">${heroSvg(c.look, 30)}</span><div><div class="nm">${esc(c.name)}</div><div class="mt">${pics[id] ? 'Pictures set' : 'No pictures yet: comes straight in'}</div></div><div class="qbs"><button type="button" class="qb" data-apics="${esc(id)}">${pics[id] ? 'Change' : 'Set pictures'}</button>${pics[id] ? `<button type="button" class="qb ghost" data-apicsdel="${esc(id)}">Remove</button>` : ''}</div></div>`,
          )
          .join('')
      : '<p class="empty">No kid hero without a login yet. Tick "This is a kid" on a hero in Characters.</p>') +
    (picsFor && chars[picsFor]
      ? `<div class="apicsed"><p class="sub">Pictures for <b>${esc(chars[picsFor].name)}</b>, in order. Pick them together, or show the kid after.</p>
 <div class="apicsseq" aria-live="polite">${Array.from({ length: PICS_LEN }, (_, i) => `<span class="apicsslot">${whoSeqImg(picsSeq[i])}</span>`).join('')}</div>
 <div class="whogrid small">${PICS.map(p => `<button type="button" class="whopic" data-apic="${p[0]}" aria-label="${esc(p[1])}" ${picsSeq.length >= PICS_LEN ? 'disabled' : ''}>${picImg(p, 40)}</button>`).join('')}</div>
 <div class="row" style="margin-top:8px"><button type="button" class="go mini" data-apicsave ${picsValid(picsSeq) ? '' : 'disabled'}>Save</button><button type="button" class="ghost mini" data-apicsclr>Start over</button><button type="button" class="ghost mini" data-apicsx>Cancel</button></div></div>`
      : '');
}
const whoSeqImg = id => (id && PIC[id] ? picImg(PIC[id], 40, PIC[id][1]) : '');
async function picsAdminClick(e) {
  if (!isOwner || kidLocked()) return;
  const b = e.target.closest('[data-apics],[data-apicsdel],[data-apic],[data-apicsave],[data-apicsclr],[data-apicsx]');
  if (!b) return;
  if (b.dataset.apics) {
    picsFor = b.dataset.apics;
    picsSeq = [];
  } else if (b.dataset.apicsdel) {
    saveSet({ kidPics: { ...kidPics(), [b.dataset.apicsdel]: '' } }, 'Secret pictures removed.');
  } else if (b.dataset.apic) {
    if (picsSeq.length < PICS_LEN) picsSeq.push(b.dataset.apic);
  } else if ('apicsave' in b.dataset) {
    if (!picsValid(picsSeq) || !picsFor) return;
    const id = picsFor,
      h = await hashPics(id, picsSeq);
    saveSet({ kidPics: { ...kidPics(), [id]: h } }, `Secret pictures saved for ${chars[id]?.name || 'the kid'}.`);
    picsFor = '';
    picsSeq = [];
  } else if ('apicsclr' in b.dataset) picsSeq = [];
  else {
    picsFor = '';
    picsSeq = [];
  }
  drawPicsAdmin();
}
function saveSet(o, msg) {
  if (!isOwner) return;
  setDoc(doc(fs, 'meta', 'settings'), o, { merge: true })
    .then(() => toast(msg))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature(
    'starcap',
    'Star cap: dailies and repeatables pay up to 10 Stars a day for every hero (Admin sets the number); past it each Star becomes extra XP and gold. Quest chains, reading, lessons and the rest are never capped',
  );
  feature(
    'starsize',
    'Stars by size: a quest nobody set Stars for pays about a Star per 15 minutes (1 to 4), a tick list of four or more pays 2, and a repeatable of 10 minutes or less pays its Stars once a day (XP every time)',
  );
  feature(
    'pace',
    "Daily pace: a kid's daily quests pay full XP and Stars up to a daily amount (Admin > Game settings)",
  );
  feature(
    'kidsplit',
    'Kid board in parts: a short Today list (routines and dailies), Extra quests to pick from, Story quests',
  );
  feature('kid', 'Kid mode: a simple board for kids and a PIN on grown-up screens');
  feature(
    'boardticks',
    "Board ticks: routines and other tick lists fold open on the board (kid and grown-up) to tick item by item; one-tap buttons say Tick, and a kid's not-done rows show an empty ring instead of an orange ✓",
  );
  settingDefaults({ kidPin: '', kidUnlockMin: 30, kidPics: {} });
  const box = document.createElement('div');
  box.id = 'kidBoard';
  box.className = 'kidboard';
  box.hidden = true;
  $('v-board').prepend(box);
  onRender(renderLock, 'before');
  onRender(renderKid);
  adminCard('aKid', 'Kid mode', drawAdmin);
  document.addEventListener('click', e => {
    if (e.target.closest('#aKidPics')) picsAdminClick(e);
  });
  addEventListener('hashchange', guard);
  onReady(guard);
  onReady(whoOnReady);
  // switching to a kid's hero locks again; a reload of the same hero doesn't
  onLoadChar(cid => {
    // the first kid played here makes this a shared device (unless a grown-up said no in Admin)
    if (chars[cid]?.kid && flag('kid')) {
      try {
        if (localStorage.getItem(DEV) === null) setSharedDev(true);
      } catch (e) {}
    }
    if (cid !== lastCid && chars[cid]?.kid && unlockT) setUnlock(0);
    if (cid !== lastCid) full = false;
    lastCid = cid;
  });
  // switching from a kid's hero to a grown-up's asks for the PIN (capture: runs before creator.js's handler)
  document.addEventListener(
    'change',
    e => {
      const s = e.target;
      if (s.id !== 'switchSel' || passing || !kidLocked()) return;
      const to = s.value,
        kid = chars[to]?.kid;
      // to another kid: her secret pictures, if she has them; to a grown-up: the PIN
      if (kid && !kidPics()[to]) return;
      e.stopImmediatePropagation();
      s.value = active;
      if (kid) openWho(false, to);
      else askPin(() => play(to));
    },
    true,
  );
  document.addEventListener('click', e => {
    if (!loaded) return;
    if (e.target.closest('[data-kidfull]')) {
      full = !full;
      render();
      if (!full) $('kidBoard')?.scrollIntoView({ block: 'start' });
    } else if (e.target.closest('[data-who]')) openWho(false);
    else if (e.target.closest('[data-kidunlock]')) askPin();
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
