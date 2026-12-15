// Loads the site's classic scripts into a jsdom window, in index.html's order, so tests can read
// their globals (WORLD, PLACES, ROADS, MONSTERS, ITEMS, MINIGAMES...) without a browser.
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SCRIPTS = [
  ...readFileSync(join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g),
].map(m => m[1]);

export function loadSite() {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on('jsdomError', e => {
    if (!/Not implemented/.test(e.message)) errors.push(e.message);
  });
  const dom = new JSDOM('<!doctype html><body></body>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    virtualConsole: vc,
  });
  const w = dom.window;
  // run each file as a real script (not eval) so top-level const/let are shared between files, as in a browser
  const ctx = dom.getInternalVMContext();
  for (const f of SCRIPTS) new vm.Script(readFileSync(join(ROOT, f), 'utf8'), { filename: f }).runInContext(ctx);
  // read a global, including a top-level const: g('PLACES')
  const g = expr => new vm.Script(expr).runInContext(ctx);
  return { window: w, g, errors };
}
