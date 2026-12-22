// The rune board (docs/plans/50-rune-board.md): the board's rules, the bad runes, the ranks, the class powers,
// and whole fights played by a careful player to hold the pace and the difficulty.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  CLASS_ORDER,
  CRIT,
  GLANCE,
  MONSTER_ELEMENT,
  SOLID,
  heroMax,
  packAtk,
  packHp,
  power,
  strongAgainst,
  windsUp,
} from '../class-rules.js';
import {
  ABILITY,
  ABILITY_OF,
  ASH,
  CELLS,
  GAMES_DEFAULT,
  KINDS,
  POWERS,
  RN,
  RUNE_DEFAULTS,
  WILD,
  abilitiesOf,
  abilityDue,
  adj,
  bestChain,
  boardKinds,
  canLink,
  canPower,
  castAbility,
  chainKind,
  clearChain,
  fightStyle,
  focusGain,
  gamesOf,
  gradeOf,
  hasMove,
  hexDamage,
  isDull,
  lenMul,
  newBoard,
  parTurns,
  quickWin,
  rankAtk,
  reshuffleIfStuck,
  rollRank,
  runeDamage,
  runeMonsterHit,
  runeSet,
  shockDamage,
  swapCells,
  tickMarks,
  transmute,
  validChain,
} from '../rune-rules.js';
import { ELITES, ELITE_HP } from '../rank-rules.js';
import { loadSite } from './load.js';

const site = loadSite();
const MONSTERS = site.g('MONSTERS'),
  REGIONS = site.g('REGIONS');
const rng =
  (seed = 7) =>
  () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
// a board from rows of letters: f l s t w (fire leaf stone storm water), * Spark, # ash
const L = { f: 'fire', l: 'leaf', s: 'stone', t: 'storm', w: 'water', '*': WILD, '#': ASH };
const board = rows => ({
  kinds: ['fire', 'leaf', 'stone', 'storm', 'water'],
  g: [...rows.join('')].map(c => L[c]),
  h: Array(CELLS).fill(null),
});
const B0 = () => board(['fffwww', 'lllsss', 'tttfff', 'wwwlll', 'ssttww', 'fflltt']);

test('who plays what: Admin picks per hero, kids default to mini-games and grown-ups to the rune board', () => {
  assert.deepEqual(GAMES_DEFAULT, { kid: 'mini', grown: 'runes' });
  assert.equal(gamesOf({ kid: true }), 'mini');
  assert.equal(gamesOf({}), 'runes');
  assert.equal(gamesOf({ kid: true, games: 'both' }), 'both');
  assert.equal(gamesOf({ games: 'nonsense' }), 'runes');
  assert.equal(fightStyle({ games: 'both' }, true), 'ask');
  assert.equal(fightStyle({}, true), 'runes');
  assert.equal(fightStyle({ kid: true }, true), 'mini');
  // with the switch off every fight is the mini-games
  assert.equal(fightStyle({ games: 'runes' }, false), 'mini');
});

