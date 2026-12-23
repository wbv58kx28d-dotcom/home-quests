// The card table (docs/plans/51-card-table.md): Thirty-One's scoring, every move's checks, knocking, the Blitz,
// lives and the end of a game, and whole games played by bots to show they always finish.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLITZ,
  CARD_DEFAULTS,
  KEEP_MS,
  LIVES,
  applyMove,
  bestDrop,
  bestSuit,
  botMove,
  canClear,
  canKnock,
  cardDue,
  cardLeft,
  cardPay,
  cardPlan,
  cardHtml,
  backHtml,
  discard,
  draw,
  handScore,
  join,
  knock,
  liveTable,
  newDeck,
  newTable,
  quit,
  seeded,
  showdown,
  start,
  whoseTurn,
} from '../cards-rules.js';
import { existsSync } from 'node:fs';
import { RESET_GROUPS, STATE_V } from '../rules.js';

const table3 = () => {
  let t = newTable({ host: 'a', name: 'Ann' });
  t = join(t, { cid: 'b', name: 'Ben' }).t;
  t = join(t, { cid: 'c', name: 'Cy' }).t;
  return t;
};
// a table mid-round with chosen hands, a's turn
const rigged = (hands, o = {}) => ({
  ...table3(),
  status: 'play',
  hands,
  deck: ['s2', 's3', 's4', 's5', 's6'],
  pile: ['w2'],
  turn: 0,
  turns: 0,
  round: 1,
  ...o,
});

test('a deck has 52 different cards', () => {
  const d = newDeck();
  assert.equal(d.length, 52);
  assert.equal(new Set(d).size, 52);
});

test('a hand scores its best suit; aces 11, faces 10, three of a kind 30', () => {
  assert.equal(handScore(['f1', 'f13', 'f12']), 31);
  assert.equal(handScore(['f1', 'f7', 'w10']), 18);
  assert.equal(handScore(['f2', 'w3', 'l4']), 4);
  assert.equal(handScore(['f7', 'w7', 's7']), 30);
  assert.equal(handScore(['f11', 'w11', 's11']), 30);
  assert.equal(bestSuit(['f1', 'f7', 'w10']), 'f');
  assert.equal(bestSuit(['f7', 'w7', 's7']), '');
});

test('bestDrop keeps the best three and never drops the kept card', () => {
  assert.deepEqual(bestDrop(['f1', 'f13', 'w2', 'f12']), { score: 31, drop: 'w2' });
  assert.equal(bestDrop(['f1', 'f13', 'w2', 'f12'], 'w2').drop !== 'w2', true);
});

test('seats: up to three, no joining once dealt, the host deals', () => {
  let t = table3();
  assert.ok(join(t, { cid: 'd', name: 'Di' }).err);
  assert.ok(start(t, 'b').err, 'only the host deals');
  const r = start(t, 'a', seeded(4));
  assert.equal(r.t.status === 'play' || r.t.status === 'show', true);
  assert.ok(join(r.t, { cid: 'd', name: 'Di' }).err);
  t = newTable({ host: 'a', name: 'Ann' });
  assert.ok(start(t, 'a').err, 'needs two');
});

test('a deal gives three cards each and one on the pile, and nothing is lost', () => {
  for (let s = 1; s < 50; s++) {
    const t = start(table3(), 'a', seeded(s)).t;
    const all = [...t.deck, ...t.pile, ...Object.values(t.hands).flat()];
    assert.equal(all.length, 52);
    assert.equal(new Set(all).size, 52);
    for (const h of Object.values(t.hands)) assert.equal(h.length, 3);
    assert.equal(t.pile.length, 1);
  }
});

