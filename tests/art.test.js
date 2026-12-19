// Every picture the code names has a file in art/, so a renamed or missing image fails here and not in the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { RARITY } from '../gear-rules.js';
import { GOAL_PICS, REWARD_PICS, WISH_PICS, goalPicFile } from '../rules.js';
import { NAME_ART } from '../editor-rules.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const has = f => existsSync(join(ROOT, f));

test('every art path written out in the code exists', () => {
  const files = readdirSync(ROOT).filter(f => /\.(js|css|html)$/.test(f) && f !== 'eslint.config.js');
  for (const f of files)
    for (const m of read(f).matchAll(/art\/[a-z]+\/[a-z0-9_-]+\.png/g)) assert.ok(has(m[0]), `${f} names ${m[0]}`);
});

test('every rarity has a frame picture', () => {
  for (const r of RARITY) assert.ok(has(`art/icons/frame_${r.id}.png`), `no frame for ${r.id}`);
});

test('every pet ability type has its icon', () => {
  const block = read('pets.js').match(/const ABIL_ICON = \{([^}]+)\}/);
  assert.ok(block, 'ABIL_ICON not found in pets.js');
  const icons = [...block[1].matchAll(/'([a-z_]+)'/g)].map(m => m[1]);
  assert.equal(icons.length, 6);
  for (const ic of icons) assert.ok(has(`art/icons/${ic}.png`), `no icon ${ic}`);
});

test('every shop sign and shop scene has a picture', () => {
  const src = read('shop.js');
  const shops = src.slice(src.indexOf('const SHOPS'), src.indexOf('// each town'));
  assert.ok(shops.length > 100, 'SHOPS block not found in shop.js');
  for (const m of shops.matchAll(/\bic: '([a-z_]+)'/g)) assert.ok(has(`art/icons/${m[1]}.png`), `no sign ${m[1]}`);
  for (const m of shops.matchAll(/\bscene: '([a-z_]+)'/g)) assert.ok(has(`art/town/${m[1]}.png`), `no scene ${m[1]}`);
});

// plan 12: pictures the code names through a list, not as a written-out path
const list = (file, name) => {
  const m = read(file).match(new RegExp(`const ${name} = (?:new Set\\()?\\[([^\\]]+)\\]`));
  assert.ok(m, `${name} not found in ${file}`);
  return [...m[1].matchAll(/'([a-z0-9_-]+)'/g)].map(x => x[1]);
};
test('every kid picture, place picture and Map editor sprite in a list has its file', () => {
  const kid = list('kid.js', 'KID_ART');
  assert.ok(kid.length >= 29, 'KID_ART is short');
  for (const n of kid) assert.ok(has(`art/kid/${n}.png`), `no art/kid/${n}.png`);
  for (const n of list('places.js', 'PLACE_PICS')) assert.ok(has(`art/place/${n}.png`), `no art/place/${n}.png`);
  assert.ok(has('art/place/explore.png'));
  const sprites = list('editor.js', 'PLACE_ART');
  assert.ok(sprites.includes('gearlock_1') && sprites.includes('wayfarer_1'));
  for (const n of sprites) assert.ok(has(`art-src/sprites/${n}.png`), `no sprite ${n}`);
  for (const n of Object.values(NAME_ART)) assert.ok(sprites.includes(n), `${n} is not in the art picker`);
});
test('every reward, wish and goal picture has its file', () => {
  assert.equal(REWARD_PICS.length, 24);
  for (const n of REWARD_PICS) assert.ok(has(`art/reward/${n}.png`), `no reward picture ${n}`);
  for (const n of WISH_PICS) assert.ok(REWARD_PICS.includes(n), `${n} is not a reward picture`);
  for (const [id] of [...GOAL_PICS, ['']]) assert.ok(has(`art/kid/${goalPicFile(id)}.png`), `no goal picture ${id}`);
  for (const n of ['jar_0', 'jar_1', 'jar_2', 'jar_3', 'ticket', 'handover'])
    assert.ok(has(`art/reward/${n}.png`), `no ${n}`);
  for (const n of ['wish', 'wish-yes', 'mygoal']) assert.ok(has(`art/kid/${n}.png`), `no ${n}`);
});
test('every stat, rank and route marker has its picture', () => {
  for (const k of ['str', 'end', 'flx', 'int', 'cre', 'cha']) assert.ok(has(`art/icons/stat_${k}.png`), k);
  for (let n = 1; n <= 6; n++) assert.ok(has(`art/icons/rank_${n}.png`), `rank ${n}`);
  for (const k of ['flag', 'stop', 'wait']) assert.ok(has(`art/icons/route_${k}.png`), k);
  assert.ok(has('art/icons/levelup.png'));
  for (const k of ['paw', 'paw_empty']) assert.ok(has(`art/icons/${k}.png`), k);
});