test('the board: kinds put the strong element first, chains link touching runes of one kind', () => {
  assert.deepEqual(boardKinds(['leaf']), ['fire', 'leaf', 'water', 'stone', 'storm']);
  // only elements the class has opened go on the board: no greyed, locked runes at any level
  for (let lv = 1; lv <= 30; lv++)
    for (const el of Object.values(MONSTER_ELEMENT))
      for (const n of Object.values(KINDS)) {
        const ks = boardKinds([el], n, lv);
        assert.ok(ks.length >= 3 && ks.length <= n, `lv ${lv} ${el} ${n}: ${ks}`);
        assert.ok(!ks.some(k => isDull(k, lv)), `lv ${lv} ${el}: a locked rune on the board (${ks})`);
        if (!isDull(strongAgainst(el), lv)) assert.equal(ks[0], strongAgainst(el));
      }
  assert.deepEqual(boardKinds(['shadow'], KINDS.hard, 1), ['fire', 'leaf', 'water']);
  assert.deepEqual(boardKinds(['shadow'], KINDS.medium, 5), ['light', 'fire', 'leaf', 'water', 'stone']);
  // a Shadow monster brings Light onto the board; two monsters bring both their strong elements
  assert.equal(boardKinds(['shadow'])[0], 'light');
  assert.deepEqual(boardKinds(['shadow', 'light']).slice(0, 2), ['light', 'shadow']);
  assert.equal(boardKinds(['leaf'], KINDS.easy).length, 4);
  assert.equal(boardKinds(['leaf'], KINDS.hard).length, 6);
  for (const el of Object.values(MONSTER_ELEMENT)) assert.ok(boardKinds([el], KINDS.easy).includes(strongAgainst(el)));
  const nb = newBoard(boardKinds(['leaf']), rng());
  assert.equal(nb.g.length, CELLS);
  assert.ok(hasMove(nb));
  assert.ok(adj(0, 1) && adj(0, RN) && adj(0, RN + 1) && !adj(0, 2) && !adj(RN - 1, RN));
  const B = B0();
  assert.ok(canLink(B, [], 0));
  assert.ok(canLink(B, [0], 1));
  assert.ok(!canLink(B, [0], 3)); // not touching
  assert.ok(!canLink(B, [0], RN)); // touching, another kind
  assert.ok(!canLink(B, [0, 1], 0)); // already in the chain
  assert.ok(validChain(B, [0, 1, 2]));
  assert.ok(!validChain(B, [0]));
  assert.ok(!validChain(B, [0, 2]));
  assert.equal(chainKind(B, [0, 1]), 'fire');
});

test('a Spark links any runes, and takes the kind of the chain it is in', () => {
  const B = board(['f*wwww', 'llffss', 'tttfff', 'wwwlll', 'ssttww', 'fflltt']);
  assert.ok(validChain(B, [0, 1, 8, 9])); // fire, Spark, fire, fire
  assert.equal(chainKind(B, [1, 0]), 'fire');
  assert.ok(!validChain(B, [0, 1, 2])); // fire, Spark, water: a Spark doesn't change the chain's kind
  assert.ok(validChain(B, [1, 2, 3])); // Spark first: the next rune sets the kind
});

test('a chain grades by its length and each extra rune adds to it', () => {
  assert.deepEqual([2, 3, 5, 6, 9].map(gradeOf), [GLANCE, SOLID, SOLID, CRIT, CRIT]);
  assert.deepEqual([0, 1, 2].map(focusGain), [0, 1, 2]);
  assert.equal(lenMul(3), 1);
  assert.equal(lenMul(5), 1.24);
  assert.equal(lenMul(6), 1);
  assert.equal(lenMul(8), 1.24);
  const base = { pow: 20, cls: 'knight', lv: 10, monLv: 10 };
  const d = (n, att, monEl) => runeDamage({ ...base, n, att, monEl });
  assert.equal(d(3, 'stone', 'fire'), 20); // an even element, solid
  assert.equal(d(3, 'water', 'fire'), 30); // strong
  assert.equal(d(3, 'stone', 'stone'), 10); // its own
  assert.equal(d(2, 'stone', 'fire'), 7); // glancing
  assert.equal(d(6, 'stone', 'fire'), 30); // critical
  assert.ok(d(8, 'stone', 'fire') > d(6, 'stone', 'fire'));
  assert.ok(d(6, 'water', 'fire') > d(5, 'water', 'fire'));
  // a Ranger's critical is double, a Mage's strong element 1.75
  assert.equal(runeDamage({ ...base, cls: 'ranger', n: 6, att: 'stone', monEl: 'fire' }), 40);
  assert.equal(runeDamage({ ...base, cls: 'mage', n: 3, att: 'water', monEl: 'fire' }), 35);
  // every tier of the element past the first adds 10%: fire is tier 2 at class level 10, tier 3 at 20
  assert.equal(runeDamage({ ...base, n: 3, att: 'fire', monEl: 'stone' }), 22);
  assert.equal(runeDamage({ ...base, lv: 20, monLv: 20, n: 3, att: 'fire', monEl: 'stone' }), 24);
  // an element the class hasn't opened is a dull rune: it hits, never as a strong one
  assert.ok(isDull('light', 1) && !isDull('fire', 1) && !isDull('light', 5));
  assert.equal(runeDamage({ pow: 20, cls: 'knight', lv: 1, monLv: 1, n: 3, att: 'light', monEl: 'shadow' }), 20);
  assert.equal(runeDamage({ pow: 20, cls: 'knight', lv: 5, monLv: 5, n: 3, att: 'light', monEl: 'shadow' }), 30);
});

