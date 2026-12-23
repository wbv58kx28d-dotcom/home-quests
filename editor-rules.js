// Map editor rules with no page in them, so they can be tested: the world.js text that Publish sends,
// and the reader for a pasted list of places and trails.
import { MAT_TIER, SPOTS } from './gather-rules.js';
import { STAT_N, withStat } from './req-rules.js';

// the sprite a new place starts with, by kind
export const DEF_ART = { town: 'hamlet_11', mark: 'tower_11', camp: 'bramble_2' };
// A pasted place that has a sprite of its own gets it by name (docs/MAP-PLACES.md), so nobody has to pick it
// by hand afterwards. Keys are names as norm() reads them: lower case, no leading "the", letters and digits only.
export const NAME_ART = {
  gearlockpass: 'gearlock_1',
  giantsstair: 'stair_1',
  cinderford: 'cinderford_1',
  glasswalk: 'glasswalk_1',
  ashfallcamp: 'ashfall_1',
  frostgate: 'frostgate_1',
  stargazersrest: 'stargazer_1',
  gullwingsands: 'gullwing_1',
  smugglerscove: 'cove_1',
  wayfarersrest: 'wayfarer_1',
  deepveinmine: 'mine_11',
  stormwatchtower: 'tower_11',
  windmillrow: 'windmill_11',
  sleepingcaldera: 'volcano_1',
  // stand-ins until their own pictures land (docs/ART-REQUESTS.md)
  timberhollow: 'hamlet_11',
  glimmercove: 'bramble_2',
  rustrockquarry: 'mine_12',
};

// world.js as the game and art-src/build.py read it: one line per thing, then the painted terrain if there is any
export function worldText(w) {
  const line = o => JSON.stringify(o);
  const parts = ['places', 'roads', 'props', 'spots', 'marks'].map(k => {
    const a = w[k] || [];
    return ` "${k}":[${a.length ? '\n  ' + a.map(line).join(',\n  ') + '\n ' : ''}]`;
  });
  if (w.paint && (w.paint.ter || w.paint.hi)) parts.push(` "paint":${line(w.paint)}`);
  return (
    '// The world map content: places, trails, props, monster spots and quest markers (map units, 1000 x 640).\n// Written by the Map editor (owner tab) and read by the game and art-src/build.py. The object is plain JSON.\nconst WORLD={"v":1,\n' +
    parts.join(',\n') +
    '\n};\n'
  );
}

// put a requirement on a place, a gathering spot or a monster spot, or take it off (null)
export function setReq(o, req, inPlace = false) {
  const x = inPlace ? o : { ...o };
  if (req) x.req = req;
  else delete x.req;
  return x;
}

const KIND_WORDS = { town: 'town', settlement: 'town', mark: 'mark', landmark: 'mark', camp: 'camp' };
const norm = s =>
  String(s || '')
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, '');

