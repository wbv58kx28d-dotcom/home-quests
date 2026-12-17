// Plan 20: the service worker's routing and cache names, and the deploy stamping its version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const load = (code = src) => {
  const ctx = { URL };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;this.out = { route, V, SHELL, ART, LIB };', ctx);
  return ctx.out;
};
const O = 'https://example.github.io';

test('the worker sorts requests into page, shell, art, lib and the rest', () => {
  const { route } = load();
  assert.equal(route(O + '/home-quests/#board', O, 'navigate'), 'page');
  assert.equal(route(O + '/home-quests/core.js?v=abc123', O, 'cors'), 'shell');
  assert.equal(route(O + '/home-quests/style.css?v=abc123', O, 'no-cors'), 'shell');
  assert.equal(route(O + '/home-quests/core.js', O, 'cors'), ''); // unstamped (local work): never cached
  assert.equal(route(O + '/home-quests/art/mon/wolf.png', O, 'no-cors'), 'art');
  assert.equal(route(O + '/home-quests/fonts/press.woff2', O, 'cors'), 'art');
  assert.equal(route(O + '/home-quests/art-src/sprites/x.png', O, 'no-cors'), 'art');
  assert.equal(route(O + '/home-quests/art-src/build.py', O, 'cors'), '');
  assert.equal(route(O + '/home-quests/manifest.json', O, 'cors'), '');
  assert.equal(route('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js', O, 'cors'), 'lib');
  assert.equal(route('https://firestore.googleapis.com/v1/projects/x', O, 'cors'), '');
  assert.equal(route('https://api.github.com/repos/a/b', O, 'cors'), '');
});

test('cache names follow the deploy version, and the deploy stamps it', () => {
  const dev = load();
  assert.equal(dev.V, 'dev');
  assert.equal(dev.SHELL, 'hq-shell-dev');
  assert.equal(dev.ART, 'hq-art');
  const stamped = load(src.replace(/^const V = 'dev';/m, "const V = 'abc123';"));
  assert.equal(stamped.SHELL, 'hq-shell-abc123');
  const deploy = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  assert.match(deploy, /const V = 'dev';\/const V = '\$v';/);
  assert.match(deploy, /cp index\.html manifest\.json \*\.js/); // sw.js goes out with the other scripts
});