test('after a chain the runes above drop, new ones fall in, and a critical leaves a Spark', () => {
  const B = B0();
  // the top row's three fire runes: nothing is above them, so three new runes fall in
  let r = clearChain(B, [0, 1, 2], rng());
  assert.deepEqual([...r.fresh].sort(), [0, 1, 2]);
  assert.equal(B.g[RN], 'leaf');
  // a chain lower down pulls the column above it down
  const C = B0();
  r = clearChain(C, [RN, RN + 1, RN + 2], rng());
  assert.deepEqual([C.g[RN], C.g[RN + 1], C.g[RN + 2]], ['fire', 'fire', 'fire']);
  assert.ok(!C.g.includes(WILD));
  // six or more leaves a Spark at the top of the column it ended in
  const D = board(['ffffff', 'lllsss', 'tttfff', 'wwwlll', 'ssttww', 'fflltt']);
  clearChain(D, [0, 1, 2, 3, 4, 5], rng());
  assert.equal(D.g[5], WILD);
  assert.equal(D.g.filter(x => x === WILD).length, 1);
  assert.equal(D.g.length, CELLS);
});

test('ash blocks a chain and is swept away by a chain beside it', () => {
  const B = board(['ff#www', 'lllsss', 'tttfff', 'wwwlll', 'ssttww', 'fflltt']);
  assert.ok(!canLink(B, [], 2));
  assert.ok(!canLink(B, [1], 2));
  const r = clearChain(B, [0, 1], rng());
  assert.equal(r.swept, 1);
  assert.ok(!B.g.includes(ASH));
});

test('marks: a hex counts down and bursts unless it is chained, frost locks, shock stings, glare fades', () => {
  const B = B0();
  B.h[0] = { k: 'hex', n: 2 };
  B.h[RN] = { k: 'frost', n: 1 };
  B.h[2 * RN] = { k: 'shock', n: 3 };
  assert.ok(!canLink(B, [], RN)); // frozen
  assert.ok(!canLink(B, [RN + 1], RN));
  let t = tickMarks(B);
  assert.deepEqual(t.burst, []);
  assert.equal(B.h[RN], null); // thawed
  t = tickMarks(B);
  assert.deepEqual(t.burst, [0]);
  assert.equal(B.h[0], null);
  // chaining a hexed rune breaks the hex; chaining a shock rune stings
  const C = B0();
  C.h[1] = { k: 'hex', n: 3 };
  C.h[2] = { k: 'shock', n: 3 };
  const r = clearChain(C, [0, 1, 2], rng());
  assert.equal(r.hexes, 1);
  assert.equal(r.shocks, 1);
  assert.ok(C.h.every(m => !m));
  // a mark travels down with its rune
  const D = B0();
  D.h[0] = { k: 'hex', n: 3 };
  clearChain(D, [RN, RN + 1, RN + 2], rng());
  assert.equal(D.h[RN]?.k, 'hex');
  assert.equal(D.h[0], null);
  assert.equal(hexDamage(10), 6);
  assert.equal(shockDamage(10), 3);
});

