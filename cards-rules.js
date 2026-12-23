// Thirty-One at the card table (docs/plans/51-card-table.md, switch `cards`): the deck, the score of a hand,
// and every move of a round, as pure functions on one table object. cards.js keeps the table in Firestore
// (tables/{id}) and draws it; each move there runs one of these in a transaction, so two phones can't both move.
//
// A card is a short string: suit letter + rank, 'f1' (Ace of Fire) to 's13' (King of Stone).
// Suits are four of the game's elements; the faces are the three classes.
// Rules (classic Thirty-One): three cards each, one face up on the pile. On your turn draw from the deck or
// take the pile's top card, then discard one (not the card you just took from the pile). Your score is your
// best suit: Ace 11, faces 10, the rest their number; three of a kind is 30. Instead of drawing you may knock
// (once everyone has had a turn): everyone else gets one last turn, then hands are shown. The lowest hand
// loses a life, a knocker who is lowest loses two. 31 shows at once (a Blitz) and everyone else loses a life.
// Three lives each; the last hero with a life wins.

export const SUITS = {
  f: { n: 'Fire', el: 'fire' },
  w: { n: 'Water', el: 'water' },
  l: { n: 'Leaf', el: 'leaf' },
  s: { n: 'Stone', el: 'stone' },
};
export const SUIT_KEYS = Object.keys(SUITS);
// face cards are the classes: Jack = Ranger, Queen = Mage, King = Knight
export const FACES = {
  11: { n: 'Ranger', l: 'J', ic: 'class_ranger' },
  12: { n: 'Mage', l: 'Q', ic: 'class_mage' },
  13: { n: 'Knight', l: 'K', ic: 'class_knight' },
};
export const LIVES = 3;
export const MAX_SEATS = 3;
export const BLITZ = 31;
export const TRIPS = 30; // three of a kind
// a table nobody has touched for this long is dropped from the town's list (and may be cleared away)
export const STALE_MS = 6 * 3600 * 1000;

export const suitOf = c => c[0];
export const rankOf = c => +c.slice(1);
export const valueOf = c => {
  const r = rankOf(c);
  return r === 1 ? 11 : r > 10 ? 10 : r;
};
export const rankLabel = c => {
  const r = rankOf(c);
  return r === 1 ? 'A' : FACES[r] ? FACES[r].l : String(r);
};
export const cardName = c => {
  const r = rankOf(c);
  const rn = r === 1 ? 'Ace' : FACES[r] ? FACES[r].n : String(r);
  return `${rn} of ${SUITS[suitOf(c)].n}`;
};

export function newDeck() {
  const d = [];
  for (const s of SUIT_KEYS) for (let r = 1; r <= 13; r++) d.push(s + r);
  return d;
}
// rng() in [0, 1): Math.random in play, a seeded one in tests
export function shuffle(a, rng = Math.random) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// the score of a three-card hand: the best suit's total, or 30 for three of a kind
export function handScore(h) {
  if (h.length === 3 && h.every(c => rankOf(c) === rankOf(h[0]))) return TRIPS;
  let best = 0;
  for (const s of SUIT_KEYS)
    best = Math.max(
      best,
      h.filter(c => suitOf(c) === s).reduce((t, c) => t + valueOf(c), 0),
    );
  return best;
}
// the suit that scores, for lighting those cards up ('' for three of a kind)
export function bestSuit(h) {
  if (h.length === 3 && h.every(c => rankOf(c) === rankOf(h[0]))) return '';
  let best = -1,
    bs = '';
  for (const s of SUIT_KEYS) {
    const v = h.filter(c => suitOf(c) === s).reduce((t, c) => t + valueOf(c), 0);
    if (v > best) [best, bs] = [v, s];
  }
  return bs;
}
// the best score keeping three of four cards, and which card to let go for it. keep: a card that can't go.
export function bestDrop(h4, keep) {
  let best = -1,
    drop = null;
  for (const c of h4) {
    if (c === keep) continue;
    const v = handScore(h4.filter(x => x !== c));
    // equal scores: let go of the lowest card
    if (v > best || (v === best && valueOf(c) < valueOf(drop))) [best, drop] = [v, c];
  }
  return { score: best, drop };
}

