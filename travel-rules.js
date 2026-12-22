// Travel maths (stream D). Pure: no DOM, no Firebase, no globals.
import { meets } from './req-rules.js';
import { chainDone, r1 } from './rules.js';

// `n` more AP into a pool of `have` that holds `cap`: in full up to the cap, then at `over` percent, like walking
// overburdened. The pool may go past its cap, so nothing earned is ever lost. Returns {ap: the pool after, got, half}.
export function poolAdd(have, n, cap, over = 50) {
  const h = Math.max(0, +have || 0),
    v = Math.max(0, +n || 0),
    full = Math.min(v, Math.max(0, (+cap || 0) - h)),
    ap = r1(h + full + ((v - full) * Math.max(0, Math.min(100, +over || 0))) / 100);
  return { ap, got: r1(ap - h), half: v - full > 0.049 };
}
// AP the pool holds before new AP slow down: 20, plus `per` for each Strength point above 1, plus what pets and gear add
export const poolCap = (str, per = 1, extra = 0) =>
  20 + Math.max(0, +per || 0) * Math.max(0, (+str || 1) - 1) + Math.max(0, +extra || 0);

// The level a place needs: its own (map review M1, set in the Map editor) or its region's, whichever is higher.
export const placeLv = (place, regionLv) => Math.max(+regionLv || 1, +(place && place.lv) || 0);

// Is this hero's level high enough? What the place itself asks for (`req`, economy G4) is checked in travel.js.
export const enterCheck = (hero, place, regionLv) => meets(hero, { lv: placeLv(place, regionLv) });

// The place that shuts the way: the first one on the cheapest route by level alone that she may not enter yet, or
// '' when there is no such route or nothing on it is shut.
export function wayBlock(from, to, roads, levelOk, canEnter) {
  const r = planRoute(from, to, roads, levelOk);
  return (r && r.path.find(id => !canEnter(id))) || '';
}

// Route planning (2.8, docs/plans/04-route-planning.md): the cheapest way by AP from one place to another,
// through places this hero may enter. roads: [[a, b, ap], ...]. Returns {path, ap, legs} where path is the
// places after `from` in order and legs the AP of each, or null when there is no way. Ties go to the path
// with fewer stops, then to the order of the roads, so the answer never changes between draws.
export function planRoute(from, to, roads, canEnter = () => true) {
  if (!from || !to || from === to) return null;
  const adj = {};
  for (const [a, b, ap] of roads || []) {
    if (!(+ap > 0)) continue;
    (adj[a] = adj[a] || []).push([b, +ap]);
    (adj[b] = adj[b] || []).push([a, +ap]);
  }
  if (!adj[from] || !adj[to]) return null;
  const best = { [from]: { ap: 0, hops: 0, prev: null, leg: 0 } };
  const done = new Set();
  for (;;) {
    let cur = null;
    for (const k in best)
      if (
        !done.has(k) &&
        (!cur || best[k].ap < best[cur].ap || (best[k].ap === best[cur].ap && best[k].hops < best[cur].hops))
      )
        cur = k;
    if (!cur) return null;
    if (cur === to) break;
    done.add(cur);
    for (const [nx, ap] of adj[cur]) {
      if (done.has(nx) || !canEnter(nx)) continue;
      const cand = { ap: Math.round((best[cur].ap + ap) * 10) / 10, hops: best[cur].hops + 1, prev: cur, leg: ap };
      const old = best[nx];
      if (!old || cand.ap < old.ap || (cand.ap === old.ap && cand.hops < old.hops)) best[nx] = cand;
    }
  }
  const path = [],
    legs = [];
  for (let k = to; k !== from; k = best[k].prev) {
    path.unshift(k);
    legs.unshift(best[k].leg);
  }
  return { path, ap: best[to].ap, legs };
}
// What a route does on arriving at a stop: 'go' (start the next leg), 'pause' (a place she has just found: the
// route waits there) or 'drop' (the next leg has no road, or leads somewhere she may not enter).
export function routeNext(route, { first = false, roadTo = () => 0, canEnter = () => true } = {}) {
  if (!Array.isArray(route) || !route.length) return '';
  if (!roadTo(route[0]) || !canEnter(route[0])) return 'drop';
  return first ? 'pause' : 'go';
}

// Map quest markers (decided 2026-12-16): a marker pays a small arrival bonus at most, capped at about a
// discovery's worth (settings qmXp and qmGold), and may point at a real-life quest where the big reward is.
// Values set higher in the Map editor before the cap are clamped here, when they are read.
export const QM_CAP = { xp: 120, gold: 25 };
const clampN = (v, max) => Math.max(0, Math.min(Math.max(0, +max || 0), Math.round(+v || 0)));
export const qmReward = (mark, cap = QM_CAP) => ({
  xp: clampN(mark && mark.xp, cap.xp ?? QM_CAP.xp),
  gold: clampN(mark && mark.gold, cap.gold ?? QM_CAP.gold),
});

