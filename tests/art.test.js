// Every picture the code names has a file in art/, so a renamed or missing image fails here and not in the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { RARITY } from '../gear-rules.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const has = f => existsSync(join(ROOT, f));

test('every art path written out in the code exists', () => {
  const files = readdirSync(ROOT).filter(f => /\.(js|css|html)$/.test(f) && f !== 'eslint.config.js');
  for (const f of files)
    for (const m of read(f).matchAll(/art\/[a-z]+\/[a-z0-9_]+\.png/g)) assert.ok(has(m[0]), `${f} names ${m[0]}`);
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
