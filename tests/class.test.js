import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSES,
  CLASS_CAP,
  CLASS_ORDER,
  CLASS_XP,
  CRIT,
  ELEMENTS,
  ELEMENT_ORDER,
  GLANCE,
  MONSTER_ELEMENT,
  MONSTER_PART,
  PIP_MAX,
  PLAY_MIX,
  SOLID,
  abilityName,
  baseHealth,
  bountyPick,
  canUse,
  classLv,
  classOf,
  classSet,
  classXpWin,
  damage,
  elementMul,
  fightSheet,
  grade,
  heroMax,
  huntGold,
  landed,
  levelMul,
  matchUp,
  monsterHit,
  nextOpen,
  opensAt,
  packAtk,
  packHp,
  packMax,
  partDrops,
  pipsAfter,
  power,
  strongAgainst,
  tierAt,
  tierOf,
  weaponClassLv,
  weaponType,
  windsUp,
} from '../class-rules.js';
import { loadSite } from './load.js';

const site = loadSite();
const MONSTERS = site.g('MONSTERS'),
  REGIONS = site.g('REGIONS');

test('the wheel: every element beats one and is beaten by one; a monster resists its own', () => {
  for (const k of ELEMENT_ORDER) {
    assert.ok(ELEMENTS[ELEMENTS[k].beats], k);
    assert.equal(ELEMENTS[strongAgainst(k)].beats, k);
    assert.equal(elementMul(strongAgainst(k), k), 1.5);
    assert.equal(elementMul(k, k), 0.5);
    assert.equal(matchUp(strongAgainst(k), k), 1);
    assert.equal(matchUp(k, k), -1);
  }
  assert.equal(new Set(ELEMENT_ORDER.map(k => ELEMENTS[k].beats)).size, 7);
  assert.equal(elementMul('fire', 'stone'), 1);
  assert.equal(elementMul('fire', 'leaf', 'mage'), 1.75);
  assert.equal(elementMul('water', 'fire', 'ranger'), 1.5);
});

test('every element plays a mini-game that exists, each a different one', () => {
  const games = ELEMENT_ORDER.map(k => ELEMENTS[k].game);
  assert.equal(new Set(games).size, 7);
  for (const g of [...games, 'mgCalm']) assert.equal(site.g(`typeof ${g}`), 'function', g);
});

test('every monster has an element, and every region offers two different strong elements', () => {
  for (const id of Object.keys(MONSTERS)) assert.ok(ELEMENTS[MONSTER_ELEMENT[id]], id);
  assert.deepEqual(Object.keys(MONSTER_ELEMENT).sort(), Object.keys(MONSTERS).sort());
  for (const r of REGIONS) {
    const strong = new Set(
      Object.values(MONSTERS)
        .filter(m => m.r === r.id)
        .map(m => strongAgainst(MONSTER_ELEMENT[m.id])),
    );
    assert.ok(strong.size >= 2, r.id);
  }
});

test('classes: the weapon type is the class; no weapon is a Knight', () => {
  assert.equal(classOf('sword'), 'knight');
  assert.equal(classOf('bow'), 'ranger');
  assert.equal(classOf('staff'), 'mage');
  assert.equal(classOf(''), 'knight');
  assert.equal(classOf(weaponType('greatsword')), 'knight');
  assert.equal(abilityName('knight', 'fire', 1), 'Fire Strike');
  assert.equal(abilityName('ranger', 'leaf', 3), 'Leaf Arrow Rain');
  assert.equal(abilityName('mage', 'storm', 2), 'Storm Blast');
  for (const k of CLASS_ORDER) assert.equal(CLASSES[k].moves.length, 3);
});

test('class levels: 30 levels, rising, with the bar filling', () => {
  assert.equal(CLASS_CAP, 30);
  for (let i = 1; i < CLASS_XP.length; i++) assert.ok(CLASS_XP[i] > CLASS_XP[i - 1]);
  assert.deepEqual(classLv(0), { l: 1, into: 0, need: 30 });
  assert.deepEqual(classLv(29), { l: 1, into: 29, need: 30 });
  assert.equal(classLv(30).l, 2);
  assert.equal(classLv(undefined).l, 1);
  assert.deepEqual(classLv(999999), { l: 30, into: 1, need: 1, cap: true });
});

test('class XP: 10 + 2 x the monster level, the challenge, and a quarter when far below the class', () => {
  assert.equal(classXpWin(1, 1), 12);
  assert.equal(classXpWin(1, 6), 12);
  assert.equal(classXpWin(1, 7), 3);
  assert.equal(classXpWin(25, 25, 1.25), 75);
  assert.equal(classXpWin(4, 1, 1, 50), 9);
  assert.equal(classXpWin(1, 30, 0.75, 1), 1);
});