// Where a marker's linked real quest stands for this hero: '' (no link, or not one this hero can see),
// 'offer' (can be accepted), 'board' (on the hero's or the house board) or 'done' (a finished chain).
// lists: { mine, house, offers } arrays of quests; prog: state.prog; fin: state.fin.
export function qmLink(mark, lists, prog = {}, fin = []) {
  const id = mark && mark.q;
  if (!id) return { st: '', quest: null };
  const has = a => (a || []).find(q => q.id === id);
  const q = has(lists.mine) || has(lists.house);
  if (q) {
    const chain = q.type === 'chain' || q.type === 'once';
    const done = chain && chainDone(q, prog[q.id], fin);
    return { st: done ? 'done' : 'board', quest: q };
  }
  const o = has(lists.offers);
  return o ? { st: 'offer', quest: o } : { st: '', quest: null };
}

// M7, fog by place (switch `placefog`, docs/plans/33-map-spots-fog.md): in a region that is open, the map stays
// under a light mist until she has been there. The mist lifts in a soft circle around each place she has visited,
// along each trail between two visited places, and around where she stands. Returns circles [x, y, r] in map units.
// pts(a, b) gives a trail's points (roadPoints). Pure, so tests can check it.
export const FOG_R = { place: 80, road: 34, here: 60 };
export function fogHoles({ visited = [], roads = [], place = {}, here = null, pts = () => [] }) {
  const seen = new Set(visited.filter(id => place[id]));
  const out = [...seen].map(id => [place[id].x, place[id].y, FOG_R.place]);
  for (const [a, b] of roads) {
    if (!seen.has(a) || !seen.has(b)) continue;
    const p = pts(a, b);
    for (let i = 0; i < p.length; i += Math.max(1, Math.round(p.length / 12))) out.push([p[i][0], p[i][1], FOG_R.road]);
  }
  if (here && Number.isFinite(here[0]) && Number.isFinite(here[1])) out.push([here[0], here[1], FOG_R.here]);
  return out.map(([x, y, r]) => [Math.round(x), Math.round(y), r]);
}

const dayNum = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5;
const dayKey = n => new Date(n * 864e5).toISOString().slice(0, 10);
// Steps from the iPhone Shortcut (week form). Two shapes are read:
//  - dated pairs, "YYYY-MM-DD=total", in any order with any separators;
//  - plain daily counts as Health lists them grouped by day, oldest first, the last one being `today`
//    ("1170 count;2216 count;...;6539 count"). Days with no steps must be listed as 0 (Health's Fill Missing).
// Returns { day: total } with whole, non-negative totals; a day listed twice keeps its higher total.
export function parseStepWeek(txt, today) {
  txt = String(txt || '');
  const out = {};
  const keep = (d, n) => {
    n = Math.round(n);
    if (Number.isFinite(n) && n >= 0 && n <= 200000) out[d] = Math.max(out[d] || 0, n);
  };
  if (/\d{4}-\d{2}-\d{2}/.test(txt)) {
    const re = /(\d{4}-\d{2}-\d{2})\D*?(\d{1,3}(?:,\d{3}(?![\d-]))+(?:\.\d+)?|\d+(?:\.\d+)?)/g;
    let m;
    while ((m = re.exec(txt))) keep(m[1], +m[2].replace(/,/g, ''));
    return out;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return out;
  let parts = txt.split(/[;\n|]/);
  if (parts.length < 2) parts = txt.split(/,\s*(?!\d{3}(?!\d))/);
  const nums = parts
    .map(p => p.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+(?:\.\d+)?/))
    .filter(Boolean)
    .map(m => +m[0]);
  const t = dayNum(today);
  nums.forEach((n, i) => keep(dayKey(t - (nums.length - 1 - i)), n));
  return out;
}

// Which days of a step report bring new steps. `stored` is { day: total already counted }, `today` the game day.
// Only days in the last `back` days count, never a day after today, and never a day before this hero first
// logged steps (so a new hero does not get last week's walking). Each day credits only what is above its stored
// total, so sending the same week again, or a growing total later the same day, never counts a step twice.
export function stepsToCredit(stored, report, today, back = 7) {
  stored = stored || {};
  const first = Object.keys(stored).sort()[0] || today,
    t = dayNum(today);
  return Object.keys(report)
    .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today && d >= first && t - dayNum(d) < back)
    .map(d => ({ day: d, prev: stored[d] || 0, total: report[d] }))
    .filter(x => x.total > x.prev)
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}

// XP from steps: 1 per 200 of a day's total, up to 100 a day; `prev` is what that day already gave XP for
export const stepXp = (prev, total) => Math.min(100, Math.floor(total / 200)) - Math.min(100, Math.floor(prev / 200));
