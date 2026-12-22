import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KINDS,
  STAGES,
  addHeart,
  awayLong,
  PALETTES,
  canGrow,
  choosePalette,
  grow,
  kindPals,
  palette,
  petPals,
  stageUp,
  cleanName,
  companion,
  freshPets,
  hatch,
  isRealLife,
  newPet,
  normPets,
  pickStarter,
  readyToHatch,
  starterReady,
  starterStep,
  abilityText,
  finishSwap,
  forgeBack,
  gatherExtra,
  startSwap,
  INTRO,
  introStep,
  REGION_PALS,
  ABILITIES,
  abilitySlots,
  battleExtras,
  bonusStar,
  findMul,
  hoardGold,
  learnAbility,
  needsAbility,
  offerAbilities,
  petFx,
  canFind,
  canLetGo,
  feedTreat,
  letGo,
  rollFind,
  settleRelease,
  settleWait,
  swapOut,
  takeFind,
} from '../pets-rules.js';

const DAY = '2026-12-16';
const withPet = (kind = 'dragon') => {
  const p = freshPets();
  newPet(p, kind, { at: 1, place: 'hearth', how: 'test' });
  return p;
};

test('three kinds, five stages with rising marks', () => {
  assert.deepEqual(Object.keys(KINDS), ['dragon', 'wolf', 'cat']);
  assert.equal(STAGES.length, 5);
  for (let i = 3; i < STAGES.length; i++) {
    assert.ok(STAGES[i].lv > STAGES[i - 1].lv);
    assert.ok(STAGES[i].bond > STAGES[i - 1].bond);
  }
});

test('a find becomes the companion when none is out, with a fresh id each time', () => {
  const p = withPet();
  const a = companion(p);
  assert.equal(a.stage, 0);
  assert.equal(p.out, a.id);
  const b = newPet(p, 'cat');
  assert.notEqual(a.id, b.id);
  assert.equal(companion(p), a, 'the first one stays out');
  assert.equal(newPet(p, 'unicorn'), null);
});

test('each half stops at its daily limit and neither makes up for the other', () => {
  const p = withPet();
  let got = 0;
  for (let i = 0; i < 8; i++) got += addHeart(p, 'real', DAY, { max: 5 }).got;
  assert.equal(got, 5);
  assert.equal(addHeart(p, 'play', DAY, { max: 5 }).got, 1);
  assert.equal(companion(p).bond, 6);
  assert.deepEqual([p.day.real, p.day.play], [5, 1]);
});

test('a new day clears the counts but never the bond', () => {
  const p = withPet();
  for (let i = 0; i < 5; i++) addHeart(p, 'real', DAY);
  assert.equal(addHeart(p, 'real', DAY).got, 0);
  assert.equal(addHeart(p, 'real', '2026-12-17').got, 1);
  assert.equal(p.day.real, 1);
  assert.equal(companion(p).bond, 6);
});

test('welcome back fills the whole real-life half at once', () => {
  const p = withPet();
  addHeart(p, 'real', DAY);
  const r = addHeart(p, 'real', DAY, { max: 5, fill: true });
  assert.equal(r.got, 4);
  assert.equal(p.day.real, 5);
});

test('hearts with no companion out are not saved up', () => {
  const p = freshPets();
  assert.equal(addHeart(p, 'real', DAY).got, 0);
  assert.equal(p.day.d, '', 'nothing was touched');
  const q = withPet();
  assert.equal(addHeart(q, 'sideways', DAY).got, 0);
});

test('warming up: ready exactly once, at the mark; then hatching needs a name', () => {
  const p = withPet();
  const pet = companion(p);
  const readies = [];
  for (let i = 0; i < 5; i++) readies.push(addHeart(p, 'real', DAY, { max: 5, warm: 6 }).ready);
  assert.equal(readyToHatch(pet, 6), false);
  assert.equal(hatch(p, pet.id, 'Ember', 6), null, 'not warm yet');
  readies.push(addHeart(p, 'play', DAY, { max: 5, warm: 6 }).ready);
  readies.push(addHeart(p, 'play', DAY, { max: 5, warm: 6 }).ready);
  assert.deepEqual(readies, [false, false, false, false, false, true, false]);
  assert.equal(hatch(p, pet.id, '   ', 6), null, 'a blank name is refused');
  assert.equal(hatch(p, pet.id, '  <b>Ember</b>  the   brave ', 6).name, 'bEmber/b the brave');
  assert.equal(pet.stage, 1);
  assert.equal(pet.bond, 7, 'warming hearts count toward bond');
  assert.equal(hatch(p, pet.id, 'Again', 6), null, 'only once');
});