test('what a class level opens', () => {
  assert.deepEqual(
    ELEMENT_ORDER.map(k => tierAt(k, 1)),
    [1, 1, 1, 2, 3, 5, 7],
  );
  assert.equal(tierOf('fire', 1), 1);
  assert.equal(tierOf('stone', 1), 0);
  assert.equal(tierOf('shadow', 6), 0);
  assert.equal(tierOf('shadow', 7), 1);
  assert.equal(tierOf('fire', 10), 2);
  assert.equal(tierOf('leaf', 10), 1);
  assert.equal(tierOf('shadow', 16), 2);
  assert.equal(tierOf('fire', 20), 3);
  assert.equal(tierOf('shadow', 26), 3);
  assert.deepEqual(opensAt('knight', 1), []);
  assert.deepEqual(opensAt('knight', 2), ['Stone Strike']);
  assert.deepEqual(opensAt('mage', 10), ['Fire Blast', 'Tier 2 staffs']);
  assert.deepEqual(opensAt('ranger', 20), ['Fire Arrow Rain', 'Tier 3 bows']);
  assert.deepEqual(opensAt('knight', 30), ['The title Master Knight']);
  assert.equal(nextOpen('knight', 7), 10);
  assert.equal(nextOpen('knight', 26), 30);
  assert.equal(nextOpen('knight', 30), 0);
  assert.deepEqual([1, 2, 3].map(weaponClassLv), [1, 10, 20]);
});

test('grades: wrong is glancing, right is solid, right and fast (or flawless) is a critical', () => {
  assert.equal(grade(false, 0.9, true), GLANCE);
  assert.equal(grade(true, 0.49, false), SOLID);
  assert.equal(grade(true, 0.5, false), CRIT);
  assert.equal(grade(true, 0, true), CRIT);
  assert.equal(grade(true, 0.3, false, 0.25), CRIT);
});

test('Focus: tier 1 earns, tiers 2 and 3 spend, never above 5 or below 0', () => {
  assert.equal(pipsAfter(0, 1, GLANCE), 0);
  assert.equal(pipsAfter(0, 1, SOLID), 1);
  assert.equal(pipsAfter(0, 1, CRIT), 2);
  assert.equal(pipsAfter(4, 1, CRIT), PIP_MAX);
  assert.equal(pipsAfter(2, 2, CRIT), 0);
  assert.equal(pipsAfter(5, 3, SOLID), 2);
  assert.equal(pipsAfter(1, 3, SOLID), 0);
  assert.ok(canUse(0, 1));
  assert.ok(!canUse(1, 2));
  assert.ok(canUse(2, 2));
  assert.ok(!canUse(2, 3));
  assert.ok(!canUse(5, 4));
});

test('damage: power x tier x grade x element, and a glancing hit cannot end a fight', () => {
  assert.equal(power(1, 1, 2), 16);
  assert.equal(power(25, 3, 15), 85);
  assert.equal(damage({ pow: 20 }), 20);
  assert.equal(damage({ pow: 20, g: GLANCE }), 7);
  assert.equal(damage({ pow: 20, g: CRIT }), 30);
  assert.equal(damage({ pow: 20, g: CRIT, cls: 'ranger' }), 40);
  assert.equal(damage({ pow: 20, tier: 2 }), 40);
  assert.equal(damage({ pow: 20, tier: 3 }), 26);
  assert.equal(damage({ pow: 20, att: 'fire', monEl: 'leaf' }), 30);
  assert.equal(damage({ pow: 20, att: 'fire', monEl: 'leaf', cls: 'mage' }), 35);
  assert.equal(damage({ pow: 20, att: 'fire', monEl: 'fire' }), 10);
  assert.equal(damage({ pow: 1, g: GLANCE, att: 'fire', monEl: 'fire' }), 1);
  assert.equal(landed(30, 20, SOLID, true), 20);
  assert.equal(landed(30, 20, GLANCE, true), 19);
  assert.equal(landed(30, 20, GLANCE, false), 20);
  assert.equal(landed(5, 20, GLANCE, true), 5);
});

test("the monsters' turn: a Knight shrugs some off; a big hit every third turn can be blocked", () => {
  assert.equal(heroMax(100, 'knight'), 120);
  assert.equal(heroMax(100, 'mage'), 100);
  assert.equal(heroMax(100, ''), 100);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(windsUp), [false, false, true, false, false, true]);
  assert.equal(monsterHit(20, 'ranger', false), 20);
  assert.equal(monsterHit(20, 'knight', false), 17);
  assert.equal(monsterHit(20, 'mage', true, GLANCE), 30);
  assert.equal(monsterHit(20, 'mage', true, SOLID), 15);
  assert.equal(monsterHit(20, 'mage', true, CRIT), 0);
  assert.equal(packHp(100, 1), 100);
  assert.equal(packHp(100, 3), 70);
  assert.deepEqual(
    [1, 2, 3].map(n => packAtk(20, n)),
    [20, 12, 8],
  );
  assert.equal(levelMul(5, 5), 1);
  assert.equal(levelMul(9, 5), 1);
  assert.equal(levelMul(2, 5), 0.7);
  assert.equal(levelMul(1, 25), 0.2);
  assert.equal(damage({ pow: 20, lv: 2, monLv: 5 }), 14);
  assert.equal(classSet({}, 'critTime'), 50);
  assert.equal(classSet({ critTime: 0 }, 'critTime'), 0);
});

