// Plan 74: one menu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { MORE, ROWS, linkCount, mePanes, meTabOf, moreGroups, rowOf, tabOf } from '../menu-rules.js';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const entries = [...Object.values(ROWS).flat(), ...MORE.flatMap(g => g[1])];
const ids = entries.map(e => e[0]);

test('every screen in the menu has exactly one home', () => {
  assert.equal(new Set(ids).size, ids.length);
  const links = [...read('index.html').matchAll(/<div class="wrap" id="nav">([\s\S]*?)<\/div>/g)][0][1];
  const all = [...links.matchAll(/href="#(\w+)"/g)].map(m => m[1]);
  for (const f of readdirSync(root).filter(f => f.endsWith('.js')))
    for (const m of read(f).matchAll(/^(?!\/\/).*\baddView\('(\w+)'/gm)) all.push(m[1]);
  assert.ok(all.length > 15);
  assert.deepEqual(
    all.filter(id => id !== 'board' && !ids.includes(id)),
    [],
  );
});
test('its pictures are in the repo', () => {
  for (const [id, , pic] of entries) assert.ok(existsSync(new URL('art/' + pic, root)), id);
});
test('a screen lights up its main tab', () => {
  assert.equal(tabOf('tower'), 'map');
  assert.equal(tabOf('log'), 'character');
  assert.equal(tabOf('home'), 'pets');
  assert.equal(tabOf('home', false), 'character');
  assert.equal(tabOf('admin'), 'admin');
});
test('a row shows what is open to the hero, and one screen is no row', () => {
  const row = (tab, o) => rowOf(tab, o).map(x => x[0]);
  assert.deepEqual(row('map', { can: id => id !== 'tower' }), ['map', 'battlehub']);
  assert.deepEqual(row('pets', { can: id => id === 'pets' }), []);
  assert.deepEqual(row('character', { pets: false, can: id => id !== 'plants' }), [
    'character',
    'professions',
    'log',
    'book',
    'home',
  ]);
  assert.deepEqual(row('admin'), []);
});
test('More leaves out the tabs and their rows, and keeps a screen nobody sorted', () => {
  const links = ['board', 'family', 'log', 'battlehub', 'treasure', 'admin', 'newthing'].map(id => ({ id, label: id }));
  const g = moreGroups(links, ['board', 'map', 'pets', 'character']);
  assert.deepEqual(
    g.map(([n, l]) => [n, l.map(x => x.id)]),
    [
      ['Family', ['family', 'treasure']],
      ['Grown-up tools', ['admin', 'newthing']],
    ],
  );
  // without pets, Family is in the bar
  assert.deepEqual(
    moreGroups(links, ['board', 'map', 'family', 'character'])[0][1].map(x => x.id),
    ['treasure'],
  );
});
test('the number waiting comes off the link', () => {
  assert.deepEqual(linkCount('Treasure (2)'), { label: 'Treasure', n: 2 });
  assert.deepEqual(linkCount('Admin'), { label: 'Admin', n: 0 });
});
test('Me: every card is on a tab, with the switch on and off', () => {
  const cards = ['bars', 'radar', 'look', 'gear', 'titles', 'profile', 'levels', 'life', 'rewards'];
  const tabs = {
    on: ['bars', 'look', 'gear', 'record', 'titles', 'profile'],
    off: ['bars', 'radar', 'look', 'gear', 'titles', 'life', 'rewards', 'profile'],
  };
  for (const k of ['on', 'off'])
    assert.deepEqual(tabs[k].flatMap(t => mePanes(t, k === 'on')).sort(), [...cards].sort(), k);
  assert.equal(meTabOf('radar', true), 'bars');
  assert.equal(meTabOf('rewards', true), 'record');
  assert.equal(meTabOf('record', false), 'bars');
  assert.equal(meTabOf('rewards', false), 'rewards');
});
