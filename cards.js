// The card table (docs/plans/51-card-table.md, switch `cards`): Thirty-One for 2 or 3 heroes in the same town,
// each on their own device. A town's page shows its card table: open tables to sit at, a button to start one,
// and a practice game against bots. The game itself is one Firestore document (tables/{id}); every move reads
// it and writes it back in a transaction, so two phones can't move at once, and every phone sees the move live.
// Practice games never touch Firestore. The rules are cards-rules.js; this file only draws and moves.
import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  adminCard,
  because,
  chars,
  difEarn,
  feature,
  flag,
  fs,
  gameDay,
  isOwner,
  lab,
  loaded,
  lookOf,
  onLeave,
  onLoadChar,
  onReady,
  onRender,
  profile,
  render,
  save,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
} from './core.js';
import { stateDefaults } from './rules.js';
import { before, clearMotion, fadeIn, glide, patch } from './cards-motion.js';
import { townExtra } from './town.js';
import { sunTimes } from './sky-rules.js';
import {
  CARD_DEFAULTS,
  LIVES,
  MAX_SEATS,
  SUITS,
  alive,
  applyMove,
  backHtml,
  bestSuit,
  canClear,
  canKnock,
  cardDue,
  cardHtml,
  cardLeft,
  cardName,
  cardPay,
  cardSet,
  familyGame,
  handScore,
  join,
  liveTable,
  newTable,
  botMove,
  whoseTurn,
} from './cards-rules.js';

// the campfire at night behind the table (Josh 2026-12-21): Ashfall Camp's picture, darker and punchier, a faint
// flicker around the fire, slow drifting sparks and a few stars. Effects are CSS only, so they cost little to draw.
const rnd = (i, k) => {
  const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
// the scene behind the fire: a campsite drawn round its own fire (meadow at dusk, lake in the evening, hill at night;
// docs/ART-REQUESTS-CARDS.md), Ashfall Camp's own (night), or its campfire set into a friendlier scene
// (the older stand-ins, built by art-src/cards/campfire.py)
const CAMPS = ['meadow', 'lake', 'hill', 'stargazers', 'wayfarersr', 'mill', 'ashfall'];
// the campsite follows the hour (Josh, 2026-12-21): the dusk meadow by day, the evening lake from an hour before
// sunset to two hours after, the starry hill through the night (sunset moves with the season: sky-rules.js)
export const campAt = d => {
  const h = d.getHours() + d.getMinutes() / 60,
    { rise, set } = sunTimes(d);
  if (h >= rise - 0.75 && h < set - 1) return 'meadow';
  if (h >= set - 1 && h < set + 2) return 'lake';
  return 'hill';
};
const campNow = () => {
  const c = localStorage.getItem('hq-c31camp'); // for testing a scene
  return CAMPS.includes(c) ? c : campAt(new Date());
};
function sceneBg() {
  const camp = campNow();
  const pic = camp === 'ashfall' ? 'art/scene/ashfallcam.png' : `art/cards/camp_${camp}.png`;
  const stars = Array.from(
    { length: 26 },
    (_, i) =>
      `<i class="c31star" style="left:${(rnd(i, 1) * 100).toFixed(1)}%;top:${(rnd(i, 2) * 30).toFixed(1)}%;animation-delay:${(rnd(i, 3) * 4).toFixed(2)}s"></i>`,
  ).join('');
  // sparks: each its own start, pace, drift and size, already mid-flight when the table opens
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const r = k => rnd(i, k);
    const t = 7 + r(5) * 6;
    return `<i class="c31ember" style="--x:${((r(4) - 0.5) * 34).toFixed(0)}px;--t:${t.toFixed(2)}s;--d:${(-r(6) * t * 2).toFixed(2)}s;--h:${(22 + r(7) * 26).toFixed(0)}vh;--w:${(1.6 + r(8) * 2.2).toFixed(2)}s;--sw:${(6 + r(9) * 16).toFixed(0)}px;--s:${r(10) < 0.35 ? 3 : 2}px"><b></b></i>`;
  }).join('');
  return `<div class="c31bg bg-camp cp-${camp}"><i class="c31pic" style="background-image:url(${pic})"></i><i class="c31tint"></i>${stars}<i class="c31glow"></i>${sparks}</div>`;
}
const BOT_NAMES = ['Pip', 'Bramble'];
const BOT_LOOKS = [
  { race: 'elf', build: 'chibi', hair: 'bob', hairColor: 'blonde', tunic: 'teal', hat: 'none' },
  { race: 'orc', build: 'chibi', hair: 'spiky', hairColor: 'black', tunic: 'violet', hat: 'band' },
];
let tables = {}, // id -> table, the town tables from Firestore
  sub = null, // the Firestore listener while the switch is on
  subErr = '',
  server = {}, // the same tables exactly as Firestore last sent them
  ahead = new Set(), // tables showing a move of ours that Firestore hasn't confirmed yet
  open = '', // the table on screen: a Firestore id, or 'practice'
  practice = null, // the practice table (local only)
  busy = false,
  botT = null,
  paid = {}, // table id -> what this device just paid for it, for the game-over screen
  clearing = new Set(), // tables this device has asked Firestore to delete
  lastTurn = {}; // table id -> whose turn it was last time we looked (for "your turn" toasts)