// ---------- the table ----------
// t = { status: 'open'|'play'|'show'|'over', seats: [{cid, name, bot?}], lives: {cid: n}, deck, pile, hands: {cid: [...]},
//       turn (seat index), took (the card taken from the pile this turn, or ''), drawn (bool), knock (cid or ''),
//       turns (turns played this round), round, dealer (seat index), host (cid), log: [line], show: {...} }
export function newTable({ host, name, town, bot = false }) {
  return {
    v: 1,
    status: 'open',
    town: town || '',
    host,
    seats: [{ cid: host, name, ...(bot ? { bot: true } : {}) }],
    lives: { [host]: LIVES },
    deck: [],
    pile: [],
    hands: {},
    turn: 0,
    took: '',
    drawn: false,
    knock: '',
    turns: 0,
    round: 0,
    dealer: -1,
    log: [],
    show: null,
  };
}
const fail = msg => ({ err: msg });
const clone = t => JSON.parse(JSON.stringify(t));
const seatOf = (t, cid) => t.seats.findIndex(s => s.cid === cid);
export const alive = (t, cid) => (t.lives[cid] || 0) > 0;
export const aliveSeats = t => t.seats.filter(s => alive(t, s.cid));
export const whoseTurn = t => t.seats[t.turn]?.cid || '';
const say = (t, line) => {
  t.log = [...(t.log || []), line].slice(-6);
};
const nameOf = (t, cid) => t.seats.find(s => s.cid === cid)?.name || 'Someone';
// the next seat after i that still has a life
function nextSeat(t, i) {
  for (let k = 1; k <= t.seats.length; k++) {
    const j = (i + k) % t.seats.length;
    if (alive(t, t.seats[j].cid)) return j;
  }
  return i;
}

export function join(t0, { cid, name, bot = false }) {
  if (t0.status !== 'open') return fail('That game has started.');
  if (seatOf(t0, cid) >= 0) return { t: t0 };
  if (t0.seats.length >= MAX_SEATS) return fail('That table is full.');
  const t = clone(t0);
  t.seats.push({ cid, name, ...(bot ? { bot: true } : {}) });
  t.lives[cid] = LIVES;
  say(t, `${name} sat down.`);
  return { t };
}
export function leaveOpen(t0, cid) {
  const i = seatOf(t0, cid);
  if (i < 0 || t0.status !== 'open') return { t: t0 };
  const t = clone(t0);
  t.seats.splice(i, 1);
  delete t.lives[cid];
  return { t };
}
export function start(t0, cid, rng = Math.random) {
  if (t0.status !== 'open') return fail('That game has started.');
  if (cid !== t0.host) return fail('The host starts the game.');
  if (t0.seats.length < 2) return fail('Needs 2 or 3 players.');
  const t = clone(t0);
  t.dealer = Math.floor(rng() * t.seats.length);
  return { t: deal(t, rng) };
}
// a new round: shuffle, three each, one card face up. A dealt 31 shows at once.
export function deal(t0, rng = Math.random) {
  const t = clone(t0);
  t.round = (t.round || 0) + 1;
  t.dealer = nextSeat(t, t.dealer);
  const deck = shuffle(newDeck(), rng);
  t.hands = {};
  for (const s of aliveSeats(t)) t.hands[s.cid] = deck.splice(0, 3);
  t.pile = [deck.shift()];
  t.deck = deck;
  t.turn = nextSeat(t, t.dealer);
  t.took = '';
  t.drawn = false;
  t.knock = '';
  t.turns = 0;
  t.show = null;
  t.status = 'play';
  say(t, `Round ${t.round}. ${nameOf(t, whoseTurn(t))} goes first.`);
  const blitz = aliveSeats(t).filter(s => handScore(t.hands[s.cid]) === BLITZ);
  if (blitz.length)
    return showdown(
      t,
      blitz.map(s => s.cid),
    );
  return t;
}
// knocking waits until everyone has had a turn
export const canKnock = t => t.status === 'play' && !t.knock && !t.drawn && t.turns >= aliveSeats(t).length;

