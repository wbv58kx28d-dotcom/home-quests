// The robots' world: the site served from this folder, a browser with Firebase replaced by firebase-stub.js, a clock
// that can jump ahead, and a new family (a grown-up, Robo Dad, and a kid, Mia) with every switch on.
import { chromium } from 'playwright';
import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)),
  MIME = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
  };
export const ROOT = join(HERE, '..', '..');
export const DAD = 'u1',
  MIA = 'k1';
// left off: a service worker would answer requests in place of the stand-ins; the 3D map needs a graphics chip
export const OFF = ['installable', 'map3d'];

function serve(root) {
  const srv = http.createServer((req, res) => {
    const u = normalize(decodeURIComponent(req.url.split('?')[0])),
      file = join(root, u === '/' ? 'index.html' : u);
    if (!existsSync(file) || !extname(file)) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise(ok => srv.listen(0, () => ok(srv)));
}

// root: the copy of the site to play (another one lets the robots play an older version); start: the first morning
export async function openFamily({ root = ROOT, start, seed = 1 }) {
  const srv = await serve(root),
    home = `http://localhost:${srv.address().port}/`,
    // CHROMIUM: a browser already on the machine, for a computer where Playwright's own isn't installed
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || undefined,
      args: ['--no-proxy-server'],
    }),
    ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, reducedMotion: 'reduce' }),
    problems = [];
  await ctx.route(
    u => u.origin !== new URL(home).origin,
    r =>
      r.request().url().startsWith('https://www.gstatic.com/firebasejs/')
        ? r.fulfill({
            contentType: 'text/javascript',
            headers: { 'access-control-allow-origin': '*' },
            // one file for all three, loaded once: the app and auth addresses pass on the firestore one's
            body: r.request().url().endsWith('/firebase-firestore.js')
              ? readFileSync(join(HERE, 'firebase-stub.js'))
              : "export * from './firebase-firestore.js';",
          })
        : r.abort(), // nothing else on the internet: the run must not depend on it
  );
  // the same dice on every run, so a failure can be run again
  await ctx.addInitScript(s => {
    const k = 'play-loads',
      n = (+localStorage.getItem(k) || 0) + 1;
    localStorage.setItem(k, n);
    let x = (s * 7919 + n * 104729) >>> 0;
    Math.random = () => {
      x = (x + 0x6d2b79f5) >>> 0;
      let t = Math.imul(x ^ (x >>> 15), 1 | x);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => problems.push(`error: ${e.message}`));
  page.on('console', m => {
    // the map editor asks GitHub for something the robots can't reach
    if (m.type() === 'error' && !/Failed to load resource: net::ERR_FAILED/.test(m.text()))
      problems.push(`console: ${m.text().slice(0, 300)}`);
  });
  page.on('response', r => r.status() === 404 && problems.push(`missing file: ${r.url().replace(home, '')}`));
  await page.clock.install({ time: start });
  const wait = ms => page.clock.fastForward(ms);
  const load = async () => {
    await page.goto(home);
    await wait(1500);
    await page.locator('#app:not([hidden])').waitFor({ state: 'attached' });
    await wait(800);
  };
  await load(); // the first visit makes the grown-up's hero, as it would for anyone
  const flags = await page.evaluate(
    async ([kid, dad, off]) => {
      const { FEATURES } = await import('./core.js'),
        { fresh } = await import('./rules.js'),
        s = window.__play.store(),
        flags = FEATURES.map(f => f.name).filter(n => !off.includes(n));
      s['meta/settings'] = { ...s['meta/settings'], flags: Object.fromEntries(flags.map(n => [n, true])) };
      s['chars/' + dad].name = 'Robo Dad';
      s['chars/' + kid] = {
        ...s['chars/' + dad],
        uid: '',
        email: '',
        name: 'Mia',
        kid: true,
        iron: false,
        state: fresh(),
      };
      localStorage.setItem('play-store', JSON.stringify(s));
      return flags;
    },
    [MIA, DAD, OFF],
  );
  await load();
  return {
    page,
    problems,
    flags,
    wait,
    load,
    store: () => page.evaluate(() => window.__play.store()),
    close: async () => {
      await browser.close();
      srv.close();
    },
  };
}