const me = () => active;
const myName = () => profile.name || chars[active]?.name || 'You';
const tableOf = id => (id === 'practice' ? practice : tables[id]);
const isBot = cid => cid.startsWith('bot');

// ---------- the Firestore side ----------
function watch() {
  if (sub || lab || !fs || subErr === 'rules') return;
  subErr = '';
  sub = onSnapshot(
    collection(fs, 'tables'),
    s => {
      const was = tables[open];
      const mine = tables;
      tables = {};
      server = {};
      s.docs.forEach(d => {
        const t = (server[d.id] = { ...d.data(), id: d.id });
        // our own move is already on screen: don't step back to the table from before it
        const wait = ahead.has(d.id) && (mine[d.id]?.rev || 0) > (t.rev || 0);
        if (!wait) ahead.delete(d.id);
        tables[d.id] = wait ? mine[d.id] : t;
      });
      // a finished game stays on this screen even when another device has cleared the table away
      if (was?.status === 'over') tables[open] ??= was;
      noticeTurns();
      payDue();
      if (open && open !== 'practice') draw();
      if (!$('town').hidden) queueMicrotask(redrawTown);
      runBots();
    },
    e => {
      console.warn('card tables', e);
      subErr = e.code === 'permission-denied' ? 'rules' : 'lost';
      sub = null;
    },
  );
}
function unwatch() {
  if (sub) sub();
  sub = null;
  tables = {};
}
// the town page draws itself on render: draw again so its card table section is fresh
const redrawTown = () => render();

// ---------- gold for a finished family game (cards-rules.js) ----------
// Each device pays only the hero it is playing, so no device writes another hero's save. A hero who was away when
// the game ended is paid the next time that hero is played, so the finished table waits in Firestore until then.
function payDue() {
  if (!loaded || lab || window.WORLD_TRY || !active || !flag('cards') || !state.cards) return;
  let gold = 0,
    won = false,
    settled = false;
  for (const [id, t] of Object.entries(tables)) {
    if (ahead.has(id) || !cardDue(t, id, active, state.cards)) continue;
    const p = cardPay(t, id, active, state.cards, gameDay(), settings);
    const g = difEarn(p.gold);
    state.cards = p.rec;
    paid[id] = { cid: active, why: p.why, won: p.won, gold: g };
    settled = true;
    gold += g;
    won ||= p.won;
    if (open !== id && g)
      toast(p.won ? `You won Thirty-One at the card table! +${g} gold` : `Thirty-One is over. +${g} gold for playing`);
  }
  if (gold) {
    state.gold += gold;
    because(won ? 'Won Thirty-One' : 'Played Thirty-One');
  }
  if (settled) save();
  if (gold) render();
  tidy();
}
// Clear away finished tables everyone has settled, and ones a week old. Who has settled is read from the family's
// saves; a hero not (yet) in that list counts as still owed, so a table is never cleared too early.
function tidy() {
  if (!loaded || lab || window.WORLD_TRY || !flag('cards')) return;
  const now = Date.now();
  for (const [id, t] of Object.entries(tables)) {
    if (clearing.has(id) || !canClear(t, id, cid => chars[cid]?.state?.cards, now)) continue;
    clearing.add(id);
    putAway(id);
  }
}
function payLine(id, t) {
  if (id === 'practice') return 'Practice games pay no gold.';
  if (!familyGame(t)) return 'Games against bots pay no gold.';
  const p = paid[id];
  if (!p || p.cid !== me()) return '';
  if (p.why === 'cap') return "No gold this time: today's paid games are used up. Tomorrow brings more.";
  if (p.why === 'short') return 'No gold: the game ended in the first round.';
  return p.gold ? `+${p.gold} gold for ${p.won ? 'winning' : 'playing'}` : '';
}