// pets P5: the idle loops and the battle pictures
const pngSize = f => {
  const b = readFileSync(join(ROOT, f));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
test('the pet idle sheet matches what pets.json says about it', () => {
  const A = JSON.parse(read('art/pets.json')),
    I = A.idle;
  assert.ok(I, 'pets.json has no idle block');
  assert.ok(has(I.src), `no ${I.src}`);
  assert.deepEqual(pngSize(I.src), [2 * I.frames * A.w, A.kinds.length * I.stages.length * A.h]);
  assert.deepEqual(pngSize('art/pets.png'), [2 * A.stages * A.w, A.kinds.length * A.h]);
  for (const k of A.kinds) {
    assert.equal(I.ref[k].length, A.stages, `${k}: one idle entry per stage`);
    for (const st of I.stages)
      for (const z of ['body', 'second']) assert.ok(I.ref[k][st]?.[z], `${k} stage ${st} loop has no ${z} colour`);
  }
  // the CSS steps through the same number of frames, at the same frame size
  const css = read('pets.css');
  assert.match(css, new RegExp(`petidle [\\d.]+s steps\\(${I.frames}\\)`));
  assert.match(css, new RegExp(`translateX\\(-${I.frames * A.w}px\\)`));
});

test('every pet battle ability has its picture and its effect strip', () => {
  const src = read('combat.js');
  const block = src.match(/const ASSIST = \{([\s\S]+?)\n\};/);
  assert.ok(block, 'ASSIST not found in combat.js');
  const ids = [...block[1].matchAll(/, '([a-z]+)'\]/g)].map(m => m[1]);
  assert.equal(ids.length, 3);
  for (const id of [...ids, 'guard', 'paws', 'used']) assert.ok(has(`art/icons/pabil_${id}.png`), `no pabil_${id}`);
  const fx = src.match(/const FX = \{([^}]+)\}/);
  assert.ok(fx, 'FX not found in combat.js');
  const css = read('combat.css');
  for (const m of fx[1].matchAll(/'([a-z]+)'/g)) {
    assert.ok(has(`art/pets/fx_${m[1]}.png`), `no fx_${m[1]}`);
    const [w] = pngSize(`art/pets/fx_${m[1]}.png`);
    const n = css.match(new RegExp(`\\.bfx\\.${m[1]} \\{[^}]*steps\\((\\d)\\)`));
    assert.ok(n, `no .bfx.${m[1]} rule`);
    assert.equal(w, 80 * +n[1], `fx_${m[1]}: frames in the strip and in the CSS differ`);
  }
});
test('the pet hatch sheet matches what pets.json says about it', () => {
  const A = JSON.parse(read('art/pets.json')),
    Hh = A.hatch;
  assert.ok(Hh, 'pets.json has no hatch block');
  assert.ok(has(Hh.src), `no ${Hh.src}`);
  assert.deepEqual(pngSize(Hh.src), [2 * Hh.cols * A.w, A.kinds.length * A.h]);
  for (const k of A.kinds) {
    const r = Hh.ref[k];
    assert.ok(r && r.frames >= 2 && r.frames <= Hh.cols, `${k}: frames within the sheet's columns`);
    for (const z of ['body', 'second']) assert.ok(r[z], `${k} hatch strip has no ${z} colour`);
  }
});

