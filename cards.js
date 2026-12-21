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
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  chars,
  feature,
  flag,
  fs,
  lab,
  loaded,
  lookOf,
  onLeave,
  onRender,
  profile,
  render,
  toast,
} from './core.js';
import { townExtra } from './town.js';
import { myClass } from './combat.js';
import {
  LIVES,
  MAX_SEATS,
  SUITS,
  alive,
  applyMove,
  backHtml,
  bestSuit,
  canKnock,
  cardHtml,
  cardName,
  handScore,
  join,
  liveTable,
  newTable,
  botMove,
  whoseTurn,
} from './cards-rules.js';

// table looks being tried (Josh 2026-12-21: keep the game's own look, not a green card table)
const LOOKS = ['camp', 'land', 'stars', 'town', 'tavern', 'tray'];
const myClassName = () => {
  try {
    return myClass() || '';
  } catch {
    return '';
  }
};
// full-screen landscapes behind the table: the campfire at night (glow, embers, stars), the town you're in,
// or the stargazers' ridge under a night sky. Effects are CSS only, so they cost nothing to draw.
const rnd = (i, k) => {
  const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
function sceneBg(look, townPic) {
  const pic = look === 'camp' ? 'art/scene/ashfallcam.png' : look === 'stars' ? 'art/scene/stargazers.png' : townPic;
  const stars =
    look === 'land'
      ? ''
      : Array.from(
          { length: 26 },
          (_, i) =>
            `<i class="c31star" style="left:${(rnd(i, 1) * 100).toFixed(1)}%;top:${(rnd(i, 2) * (look === 'camp' ? 30 : 45)).toFixed(1)}%;animation-delay:${(rnd(i, 3) * 4).toFixed(2)}s"></i>`,
        ).join('');
  // sparks: each its own start, pace, drift and size, already mid-flight when the table opens
  const fire =
    look === 'camp'
      ? `<i class="c31glow"></i>${Array.from({ length: 16 }, (_, i) => {
          const r = k => rnd(i, k);
          const t = 7 + r(5) * 6;
          return `<i class="c31ember" style="--x:${((r(4) - 0.5) * 34).toFixed(0)}px;--t:${t.toFixed(2)}s;--d:${(-r(6) * t * 2).toFixed(2)}s;--h:${(22 + r(7) * 26).toFixed(0)}vh;--w:${(1.6 + r(8) * 2.2).toFixed(2)}s;--sw:${(6 + r(9) * 16).toFixed(0)}px;--s:${r(10) < 0.35 ? 3 : 2}px"><b></b></i>`;
        }).join('')}`
      : '';
  const clouds = look === 'land' ? '<i class="c31cloud"></i><i class="c31cloud c2"></i>' : '';
  return `<div class="c31bg bg-${look}"><i class="c31pic" style="background-image:url(${pic})"></i><i class="c31tint"></i>${stars}${clouds}${fire}</div>`;
}
const BOT_NAMES = ['Pip', 'Bramble'];
const BOT_LOOKS = [
  { race: 'elf', build: 'chibi', hair: 'bob', hairColor: 'blonde', tunic: 'teal', hat: 'none' },
  { race: 'orc', build: 'chibi', hair: 'spiky', hairColor: 'black', tunic: 'violet', hat: 'band' },
];
let tables = {}, // id -> table, the town tables from Firestore
  sub = null, // the Firestore listener while the switch is on
  subErr = '',
  open = '', // the table on screen: a Firestore id, or 'practice'
  practice = null, // the practice table (local only)
  busy = false,
  botT = null,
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
      tables = {};
      s.docs.forEach(d => (tables[d.id] = { ...d.data(), id: d.id }));
      noticeTurns();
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

// run one move on a table: a transaction on Firestore, or straight on the practice table
async function move(id, cid, m) {
  if (busy && !isBot(cid)) return;
  busy = true;
  try {
    if (id === 'practice') {
      const r = applyMove(practice, cid, m);
      if (r.err) toast(r.err);
      else practice = r.t;
      return r;
    }
    const ref = doc(fs, 'tables', id);
    const r = await runTransaction(fs, async tx => {
      const cur = await tx.get(ref);
      if (!cur.exists()) return { err: 'That table was put away.' };
      const out = applyMove(cur.data(), cid, m);
      if (out.err) return out;
      tx.set(ref, { ...out.t, at: Date.now(), rev: (cur.data().rev || 0) + 1 });
      return out;
    });
    if (r.err) toast(r.err);
    return r;
  } catch (e) {
    console.error(e);
    toast('That move did not go through. Try again.');
  } finally {
    busy = false;
    draw();
    runBots();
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
    t.drawn ? 700 : 900,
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
  return `<h3>Card table</h3><div class="c31town"><p class="sub">Thirty-One for 2 or 3. Get your best suit closest to 31. Family in ${esc(PLACE[town]?.n || 'this town')} can sit down at your table.</p>${note}${rows}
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
  $('c31').innerHTML = '';
  document.body.classList.remove('c31open');
}
const hearts = (t, cid) =>
  Array.from(
    { length: LIVES },
    (_, i) =>
      `<img class="pix" src="art/icons/${i < (t.lives[cid] || 0) ? 'heart_full' : 'heart_empty'}.png" alt="" width="18" height="18">`,
  ).join('');
const avatar = (t, s, px) =>
  s.bot ? heroSvg(BOT_LOOKS[+s.cid.slice(3)] || BOT_LOOKS[0], px) : heroSvg(lookOf(s.cid, chars[s.cid]?.look), px);

function seatHtml(t, s) {
  const out = !alive(t, s.cid),
    turn = t.status === 'play' && whoseTurn(t) === s.cid,
    h = t.hands?.[s.cid] || [],
    show = t.status === 'show' || t.status === 'over';
  const lost = t.show?.lost?.[s.cid];
  const cards = out
    ? '<span class="c31out">Out</span>'
    : show
      ? h.map(c => cardHtml(c, { cls: 'c31xs', on: bestSuit(h) === '' || c[0] === bestSuit(h) })).join('')
      : h.map(() => backHtml({ cls: 'c31xs' })).join('');
  return `<div class="c31seat ${turn ? 'turn' : ''} ${out ? 'gone' : ''}"><div class="c31who">${avatar(t, s, 40)}<div><b>${esc(s.name)}</b>${t.knock === s.cid ? '<i class="c31knocked">Knocked</i>' : ''}<span class="c31hearts">${hearts(t, s.cid)}</span></div></div>
  <div class="c31cards">${cards}</div>${show && !out ? `<div class="c31score">${t.show?.scores?.[s.cid] ?? handScore(h)}${lost ? ` <em>−${lost} ${lost > 1 ? 'lives' : 'life'}</em>` : ''}</div>` : ''}</div>`;
}
function statusLine(t, mine, myTurn) {
  if (t.status === 'open')
    return t.host === me() ? 'Waiting for players. Start when 2 or 3 are seated.' : 'Waiting for the host to start.';
  if (t.status === 'over')
    return t.winner === me() ? 'You win the game!' : `${esc(nameOf(t, t.winner))} wins the game!`;
  if (t.status === 'show') return esc(t.log[t.log.length - 1] || 'Round over.');
  if (!alive(t, me())) return `You're out. ${esc(nameOf(t, whoseTurn(t)))} is playing.`;
  if (!myTurn) return `${esc(nameOf(t, whoseTurn(t)))}'s turn${t.knock ? ' (last turn: someone knocked)' : ''}…`;
  if (t.drawn) return t.took ? 'Tap a card to let it go (not the one you just took).' : 'Tap a card to let it go.';
  const top = t.pile[t.pile.length - 1];
  return `Your turn: draw from the deck${top ? `, or take the ${cardName(top)}` : ''}${canKnock(t) ? ', or knock' : ''}.`;
}
const nameOf = (t, cid) => t.seats.find(s => s.cid === cid)?.name || 'Someone';

function draw() {
  const box = $('c31');
  const t = open && tableOf(open);
  if (!t) {
    if (open) close();
    return;
  }
  const look = LOOKS.includes(localStorage.getItem('hq-c31look')) ? localStorage.getItem('hq-c31look') : LOOKS[0];
  const mine = t.hands?.[me()] || [],
    myTurn = t.status === 'play' && whoseTurn(t) === me() && alive(t, me()),
    others = t.seats.filter(s => s.cid !== me()),
    meSeat = t.seats.find(s => s.cid === me());
  const top = t.pile?.[t.pile.length - 1];
  const bs = mine.length === 3 ? bestSuit(mine) : '';
  const score = mine.length === 3 ? handScore(mine) : null;
  let mid = '';
  if (t.status === 'open') {
    mid = `<div class="c31lobby">${t.seats.map(s => `<div class="c31who">${avatar(t, s, 56)}<b>${esc(s.name)}</b></div>`).join('')}${Array.from({ length: MAX_SEATS - t.seats.length }, () => '<div class="c31who empty"><span>Open seat</span></div>').join('')}</div>
    ${t.host === me() ? `<div class="c31btns"><button class="primary" data-c31start ${t.seats.length >= 2 ? '' : 'disabled'}>Deal the cards</button>${t.seats.length < MAX_SEATS ? '<button data-c31bot>Add a bot</button>' : ''}</div>` : ''}`;
  } else {
    mid = `<div class="c31felt">${look === 'tavern' ? '<img class="pix c31candle" src="art/home/candle.png" alt=""><img class="pix c31lamp" src="art/home/lantern_iron.png" alt="">' : ''}<div class="c31pile">${backHtml({ pick: myTurn && !t.drawn, cls: 'c31deck', label: 'Draw from the deck' })}<span>Deck · ${t.deck.length}</span></div>
    <div class="c31pile">${top ? (myTurn && !t.drawn ? cardHtml(top, { pick: true, cls: 'c31top' }).replace('data-c31card', 'data-c31pile') : cardHtml(top)) : '<div class="c31 c31empty"></div>'}<span>Pile</span></div></div>`;
  }
  const handHtml =
    t.status === 'open' || !meSeat
      ? ''
      : !alive(t, me())
        ? '<p class="c31msg">You are out of lives. Watch the rest, or leave the table.</p>'
        : `<div class="c31hand ${t.drawn && myTurn ? 'pickone' : ''}">${mine
            .map(c =>
              cardHtml(c, {
                big: true,
                pick: myTurn && t.drawn,
                on: mine.length === 3 && (bs === '' || c[0] === bs),
                cls: c === t.took ? 'took' : t.drawn && myTurn && c === mine[mine.length - 1] && !t.took ? 'fresh' : '',
              }),
            )
            .join('')}</div>
      <div class="c31me">${avatar(t, meSeat, 40)}<span class="c31hearts">${hearts(t, me())}</span>${score !== null ? `<b class="c31tot">${score}<small>${bs ? SUITS[bs].n : 'three of a kind'}</small></b>` : '<b class="c31tot">…<small>pick one to let go</small></b>'}
      ${myTurn && canKnock(t) ? '<button class="c31knock" data-c31knock>Knock</button>' : ''}</div>`;
  const foot =
    t.status === 'show'
      ? '<button class="primary" data-c31next>Next round</button>'
      : t.status === 'over'
        ? `${open === 'practice' ? '<button class="primary" data-c31again>Play again</button>' : ''}<button data-c31leave>Leave the table</button>`
        : '';
  const townPic = TOWNS[t.town] ? `art/town/${TOWNS[t.town].scene || t.town}.png` : 'art/town/hearth.png';
  const deco =
    look === 'town'
      ? `<div class="c31scene"><img class="pix" src="${townPic}" alt=""><span>${esc(PLACE[t.town]?.n || 'Town square')}</span></div>`
      : '';
  const bg = look === 'camp' || look === 'land' || look === 'stars' ? sceneBg(look, townPic) : '';
  box.innerHTML = `${bg}<div class="c31wrap lk-${look} ${look === 'tray' ? 'cls-' + (myClassName() || 'knight') : ''}">${deco}<div class="c31bar"><button class="tback" data-c31close>‹ Town</button><b>Thirty-One${t.round ? ` · Round ${t.round}` : ''}</b><button data-c31leave class="c31leave">${t.status === 'over' ? 'Done' : 'Leave'}</button></div>
  ${t.status === 'open' ? '' : `<div class="c31seats">${others.map(s => seatHtml(t, s)).join('')}</div>`}
  ${mid}
  <p class="c31status ${myTurn ? 'mine' : ''}">${statusLine(t, mine, myTurn)}</p>
  ${handHtml}
  ${foot ? `<div class="c31btns">${foot}</div>` : ''}
  <details class="c31rules"><summary>How to play</summary><p>Everyone has 3 cards and 3 lives. Your score is your best suit added up: Ace 11, Ranger, Mage and Knight 10, the rest their number. Three of a kind is 30.</p><p>On your turn take the deck's top card or the pile's, then let one card go onto the pile. When you think you're winning, knock instead of drawing: everyone else gets one more turn, then hands are shown. Lowest hand loses a life (a knocker who's lowest loses two). Hit 31 and everyone else loses a life at once. Last hero with a life wins.</p></details>
  ${
    t.log?.length
      ? `<ul class="c31log">${t.log
          .slice(-3)
          .map(l => `<li>${esc(l)}</li>`)
          .join('')}</ul>`
      : ''
  }</div>`;
  box.hidden = false;
  document.body.classList.add('c31open');
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('cards', 'Card table: Thirty-One with family in the same town (plan 51)');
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