test('ranks: a quarter of monsters roll Tough, the roll sticks, and each element has its board ability', () => {
  assert.equal(RUNE_DEFAULTS.runeToughPct, 25);
  assert.equal(runeSet({ runeToughPct: 0 }, 'runeToughPct'), 0);
  assert.equal(runeSet({}, 'runeParXp'), 25);
  const n = Array.from({ length: 2000 }, (_, i) => rollRank('e' + i, 25)).filter(Boolean).length;
  assert.ok(n > 400 && n < 600, `${n} of 2000 Tough`);
  assert.equal(rollRank('e17', 25), rollRank('e17', 25));
  assert.equal(rollRank('e17', 0), '');
  assert.equal(rollRank('e17', 100), 'tough');
  for (const el of new Set(Object.values(MONSTER_ELEMENT))) {
    assert.ok(ABILITY[ABILITY_OF[el]], el);
    assert.equal(abilitiesOf('', el).length, 0);
    assert.equal(abilitiesOf('tough', el).length, 1);
    const two = abilitiesOf('elite', el);
    assert.equal(new Set(two).size, 2);
    assert.ok(two.every(a => ABILITY[a]));
  }
  assert.equal(rankAtk(20, 'tough'), 23);
  assert.equal(rankAtk(20, 'elite'), 20);
  assert.equal(rankAtk(20, ''), 20);
  // Tough: turns 1, 3, 5. Elite: every turn, taking turns between its two.
  assert.deepEqual(
    [1, 2, 3, 4].map(t => abilityDue('tough', 'fire', t)),
    ['ash', '', 'ash', ''],
  );
  assert.deepEqual(
    [1, 2, 3].map(t => abilityDue('elite', 'fire', t)),
    ['ash', 'hex', 'ash'],
  );
  assert.equal(abilityDue('', 'fire', 1), '');
});

test('abilities spoil the board and never leave it broken', () => {
  for (const kind of Object.keys(ABILITY)) {
    const r = rng(3);
    const B = newBoard(boardKinds(['fire']), r);
    const cells = castAbility(B, kind, 'fire', r);
    assert.ok(cells.length > 0, kind);
    assert.equal(B.g.length, CELLS);
    if (kind === 'ash') assert.equal(B.g.filter(x => x === ASH).length, ABILITY.ash.cells);
    if (kind === 'grow') assert.ok(cells.every(i => B.g[i] === 'fire'));
    if (['frost', 'shock', 'glare', 'hex'].includes(kind))
      assert.equal(B.h.filter(m => m?.k === kind).length, ABILITY[kind].cells);
    if (kind === 'quake') assert.equal(cells.length, RN);
  }
  // a board burnt to nothing is dealt again
  const B = B0();
  B.g.fill(ASH);
  assert.ok(!hasMove(B));
  assert.ok(reshuffleIfStuck(B, rng()));
  assert.ok(hasMove(B));
  assert.ok(!reshuffleIfStuck(B, rng()));
});

test('class powers: Whirl, Quick Swap and Transmute', () => {
  assert.deepEqual(
    CLASS_ORDER.map(c => POWERS[c].id),
    ['whirl', 'swap', 'transmute'],
  );
  assert.ok(!canPower('knight', 2) && canPower('knight', 3) && canPower('ranger', 2) && !canPower('mage', 2));
  const B = B0();
  B.h[0] = { k: 'hex', n: 3 };
  assert.ok(swapCells(B, 0, 35));
  assert.equal(B.g[35], 'fire');
  assert.equal(B.g[0], 'storm');
  assert.equal(B.h[35]?.k, 'hex');
  assert.ok(!swapCells(B, 3, 3));
  const C = B0();
  const cells = transmute(C, RN + 1); // a leaf rune in the second row
  assert.equal(cells.length, 4);
  assert.ok(cells.every(i => C.g[i] === 'leaf'));
  assert.equal(transmute(C, 0).length, 2); // a corner has two neighbours
  const D = board(['#fffff', 'lllsss', 'tttfff', 'wwwlll', 'ssttww', 'fflltt']);
  assert.equal(transmute(D, 0), null); // ash can't be the source
  transmute(D, 1);
  assert.equal(D.g[0], 'fire'); // but ash beside it is turned
});

test('the turn par: about what a good player needs, one more turn for each extra monster', () => {
  assert.equal(parTurns(100, 20), 3);
  assert.equal(parTurns(100, 20, 3), 5);
  assert.equal(parTurns(1, 50), 2);
  assert.ok(quickWin(3, 3) && !quickWin(4, 3) && !quickWin(0, 3));
});

