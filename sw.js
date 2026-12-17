// Home Quests service worker (platform 2.11, docs/plans/20-installable-app.md). Self-contained: no imports.
// The deploy writes the commit into V, so every deploy installs a new worker with its own script cache.
const V = 'dev';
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

if (typeof self !== 'undefined' && self.addEventListener) {
  self.addEventListener('install', e => {
    e.waitUntil(
      caches
        .open(SHELL)
        .then(c => c.addAll(['./']))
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