// A pasted list, one thing per line:
//   Name, kind, region, level, x, y | description      a place (level, x and y, and the description are optional)
//   Name > Other name, 12                              a trail and its cost in Action Points (cost optional)
// Lines starting with # are notes. Returns what to add and what could not be read; nothing here changes the world.
export function parseImport(text, world, regions) {
  const places = [],
    roads = [],
    errors = [];
  const all = () => world.places.concat(places);
  const find = name => {
    const k = norm(name);
    return all().find(p => p.id === String(name).trim() || norm(p.n) === k);
  };
  const newId = name => {
    const b = norm(name).slice(0, 10) || 'place';
    let id = b,
      k = 2;
    while (all().some(p => p.id === id)) id = b + k++;
    return id;
  };
  const region = word => {
    const k = norm(word);
    return k && regions.find(r => r.id === k || norm(r.n) === k || norm(r.n).startsWith(k));
  };
  const lines = String(text || '').split(/\r?\n/);
  const trails = [];
  lines.forEach((raw, i) => {
    const ln = raw.trim(),
      at = `Line ${i + 1}`;
    if (!ln || ln.startsWith('#')) return;
    if (ln.includes('>')) return trails.push([ln, at]);
    const [head, ...desc] = ln.split('|');
    const f = head.split(',').map(s => s.trim());
    const [name, kindW, regW, ...rest] = f;
    const k = KIND_WORDS[norm(kindW)],
      r = region(regW),
      nums = rest.filter(s => s !== '').map(Number);
    if (!name) return errors.push(`${at}: no name.`);
    if (!k) return errors.push(`${at}: “${kindW || ''}” is not a kind. Use town, landmark or camp.`);
    if (!r) return errors.push(`${at}: “${regW || ''}” is not a region.`);
    if (nums.some(n => !Number.isFinite(n)) || nums.length > 3)
      return errors.push(`${at}: after the region come up to three numbers: level, x, y.`);
    if (find(name)) return errors.push(`${at}: there is already a place called ${name}.`);
    const lv = nums.length === 1 || nums.length === 3 ? Math.round(nums[0]) : 0;
    let [x, y] = nums.length >= 2 ? nums.slice(-2) : [null, null];
    if (x === null) {
      // no spot given: near the middle of the region's places, stepped so a batch doesn't pile up
      const mine = all().filter(p => p.r === r.id),
        n = places.filter(p => p.auto).length;
      x = (mine.length ? mine.reduce((s, p) => s + p.x, 0) / mine.length : 500) + ((n % 4) - 1.5) * 34;
      y = (mine.length ? mine.reduce((s, p) => s + p.y, 0) / mine.length : 320) + 40 + Math.floor(n / 4) * 34;
    }
    const p = {
      id: newId(name),
      n: name.slice(0, 60),
      r: r.id,
      k,
      x: Math.max(10, Math.min(990, Math.round(x))),
      y: Math.max(10, Math.min(630, Math.round(y))),
      d: desc.join('|').trim(),
      art: NAME_ART[norm(name)] || DEF_ART[k],
    };
    if (lv >= 1) p.lv = Math.min(99, lv);
    if (nums.length < 2) p.auto = true;
    places.push(p);
  });
  trails.forEach(([ln, at]) => {
    const m = ln.match(/^(.*?)>(.*?)(?:,\s*(\d+(?:\.\d+)?))?\s*$/);
    const a = m && find(m[1].trim()),
      b = m && find(m[2].trim());
    if (!m || !a || !b)
      return errors.push(`${at}: can’t find ${!m ? 'a trail here' : !a ? m[1].trim() : m[2].trim()}.`);
    if (a === b) return errors.push(`${at}: a trail needs two different places.`);
    const has = r => (r[0] === a.id && r[1] === b.id) || (r[0] === b.id && r[1] === a.id);
    if (world.roads.some(has) || roads.some(has)) return errors.push(`${at}: ${a.n} and ${b.n} already have a trail.`);
    roads.push([a.id, b.id, m[3] ? Math.max(1, Math.min(60, Math.round(+m[3]))) : 0]);
  });
  const auto = places.filter(p => p.auto).map(p => p.n);
  places.forEach(p => delete p.auto);
  return { places, roads, errors, auto };
}