// Moves whose outcome is certain are shown at once and sent to Firestore behind them, so a tap never waits for the
// network; shuffles (a new round, an empty deck) wait for the table's own answer.
const certain = (t, m) =>
  m.move === 'discard' || m.move === 'knock' || (m.move === 'draw' && (m.from === 'pile' || t.deck.length > 0));
let line = Promise.resolve(); // moves reach Firestore one at a time, in the order they were made
// run one move on a table: a transaction on Firestore, or straight on the practice table
async function move(id, cid, m) {
  if (id === 'practice') {
    if (!practice) return;
    const r = applyMove(practice, cid, m);
    if (r.err) toast(r.err);
    else practice = r.t;
    draw();
    runBots();
    return r;
  }
  const t = tables[id];
  if (t && certain(t, m)) {
    const r = applyMove(t, cid, m);
    if (r.err) return toast(r.err);
    ahead.add(id);
    tables[id] = { ...r.t, id, rev: (t.rev || 0) + 1 };
    draw();
  } else {
    if (busy && !isBot(cid)) return;
    busy = true;
  }
  const done = line.then(() => sendMove(id, cid, m));
  line = done;
  const r = await done;
  busy = false;
  draw();
  runBots();
  return r;
}
async function sendMove(id, cid, m) {
  // back to the table as Firestore has it
  const undo = () => {
    if (ahead.delete(id) && server[id]) tables[id] = server[id];
  };
  const ref = doc(fs, 'tables', id);
  try {
    const r = await runTransaction(fs, async tx => {
      const cur = await tx.get(ref);
      if (!cur.exists()) return { err: 'That table was put away.' };
      const out = applyMove(cur.data(), cid, m);
      if (out.err) return out;
      tx.set(ref, { ...out.t, at: Date.now(), rev: (cur.data().rev || 0) + 1 });
      return out;
    });
    if (r.err) {
      undo();
      // two people pressing Next round together is fine: the first press dealt
      if (m.move !== 'next') toast(r.err);
    }
    return r;
  } catch (e) {
    console.error(e);
    undo();
    toast('That move did not go through. Try again.');
  }
}
async function startTable(town, bots) {
  if (!bots && subErr === 'rules') return toast('Card tables need the new database rule first (see Admin).');
  let t = newTable({ host: me(), name: myName(), town });
  if (bots) {
    for (let i = 0; i < bots; i++) t = join(t, { cid: 'bot' + i, name: BOT_NAMES[i], bot: true }).t;
    practice = t;
    open = 'practice';
    await move('practice', me(), { move: 'start' });
    return;
  }
  try {
    const ref = await addDoc(collection(fs, 'tables'), { ...t, at: Date.now(), rev: 1 });
    // show it now; the listener's copy replaces this one in a moment
    tables[ref.id] ??= { ...t, at: Date.now(), rev: 1, id: ref.id };
    open = ref.id;
    draw();
  } catch (e) {
    console.error(e);
    toast(e.code === 'permission-denied' ? 'Card tables need the new database rule first.' : 'Could not open a table.');
  }
}
async function sitDown(id) {
  const ref = doc(fs, 'tables', id);
  try {
    const r = await runTransaction(fs, async tx => {
      const cur = await tx.get(ref);
      if (!cur.exists()) return { err: 'That table was put away.' };
      const out = join(cur.data(), { cid: me(), name: myName() });
      if (out.err) return out;
      tx.set(ref, { ...out.t, at: Date.now(), rev: (cur.data().rev || 0) + 1 });
      return out;
    });
    if (r.err) return toast(r.err);
    tables[id] = { ...r.t, id };
    open = id;
    draw();
  } catch (e) {
    console.error(e);
    toast('Could not sit down. Try again.');
  }
}
// the host fills an open seat with a bot (its moves are run by the host's device)
async function addBot(id) {
  const t = tables[id];
  const n = t.seats.filter(s => s.bot).length;
  const ref = doc(fs, 'tables', id);
  await runTransaction(fs, async tx => {
    const cur = await tx.get(ref);
    if (!cur.exists()) return;
    const out = join(cur.data(), { cid: 'bot' + n, name: BOT_NAMES[n] || 'Bot', bot: true });
    if (!out.err) tx.set(ref, { ...out.t, at: Date.now(), rev: (cur.data().rev || 0) + 1 });
  }).catch(e => console.error(e));
}
async function putAway(id) {
  if (id === 'practice') {
    practice = null;
    return;
  }
  await deleteDoc(doc(fs, 'tables', id)).catch(e => console.error(e));
}
async function leaveTable() {
  const id = open,
    t = tableOf(id);
  close();
  if (!t) return;
  if (id === 'practice') return putAway(id);
  // a finished family game stays until everyone in it has their gold (tidy)
  if (t.status === 'over' && familyGame(t)) return tidy();
  // a finished game, or the host leaving a table nobody else sat at, is put away; otherwise you fold
  const people = t.seats.filter(s => !s.bot && s.cid !== me());
  if (t.status === 'over' || (t.host === me() && (!people.length || t.status === 'open'))) return putAway(id);
  await move(id, me(), { move: 'quit' });
}