export function draw(t0, cid, from) {
  if (t0.status !== 'play') return fail('The round is over.');
  if (whoseTurn(t0) !== cid) return fail("It isn't your turn.");
  if (t0.drawn) return fail('Discard a card first.');
  const t = clone(t0);
  let c;
  if (from === 'pile') {
    if (!t.pile.length) return fail('The pile is empty.');
    c = t.pile.pop();
    t.took = c;
  } else {
    if (!t.deck.length) {
      // out of cards: the pile (all but its top) is shuffled back in
      const top = t.pile.pop();
      t.deck = shuffle(t.pile);
      t.pile = top ? [top] : [];
      say(t, 'The pile was shuffled back into the deck.');
    }
    if (!t.deck.length) return fail('No cards left.');
    c = t.deck.shift();
    t.took = '';
  }
  t.hands[cid] = [...t.hands[cid], c];
  t.drawn = true;
  return { t, card: c };
}
export function discard(t0, cid, card) {
  if (t0.status !== 'play') return fail('The round is over.');
  if (whoseTurn(t0) !== cid) return fail("It isn't your turn.");
  if (!t0.drawn) return fail('Draw a card first.');
  if (card === t0.took) return fail("You can't put back the card you just took.");
  if (!t0.hands[cid].includes(card)) return fail('That card is not in your hand.');
  const t = clone(t0);
  t.hands[cid] = t.hands[cid].filter(c => c !== card);
  t.pile.push(card);
  t.drawn = false;
  t.took = '';
  t.turns++;
  if (handScore(t.hands[cid]) === BLITZ) return { t: showdown(t, [cid]) };
  return { t: passTurn(t) };
}
export function knock(t0, cid) {
  if (whoseTurn(t0) !== cid) return fail("It isn't your turn.");
  if (!canKnock(t0))
    return fail(t0.knock ? 'Someone already knocked.' : 'Knocking opens once everyone has had a turn.');
  const t = clone(t0);
  t.knock = cid;
  t.turns++;
  say(t, `${nameOf(t, cid)} knocked! One last turn each.`);
  return { t: passTurn(t) };
}
function passTurn(t) {
  t.turn = nextSeat(t, t.turn);
  if (t.knock && whoseTurn(t) === t.knock) return showdown(t, []);
  return t;
}
// hands are shown: who loses lives, and whether the game is over
export function showdown(t0, blitzers) {
  const t = clone(t0);
  const live = aliveSeats(t).map(s => s.cid);
  const scores = Object.fromEntries(live.map(c => [c, handScore(t.hands[c] || [])]));
  const lost = {};
  if (blitzers.length) {
    for (const c of live) if (!blitzers.includes(c)) lost[c] = 1;
    say(t, `${blitzers.map(c => nameOf(t, c)).join(' and ')} hit 31! Everyone else loses a life.`);
  } else {
    const low = Math.min(...live.map(c => scores[c]));
    for (const c of live) if (scores[c] === low) lost[c] = c === t.knock ? 2 : 1;
    say(
      t,
      `Lowest hand: ${Object.keys(lost)
        .map(c => nameOf(t, c) + (lost[c] > 1 ? ' (knocked, loses 2)' : ''))
        .join(', ')}.`,
    );
  }
  for (const [c, n] of Object.entries(lost)) t.lives[c] = Math.max(0, (t.lives[c] || 0) - n);
  const still = aliveSeats(t);
  t.show = { scores, lost, blitz: blitzers, knock: t.knock };
  t.drawn = false;
  t.took = '';
  if (still.length <= 1) {
    t.status = 'over';
    // everyone out at once (a Blitz can do it): the best hand among them wins
    const win = still[0]?.cid || live.reduce((a, b) => (scores[b] > scores[a] ? b : a));
    t.winner = win;
    if (!still.length) t.lives[win] = 1;
    say(t, `${nameOf(t, win)} wins the game!`);
  } else t.status = 'show';
  return t;
}
export function nextRound(t0, rng = Math.random) {
  if (t0.status !== 'show') return fail('The round is still going.');
  return { t: deal(t0, rng) };
}
// a player who walks away in the middle loses every life; their turn passes on
export function quit(t0, cid) {
  const i = seatOf(t0, cid);
  if (i < 0) return { t: t0 };
  if (t0.status === 'open') return leaveOpen(t0, cid);
  if (t0.status === 'over' || !alive(t0, cid)) return { t: t0 };
  let t = clone(t0);
  const mine = whoseTurn(t) === cid;
  if (mine && t.drawn) {
    // put the drawn card back on the pile so the hand is three again
    const c = t.took || t.hands[cid][t.hands[cid].length - 1];
    t.hands[cid] = t.hands[cid].filter(x => x !== c);
    t.pile.push(c);
    t.drawn = false;
    t.took = '';
  }
  t.lives[cid] = 0;
  t.left = { ...(t.left || {}), [cid]: true }; // folded: no gold for this game
  if (t.knock === cid) t.knock = '';
  say(t, `${nameOf(t, cid)} left the table.`);
  const still = aliveSeats(t);
  if (still.length <= 1) {
    t.status = 'over';
    t.winner = still[0]?.cid || '';
    if (t.round < 2) t.short = true; // folded in the first round: not a game that pays
    if (t.winner) say(t, `${nameOf(t, t.winner)} wins the game!`);
    return { t };
  }
  if (t.status === 'play' && mine) t = passTurn(t);
  return { t };
}