// The place list in docs/MAP-PLACES.md, applied without the editor (the "Build map" Run button, art-src/apply-list.mjs).
// The first code block is the list as pasted into the editor; a block fenced ```after holds the by-hand steps:
//   remove Name > Other name     takes a trail away (both ways)
//   level Name, 29               sets a place's "Level needed"
//   needs Name, Endurance 25     what a place asks for before a first visit (economy G4); "All 60" is every stat,
//                                "none" takes it away
//   gather Name, Endurance 20    the same for its gathering spot
//   spot Name, wood              what is gathered there; "none" for nothing
//   town Name                    turns a camp or landmark into a town (it keeps its picture)
// Safe to run twice: places and trails already on the map are skipped, and a trail already gone stays gone.
// Returns the new world, what changed, and what could not be read (nothing should be published if there is any).
export function applyList(md, world, regions) {
  const blocks = [...String(md || '').matchAll(/^```(\w*)\n([\s\S]*?)^```/gm)];
  const list = blocks.find(b => !b[1]),
    after = blocks.find(b => b[1] === 'after');
  const w = { ...world, places: world.places.map(p => ({ ...p })), roads: world.roads.map(r => [...r]) };
  const out = { world: w, changes: [], skipped: [], errors: [] };
  if (!list) {
    out.errors.push('No place list found (a code block with no language).');
    return out;
  }
  const got = parseImport(list[2], w, regions);
  got.errors.forEach(e => (/already/.test(e) ? out.skipped : out.errors).push(e));
  if (got.auto.length) out.errors.push(`No spot given for ${got.auto.join(', ')}: give x and y in the list.`);
  w.places.push(...got.places);
  w.roads.push(...got.roads);
  got.places.forEach(p => out.changes.push(`added ${p.n}`));
  got.roads.forEach(r => out.changes.push(`added trail ${r[0]} > ${r[1]}`));
  const find = name => {
    const k = norm(name);
    return w.places.find(p => norm(p.n) === k || p.id === name.trim());
  };
  (after ? after[2] : '').split(/\r?\n/).forEach((raw, i) => {
    const ln = raw.trim(),
      at = `After line ${i + 1}`;
    if (!ln || ln.startsWith('#')) return;
    let m = ln.match(/^remove\s+(.*?)\s*>\s*(.*?)\s*$/i);
    if (m) {
      const a = find(m[1]),
        b = find(m[2]);
      if (!a || !b) return out.errors.push(`${at}: can’t find ${!a ? m[1] : m[2]}.`);
      const n = w.roads.length;
      w.roads = w.roads.filter(r => !((r[0] === a.id && r[1] === b.id) || (r[0] === b.id && r[1] === a.id)));
      return n === w.roads.length
        ? out.skipped.push(`${at}: no trail ${a.n} > ${b.n} to remove.`)
        : out.changes.push(`removed trail ${a.n} > ${b.n}`);
    }
    m = ln.match(/^level\s+(.*?),\s*(\d+)\s*$/i);
    if (m) {
      const p = find(m[1]),
        lv = Math.max(1, Math.min(99, +m[2]));
      if (!p) return out.errors.push(`${at}: can’t find ${m[1]}.`);
      if (p.lv === lv) return out.skipped.push(`${at}: ${p.n} is already level ${lv}.`);
      p.lv = lv;
      return out.changes.push(`${p.n} level ${lv}`);
    }
    m = ln.match(/^(needs|gather)\s+(.*?),\s*(?:(none)|([a-z]+)\s+(\d+))\s*$/i);
    if (m) {
      const p = find(m[2]),
        gather = m[1].toLowerCase() === 'gather',
        word = (m[4] || '').toLowerCase();
      const key = word === 'all' ? 'all' : Object.keys(STAT_N).find(k => STAT_N[k].toLowerCase() === word);
      if (!p) return out.errors.push(`${at}: can’t find ${m[2]}.`);
      if (!m[3] && !key) return out.errors.push(`${at}: “${m[4]}” is not a stat.`);
      const spot = p.gather && typeof p.gather === 'object' ? p.gather : SPOTS[p.id];
      if (gather && !spot?.mat) return out.errors.push(`${at}: ${p.n} has no gathering spot.`);
      const old = gather ? spot.req : p.req,
        req = withStat(old, key, m[3] ? 0 : +m[5]);
      if (JSON.stringify(req || null) === JSON.stringify(old || null))
        return out.skipped.push(`${at}: ${p.n} already asks for that.`);
      if (gather) p.gather = setReq(spot, req);
      else setReq(p, req, true);
      return out.changes.push(`${p.n}${gather ? ' (gathering)' : ''} asks for ${m[3] ? 'nothing' : `${m[4]} ${m[5]}`}`);
    }
    m = ln.match(/^spot\s+(.*?),\s*([a-z]+)\s*$/i);
    if (m) {
      const p = find(m[1]),
        mat = m[2].toLowerCase() === 'none' ? '' : m[2].toLowerCase();
      if (!p) return out.errors.push(`${at}: can’t find ${m[1]}.`);
      if (mat && !MAT_TIER[mat]) return out.errors.push(`${at}: “${m[2]}” is not a material.`);
      const own = p.gather && typeof p.gather === 'object' ? p.gather : null;
      if ((own || SPOTS[p.id] || { mat: '' }).mat === mat)
        return out.skipped.push(`${at}: ${p.n} already has ${mat || 'nothing'} to gather.`);
      p.gather = { mat };
      return out.changes.push(`${p.n} has ${mat || 'nothing'} to gather`);
    }
    m = ln.match(/^town\s+(.*?)\s*$/i);
    if (m) {
      const p = find(m[1]);
      if (!p) return out.errors.push(`${at}: can’t find ${m[1]}.`);
      if (p.k === 'town') return out.skipped.push(`${at}: ${p.n} is already a town.`);
      p.k = 'town';
      return out.changes.push(`${p.n} is a town`);
    }
    out.errors.push(`${at}: “${ln}” is not a remove, level, needs, gather, spot or town line.`);
  });
  return out;
}