// ---------- whole fights ----------
// A careful player: every turn the chain that does the most damage to the first monster standing (a chain that
// blocks a big hit is worth a little more), the class power when it is affordable. The fight follows combat.js:
// her chain, then every monster hits (the chain's grade is her block on a big hit turn), marks tick, then the
// tougher monsters use their abilities.
const regionLv = id => REGIONS.find(r => r.id === MONSTERS[id].r).lv;
function play({ cls, lv, mons, rank = '', kinds = KINDS.medium, n = 120, seed = 5, hpMul = 1 }) {
  const rnd = rng(seed);
  const stat = 1 + Math.round(lv / 2),
    pow = power(lv, lv >= 20 ? 3 : lv >= 10 ? 2 : 1, stat),
    max = heroMax(60 + 3 * lv + 2 * stat, cls);
  let turns = 0,
    wins = 0,
    quick = 0,
    left = 0,
    crits = 0;
  for (let k = 0; k < n; k++) {
    const foes = mons.map(id => ({
      m: id,
      hp: Math.round(packHp(MONSTERS[id].hp, mons.length) * hpMul),
      el: MONSTER_ELEMENT[id],
    }));
    const par = parTurns(
      foes.reduce((s, f) => s + f.hp, 0),
      pow,
      foes.length,
    );
    const B = newBoard(
      boardKinds(
        foes.map(f => f.el),
        kinds,
      ),
      rnd,
    );
    let hp = max,
      pips = 0,
      t = 0;
    while (hp > 0 && foes.some(f => f.hp > 0) && t < 60) {
      t++;
      const live = foes.filter(f => f.hp > 0),
        f = live[0];
      let all = false;
      if (canPower(cls, pips)) {
        if (cls === 'knight' && live.length > 1) all = true;
        if (cls === 'mage') {
          const strong = B.g.findIndex((x, i) => x === strongAgainst(f.el) && !B.h[i]);
          if (strong >= 0 && transmute(B, strong)) pips -= POWERS.mage.cost;
        }
        if (cls === 'ranger') pips -= swapCells(B, Math.floor(rnd() * CELLS), Math.floor(rnd() * CELLS)) ? 2 : 0;
      }
      const dmg = (chain, x) =>
        runeDamage({ pow, n: chain.length, cls, att: chainKind(B, chain), monEl: x.el, lv, monLv: regionLv(x.m) });
      const chain = bestChain(
        B,
        c => dmg(c, f) + (windsUp(t) ? gradeOf(c.length) * 4 : 0) - c.filter(i => B.h[i]?.k === 'shock').length * 3,
        400,
      );
      assert.ok(validChain(B, chain), 'the player found a chain');
      const g = gradeOf(chain.length);
      if (g === CRIT) crits++;
      for (const x of all ? live : [f]) x.hp -= dmg(chain, x);
      pips = all ? pips - POWERS.knight.cost : Math.min(5, pips + focusGain(g));
      const res = clearChain(B, chain, rnd);
      const still = foes.filter(x => x.hp > 0);
      still.forEach((x, i) => {
        const atk = rankAtk(packAtk(MONSTERS[x.m].atk, mons.length), rank);
        hp -= runeMonsterHit(atk, cls, windsUp(t) && i === 0, g);
        hp -= res.shocks * shockDamage(atk) * (i === 0 ? 1 : 0);
      });
      const atk0 = still[0] ? packAtk(MONSTERS[still[0].m].atk, mons.length) : 0;
      hp -= tickMarks(B).burst.length * hexDamage(atk0);
      for (const x of still) {
        const a = abilityDue(rank, x.el, t);
        if (a) castAbility(B, a, x.el, rnd);
      }
      reshuffleIfStuck(B, rnd);
    }
    turns += t;
    if (hp > 0 && !foes.some(f => f.hp > 0)) {
      wins++;
      left += hp / max;
      if (quickWin(t, par)) quick++;
    }
  }
  return {
    turns: turns / n,
    win: wins / n,
    quick: wins ? quick / wins : 0,
    left: wins ? left / wins : 0,
    crits: crits / n,
  };
}