// A fight played by the rules with a fixed mix of answers: 70% right, one right answer in four a critical.
// She always picks the cheapest strong element she has, spends Focus on tier 2 (tier 3 against a pack), and
// blocks with the same mix. Returns turns taken and the share of health left, averaged over many fights.
function simulate({ cls, lv, wt, stat, heroLv, end, mons, n = 400 }) {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const roll = () => (rnd() < 0.7 ? (rnd() < 0.25 ? CRIT : SOLID) : GLANCE);
  let turns = 0,
    left = 0,
    wins = 0;
  for (let k = 0; k < n; k++) {
    const max = heroMax(60 + 3 * heroLv + 2 * end, cls);
    let hp = max,
      pips = 0,
      t = 0;
    const foes = mons.map(id => ({ m: id, hp: packHp(MONSTERS[id].hp, mons.length) }));
    const pow = power(lv, wt, stat);
    while (hp > 0 && foes.some(f => f.hp > 0) && t < 60) {
      t++;
      const live = foes.filter(f => f.hp > 0),
        f = live[0],
        mel = MONSTER_ELEMENT[f.m];
      const att = tierOf(strongAgainst(mel), lv) ? strongAgainst(mel) : ELEMENT_ORDER.find(e => e !== mel);
      const top = tierOf(att, lv);
      const tier = top >= 3 && live.length > 1 && canUse(pips, 3) ? 3 : top >= 2 && canUse(pips, 2) ? 2 : 1;
      const g = roll();
      pips = pipsAfter(pips, tier, g);
      for (const x of tier === 3 ? live : [f]) {
        const d = damage({ pow, tier, g, cls, att, monEl: MONSTER_ELEMENT[x.m], lv, monLv: regionLv(x.m) });
        x.hp -= landed(d, x.hp, g, foes.filter(y => y.hp > 0).length === 1);
      }
      const still = foes.filter(x => x.hp > 0);
      still.forEach((x, i) => {
        const big = windsUp(t) && i === 0;
        hp -= monsterHit(packAtk(MONSTERS[x.m].atk, mons.length), cls, big, big ? roll() : GLANCE);
      });
    }
    turns += t;
    if (hp > 0) {
      wins++;
      left += hp / max;
    }
  }
  return { turns: turns / n, left: wins ? left / wins : 0, win: wins / n };
}
const regionLv = id => REGIONS.find(r => r.id === MONSTERS[id].r).lv;
// the hero level and stats a player has when a class is at a monster's level (content levels, 1 to 30)
const onLevel = (id, cls) => {
  const lv = regionLv(id);
  return {
    cls,
    lv,
    wt: lv >= 20 ? 3 : lv >= 10 ? 2 : 1,
    stat: 1 + Math.round(lv / 2),
    heroLv: lv,
    end: 1 + Math.round(lv / 2),
  };
};

test('a class at the monster level wins in 2.5 to 6 turns with health to spare', () => {
  for (const id of Object.keys(MONSTERS))
    for (const cls of CLASS_ORDER) {
      const r = simulate({ ...onLevel(id, cls), mons: [id] });
      assert.ok(r.turns >= 2.5 && r.turns <= 6, `${cls} v ${id}: ${r.turns.toFixed(1)} turns`);
      assert.ok(r.win >= 0.85, `${cls} v ${id}: wins ${r.win}`);
      assert.ok(r.left >= 0.3, `${cls} v ${id}: ${r.left.toFixed(2)} health left`);
    }
});

test('a pack of three at class level 20 and up takes 5 to 9 turns and is usually won', () => {
  for (const [a, b, c] of [
    ['imp', 'salamander', 'imp'],
    ['wyvern', 'wraith', 'wyvern'],
  ])
    for (const cls of CLASS_ORDER) {
      const r = simulate({ ...onLevel(a, cls), mons: [a, b, c] });
      assert.ok(r.turns >= 5 && r.turns <= 9, `${cls} v ${a} pack: ${r.turns.toFixed(1)} turns`);
      assert.ok(r.win >= 0.8, `${cls} v ${a} pack: wins ${r.win}`);
    }
});

test('a class far under the monster loses more often than it wins', () => {
  for (const id of ['golem', 'troll', 'imp', 'wyvern']) {
    const o = onLevel(id, 'knight');
    const r = simulate({ ...o, lv: o.lv - 8, wt: 1, mons: [id] });
    assert.ok(r.win < 0.5, `${id}: wins ${r.win}`);
  }
});