// ---------- bots ----------
// Bots move from the device that runs them: practice games on this device, town tables on the host's.
function runBots() {
  clearTimeout(botT);
  const pick = () => {
    if (practice && open === 'practice') return ['practice', practice];
    return Object.entries(tables).find(([, t]) => t.host === me() && t.status === 'play' && isBot(whoseTurn(t)));
  };
  const p = pick();
  if (!p) return;
  const [id, t] = p;
  const cid = whoseTurn(t);
  if (t.status !== 'play' || !isBot(cid)) return;
  // a beat to see the draw, a beat to see the discard
  botT = setTimeout(
    () => {
      const cur = tableOf(id);
      if (!cur || cur.status !== 'play' || whoseTurn(cur) !== cid) return;
      move(id, cid, botMove(cur, cid));
    },
    t.drawn ? 900 : 1200,
  );
}
// "Your turn" when a move elsewhere hands you the turn and the table isn't on screen
function noticeTurns() {
  for (const [id, t] of Object.entries(tables)) {
    const w = t.status === 'play' ? whoseTurn(t) : '';
    if (w === me() && lastTurn[id] !== me() && open !== id && t.seats.some(s => s.cid === me()))
      toast('Your turn at the card table!', ['Play', () => openTable(id)]);
    lastTurn[id] = w;
  }
}