test('a rune fight at the monster level is quick and usually won, like a mini-game fight', () => {
  for (const id of Object.keys(MONSTERS))
    for (const cls of CLASS_ORDER) {
      const r = play({ cls, lv: regionLv(id), mons: [id] });
      assert.ok(r.turns >= 2 && r.turns <= 6.5, `${cls} v ${id}: ${r.turns.toFixed(1)} turns`);
      assert.ok(r.win >= 0.85, `${cls} v ${id}: wins ${r.win}`);
      assert.ok(r.left >= 0.3, `${cls} v ${id}: ${r.left.toFixed(2)} health left`);
    }
});

test('a careful player beats par about half the time, never always and never never', () => {
  let q = 0,
    n = 0;
  for (const id of Object.keys(MONSTERS)) {
    const r = play({ cls: 'knight', lv: regionLv(id), mons: [id], n: 60 });
    q += r.quick;
    n++;
    if (process.env.RUNE_DEBUG)
      console.log(id, r.turns.toFixed(1), r.quick.toFixed(2), r.left.toFixed(2), r.crits.toFixed(1));
  }
  assert.ok(q / n >= 0.3 && q / n <= 0.8, `quick wins ${(q / n).toFixed(2)}`);
});

test('more rune kinds make it harder: Easy has the longest chains and Hard the shortest', () => {
  const at = kinds => play({ cls: 'knight', lv: regionLv('golem'), mons: ['golem'], kinds, n: 150 });
  const e = at(KINDS.easy),
    m = at(KINDS.medium),
    h = at(KINDS.hard);
  assert.ok(e.turns <= m.turns && m.turns <= h.turns, `${e.turns} ${m.turns} ${h.turns}`);
});

test('Tough and Elite monsters are harder but still fair', () => {
  for (const id of ['boar', 'treant', 'crab', 'harpy', 'salamander', 'wraith', 'wolf'])
    for (const cls of CLASS_ORDER) {
      const lv = regionLv(id);
      const base = play({ cls, lv, mons: [id] }),
        tough = play({ cls, lv, mons: [id], rank: 'tough' }),
        elite = play({ cls, lv, mons: [id], rank: 'elite' });
      assert.ok(tough.left <= base.left + 0.03, `${cls} v tough ${id}: ${tough.left} against ${base.left}`);
      assert.ok(tough.win >= 0.75, `${cls} v tough ${id}: wins ${tough.win}`);
      assert.ok(elite.win >= 0.6, `${cls} v elite ${id}: wins ${elite.win}`);
    }
});

test('the Elites on the map, with half as much health again, are fair on the rune board too', () => {
  for (const [r, E] of Object.entries(ELITES))
    for (const cls of CLASS_ORDER) {
      const p = play({ cls, lv: regionLv(E.m), mons: [E.m], rank: 'elite', hpMul: ELITE_HP, n: 80 });
      assert.ok(p.win >= 0.55, `${cls} v ${E.n} (${r}): wins ${p.win}`);
    }
});

test('a pack of three at class level 20 and up is usually won', () => {
  for (const cls of CLASS_ORDER) {
    const r = play({ cls, lv: regionLv('imp'), mons: ['imp', 'salamander', 'imp'], n: 60 });
    assert.ok(r.turns >= 4 && r.turns <= 10, `${cls} v pack: ${r.turns.toFixed(1)} turns`);
    assert.ok(r.win >= 0.8, `${cls} v pack: wins ${r.win}`);
  }
});

test('a linked rune is never blank: the plain stone stays under its lit picture', () => {
  const css = readFileSync(new URL('../runes.css', import.meta.url), 'utf8');
  const on = css.match(/\.rnc\.on \{[^}]*\}/)[0];
  assert.match(on, /background-image:[^;]*var\(--st-on\), var\(--st\);/);
  for (const [, f] of css.matchAll(/url\((art\/runes\/[^)]+)\)/g))
    assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
});