test('hunting: pack size by class level, half gold, and one bounty a day', () => {
  assert.deepEqual([1, 9, 10, 19, 20, 30].map(packMax), [1, 1, 2, 2, 3, 3]);
  assert.equal(huntGold(60), 3);
  assert.equal(huntGold(320, 1.25), 20);
  const ids = ['wolf', 'boar', 'goblin', 'spider'];
  assert.equal(bountyPick('2026-12-17', ids), bountyPick('2026-12-17', [...ids].reverse()));
  assert.ok(ids.includes(bountyPick('2026-12-17', ids)));
  assert.equal(bountyPick('2026-12-17', []), '');
  const week = new Set(Array.from({ length: 14 }, (_, i) => bountyPick(`2026-12-${10 + i}`, ids)));
  assert.ok(week.size >= 3);
});

test('monster parts: one per monster, named, dropped by chance and always on the bounty', () => {
  const MATS = site.g('MATS'),
    icons = site.g('MAT_ICON');
  for (const id of Object.keys(MONSTERS)) {
    assert.ok(MATS[MONSTER_PART[id]], id);
    // its own picture (plan 32), or a stand-in borrowed in MAT_ICON
    const ic = icons[MONSTER_PART[id]] || MONSTER_PART[id];
    assert.ok(existsSync(new URL(`../art/icons/${ic}.png`, import.meta.url)), id + ' has no icon');
  }
  assert.equal(new Set(Object.values(MONSTER_PART).map(k => MATS[k])).size, 16);
  assert.deepEqual(
    partDrops(['wolf', 'boar'], 25, () => 0.9),
    {},
  );
  assert.deepEqual(
    partDrops(['wolf', 'boar', 'wolf'], 25, () => 0.1),
    { p_wolf: 2, p_boar: 1 },
  );
  assert.deepEqual(
    partDrops(['wolf', 'boar', 'wolf'], 25, () => 0.9, 'wolf'),
    { p_wolf: 1 },
  );
  assert.deepEqual(
    partDrops(['wolf'], 0, () => 0, 'wolf'),
    { p_wolf: 1 },
  );
});

test('class weapons: three tiers each, hidden behind the switch, with Fine recipes that need parts', () => {
  const ITEMS = site.g('ITEMS'),
    CRAFT = site.g('CRAFT'),
    MATS = site.g('MATS');
  for (const wt of ['sword', 'bow', 'staff']) {
    const mine = Object.values(ITEMS).filter(x => x.slot === 'weapon' && weaponType(x.id) === wt);
    assert.deepEqual(mine.map(x => x.tier).sort(), [1, 2, 3], wt);
    if (wt !== 'sword') for (const x of mine) assert.equal(x.sw, 'classes', x.id);
  }
  for (const x of Object.values(ITEMS)) if (x.slot === 'weapon') assert.ok(weaponType(x.id), x.id + ' has no type');
  assert.equal(ITEMS.bow.st.join(), 'FLX');
  assert.equal(ITEMS.runestaff.st.join(), 'INT');
  const fine = Object.values(CRAFT).filter(r => r.up);
  assert.equal(fine.length, 6);
  const used = new Set();
  for (const r of fine) {
    assert.equal(r.sw, 'classes');
    assert.ok(r.tier >= 2 && ITEMS[r.item].tier === r.tier, r.id);
    const parts = Object.keys(r.mats).filter(k => k.startsWith('p_'));
    assert.equal(parts.length, 2, r.id);
    for (const k of parts) {
      assert.ok(MATS[k], k);
      used.add(k);
    }
  }
  assert.equal(used.size, 12);
  for (const r of Object.values(CRAFT)) if (ITEMS[r.item]?.sw) assert.equal(r.sw, ITEMS[r.item].sw, r.id);
});

test('the stat sheet matches what a fight does', () => {
  const s = fightSheet({ cls: 'knight', pow: 20, hp: 130, plainHp: 118 });
  assert.equal(s.solid, damage({ pow: 20, g: SOLID, cls: 'knight', lv: 5, monLv: 5 }));
  assert.equal(s.crit, damage({ pow: 20, g: CRIT, cls: 'knight', lv: 5, monLv: 5 }));
  assert.equal(s.armour, 12);
  assert.ok(s.glance < s.perTurn && s.perTurn < s.crit);
  assert.equal(
    PLAY_MIX.reduce((a, b) => a + b, 0),
    1,
  );
  // a Ranger's criticals do double damage, so the same power is worth more a turn
  assert.ok(fightSheet({ cls: 'ranger', pow: 20, hp: 100, plainHp: 100 }).perTurn > s.perTurn);
  assert.equal(baseHealth(10, 5), 100);
});