// ---------- the bot (practice seats) ----------
// A plain, decent player: knocks on 27+, takes the pile's top card when it makes the hand better, and lets go of
// whatever card helps least. Returns the next move: {move: 'knock'|'draw', from} or {move: 'discard', card}.
export function botMove(t, cid, o = {}) {
  const h = t.hands[cid];
  const knockAt = o.knockAt ?? 27;
  if (!t.drawn) {
    const now = handScore(h);
    if (canKnock(t) && now >= knockAt) return { move: 'knock' };
    const top = t.pile[t.pile.length - 1];
    if (top && bestDrop([...h, top], top).score > now) return { move: 'draw', from: 'pile' };
    return { move: 'draw', from: 'deck' };
  }
  return { move: 'discard', card: bestDrop(h, t.took).drop };
}
// apply any move object to the table
export function applyMove(t, cid, m, rng) {
  if (m.move === 'knock') return knock(t, cid);
  if (m.move === 'draw') return draw(t, cid, m.from);
  if (m.move === 'discard') return discard(t, cid, m.card);
  if (m.move === 'next') return nextRound(t, rng);
  if (m.move === 'start') return start(t, cid, rng);
  if (m.move === 'quit') return quit(t, cid);
  return fail('Unknown move.');
}
// a table still worth listing: not finished, and touched recently
export const liveTable = (t, now) => t && t.status !== 'over' && now - (t.at || 0) < STALE_MS;

// ---------- gold for a finished family game ----------
// A family game is one with two or more people at the table. Its winner is paid, and everyone else who stayed gets
// a little; practice, games against bots alone, players who folded and games folded in the first round pay nothing.
// Each hero's own game pays its own hero, once a table, and counts it toward the day's cap. Never Stars.
export const CARD_DEFAULTS = {
  cardWin2: 25, // the winner of a family game between two people (Josh, 2026-12-23)
  cardWin3: 50, // ...and between three
  cardPlayGold: 3, // everyone else who played it through
  cardGamesDay: 3, // family games that pay each hero in a day
};
export const cardSet = (settings, k) => {
  const v = settings?.[k];
  return v === undefined || v === null || v === '' || !isFinite(+v) ? CARD_DEFAULTS[k] : +v;
};
export const people = t => t.seats.filter(s => !s.bot);
export const familyGame = t => people(t).length >= 2;
// the winner's gold goes by the people who sat down; a bot in the third seat doesn't raise it
export const winKey = t => (people(t).length >= 3 ? 'cardWin3' : 'cardWin2');
// this hero's record: { day, n: paid games that day, done: [ids of tables already settled] }
export const cardLeft = (rec, day, settings) =>
  Math.max(0, cardSet(settings, 'cardGamesDay') - (rec?.day === day ? rec.n || 0 : 0));