// plan 32: the delivered art wired in (story, workshops, lessons, routines, songbook, thank-yous, printables, cook mode)
test('every picture wired by plan 32 has its file', async () => {
  const { ROUTINES, ROUTINE_ITEMS, routinePic } = await import('../routines-rules.js');
  const { SUBJECTS } = await import('../lessons-rules.js');
  for (const [id] of ROUTINE_ITEMS) assert.ok(has(routinePic(id)), `no ${routinePic(id)}`);
  for (const r of ROUTINES) assert.ok(has(routinePic(r.id)), `no ${routinePic(r.id)}`);
  for (const k in SUBJECTS) assert.ok(has(`art/kid/${SUBJECTS[k].pic}.png`), `no lesson picture ${k}`);
  for (const n of ['lesson-pass', 'lesson-retry', 'timer', 'readaloud', 'basket', 'thank', 'thank-given'])
    assert.ok(has(`art/kid/${n}.png`), n);
  for (const n of ['song-book', 'song-learn', 'song-can', 'song-perf', 'song-practise'])
    assert.ok(has(`art/kid/${n}.png`), n);
  const why = read('thanks-rules.js').match(/THANK_WHY = \{([^}]+)\}/)[1];
  for (const m of why.matchAll(/^\s+([a-z]+):/gm)) assert.ok(has(`art/kid/thank-${m[1]}.png`), `no thank-${m[1]}`);
  for (const n of ['cert-corner', 'cert-seal', 'cert-banner', 'coupon-star', 'quest-scroll', 'chart-sun-moon'])
    assert.ok(has(`art/print/${n}.png`), n);
  for (const n of list('story.js', 'STORY_PICS')) assert.ok(has(`art/story/${n}.png`), `no story picture ${n}`);
  const ws = read('shop.js').match(/const WORKSHOP_SCENE = \{([^}]+)\}/)[1];
  const scenes = [...ws.matchAll(/'([a-z_]+)'/g)].map(m => m[1]);
  assert.equal(scenes.length, 7);
  for (const n of [...scenes, 'ws_market']) assert.ok(has(`art/town/${n}.png`), `no scene ${n}`);
});

test('every class battle picture has its file', async () => {
  const { ELEMENTS, CLASSES } = await import('../class-rules.js');
  for (const k of [...Object.keys(ELEMENTS), 'mend']) assert.ok(has(`art/icons/el_${k}.png`), `no el_${k}`);
  for (const k of Object.keys(ELEMENTS)) assert.ok(has(`art/battle/fx_${k}.png`), `no fx_${k}`);
  for (const k of Object.keys(CLASSES)) assert.ok(has(`art/icons/class_${k}.png`), `no class_${k}`);
  const move = read('combat.js').match(/const MOVE = \{([^}]+)\}/)[1];
  for (const m of move.matchAll(/'([a-z]+)'/g)) assert.ok(has(`art/battle/mv_${m[1]}.png`), `no mv_${m[1]}`);
  for (const n of ['focus_on', 'focus_off', 'windup', 'hunt', 'bounty']) assert.ok(has(`art/icons/${n}.png`), n);
  assert.ok(has('art/battle/fx_block.png'));
});

test('the pet trick sheet matches pets.json and the tricks the game knows', async () => {
  const meta = JSON.parse(read('art/pets.json'));
  const { TRICKS } = await import('../pets-rules.js');
  const T = meta.tricks;
  assert.ok(T, 'pets.json has no tricks');
  assert.deepEqual(
    T.ids,
    TRICKS.map(t => t.id),
  );
  assert.deepEqual(pngSize(T.src), [2 * T.frames * meta.w, meta.kinds.length * T.ids.length * meta.h]);
  for (const k of meta.kinds) for (const t of T.ids) assert.ok(T.ref[k][t].body, `${k} ${t} has no body colour`);
});

// storybook (plan B1): every epithet has its vignette, and the book's own pictures are on disk
test('every storybook epithet has a vignette', async () => {
  const { EPITHETS } = await import('../book-rules.js');
  for (const id of Object.keys(EPITHETS)) assert.ok(has(`art/book/${id}.png`), `no art/book/${id}.png`);
  for (const f of ['art/kid/storybook.png', 'art/kid/newchapter.png', 'art/print/book-frame.png']) assert.ok(has(f), f);
});