// ---------- the town's card table ----------
function townSection({ town, here }) {
  if (!flag('cards')) return '';
  watch();
  const now = Date.now();
  const list = Object.values(tables).filter(t => t.town === town && liveTable(t, now));
  const seated = list.find(t => t.seats.some(s => s.cid === me()));
  const rows = list
    .map(t => {
      const mine = t.seats.some(s => s.cid === me());
      const names = t.seats.map(s => esc(s.name)).join(', ');
      const btn = mine
        ? `<button data-c31open="${t.id}">Back to the game</button>`
        : t.status === 'open' && t.seats.length < MAX_SEATS
          ? `<button data-c31sit="${t.id}" ${here && !seated ? '' : 'disabled'}>Sit down</button>`
          : `<button disabled>${t.status === 'open' ? 'Full' : 'Playing'}</button>`;
      return `<div class="c31row">${backHtml({ cls: 'c31mini' })}<div><b>${esc(t.seats[0]?.name || '')}'s table</b><span>${names} · ${t.seats.length}/${MAX_SEATS} · ${t.status === 'open' ? 'waiting to start' : 'round ' + t.round}</span></div>${btn}</div>`;
    })
    .join('');
  const note =
    subErr === 'rules'
      ? '<p class="tnote">Playing with family needs the card table database rule. Practice works now.</p>'
      : '';
  const left = cardLeft(state.cards, gameDay(), settings),
    win2 = difEarn(cardSet(settings, 'cardWin2')),
    win3 = difEarn(cardSet(settings, 'cardWin3')),
    play = difEarn(cardSet(settings, 'cardPlayGold'));
  const pays =
    !cardSet(settings, 'cardGamesDay') || !(win2 || win3 || play)
      ? ''
      : `<p class="tnote">${left ? `Win a family game for ${win2} gold with two players or ${win3} with three. Everyone else gets ${play}. ${left} more ${left === 1 ? 'game pays' : 'games pay'} today.` : "Today's paid games are used up. Play on for fun!"}</p>`;
  return `<h3>Card table</h3><div class="c31town"><p class="sub">Thirty-One for 2 or 3. Get your best suit closest to 31. Family in ${esc(PLACE[town]?.n || 'this town')} can sit down at your table.</p>${pays}${note}${rows}
  <div class="c31btns"><button class="primary" data-c31new="${town}" ${here && !seated && subErr !== 'rules' ? '' : 'disabled'}>Start a table</button>${practice && practice.status !== 'over' ? '<button data-c31open="practice">Back to practice</button>' : `<button data-c31practice="1" data-c31town="${town}">Practice with 1 bot</button><button data-c31practice="2" data-c31town="${town}">Practice with 2 bots</button>`}</div>
  ${here ? '' : '<p class="tnote">Come to this town to sit down with family.</p>'}</div>`;
}

// ---------- the table on screen ----------
function openTable(id) {
  open = id;
  draw();
  runBots();
}
function close() {
  open = '';
  $('c31').hidden = true;
  clearMotion();
  $('c31').innerHTML = '';
  drawn = null;
  document.body.classList.remove('c31open');
}
const hearts = (t, cid) => {
  const left = t.lives[cid] || 0,
    // a life just lost cracks as the hands are shown
    lost = isShown(t) ? t.show?.lost?.[cid] || 0 : 0;
  return Array.from(
    { length: LIVES },
    (_, i) =>
      `<img class="pix ${i >= left && i < left + lost ? 'c31hurt' : ''}" src="art/icons/${i < left ? 'heart_full' : 'heart_empty'}.png" alt="" width="18" height="18">`,
  ).join('');
};
const isShown = t => t.status === 'show' || t.status === 'over';
// still holding cards: in the game, or knocked out by the hands on show now
const holds = (t, cid) => alive(t, cid) || (isShown(t) && t.show?.scores?.[cid] !== undefined);
const avatar = (t, s, px) =>
  s.bot ? heroSvg(BOT_LOOKS[+s.cid.slice(3)] || BOT_LOOKS[0], px) : heroSvg(lookOf(s.cid, chars[s.cid]?.look), px);

