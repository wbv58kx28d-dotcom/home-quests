import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KINDS,
  STAGES,
  addHeart,
  awayLong,
  canGrow,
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

test('starter quest: counts real-life quests, then offers one pick', () => {
  const p = freshPets();
  assert.equal(starterReady(p, 3), false);
  assert.equal(pickStarter(p, 'wolf', {}, 3), null, 'not before the quests');
  assert.deepEqual(
    [starterStep(p, 3), starterStep(p, 3), starterStep(p, 3), starterStep(p, 3)],
    [false, false, true, false],
  );
  assert.equal(p.sq, 3);
  assert.equal(starterReady(p, 3), true);
  assert.equal(pickStarter(p, 'griffin', {}, 3), null);
  const pet = pickStarter(p, 'wolf', { at: 5, place: 'hearth' }, 3);
  assert.equal(pet.kind, 'wolf');
  assert.equal(pet.found.how, 'starter');
  assert.equal(p.out, pet.id);
  assert.equal(p.starter, 2);
  assert.equal(pickStarter(p, 'cat', {}, 3), null, 'only one starter');
  assert.equal(starterStep(p, 3), false);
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