test('names are short plain text', () => {
  assert.equal(cleanName('x'.repeat(40)).length, 20);
  assert.equal(cleanName('a\nb\tc'), 'a b c');
  assert.equal(cleanName(null), '');
});

test('starter quest: real life, then the map, then a game, then one pick', () => {
  const p = freshPets();
  assert.equal(starterReady(p), false);
  assert.equal(introStep(p).id, 'real');
  assert.equal(pickStarter(p, 'wolf', {}), null, 'not before the intro');
  assert.equal(starterStep(p, 'map'), false, 'steps go in order');
  assert.equal(starterStep(p, 'real'), true);
  assert.equal(starterStep(p, 'real'), false);
  assert.equal(introStep(p).id, 'map');
  assert.equal(starterStep(p, 'play'), false);
  assert.equal(starterStep(p, 'map'), true);
  assert.equal(starterStep(p, 'play'), true);
  assert.equal(introStep(p), null);
  assert.equal(p.sq, INTRO.length);
  assert.equal(starterReady(p), true);
  assert.equal(pickStarter(p, 'griffin', {}), null);
  const pet = pickStarter(p, 'wolf', { at: 5, place: 'hearth' });
  assert.equal(pet.kind, 'wolf');
  assert.equal(pet.found.how, 'starter');
  assert.equal(p.out, pet.id);
  assert.equal(p.starter, 2);
  assert.equal(pickStarter(p, 'cat', {}), null, 'only one starter');
  assert.equal(starterStep(p, 'real'), false);
});

test('growth marks: level and bond both, with what is missing', () => {
  const p = withPet();
  const pet = companion(p);
  assert.equal(canGrow(pet, 99).ok, false, 'an egg grows by hatching, not by marks');
  pet.stage = 1;
  pet.bond = 50;
  assert.deepEqual((({ ok, lv, bond }) => ({ ok, lv, bond }))(canGrow(pet, 3)), { ok: false, lv: 1, bond: 10 });
  pet.bond = 60;
  assert.equal(canGrow(pet, 4).ok, true);
  pet.stage = 4;
  assert.equal(canGrow(pet, 99).next, null, 'elder is the last stage');
});

test('real-life quests are the ones with a profession or Stars', () => {
  assert.equal(isRealLife({ prof: 'hearth', stars: 0 }), true, "a kid's chore waiting for a check");
  assert.equal(isRealLife({ prof: 'iron', stars: 2 }), true);
  assert.equal(isRealLife({ prof: 'lore', quiet: true }), false, 'a landmark win names a skill but is game play');
  assert.equal(isRealLife({ prof: 'cook', quiet: true, real: true }), true, "the kitchen helper's reward");
  assert.equal(isRealLife({ prof: null, stars: 0, txt: 'Defeated Gray Wolf' }), false);
  assert.equal(isRealLife({ prof: null, txt: 'Weekly cache opened' }), false);
  assert.equal(isRealLife(null), false);
});

test('away long enough for the welcome back', () => {
  const t = 10 * 864e5;
  assert.equal(awayLong(0, t, 3), false, 'a brand-new hero has not been away');
  assert.equal(awayLong(t - 3 * 864e5, t, 3), true);
  assert.equal(awayLong(t - 2 * 864e5, t, 3), false);
});

test('normPets fills gaps, drops unknown kinds, and keeps fields it does not know', () => {
  assert.deepEqual(normPets(undefined), freshPets());
  const n = normPets({
    list: [
      { id: 'p1', kind: 'cat' },
      { id: 'p2', kind: 'yeti' },
    ],
    out: 'p2',
    later: 1,
  });
  assert.deepEqual(
    n.list.map(x => x.id),
    ['p1'],
  );
  assert.equal(n.out, null, 'a companion that is gone is put away');
  assert.equal(n.later, 1);
  assert.equal(n.day.real, 0);
});

const baby = (kind = 'cat', bond = 0) => {
  const p = withPet(kind);
  const pet = p.list[0];
  pet.stage = 1;
  pet.name = 'Pip';
  pet.bond = bond;
  return pet;
};

