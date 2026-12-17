// Home Quests service worker (platform 2.11, docs/plans/20-installable-app.md). Self-contained: no imports.
// The deploy writes the commit into V, so every deploy installs a new worker with its own script cache.
const V = 'dev';
// The deploy also writes the lists of what the page loads: our scripts and stylesheets, each with its ?v=, and
// the Firebase SDK files. A new worker fetches them as it installs, so the game opens with no signal straight
// after a first visit or a deploy (without this, the scripts of a new deploy were kept by the old worker's
// cache, which the new worker then threw away). Empty in local work.
const FILES = [];
const LIBS = [];
const SHELL = 'hq-shell-' + V, // the page, our scripts and stylesheets (each URL is stamped ?v=<commit>)
  ART = 'hq-art', // art/ and fonts/: kept across deploys, refreshed in the background
  LIB = 'hq-lib'; // the Firebase SDK files; the version is in the URL

// What a request is: 'page', 'shell', 'art', 'lib', or '' (left to the network, untouched).
function route(url, origin, mode) {
  const u = new URL(url);
  if (u.origin === origin) {
    if (mode === 'navigate') return 'page';
    // art/, fonts/ and the map sprites the deploy publishes from art-src/sprites/
    if (/\/(?:art|fonts|art-src\/sprites)\//.test(u.pathname)) return 'art';
    if (/\.(?:js|css)$/.test(u.pathname) && u.searchParams.has('v')) return 'shell';
    return '';
  }
  if (u.hostname === 'www.gstatic.com' && /^\/firebasejs\/\d[\d.]*\//.test(u.pathname)) return 'lib';
  return '';
}

async function cacheFirst(name, req) {
  const c = await caches.open(name),
    hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}
async function networkFirst(name, req) {
  const c = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res.ok) c.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = (await c.match(req, { ignoreSearch: true })) || (await c.match('./'));
    if (hit) return hit;
    throw e;
  }
}
async function staleWhileRevalidate(name, req, wait) {
  const c = await caches.open(name),
    hit = await c.match(req);
  const fresh = fetch(req)
    .then(res => {
      if (res.ok) c.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  if (hit) {
    wait(fresh);
    return hit;
  }
  return fresh;
}

// Fetch what a cache doesn't hold yet, a few at a time. One that fails is left for the next visit (cacheFirst
// fetches it then), so a flaky connection never stops the worker from installing.
async function precache(name, urls, cacheStore, fetchFn) {
  const c = await cacheStore.open(name);
  const todo = [...urls];
  const work = async () => {
    for (let u = todo.shift(); u; u = todo.shift()) {
      try {
        if (await c.match(u)) continue;
        const res = await fetchFn(u);
        if (res.ok) await c.put(u, res);
      } catch (e) {}
    }
  };
  await Promise.all([work(), work(), work(), work()]);
}

if (typeof self !== 'undefined' && self.addEventListener) {
  self.addEventListener('install', e => {
    e.waitUntil(
      Promise.all([
        caches.open(SHELL).then(c => c.addAll(['./'])),
        precache(SHELL, FILES, self.caches, self.fetch.bind(self)),
        precache(LIB, LIBS, self.caches, self.fetch.bind(self)),
      ])
        .catch(() => {})
        .then(() => self.skipWaiting()),
    );
  });
  self.addEventListener('activate', e => {
    // the old deploys' script caches go; art and the SDK stay
    e.waitUntil(
      caches
        .keys()
        .then(keys =>
          Promise.all(keys.filter(k => k.startsWith('hq-shell-') && k !== SHELL).map(k => caches.delete(k))),
        )
        .then(() => self.clients.claim()),
    );
  });
  self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const kind = route(req.url, self.location.origin, req.mode);
    if (kind === 'page') e.respondWith(networkFirst(SHELL, req));
    else if (kind === 'shell') e.respondWith(cacheFirst(SHELL, req));
    else if (kind === 'lib') e.respondWith(cacheFirst(LIB, req));
    else if (kind === 'art') e.respondWith(staleWhileRevalidate(ART, req, p => e.waitUntil(p)));
  });
}