function seatHtml(t, s) {
  const out = !holds(t, s.cid),
    turn = t.status === 'play' && whoseTurn(t) === s.cid,
    h = t.hands?.[s.cid] || [],
    show = isShown(t) && !out;
  const lost = t.show?.lost?.[s.cid];
  const cards = out
    ? '<span class="c31out">Out</span>'
    : show
      ? h.map(c => cardHtml(c, { cls: 'c31xs', on: bestSuit(h) === '' || c[0] === bestSuit(h) })).join('')
      : h.map(() => backHtml({ cls: 'c31xs' })).join('');
  return `<div class="c31seat ${turn ? 'turn' : ''} ${out ? 'gone' : ''}"><div class="c31who">${avatar(t, s, 40)}<div><b>${esc(s.name)}</b><span class="c31hearts">${hearts(t, s.cid)}</span></div>${show ? `<div class="c31score">${t.show?.scores?.[s.cid] ?? handScore(h)}<em>${lost ? `−${lost} ${lost > 1 ? 'lives' : 'life'}` : ''}</em></div>` : ''}</div>
  <div class="c31cards" data-hand="${esc(s.cid)}">${cards}</div>${t.knock === s.cid ? '<i class="c31knocked">Knocked</i>' : ''}</div>`;
}
function statusLine(t, mine, myTurn) {
  if (t.status === 'open')
    return t.host === me() ? 'Waiting for players. Start when 2 or 3 are seated.' : 'Waiting for the host to start.';
  if (t.status === 'over')
    return t.winner === me() ? 'You win the game!' : `${esc(nameOf(t, t.winner))} wins the game!`;
  if (t.status === 'show') return esc(t.log[t.log.length - 1] || 'Round over.');
  if (!alive(t, me())) return `You're out. ${esc(nameOf(t, whoseTurn(t)))} is playing.`;
  if (!myTurn) return `${esc(nameOf(t, whoseTurn(t)))}'s turn${t.knock ? ' (last turn: someone knocked)' : ''}…`;
  if (t.drawn) return t.took ? 'Let a card go (not the one you just took).' : 'Tap a card to let it go.';
  const top = t.pile[t.pile.length - 1];
  return `Your turn: draw from the deck${top ? `, or take the ${cardName(top)}` : ''}${canKnock(t) ? ', or knock' : ''}.`;
}
const nameOf = (t, cid) => t.seats.find(s => s.cid === cid)?.name || 'Someone';

// The table's frame is built once; each part has its own fixed place and is patched only when it changes
// (cards-motion.js), so nothing jumps when a card moves and the campfire burns on undisturbed.
const FRAME = `<div class="c31wrap lk-camp"><div class="c31bar"><button class="tback" data-c31close>‹ Town</button><b data-p="title"></b><button data-c31leave class="c31leave" data-p="leave"></button></div>
  <div class="c31seats" data-p="seats"></div><div data-p="mid"></div><div class="c31status" data-p="status" aria-live="polite"></div><div data-p="hand"></div><div class="c31btns c31act" data-p="act"></div>
  <ul class="c31log" data-p="log"></ul>
  <details class="c31rules"><summary>How to play</summary><p>Everyone has 3 cards and 3 lives. Your score is your best suit added up: Ace 11, Ranger, Mage and Knight 10, the rest their number. Three of a kind is 30.</p><p>On your turn take the deck's top card or the pile's, then let one card go onto the pile. When you think you're winning, knock instead of drawing: everyone else gets one more turn, then hands are shown. Lowest hand loses a life (a knocker who's lowest loses two). Hit 31 and everyone else loses a life at once. Last hero with a life wins.</p></details></div>`;
let drawn = null; // { id, t, me }: the table as last drawn, to see which cards moved