test('palettes: 4 young, 4 grown, 2 elder per kind, unique ids within a kind', () => {
  for (const k of Object.keys(KINDS)) {
    assert.deepEqual(
      [2, 3, 4].map(st => PALETTES[k][st].length),
      [4, 4, 2],
      k,
    );
    const ids = kindPals(k).map(x => x.id);
    assert.equal(new Set(ids).size, ids.length, k);
    assert.equal(ids[0], 'base');
    for (const x of kindPals(k).slice(1)) {
      assert.equal(x.c.length, 3);
      x.c.forEach(c => assert.match(c, /^#[0-9a-f]{6}$/));
    }
  }
  assert.equal(palette('cat', 'nope').id, 'base');
});

test('grow needs both marks, then unlocks that stage and a free pick', () => {
  const pet = baby('cat', 60);
  assert.equal(grow(pet, 3), null, 'level 4 needed');
  assert.equal(pet.stage, 1);
  const r = grow(pet, 4);
  assert.equal(r.from, 1);
  assert.equal(r.to, 2);
  assert.deepEqual(r.pals, ['tabby', 'ginger', 'tuxedo', 'cream']);
  assert.equal(pet.pick, 1);
  assert.deepEqual(
    petPals(pet).map(x => x.id),
    ['base', 'tabby', 'ginger', 'tuxedo', 'cream'],
  );
  assert.equal(grow(pet, 99), null, 'not enough bond for Grown');
  pet.bond = 500;
  grow(pet, 99);
  grow(pet, 99);
  assert.equal(pet.stage, 4);
  assert.equal(petPals(pet).length, 11);
  assert.equal(grow(pet, 99), null, 'elder is the last stage');
  assert.equal(stageUp(pet), null);
});

test('eggs grow by hatching, not by stageUp', () => {
  const p = withPet('dragon');
  assert.equal(stageUp(p.list[0]), null);
});

test('choosePalette: free once after growing, then costs gold, never a locked one', () => {
  const pet = baby('wolf', 60);
  assert.equal(choosePalette(pet, 'grey', 999).why, 'locked');
  grow(pet, 4);
  assert.deepEqual(choosePalette(pet, 'snow', 0), { ok: true, cost: 0 });
  assert.equal(pet.pal, 'snow');
  assert.equal(pet.pick, undefined);
  assert.deepEqual(choosePalette(pet, 'grey', 10, 50), { ok: false, cost: 50, why: 'gold' });
  assert.equal(pet.pal, 'snow');
  assert.deepEqual(choosePalette(pet, 'grey', 50, 50), { ok: true, cost: 50 });
  assert.equal(pet.pal, 'grey');
  assert.deepEqual(choosePalette(pet, 'grey', 0, 50), { ok: true, cost: 0 }, 'keeping the same colours is free');
  assert.deepEqual(choosePalette(pet, 'base', 50, 50), { ok: true, cost: 50 }, 'back to the colours as found');
});

test('keeping the colours uses up the free pick', () => {
  const pet = baby('dragon', 60);
  grow(pet, 4);
  assert.deepEqual(choosePalette(pet, 'base', 0), { ok: true, cost: 0 });
  assert.equal(pet.pick, undefined);
  assert.equal(choosePalette(pet, 'moss', 0).why, 'gold');
});

// ---------- P3: the stable ----------
const seq = (...v) => {
  let i = 0;
  return () => v[i++ % v.length];
};

test('finds start after the first pet and follow the chance', () => {
  const p = freshPets();
  assert.equal(canFind(p), false);
  assert.equal(
    rollFind(p, 'discover', () => 0),
    null,
  ); // no pet yet
  newPet(p, 'cat', {});
  assert.equal(rollFind(p, 'discover', seq(0.3)), null); // 30 >= 25: a miss
  assert.equal(p.miss, 1);
  assert.equal(rollFind(p, 'discover', seq(0.2, 0.5)), 'wolf'); // 20 < 25: a find; second roll picks the kind
  assert.equal(p.miss, 0);
  assert.equal(
    rollFind(p, 'nope', () => 0),
    null,
  );
});

test('the bad-luck guard pays out on the tenth try', () => {
  const p = withPet('cat');
  for (let i = 0; i < 9; i++) assert.equal(rollFind(p, 'battle', seq(0.99)), null);
  assert.equal(p.miss, 9);
  assert.ok(rollFind(p, 'battle', seq(0.99)));
  assert.equal(p.miss, 0);
  assert.ok(rollFind(p, 'battle', seq(0.04, 0), { mul: 2 })); // Curious: 3% x 2 = 6%
});

test('a find arrives with its region palette, or waits when the stable is full', () => {
  const p = withPet('cat');
  const r = takeFind(p, 'dragon', { at: 2, place: 'cinder', how: 'discover', r: 'ash' }, 2);
  assert.equal(r.pet.kind, 'dragon');
  assert.ok(r.pet.pals.includes('ash'));
  assert.equal(r.pet.found.r, 'ash');
  assert.equal(p.out, 'p1'); // the companion stays out
  assert.ok(REGION_PALS.ash);
  assert.deepEqual(takeFind(p, 'wolf', { r: 'vale' }, 2), { wait: true });
  assert.equal(p.wait.kind, 'wolf');
  assert.equal(canFind(p), false); // no more finds while one waits
  assert.equal(takeFind(p, 'cat', {}, 2), null);
  assert.equal(settleWait(p, 2), null);
  const moved = settleWait(p, 3);
  assert.equal(moved.kind, 'wolf');
  assert.ok(moved.pals.includes('vale'));
  assert.equal(p.wait, null);
});

test('swap, let go and treats', () => {
  const p = withPet('cat');
  assert.equal(canLetGo(p, 'p1'), false); // never the only pet
  newPet(p, 'wolf', {});
  p.list[1].stage = 1;
  assert.equal(swapOut(p, 'p2').id, 'p2');
  assert.equal(p.out, 'p2');
  p.wait = { kind: 'dragon', found: {} };
  const r = letGo(p, 'p2', 3, 2);
  assert.equal(r.pet.id, 'p2');
  assert.equal(r.treats, 3);
  assert.equal(p.treats, 3);
  assert.equal(p.out, 'p1');
  assert.equal(r.moved.kind, 'dragon');
  assert.equal(letGo(p, 'nope'), null);
  // treats: one heart each, outside the limits, at most max a day
  const bond = companion(p).bond;
  assert.ok(feedTreat(p, DAY, 2));
  assert.ok(feedTreat(p, DAY, 2));
  assert.equal(feedTreat(p, DAY, 2), null);
  assert.equal(companion(p).bond, bond + 2);
  assert.equal(p.treats, 1);
  assert.ok(feedTreat(p, '2026-12-17', 2));
  assert.equal(feedTreat(p, '2026-12-18', 2), null); // none left
});

test("a kid's let-go request is settled once", () => {
  const p = withPet('cat');
  newPet(p, 'wolf', {});
  p.list[1].rel = 1;
  assert.equal(canLetGo(p, 'p2'), false);
  assert.equal(swapOut(p, 'p2'), null);
  assert.equal(settleRelease(p, { id: 'a1', ref: 'p2', status: 'asked' }), null);
  const kept = settleRelease(p, { id: 'a1', ref: 'p2', status: 'declined' });
  assert.equal(kept.kept.id, 'p2');
  assert.equal(p.list[1].rel, undefined);
  assert.equal(settleRelease(p, { id: 'a1', ref: 'p2', status: 'given' }), null); // already settled
  p.list[1].rel = 1;
  const gone = settleRelease(p, { id: 'a2', ref: 'p2', status: 'given' }, 3, 6);
  assert.equal(gone.gone.pet.id, 'p2');
  assert.equal(p.list.length, 1);
  assert.deepEqual(p.rel, ['a1', 'a2']);
});

test('old saves gain the stable fields', () => {
  const p = normPets({ list: [], day: {}, wait: { kind: 'unicorn' } });
  assert.equal(p.wait, null);
  assert.deepEqual(p.rel, []);
});

// ---------- P4a: abilities ----------
const grown = (kind = 'dragon') => {
  const p = withPet(kind);
  const pet = companion(p);
  pet.stage = 3;
  pet.bond = 200;
  return { p, pet };
};

test('27 abilities, every live one has a working effect', () => {
  const all = Object.values(ABILITIES);
  assert.equal(all.length, 27);
  assert.equal(all.filter(a => a.star).length, 3);
  for (const a of all) assert.match(a.from, /^(stat:(STR|END|FLX|INT|CRE|CHA)|prof:\w+|kind:(dragon|wolf|cat))$/);
  for (const a of all.filter(x => x.live))
    assert.ok(
      a.fx ||
        a.star ||
        a.t === 'battle' ||
        ['packCarrier', 'packHunter', 'curious', 'heavyLifter', 'forgeBreath'].includes(a.id),
      a.id,
    );
});

test('slots open at Grown, Elder and 800 hearts', () => {
  const { pet } = grown();
  assert.equal(abilitySlots({ stage: 2, bond: 100 }), 0);
  assert.equal(abilitySlots(pet), 1);
  assert.equal(abilitySlots({ stage: 4, bond: 500 }), 2);
  assert.equal(abilitySlots({ stage: 4, bond: 800 }), 3);
  assert.ok(needsAbility(pet));
});

test('three offers: top stat, top profession, the kind; only live ones', () => {
  const { pet } = grown('wolf');
  const o = offerAbilities(pet, { CHA: 50, INT: 10 }, { cook: 9, lore: 3 }, () => 0);
  assert.deepEqual(o, ['goodCompany', 'kitchenHelper', 'pathfinder']);
  // STR has nothing live yet: the next stat is used
  assert.equal(offerAbilities(pet, { STR: 99, CRE: 5 }, {}, () => 0)[0], 'muse');
  // abilities that need a feature that's off aren't offered: Pack carrier needs gathering
  assert.ok(!offerAbilities(pet, { STR: 99 }, {}, () => 0).includes('packCarrier'));
  assert.equal(offerAbilities(pet, { STR: 99 }, {}, () => 0, { gather: true })[0], 'packCarrier');
  const d = grown('dragon').pet;
  const od = offerAbilities(d, { INT: 9, CRE: 5 }, { bard: 4 }, () => 0);
  assert.deepEqual(od, ['bookworm', 'singsAlong', 'wingbeat']);
  for (const id of od) assert.ok(ABILITIES[id].live);
  // learned ones aren't offered again
  d.abil = ['bookworm'];
  assert.ok(!offerAbilities(d, { INT: 9 }, {}, () => 0).includes('bookworm'));
});

test('learning: only an offered, live ability, only with an open slot', () => {
  const { p, pet } = grown('cat');
  pet.offer = ['crowdPleaser', 'tidyPaws', 'curious'];
  assert.equal(learnAbility(pet, 'muse'), null);
  assert.equal(learnAbility(pet, 'tidyPaws').id, 'tidyPaws');
  assert.equal(pet.offer, undefined);
  assert.equal(needsAbility(pet), false);
  assert.equal(learnAbility(pet, 'curious'), null);
  assert.deepEqual(petFx(p), { hearth: 10 });
  pet.abil.push('curious', 'crowdPleaser');
  assert.deepEqual(petFx(p), { hearth: 10, party: 5 });
  assert.equal(findMul(p), 1.5);
  p.out = null;
  assert.deepEqual(petFx(p), {}); // only the companion counts
});

test('bonus Star: real life only, first matching quest, capped a day', () => {
  const { p, pet } = grown('cat');
  pet.abil = ['bookworm', 'goodCompany'];
  assert.equal(bonusStar(p, { prof: null, stars: 0 }, DAY), null); // a battle: not real life
  assert.equal(bonusStar(p, { prof: 'cook', stars: 1 }, DAY), null); // no matching ability
  assert.equal(bonusStar(p, { prof: 'lore', stars: 1 }, DAY).id, 'bookworm');
  assert.equal(bonusStar(p, { prof: 'cook', stars: 1, party: 'Dad' }, DAY), null); // the cap of 1 a day
  assert.equal(bonusStar(p, { prof: 'cook', stars: 1, party: 'Dad' }, DAY, 2).id, 'goodCompany');
  assert.equal(bonusStar(p, { prof: 'lore', stars: 1 }, DAY, 5), null); // each ability once a day
  assert.equal(bonusStar(p, { prof: 'lore', stars: 1 }, '2026-12-17').id, 'bookworm'); // a new day
});

test('battle extras: Tracker, Lucky, Pack hunter, Hoard, the daily cap', () => {
  const w = grown('wolf');
  assert.deepEqual(
    battleExtras(w.p, ['ore'], DAY, () => 0.9),
    ['ore'],
  ); // Tracker: the first win
  assert.deepEqual(
    battleExtras(w.p, ['ore'], DAY, () => 0.9),
    [],
  );
  w.pet.abil = ['packHunter'];
  assert.deepEqual(
    battleExtras(w.p, ['ore'], DAY, () => 0.9),
    ['hide'],
  );
  assert.deepEqual(
    battleExtras(w.p, ['ore'], DAY, () => 0.1),
    ['fang'],
  );
  assert.deepEqual(
    battleExtras(w.p, ['ore'], DAY, () => 0.1),
    [],
  ); // 3 a day
  const c = grown('cat');
  assert.deepEqual(
    battleExtras(c.p, ['herb'], DAY, () => 0.5),
    [],
  );
  assert.deepEqual(
    battleExtras(c.p, ['herb'], DAY, () => 0.1),
    ['herb'],
  ); // Lucky 15%
  const d = grown('dragon');
  assert.equal(hoardGold(d.p, 10), 1);
  assert.equal(hoardGold(d.p, 100), 5);
  assert.equal(hoardGold(c.p, 100), 0);
  d.pet.stage = 0;
  assert.equal(hoardGold(d.p, 100), 0); // not before it hatches
});

// ---------- P4b ----------
test('gathering: the profession ability finds one more of its material, capped', () => {
  const { p, pet } = grown('cat');
  pet.abil = ['kitchenHelper'];
  assert.equal(
    gatherExtra(p, 'wood', DAY, () => 0),
    null,
  );
  assert.deepEqual(
    gatherExtra(p, 'fish', DAY, () => 0.1),
    { mat: 'fish' },
  );
  assert.equal(
    gatherExtra(p, 'herb', DAY, () => 0.5),
    null,
  ); // 25%
  gatherExtra(p, 'herb', DAY, () => 0.1);
  gatherExtra(p, 'herb', DAY, () => 0.1);
  assert.equal(
    gatherExtra(p, 'herb', DAY, () => 0.1),
    null,
  ); // 3 a day
  pet.abil = ['packCarrier']; // anything she gathers, 15%, in the same 3 a day
  assert.equal(
    gatherExtra(p, 'ore', DAY, () => 0),
    null,
  );
  p.day.mats = 0;
  assert.deepEqual(
    gatherExtra(p, 'ore', DAY, () => 0.14),
    { mat: 'ore' },
  );
  assert.equal(
    gatherExtra(p, 'ore', DAY, () => 0.16),
    null,
  );
  pet.abil = ['welcomeParty'];
  assert.deepEqual(
    gatherExtra(p, 'ore', DAY, () => 0.1),
    { mat: 'treat' },
  ); // treats aren't capped
  assert.match(abilityText(ABILITIES.kitchenHelper), /herbs or fish when gathering/);
  assert.equal(abilityText(ABILITIES.kitchenHelper, { gather: false }), '+10% Cooking XP');
});

test('forging: Heavy lifter and Forge breath give a material back', () => {
  const { p, pet } = grown('dragon');
  const e = { ws: 'forge', mats: { ingot: 2, plank: 1 }, item: 'sword' };
  assert.equal(
    forgeBack(p, e, DAY, () => 0),
    '',
  );
  pet.abil = ['heavyLifter'];
  assert.equal(
    forgeBack(p, { ...e, ws: 'kitchen' }, DAY, () => 0),
    '',
  );
  assert.equal(
    forgeBack(p, e, DAY, () => 0.1),
    'ingot',
  );
  pet.abil = ['forgeBreath'];
  assert.equal(
    forgeBack(p, { ...e, item: '' }, DAY, () => 0.05),
    '',
  ); // gear only
  assert.equal(
    forgeBack(p, e, DAY, () => 0.05),
    'ingot',
  );
});

test('swapping an ability for a fresh pick', () => {
  const { pet } = grown('wolf');
  pet.abil = ['crowdPleaser'];
  assert.equal(
    startSwap(pet, 'muse', {}, {}, () => 0),
    null,
  );
  const o = startSwap(pet, 'crowdPleaser', { CHA: 9 }, { cook: 3 }, () => 0);
  assert.equal(pet.swap, 'crowdPleaser');
  assert.ok(!o.includes('crowdPleaser'));
  assert.equal(finishSwap(pet, 'nope'), null);
  const r = finishSwap(pet, o[1]);
  assert.equal(r.from.id, 'crowdPleaser');
  assert.deepEqual(pet.abil, [o[1]]);
  assert.equal(pet.swap, undefined);
});

// ---------- battle abilities (P5) ----------
test('battle abilities are live and offered', async () => {
  const { ABILITIES } = await import('../pets-rules.js');
  for (const id of ['quickPaws', 'sharpEyes', 'ember', 'guard', 'distract']) {
    assert.equal(ABILITIES[id].live, true, id);
    assert.equal(ABILITIES[id].t, 'battle', id);
  }
  // nothing is left waiting for a later phase
  assert.deepEqual(
    Object.values(ABILITIES)
      .filter(a => !a.live)
      .map(a => a.id),
    [],
  );
});
test('battleHelp: what the companion brings to a fight', async () => {
  const { battleHelp } = await import('../pets-rules.js');
  assert.equal(battleHelp(null), null);
  assert.equal(battleHelp({ name: 'Pip', abil: ['townCat'] }), null);
  assert.deepEqual(battleHelp({ name: 'Pip', abil: ['ember', 'quickPaws', 'townCat'] }), {
    name: 'Pip',
    quick: true,
    guard: false,
    hit: true,
    time: false,
    hint: false,
  });
  assert.equal(battleHelp({ abil: ['guard'] }).name, 'Your pet');
});
test('canAssist: once a fight each, and only when it can do something', async () => {
  const { battleHelp, canAssist } = await import('../pets-rules.js');
  const h = battleHelp({ name: 'Pip', abil: ['ember', 'distract', 'sharpEyes'] });
  assert.equal(canAssist(h, {}, 'hit'), true);
  assert.equal(canAssist(h, { hit: true }, 'hit'), false);
  assert.equal(canAssist(h, {}, 'time', { timed: false }), false);
  assert.equal(canAssist(h, {}, 'time', { timed: true }), true);
  assert.equal(canAssist(h, { time: true }, 'time', { timed: true }), false);
  assert.equal(canAssist(h, {}, 'hint', { hint: false }), false);
  assert.equal(canAssist(h, {}, 'hint', { hint: true }), true);
  assert.equal(canAssist(h, {}, 'guard'), false); // this pet doesn't know Guard
  assert.equal(canAssist(battleHelp({ abil: ['guard'] }), {}, 'guard'), true);
  assert.equal(canAssist(battleHelp({ abil: ['guard'] }), { guard: true }, 'guard'), false);
  assert.equal(canAssist(null, {}, 'hit'), false);
  assert.equal(canAssist(h, {}, 'nope'), false);
});
test('freeHit: a plain round of damage, never more than the health left', async () => {
  const { freeHit } = await import('../pets-rules.js');
  assert.equal(freeHit(60, 5, 60), 20);
  assert.equal(freeHit(60, 5, 7), 7);
  assert.equal(freeHit(60, 5, 0), 0);
  assert.equal(freeHit(55, 1, 55), 15);
});

// ---------- family (P6) ----------
const hero = async (o = {}) => {
  const R = await import('../pets-rules.js');
  const p = R.freshPets();
  p.starter = 2;
  const pet = R.newPet(p, o.kind || 'wolf', { at: 1, place: 'home', r: 'vale' });
  pet.stage = o.stage ?? 1;
  pet.name = o.name || 'Pip';
  pet.bond = o.bond ?? 10;
  p.out = pet.id;
  return { R, p, pet };
};
test('pubPet: only what is drawn, and nothing trusted', async () => {
  const { R, p } = await hero({ name: 'Shadow', stage: 2 });
  assert.deepEqual(R.pubPet(p), { kind: 'wolf', stage: 2, pal: 'base', name: 'Shadow', bond: 10, trick: '' });
  assert.equal(R.pubPet(null), null);
  assert.equal(R.pubPet({ list: [{ id: 'p1', kind: 'unicorn' }], out: 'p1' }), null);
  assert.equal(R.pubPet({ list: [{ id: 'p1', kind: 'cat', stage: 99, name: 7, pal: {} }], out: 'p1' }).stage, 4);
  assert.equal(R.pubPet({ list: [{ id: 'p1', kind: 'cat', name: 7 }], out: 'p1' }).name, '');
  assert.equal(R.pubPet({ list: 'x', out: 'p1' }), null);
});
test('playdate: one heart a day outside the limits, and the other hero gets theirs', async () => {
  const { R, p, pet } = await hero();
  p.day = { d: 'D1', real: 5, play: 5, treats: 0, star: 0 };
  assert.equal(R.playdate(p, 'D1', { id: 'dad', name: 'Shadow' }), pet);
  assert.equal(pet.bond, 11);
  assert.deepEqual(p.day.pd, [{ w: 'dad', n: 'Shadow' }]);
  assert.equal(R.playdate(p, 'D1', { id: 'mum', name: 'Biscuit' }), null, 'one a day');
  assert.equal(R.playdate(p, 'D2', { id: 'dad', name: 'Shadow' }), pet, 'again the next day');
  assert.equal(R.playdate(p, 'D3', { id: 'dad' }, 0), null, 'cap 0 turns them off');
  assert.equal(R.playdate(p, 'D3', null), null);
  // dad's game sees it in her save
  const dad = await hero({ name: 'Shadow' });
  p.day = { d: 'D5', real: 0, play: 0, pd: [{ w: 'dad', n: 'Shadow' }] };
  const owed = R.owedPlaydate(dad.p, 'dad', [{ id: 'kid', pets: p }], 'D5');
  assert.equal(owed.id, 'kid');
  assert.equal(owed.pet.name, 'Pip');
  assert.ok(R.playdate(dad.p, 'D5', { id: owed.id, name: owed.pet.name }));
  assert.equal(R.owedPlaydate(dad.p, 'dad', [{ id: 'kid', pets: p }], 'D5'), null, 'not twice');
  assert.equal(R.owedPlaydate(dad.p, 'dad', [{ id: 'kid', pets: p }], 'D6'), null, "yesterday's doesn't count");
  assert.equal(R.owedPlaydate(dad.p, 'mum', [{ id: 'kid', pets: p }], 'D5'), null, 'it was with dad');
  assert.equal(R.owedPlaydate(dad.p, 'dad', [{ id: 'x', pets: null }, null], 'D5'), null);
});
test('giving a find: out of the giver, into the other hero, then cleared', async () => {
  const { R, p, pet } = await hero();
  assert.equal(R.canGive(p, pet.id), false, 'a hatched pet stays');
  const egg = R.newPet(p, 'dragon', { at: 5, place: 'moonwell', r: 'wood' });
  assert.equal(R.canGive(p, egg.id), true);
  assert.equal(R.canGive(p, 'wait'), false);
  const g = R.giveFind(p, egg.id, 'dad', 1000);
  assert.ok(g && g.kind === 'dragon' && g.to === 'dad');
  assert.equal(p.list.length, 1);
  assert.equal(p.gifts.length, 1);
  assert.equal(R.giveFind(p, pet.id, 'dad', 1001), null);

  const dad = await hero({ name: 'Shadow' });
  const mine = R.giftsFor(dad.p, 'dad', [{ id: 'kid', name: 'Mia', pets: p }]);
  assert.equal(mine.length, 1);
  assert.equal(R.giftsFor(dad.p, 'mum', [{ id: 'kid', name: 'Mia', pets: p }]).length, 0);
  const r = R.takeGift(dad.p, mine[0]);
  assert.equal(r.pet.kind, 'dragon');
  assert.equal(r.pet.found.how, 'gift');
  assert.equal(r.pet.found.from, 'Mia');
  assert.equal(r.pet.found.r, 'wood', 'the region colours travel with it');
  assert.ok(r.pet.pals.length > 1);
  assert.equal(R.giftsFor(dad.p, 'dad', [{ id: 'kid', name: 'Mia', pets: p }]).length, 0, 'not offered twice');
  assert.equal(R.takeGift(dad.p, mine[0]), null);
  assert.equal(R.clearGiven(p, 'kid', [{ id: 'dad', pets: dad.p }]), 1);
  assert.equal(p.gifts.length, 0);
});
test('giving the waiting find, taking a gift back, and a hero with no pet yet', async () => {
  const { R, p } = await hero();
  for (let i = 0; i < 5; i++) R.newPet(p, 'cat', {});
  assert.deepEqual(R.takeFind(p, 'wolf', { r: 'vale' }, 6), { wait: true });
  const g = R.giveFind(p, 'wait', 'dad', 7);
  assert.ok(g);
  assert.equal(p.wait, null);
  // nobody home yet: a hero who hasn't met a first pet can't take it
  const fresh = R.freshPets();
  assert.equal(R.takeGift(fresh, { from: 'kid', name: 'Mia', g }), null);
  assert.equal(fresh.got.length, 0);
  // back it comes: the stable is full, so it waits again
  assert.deepEqual(R.takeBack(p, g.id, 6), { wait: true });
  assert.equal(p.gifts.length, 0);
  assert.equal(R.takeBack(p, g.id, 6), null);
  // giving an egg that was the companion hands the lead to another pet
  const two = await hero({ stage: 0 });
  const other = two.R.newPet(two.p, 'cat', {});
  assert.ok(two.R.giveFind(two.p, two.pet.id, 'dad', 9));
  assert.equal(two.p.out, other.id);
  // normPets keeps gifts and drops rubbish
  const n = R.normPets({ gifts: [g, null, { id: 'x', to: 'a', kind: 'unicorn' }], got: ['a:b', 3] });
  assert.equal(n.gifts.length, 1);
  assert.deepEqual(n.got, ['a:b', '3']);
});
test('cookTreat: a treat a day for cooking, once there is a pet', async () => {
  const { R, p } = await hero();
  assert.equal(R.cookTreat(R.freshPets(), 'D1'), false);
  assert.equal(R.cookTreat(p, 'D1'), true);
  assert.equal(p.treats, 1);
  assert.equal(R.cookTreat(p, 'D1'), false);
  assert.equal(R.cookTreat(p, 'D2'), true);
  assert.equal(R.cookTreat(p, 'D3', 0), false);
  assert.equal(p.treats, 2);
});
test('tricks: learned by bond, shown newest first, new ones told once', async () => {
  const { R, pet } = await hero({ bond: 0 });
  assert.deepEqual(R.tricksOf(pet), []);
  assert.equal(R.nextTrick(pet).id, 'hop');
  assert.equal(R.showTrick(pet), null);
  pet.bond = 130;
  assert.deepEqual(
    R.tricksOf(pet).map(t => t.id),
    ['hop', 'spin', 'bow'],
  );
  assert.equal(R.showTrick(pet).id, 'bow');
  pet.trick = 'hop';
  assert.equal(R.showTrick(pet).id, 'hop');
  pet.trick = 'flip'; // not learned yet
  assert.equal(R.showTrick(pet).id, 'bow');
  assert.deepEqual(
    R.newTricks(pet).map(t => t.id),
    ['hop', 'spin', 'bow'],
  );
  assert.deepEqual(R.newTricks(pet), []);
  pet.bond = 1000;
  assert.equal(R.newTricks(pet).length, 3);
  assert.equal(R.nextTrick(pet), null);
  assert.deepEqual(R.tricksOf({ stage: 0, bond: 999 }), []);
  assert.ok(R.TRICKS.every((t, i) => !i || t.bond > R.TRICKS[i - 1].bond));
});
