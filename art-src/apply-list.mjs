// Applies the place list in docs/MAP-PLACES.md to world.js, as the Map editor's "Add a list" plus the by-hand
// steps would. Run by the "Build map" workflow when its "Add the place list" box is ticked; build.py paints after.
//   node art-src/apply-list.mjs [world.js] [docs/MAP-PLACES.md]
// Exits 1 (changing nothing) if any line can't be read.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { applyList, worldText } from '../editor-rules.js';

const [wf = 'world.js', mf = 'docs/MAP-PLACES.md'] = process.argv.slice(2);
const t = readFileSync(wf, 'utf8');
const world = JSON.parse(
  t
    .slice(t.indexOf('\nconst WORLD=') + 13)
    .trim()
    .replace(/;$/, ''),
);
// the regions come from map.js, a classic script that needs the whole page: read just its REGIONS array
const mapJs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
const regTxt = mapJs.slice(mapJs.indexOf('const REGIONS=[') + 14, mapJs.indexOf('\n];', mapJs.indexOf('const REGIONS=[')) + 2);
const regions = vm.runInNewContext('(' + regTxt + ')');
const r = applyList(readFileSync(mf, 'utf8'), world, regions);
r.skipped.forEach(s => console.log('skipped:', s));
r.changes.forEach(s => console.log('changed:', s));
if (r.errors.length) {
  r.errors.forEach(e => console.error('error:', e));
  process.exit(1);
}
if (!r.changes.length) console.log('Nothing new in the list: the map already has it all.');
else writeFileSync(wf, worldText(r.world));