test('a turn is draw then discard, in order, by the player whose turn it is', () => {
  const t = rigged({ a: ['f2', 'f3', 'w9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 's11'] });
  assert.ok(draw(t, 'b', 'deck').err, 'not your turn');
  assert.ok(discard(t, 'a', 'f2').err, 'draw first');
  const d = draw(t, 'a', 'deck');
  assert.equal(d.card, 's2');
  assert.equal(d.t.hands.a.length, 4);
  assert.ok(draw(d.t, 'a', 'deck').err, 'one draw a turn');
  assert.ok(discard(d.t, 'a', 'l9').err, 'not in hand');
  const e = discard(d.t, 'a', 'w9').t;
  assert.deepEqual(e.hands.a, ['f2', 'f3', 's2']);
  assert.equal(e.pile[e.pile.length - 1], 'w9');
  assert.equal(whoseTurn(e), 'b');
});

test('the card taken from the pile cannot go straight back', () => {
  const t = rigged({ a: ['f2', 'f3', 'w9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 's11'] });
  const d = draw(t, 'a', 'pile').t;
  assert.equal(d.took, 'w2');
  assert.ok(discard(d, 'a', 'w2').err);
  assert.ok(!discard(d, 'a', 'f2').err);
});

test('knocking opens after everyone has had a turn; the others get one last turn', () => {
  let t = rigged({ a: ['f1', 'f13', 'f9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 'w2'] });
  assert.equal(canKnock(t), false);
  assert.ok(knock(t, 'a').err);
  t = { ...t, turns: 3 };
  t = knock(t, 'a').t;
  assert.equal(t.knock, 'a');
  assert.equal(whoseTurn(t), 'b');
  assert.ok(knock(t, 'b').err, 'one knock a round');
  t = draw(t, 'b', 'deck').t;
  t = discard(t, 'b', 's2').t;
  t = draw(t, 'c', 'deck').t;
  t = discard(t, 'c', 'w2').t;
  assert.equal(t.status, 'show', 'the round ends when it comes back to the knocker');
  assert.deepEqual(t.show.lost, { b: 1 });
  assert.equal(t.lives.b, LIVES - 1);
});

test('a knocker with the lowest hand loses two lives; ties for lowest all lose', () => {
  let t = rigged({ a: ['f2', 'w3', 'l4'], b: ['l2', 'l3', 'l9'], c: ['s9', 's10', 'w2'] }, { knock: 'a' });
  t = showdown(t, []);
  assert.deepEqual(t.show.lost, { a: 2 });
  t = rigged({ a: ['f9', 'w3', 'l4'], b: ['l2', 'w3', 'f4'], c: ['s2', 'f3', 'w4'] }, { knock: 'a' });
  t = showdown(t, []);
  assert.deepEqual(t.show.lost, { b: 1, c: 1 });
});

test('hitting 31 ends the round at once and everyone else loses a life', () => {
  let t = rigged({ a: ['f1', 'f13', 'w9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 's11'] }, { deck: ['f12'] });
  t = draw(t, 'a', 'deck').t;
  t = discard(t, 'a', 'w9').t;
  assert.equal(handScore(t.hands.a), BLITZ);
  assert.equal(t.status, 'show');
  assert.deepEqual(t.show.lost, { b: 1, c: 1 });
  assert.deepEqual(t.show.blitz, ['a']);
});

test('the last hero with a life wins; someone out is skipped', () => {
  let t = rigged({ a: ['f1', 'f13', 'f9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 'w2'] });
  t.lives = { a: 3, b: 1, c: 1 };
  t = showdown(t, []);
  assert.equal(t.lives.b, 0);
  assert.equal(t.status, 'show');
  const n = applyMove(t, 'c', { move: 'next' }, seeded(2)).t;
  assert.equal(n.hands.b, undefined, 'no cards for a hero who is out');
  assert.notEqual(whoseTurn(n), 'b');
  const end = showdown(
    { ...n, status: 'play', hands: { a: ['f1', 'f13', 'f9'], c: ['s2', 'w3', 'l4'] }, lives: { a: 2, b: 0, c: 1 } },
    [],
  );
  assert.equal(end.status, 'over');
  assert.equal(end.winner, 'a');
});

test('the deck reshuffles the pile when it runs dry', () => {
  const t = rigged(
    { a: ['f2', 'f3', 'w9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 's11'] },
    { deck: [], pile: ['w5', 'w6', 'w7'] },
  );
  const d = draw(t, 'a', 'deck').t;
  assert.deepEqual(d.pile, ['w7']);
  assert.equal(d.deck.length, 1);
  assert.equal(d.hands.a.length, 4);
});

test('a player who quits loses every life, gives back a drawn card, and the turn moves on', () => {
  let t = rigged({ a: ['f2', 'f3', 'w9'], b: ['l2', 'l3', 'l4'], c: ['s9', 's10', 's11'] });
  t = draw(t, 'a', 'deck').t;
  t = quit(t, 'a').t;
  assert.equal(t.lives.a, 0);
  assert.equal(t.hands.a.length, 3);
  assert.equal(whoseTurn(t), 'b');
  t = quit(t, 'b').t;
  assert.equal(t.status, 'over');
  assert.equal(t.winner, 'c');
});

test('bots play legal moves and every game ends (2,000 games, 2 and 3 seats)', () => {
  let rounds = 0;
  for (let g = 0; g < 2000; g++) {
    const rng = seeded(g + 1);
    let t = newTable({ host: 'a', name: 'A' });
    t = join(t, { cid: 'b', name: 'B' }).t;
    if (g % 2) t = join(t, { cid: 'c', name: 'C' }).t;
    t = start(t, 'a', rng).t;
    let steps = 0;
    while (t.status !== 'over') {
      assert.ok(steps++ < 3000, 'game ends');
      if (t.status === 'show') {
        rounds++;
        t = applyMove(t, 'a', { move: 'next' }, rng).t;
        continue;
      }
      const cid = whoseTurn(t);
      const r = applyMove(t, cid, botMove(t, cid), rng);
      assert.equal(r.err, undefined);
      t = r.t;
      const all = [...t.deck, ...t.pile, ...Object.values(t.hands).flat()];
      if (all.length !== 52) assert.fail('cards lost');
    }
    rounds++;
    assert.ok(t.winner && t.lives[t.winner] > 0);
  }
  const avg = rounds / 2000;
  assert.ok(avg > 3 && avg < 8, `rounds a game ${avg}`);
});

test('a table nobody touched for 6 hours, or a finished one, is not listed', () => {
  const now = 1e12;
  assert.equal(liveTable({ status: 'open', at: now - 1000 }, now), true);
  assert.equal(liveTable({ status: 'play', at: now - 7 * 3600e3 }, now), false);
  assert.equal(liveTable({ status: 'over', at: now }, now), false);
});

test('cards are drawn from art that exists', () => {
  const pics = c => [...cardHtml(c).matchAll(/src="([^"]+)"/g)].map(m => m[1]);
  for (const c of newDeck()) {
    const p = pics(c);
    assert.ok(p.length >= 2, c);
    for (const f of p) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
  }
  assert.equal(pics('f7').filter(f => f.includes('el_fire')).length, 1 + 7, 'seven pips and the corner');
  const back = backHtml().match(/src="([^"]+)"/)[1];
  assert.ok(existsSync(new URL('../' + back, import.meta.url)));
});

// ---------- gold for family games ----------
const finished = (o = {}) => ({ ...table3(), status: 'over', round: 4, winner: 'a', at: 1000, ...o });

test('a family game pays the winner, everyone else a little, once each', () => {
  const t = finished();
  const a = cardPay(t, 't1', 'a', undefined, 'd1', {});
  assert.deepEqual([a.why, a.gold], ['paid', 50], 'three people');
  const seats = t.seats.slice(0, 2);
  assert.equal(cardPay({ ...t, seats }, 't1', 'a', undefined, 'd1', {}).gold, 25, 'two people');
  const bot = { cid: 'bot0', name: 'Pip', bot: true };
  assert.equal(cardPay({ ...t, seats: [...seats, bot] }, 't1', 'a', undefined, 'd1', {}).gold, 25, 'two and a bot');
  assert.equal(cardPay(t, 't1', 'b', undefined, 'd1', {}).gold, CARD_DEFAULTS.cardPlayGold);
  assert.ok(cardDue(t, 't1', 'a', undefined));
  assert.ok(!cardDue(t, 't1', 'a', a.rec), 'settled once');
  assert.ok(!cardDue(t, 't1', 'z', undefined), 'not at the table');
  assert.ok(!cardDue({ ...t, status: 'show' }, 't1', 'a', undefined), 'not finished');
});

test('the daily cap, and it starts over the next day', () => {
  let rec;
  const why = [];
  for (let i = 0; i < 4; i++) {
    const p = cardPay(finished(), 't' + i, 'a', rec, 'd1', { cardGamesDay: 2 });
    rec = p.rec;
    why.push(p.why);
  }
  assert.deepEqual(why, ['paid', 'paid', 'cap', 'cap']);
  assert.equal(cardLeft(rec, 'd1', { cardGamesDay: 2 }), 0);
  assert.equal(cardLeft(rec, 'd2', { cardGamesDay: 2 }), 2);
  assert.equal(cardPay(finished(), 't9', 'a', rec, 'd2', {}).why, 'paid');
  assert.equal(cardPay(finished(), 't9', 'a', undefined, 'd1', { cardWin3: 0 }).why, 'off');
});

test('no gold against bots alone, for folding, or for a game folded in round 1', () => {
  let t = newTable({ host: 'a', name: 'Ann' });
  t = join(t, { cid: 'bot0', name: 'Pip', bot: true }).t;
  assert.ok(!cardDue({ ...t, status: 'over', winner: 'a' }, 't1', 'a', undefined));
  let two = join(newTable({ host: 'a', name: 'Ann' }), { cid: 'b', name: 'Ben' }).t;
  two = { ...two, status: 'play', round: 1, turn: 0, hands: { a: ['f2', 'w3', 'l4'], b: ['s2', 's3', 'f4'] } };
  const early = quit(two, 'b').t;
  assert.equal(early.status, 'over');
  assert.equal(cardPay(early, 't1', 'a', undefined, 'd1', {}).why, 'short');
  assert.ok(!cardDue(early, 't1', 'b', undefined), 'the one who folded');
  const late = quit({ ...two, round: 3 }, 'b').t;
  assert.equal(cardPay(late, 't1', 'a', undefined, 'd1', {}).gold, CARD_DEFAULTS.cardWin2);
  assert.ok(!cardDue(late, 't1', 'b', undefined));
});

test('a finished table waits until everyone owed has settled it, or a week', () => {
  const t = finished(),
    recs = { a: { done: ['t1'] }, b: { done: ['t1'] } };
  const of = c => recs[c];
  assert.ok(!canClear(t, 't1', of, 2000), 'c is still owed');
  assert.ok(canClear({ ...t, left: { c: true } }, 't1', of, 2000), 'c folded');
  recs.c = { done: ['t1'] };
  assert.ok(canClear(t, 't1', of, 2000));
  assert.ok(!canClear({ ...t, status: 'play' }, 't1', of, 2000), 'still playing');
  assert.ok(canClear({ ...t, status: 'play' }, 't1', of, 1001 + KEEP_MS));
});

test('state.cards is a registered save key (STATE_V 25) that no reset clears', () => {
  assert.ok(STATE_V >= 25);
  assert.ok(!RESET_GROUPS.some(g => g[3].includes('cards')));
});

test('cardPlan: which cards move, where from, and which turn over', () => {
  const t = rigged({ a: ['f2', 'w3', 'l4'], b: ['s9', 's10', 'f4'], c: ['w5', 'w6', 'l7'] });
  t.round = 1;
  const brief = p => p.map(x => [x.c, x.from, x.flip]);
  assert.deepEqual(cardPlan(t, t, 'a'), []);
  // a draws from the deck: seen turning up by a, face down by b
  const d = draw(t, 'a', 'deck');
  assert.deepEqual(brief(cardPlan(t, d.t, 'a')), [[d.card, 'deck', 'up']]);
  assert.deepEqual(brief(cardPlan(t, d.t, 'b')), [[d.card, 'deck', '']]);
  // a lets a card go: b sees it turn up on the way to the pile
  const e = discard(d.t, 'a', 'f2').t;
  assert.deepEqual(brief(cardPlan(d.t, e, 'a')), [['f2', 'a', '']]);
  assert.deepEqual(brief(cardPlan(d.t, e, 'b')), [['f2', 'a', 'up']]);
  // b takes it from the pile: it turns down in b's hand for a
  const f = draw(e, 'b', 'pile').t;
  assert.deepEqual(brief(cardPlan(e, f, 'a')), [['f2', 'pile', 'down']]);
  // hands shown: everyone else's turn over in place, one after another
  const s = cardPlan(e, showdown(e, []), 'a');
  assert.deepEqual([s.length, s.every(x => x.flip === 'up' && x.from !== 'deck')], [6, true]);
  assert.deepEqual(
    s.map(x => x.wait),
    [0, 1, 2, 3, 4, 5],
  );
});

test('cardPlan: a deal sends every hand and the first pile card from the deck, one at a time', () => {
  const o = table3(),
    t = start(o, 'a', seeded(4)).t;
  const p = cardPlan(o, t, 'a');
  assert.equal(p.length, 10);
  assert.ok(p.every(x => x.from === 'deck'));
  assert.deepEqual([...new Set(p.map(x => x.wait))].length, 10);
  assert.equal(p.filter(x => x.flip === 'up').length, 4, 'my three and the pile');
  assert.deepEqual(cardPlan(o, o, 'a'), [], 'nothing before the first deal');
});