// does this finished table still have to be settled for the hero
export const cardDue = (t, id, cid, rec) =>
  t.status === 'over' &&
  familyGame(t) &&
  t.seats.some(s => s.cid === cid) &&
  !t.left?.[cid] &&
  !(rec?.done || []).includes(id);
// settle one: the gold before the hero's difficulty, why, and the record afterwards
export function cardPay(t, id, cid, rec, day, settings) {
  const won = t.winner === cid,
    n = rec?.day === day ? rec.n || 0 : 0,
    done = [...(rec?.done || []), id].slice(-100);
  const gold = cardSet(settings, won ? winKey(t) : 'cardPlayGold');
  const why = t.short ? 'short' : n >= cardSet(settings, 'cardGamesDay') ? 'cap' : gold > 0 ? 'paid' : 'off';
  return { won, why, gold: why === 'paid' ? gold : 0, rec: { day, n: n + (why === 'paid' ? 1 : 0), done } };
}
// a table is cleared from Firestore once everyone it owes has settled it, or after a week untouched.
// recOf(cid): that hero's record, undefined when unknown (still owed)
export const KEEP_MS = 7 * 24 * 3600 * 1000;
export const canClear = (t, id, recOf, now) =>
  now - (t.at || 0) > KEEP_MS ||
  (t.status === 'over' && (!familyGame(t) || people(t).every(s => !cardDue(t, id, s.cid, recOf(s.cid)))));

// ---------- which cards move ----------
// Between two looks at the same table: each card that changed place, as {c, from, flip, wait, late}. from is 'deck',
// 'pile' or the hero whose hand it left; flip 'up' or 'down' when it turns over on the way (a card is face up on the
// pile, in my own hand, and everywhere once hands are shown); wait is its turn in a line of cards (the deal goes
// round the table one card each); late is ms to hold back, so hands turn over after the last card has landed.
const placeOf = t => {
  const m = {};
  for (const [cid, h] of Object.entries(t.hands || {})) for (const c of h) m[c] = cid;
  for (const c of t.pile || []) m[c] = 'pile';
  return m;
};
const shown = t => t.status === 'show' || t.status === 'over';
export function cardPlan(prev, t, me) {
  if (!t.round) return [];
  const up = (tb, at) => at === 'pile' || at === me || (at !== 'deck' && shown(tb));
  const top = t.pile[t.pile.length - 1],
    seats = t.seats.map(s => s.cid).filter(cid => t.hands[cid]);
  if (prev.round !== t.round || (shown(prev) && !shown(t))) {
    const out = [];
    for (let i = 0; i < 3; i++)
      seats.forEach((cid, j) => {
        const c = t.hands[cid][i];
        if (c) out.push({ c, from: 'deck', flip: up(t, cid) ? 'up' : '', wait: i * seats.length + j, late: 0 });
      });
    if (top) out.push({ c: top, from: 'deck', flip: 'up', wait: seats.length * 3, late: 0 });
    return out;
  }
  const was = placeOf(prev),
    out = [];
  const add = (c, at, wait, late) => {
    const from = was[c] || 'deck',
      a = up(prev, from),
      b = up(t, at);
    if (from !== at || a !== b) out.push({ c, from, flip: a === b ? '' : b ? 'up' : 'down', wait, late });
  };
  if (top) add(top, 'pile', 0, 0);
  let n = 0;
  for (const cid of seats) {
    const turning = shown(t) && !shown(prev) && cid !== me;
    for (const c of t.hands[cid]) add(c, cid, turning ? n++ : 0, turning ? 450 : 0);
  }
  return out;
}