function pileHtml(t, canDraw) {
  const [under, top] = [t.pile[t.pile.length - 2], t.pile[t.pile.length - 1]];
  // the card below stays in sight while the next one is on its way
  return `<div class="c31pilebox"><div class="c31 c31empty"></div>${under ? cardHtml(under, { btn: true }) : ''}${
    top
      ? cardHtml(top, { btn: true, pick: canDraw, cls: canDraw ? 'c31top' : '' }).replace(
          'data-c31card',
          'data-c31pile',
        )
      : ''
  }</div>`;
}
function draw() {
  const box = $('c31');
  const t = open && tableOf(open);
  if (!t) {
    if (open) close();
    return;
  }
  const mine = t.hands?.[me()] || [],
    myTurn = t.status === 'play' && whoseTurn(t) === me() && alive(t, me()),
    canDraw = myTurn && !t.drawn,
    others = t.seats.filter(s => s.cid !== me()),
    meSeat = t.seats.find(s => s.cid === me()),
    playing = t.status !== 'open';
  const bs = bestSuit(mine);
  const score = mine.length === 3 ? handScore(mine) : null;
  if (!box.querySelector('.c31wrap')) box.innerHTML = sceneBg() + FRAME;
  const prev = drawn?.id === open && drawn.me === me() ? drawn.t : null;
  const was = before(box, prev);
  const part = (k, html) => patch(box.querySelector(`[data-p="${k}"]`), html);

  part('title', `Thirty-One${t.round ? ` · Round ${t.round}` : ''}`);
  part('leave', t.status === 'over' ? 'Done' : 'Leave');
  part('seats', playing ? others.map(s => seatHtml(t, s)).join('') : '');
  part(
    'mid',
    playing
      ? `<div class="c31felt"><div class="c31pile">${backHtml({ btn: true, pick: canDraw, cls: 'c31deck', label: 'Draw from the deck' })}<span>Deck · ${t.deck.length}</span></div><div class="c31pile">${pileHtml(t, canDraw)}<span>Pile</span></div></div>`
      : `<div class="c31lobby">${t.seats.map(s => `<div class="c31who">${avatar(t, s, 56)}<b>${esc(s.name)}</b></div>`).join('')}${Array.from({ length: MAX_SEATS - t.seats.length }, () => '<div class="c31who empty"><span>Open seat</span></div>').join('')}</div>`,
  );
  const pay = t.status === 'over' ? payLine(open, t) : '';
  const words = part(
    'status',
    `<span class="${myTurn ? 'mine' : ''}">${statusLine(t, mine, myTurn)}</span>${pay ? `<span class="c31pay">${paid[open]?.gold ? '<img class="pix" src="art/icons/coin.png" alt="" width="20" height="20">' : ''}${pay}</span>` : ''}`,
  );
  part(
    'hand',
    !playing || !meSeat
      ? ''
      : `<div class="c31hand" data-hand="${esc(me())}">${
          holds(t, me())
            ? mine
                .map(c =>
                  cardHtml(c, {
                    big: true,
                    btn: true,
                    pick: myTurn && t.drawn && c !== t.took,
                    on: bs === '' || c[0] === bs,
                    cls: c === t.took ? 'took' : '',
                  }),
                )
                .join('')
            : '<p class="c31msg">You are out of lives. Watch the rest, or leave the table.</p>'
        }</div>
      <div class="c31me">${avatar(t, meSeat, 40)}<span class="c31hearts">${hearts(t, me())}</span><b class="c31tot">${holds(t, me()) ? `${score ?? '…'}<small>${score === null ? 'let one go' : bs ? SUITS[bs].n : 'three of a kind'}</small>` : ''}</b></div>`,
  );
  // the row for buttons is always there; Knock waits in it, greyed until it can be used
  part(
    'act',
    t.status === 'open'
      ? t.host === me()
        ? `<button class="primary" data-c31start ${t.seats.length >= 2 ? '' : 'disabled'}>Deal the cards</button>${t.seats.length < MAX_SEATS ? '<button data-c31bot>Add a bot</button>' : ''}`
        : ''
      : t.status === 'show'
        ? '<button class="primary" data-c31next>Next round</button>'
        : t.status === 'over'
          ? `${open === 'practice' ? '<button class="primary" data-c31again>Play again</button>' : ''}<button data-c31leave>Leave the table</button>`
          : alive(t, me())
            ? `<button class="c31knock" data-c31knock ${myTurn && canKnock(t) ? '' : 'disabled'}>Knock</button>`
            : '',
  );
  part(
    'log',
    (t.log || [])
      .slice(-3)
      .map(l => `<li>${esc(l)}</li>`)
      .join(''),
  );
  box.hidden = false;
  document.body.classList.add('c31open');
  glide(box, was, prev, t, me());
  if (words && prev) fadeIn(box.querySelector('[data-p="status"]'), isShown(t) && !isShown(prev) ? 500 : 0);
  drawn = { id: open, t, me: me() };
}

