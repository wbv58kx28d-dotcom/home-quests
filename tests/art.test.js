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