// ---------- how a card looks (HTML strings; cards.css styles them) ----------
// A face-up card: rank and a small suit picture in two corners, the suit's element in the middle (the class
// shield on a face card, the element on a gold laurel for an Ace) and its points on a tag when they aren't
// the number on it. o.on: a card that counts toward the hand's score; o.pick: can be tapped; o.big: in your hand;
// o.btn: a button even when it can't be tapped now, so the card on screen stays the same element between turns.
// where the element pictures sit on a number card, in % of the pip box
const P9 = [
  [25, 12],
  [75, 12],
  [25, 37],
  [75, 37],
  [25, 63],
  [75, 63],
  [25, 88],
  [75, 88],
];
const PIPS = {
  2: [
    [50, 12],
    [50, 88],
  ],
  3: [
    [50, 12],
    [50, 50],
    [50, 88],
  ],
  4: [
    [25, 12],
    [75, 12],
    [25, 88],
    [75, 88],
  ],
  5: [
    [25, 12],
    [75, 12],
    [50, 50],
    [25, 88],
    [75, 88],
  ],
  6: [
    [25, 12],
    [75, 12],
    [25, 50],
    [75, 50],
    [25, 88],
    [75, 88],
  ],
  7: [
    [25, 12],
    [75, 12],
    [50, 31],
    [25, 50],
    [75, 50],
    [25, 88],
    [75, 88],
  ],
  8: [
    [25, 12],
    [75, 12],
    [50, 31],
    [25, 50],
    [75, 50],
    [50, 69],
    [25, 88],
    [75, 88],
  ],
  9: [...P9, [50, 50]],
  10: [...P9, [50, 24], [50, 76]],
};
const icon = (ic, cls) => `<img class="pix ${cls}" src="art/icons/${ic}.png" alt="" draggable="false">`;
export function cardHtml(c, o = {}) {
  const s = suitOf(c),
    r = rankOf(c),
    el = SUITS[s].el,
    face = FACES[r];
  const mid =
    r === 1
      ? `<span class="c31ace">${icon('laurel', 'c31lau')}${icon('el_' + el, 'c31mid')}</span>`
      : face
        ? `<span class="c31face">${icon(face.ic, 'c31mid')}<b>${face.n}</b></span>`
        : `<span class="c31pips">${PIPS[r].map(([x, y]) => `<img class="pix" src="art/icons/el_${el}.png" alt="" draggable="false" style="left:${x}%;top:${y}%">`).join('')}</span>`;
  const pts = r === 1 || face ? `<i class="c31pts">${valueOf(c)}</i>` : '';
  const corner = cls => `<span class="c31cor ${cls}"><b>${rankLabel(c)}</b>${icon('el_' + el, 'c31ico')}</span>`;
  const cls = [
    'c31',
    'c31-' + s,
    o.on ? 'c31on' : '',
    o.off ? 'c31off' : '',
    o.pick ? 'pick' : '',
    o.big ? 'c31big' : '',
    o.cls || '',
  ]
    .filter(Boolean)
    .join(' ');
  const tag = o.pick || o.btn ? 'button' : 'div';
  return `<${tag} class="${cls}" ${o.btn ? `data-c="${c}"` : ''} ${o.pick ? `data-c31card="${c}"` : o.btn ? 'disabled' : ''} aria-label="${cardName(c)}">${corner('tl')}${mid}${pts}</${tag}>`;
}
// a face-down card (the deck, other players' hands)
export const backHtml = (o = {}) => {
  const tag = o.pick || o.btn ? 'button' : 'div';
  return `<${tag} class="c31 c31back ${o.cls || ''}" ${o.pick ? 'data-c31deck' : o.btn ? 'disabled' : ''} aria-label="${o.label || 'Card'}"><img class="pix" src="art/app/crest.png" alt="" draggable="false"></${tag}>`;
};