// ---------- Admin ----------
const FIELDS = [
  ['cardWin2', 'Gold for winning with two players', 0, 500, 1],
  ['cardWin3', 'Gold for winning with three players', 0, 500, 1],
  ['cardPlayGold', 'Gold for everyone else who played', 0, 500, 1],
  ['cardGamesDay', 'Family games that pay, per hero per day', 0, 50, 1],
];
function renderAdmin(body) {
  if (body.dataset.drawn) {
    FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-cardset="${k}"]`);
      if (i && document.activeElement !== i) i.value = cardSet(settings, k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">Thirty-One with two or more family heroes at the table. Amounts are before each hero's difficulty (Easy gets more, Hard less). Practice and bot games pay nothing, and card games never pay Stars.</p>
    ${FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-cardset="${k}" value="${cardSet(settings, k)}"></label>`).join('')}`;
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('cards', 'Card table: Thirty-One with family in the same town (plan 51)');
  stateDefaults({ cards: { day: '', n: 0, done: [] } });
  settingDefaults({ ...CARD_DEFAULTS });
  adminCard('aCards', 'Card table', renderAdmin);
  onLoadChar(() => setTimeout(payDue, 0));
  onReady(payDue);
  document.addEventListener('change', e => {
    const k = e.target.dataset?.cardset;
    if (!k || !isOwner) return;
    const f = FIELDS.find(x => x[0] === k);
    const v = Math.max(f[2], Math.min(f[3], Math.round(+e.target.value || 0)));
    e.target.value = v;
    setSettings({ ...settings, [k]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings).catch(err => toast('Could not save: ' + err.message));
  });
  const box = document.createElement('div');
  box.id = 'c31';
  box.hidden = true;
  document.body.append(box);
  townExtra(townSection);
  onRender(() => {
    if (!loaded) return;
    if (!flag('cards')) {
      if (sub) unwatch();
      if (open) close();
      return;
    }
    // keep listening once a game of yours is going, so your turn reaches you anywhere in the app
    if (!sub && !subErr) watch();
    // the family's saves arrive on their own: a table may be ready to clear now
    tidy();
  });
  onLeave(() => open && close());
  document.addEventListener('click', e => {
    const t = e.target;
    let b;
    if ((b = t.closest('[data-c31new]')) && !b.disabled) return startTable(b.dataset.c31new, 0);
    if ((b = t.closest('[data-c31practice]'))) return startTable(b.dataset.c31town || '', +b.dataset.c31practice);
    if ((b = t.closest('[data-c31sit]')) && !b.disabled) return sitDown(b.dataset.c31sit);
    if ((b = t.closest('[data-c31open]'))) return openTable(b.dataset.c31open);
    if (!t.closest('#c31')) return;
    if (t.closest('[data-c31close]')) return close();
    if (t.closest('[data-c31leave]')) return leaveTable();
    if (t.closest('[data-c31start]')) return move(open, me(), { move: 'start' });
    if (t.closest('[data-c31bot]')) return addBot(open);
    if (t.closest('[data-c31next]')) return move(open, me(), { move: 'next' });
    if (t.closest('[data-c31knock]')) return move(open, me(), { move: 'knock' });
    if (t.closest('[data-c31again]')) {
      const n = practice.seats.filter(s => s.bot).length;
      return startTable(practice.town, n);
    }
    if ((b = t.closest('[data-c31deck]'))) return move(open, me(), { move: 'draw', from: 'deck' });
    if ((b = t.closest('[data-c31pile]'))) return move(open, me(), { move: 'draw', from: 'pile' });
    if ((b = t.closest('[data-c31card]'))) return move(open, me(), { move: 'discard', card: b.dataset.c31card });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) close();
  });
}
