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

// plan 9: pictures the code names through a list, not as a written-out path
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
