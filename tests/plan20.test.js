// Plan 20: the service worker's routing and cache names, and the deploy stamping its version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const load = (code = src) => {
  const ctx = { URL };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;this.out = { route, V, SHELL, ART, LIB, FILES, LIBS, precache };', ctx);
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

// A new deploy's scripts used to land in the old worker's cache, which the new worker then deleted: the game
// would not open offline until a second visit. The worker now fetches its own list as it installs.
test('the worker fetches what its cache is missing as it installs, and one failure does not stop it', async () => {
  const { precache, FILES, LIBS } = load();
  assert.deepEqual([...FILES], []); // empty until a deploy stamps them
  assert.deepEqual([...LIBS], []);
  const held = new Map([['./a.js?v=1', 'old']]);
  const store = {
    open: async () => ({ match: async u => held.get(u), put: async (u, r) => void held.set(u, r.body) }),
  };
  const asked = [];
  const fetchFn = async u => {
    asked.push(u);
    if (u === './bad.js?v=1') throw new Error('offline');
    return { ok: u !== './gone.js?v=1', body: 'new ' + u };
  };
  await precache(
    'hq-shell-1',
    ['./a.js?v=1', './b.js?v=1', './bad.js?v=1', './gone.js?v=1', './c.css?v=1'],
    store,
    fetchFn,
  );
  assert.equal(held.get('./a.js?v=1'), 'old', 'what is already held is not fetched again');
  assert.ok(!asked.includes('./a.js?v=1'));
  assert.equal(held.get('./b.js?v=1'), 'new ./b.js?v=1');
  assert.equal(held.get('./c.css?v=1'), 'new ./c.css?v=1');
  assert.ok(!held.has('./bad.js?v=1') && !held.has('./gone.js?v=1'));
});

test('the deploy stamps the lists of scripts, stylesheets and SDK files into the worker', () => {
  const deploy = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  assert.match(deploy, /const FILES = \[\$ENV\{FILES\}\];/);
  assert.match(deploy, /const LIBS = \[\$ENV\{LIBS\}\];/);
  assert.match(src, /^const FILES = \[\];$/m);
  assert.match(src, /^const LIBS = \[\];$/m);
});
