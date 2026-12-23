// Home Quests: World map, camera and travel.
import { r1, apAtLeast, lvlFrom, showLv, showLvTop, turnRefund as refundOf } from './rules.js';
import { $, dkey, esc } from './util.js';
import {
  poolCap,
  poolAdd,
  QM_CAP,
  fogHoles,
  parseStepWeek,
  placeLv,
  planRoute,
  qmLink,
  qmReward,
  routeNext,
  stepXp,
  stepsToCredit,
  wayBlock,
} from './travel-rules.js';
import { playCfg } from './playtime-rules.js';
import {
  active,
  award,
  chars,
  emit,
  feature,
  flag,
  fxSum,
  gameDay,
  now,
  headerChip,
  isKid,
  houseQuests,
  labAct,
  labCard,
  lab,
  loadChar,
  loaded,
  mapActors,
  myQuests,
  offers,
  onLoadChar,
  onReady,
  onRender,
  ownCid,
  profile,
  render,
  save,
  setHTML,
  settingDefaults,
  settings,
  state,
  toast,
  recapAP,
  toastTxt,
  withUndo,
  difEarn,
} from './core.js';
import { qRow } from './board.js';
import { setDraft } from './creator.js';
import { siteUrl } from './admin.js';
import { pendingSteps, setPendingSteps } from './nav.js';
import { ico, openTown, shopSign } from './town.js';
import { villageAt } from './villages.js';
import {
  eliteCard,
  eliteLine,
  eliteList,
  encHit,
  huntCard,
  monRows,
  openBattle,
  statPts,
  towerCard,
} from './combat.js';
import { battleBtn, hubOn } from './battlehub.js';
import { CLOSE_3D, can3, init as init3, show3, view3 } from './map3d-view.js';
import { gatherCard, keepEarn, spotLine, stopKeep } from './gather.js';
import { actLine, placeCard, restUsed, tripRest } from './places.js';
import { storyCard } from './story.js';
import { ferryCard, ferryLine, ferryWays } from './ferry.js';
import { needCheck, needHtml, needShort, needTxt } from './needs.js';

// ---------- world map & travel ----------
let selPlace = '',
  selQM = '';
// the hero's content level: what gates and scales the game (rules.js lvlFrom). Shown levels go through showLv().
const myLevel = () => lvlFrom(state.xp).c;
// the level a place needs: its own (Map editor) or its region's, whichever is higher (map review M1)
const lvOf = id => placeLv(PLACE[id], REGION[PLACE[id]?.r]?.lv);
const levelOk = id => myLevel() >= lvOf(id);
// what the place asks for besides its level (economy G4): nothing once she has been there, so no place she knows,
// and none she stands in, ever shuts behind her
const placeNeed = id => needCheck(state.map.visited.includes(id) ? null : PLACE[id]?.req);
const canEnter = id => levelOk(id) && placeNeed(id).ok;
const lockTxt = id => (levelOk(id) ? `${PLACE[id].n}: ${needTxt(placeNeed(id))}` : levelTxt(id));
const levelTxt = id =>
  lvOf(id) > (REGION[PLACE[id].r]?.lv || 1)
    ? `${PLACE[id].n} opens at level ${showLv(lvOf(id))}`
    : `${REGION[PLACE[id].r].n} opens at level ${showLv(lvOf(id))}`;
// Action Points (AP) pay for travel. Steps, quests, reading and the daily Road quest earn them.
// AP go straight down the road you're on; otherwise they wait in your pool (20 AP, +1 per STR point; Admin sets it).
const apf = n => r1(n).toLocaleString();
const AP = {
  pages: 10,
  boss: 3,
  steps: () => Math.max(100, +settings.apSteps || 1000),
  min: () => Math.max(1, +settings.apMin || 10),
  road: () => r1((+settings.roadAP || 5) + 0.1 * (statPts('END') - 1)),
  // fx 'apcap': more room in the pool (a pet's Long legs, a worn pack)
  cap: () => r1(poolCap(statPts('STR'), AP.str(), fxSum('apcap'))),
  str: () => Math.max(0, +(settings.apStr ?? 1) || 0),
  // AP earned while the pool is full still count at this percent
  over: () => Math.max(0, Math.min(100, +(settings.apOver ?? 50) || 0)),
  // put AP in the pool: {ap, got, half}
  add: n => {
    const p = poolAdd(state.map.ap, n, AP.cap(), AP.over());
    state.map.ap = p.ap;
    return p;
  },
  // what a quest's `n` AP would come to right now. On the road, or gathering, they never touch the pool
  worth: n => {
    const m = state.map;
    return m.to || (m.keep && m.keep === m.at) ? n : poolAdd(m.ap, n, AP.cap(), AP.over()).got;
  },
  today: () => {
    const m = state.map;
    if (!m.apd || m.apd.day !== gameDay()) m.apd = { day: gameDay() };
    return m.apd;
  },
};
const overTxt = () => (AP.over() === 50 ? 'half' : AP.over() + '%');
const AP_SRC = { steps: 'steps', quest: 'quests', road: 'the Road quest', lab: 'the Test lab' };
// join: add to the toast that's already showing (a quest's XP line)
function earnAP(n, src, join) {
  const m = state.map,
    d = AP.today();
  if (r1(n) <= 0) return '';
  const pct = fxSum('ap');
  if (pct && src !== 'lab') n *= 1 + pct / 100;
  n = r1(n);
  let t = `+${apf(n)} AP`,
    arrived = false,
    g;
  if (m.to) {
    m.prog = r1(m.prog + n);
    if (apAtLeast(m.prog, roadLen(m.at, m.to))) arrived = true;
    else t += ` · ${apf(roadLen(m.at, m.to) - m.prog)} AP to ${PLACE[m.to].n}`;
  } else if ((g = keepEarn(n)) !== null) t += g;
  else {
    const p = AP.add(n);
    n = p.got;
    t = `+${apf(n)} AP · ${apf(m.ap)} AP ready${p.half ? ` · pool full, so ${AP.over() ? 'new AP count ' + overTxt() : 'no more fits'}` : ''}`;
  }
  d[src] = r1((d[src] || 0) + n);
  recapAP(n, t, t.split(' · ').slice(1).join(' · '));
  toast(join && toastTxt ? toastTxt + ' · ' + t : t);
  if (arrived) arrive(true);
  else {
    save();
    render();
  }
  return t;
}
// ---------- routes (2.8, docs/plans/04-route-planning.md) ----------
// the places still ahead after the leg she's on; [] with the flag off
const routeLeft = () => (flag('routes') && Array.isArray(state.map.route) ? state.map.route : []);
// why there is no way to a place she may enter: the place on the way that is still shut to her
const wayTxt = id => {
  const b = wayBlock(state.map.at, id, ROADS, levelOk, canEnter);
  return b ? `The way goes through ${lockTxt(b)}` : 'There is no way there yet';
};
// the cheapest way from where she stands to a place, or null (no way, or routes are off)
const routeTo = id => (flag('routes') ? planRoute(state.map.at, id, ROADS, canEnter) : null);
// AP of the legs still ahead (after the current one), walking from `from`
function routeAP(from, route) {
  let t = 0,
    at = from;
  for (const id of route) {
    t += roadLen(at, id);
    at = id;
  }
  return r1(t);
}
const routeNames = ids => ids.map(id => esc(PLACE[id]?.n || '?')).join(', ');
// Set out along a route: the first leg now, the rest remembered
function setOutRoute(dest) {
  const m = state.map;
  if (m.to) return toast('Finish your current journey first');
  const r = routeTo(dest);
  if (!r) return toast(canEnter(dest) ? wayTxt(dest) : lockTxt(dest));
  m.route = r.path.slice(1);
  selPlace = '';
  setOut(r.path[0], 'start');
}
// After arriving with a route left: carry on, wait at a new place, or drop a route that no longer works
function routeOn(first) {
  const m = state.map;
  const what = routeNext(routeLeft(), { first, roadTo: id => roadLen(m.at, id), canEnter });
  if (!what) {
    if (m.route?.length && !flag('routes')) m.route = [];
    return;
  }
  if (what === 'drop') {
    m.route = [];
    toast(`${toastTxt ? toastTxt + ' · ' : ''}The way on is closed, so your route ends here`);
    save();
    render();
  } else if (what === 'go') setOut(m.route.shift(), 'join');
  // 'pause': the route waits here; the place card offers Continue
}
function routeContinue() {
  const m = state.map;
  if (m.to || !routeLeft().length) return;
  if (!roadLen(m.at, m.route[0]) || !canEnter(m.route[0])) {
    m.route = [];
    toast('The way on is closed, so your route ends here');
    save();
    return render();
  }
  setOut(m.route.shift(), 'start');
}
function routeStop() {
  state.map.route = [];
  toast(state.map.to ? `You'll stop at ${PLACE[state.map.to].n}` : 'Route cleared');
  save();
  render();
}
// the button that plans a route to a place with no direct road (town.js uses it too); '' when there's no way
const routeBtn = id => {
  const r = !state.map.to && id !== state.map.at ? routeTo(id) : null;
  return r && r.path.length > 1
    ? `<button class="big" data-setroute="${id}">Set out · ${apf(r.ap)} AP, ${r.path.length - 1} stop${r.path.length > 2 ? 's' : ''}</button>`
    : '';
};
function setOut(dest, onRoute) {
  const m = state.map;
  if (m.to) {
    toast('Finish your current journey first');
    return;
  }
  if (!onRoute) m.route = []; // a plain trip replaces any route that was waiting
  // 'join': a leg started by arriving on a route adds to the arrival toast that's showing
  const pre = onRoute === 'join' && toastTxt ? toastTxt + ' · ' : '';
  const len = roadLen(m.at, dest);
  if (!len) return;
  if (!canEnter(dest)) {
    toast(lockTxt(dest));
    return;
  }
  stopKeep(); // leaving a gathering spot: AP put toward the next unit go back to the pool first
  m.to = dest;
  // a head start on the road: fx 'trip:<region>' (into that region) and 'tripfirst' (the day's first trip) are AP
  // off, from a pet's Wingbeat, Pathfinder or Trailmate. A trip never costs less than 1 AP.
  const d = AP.today();
  const petOff = r1(
    Math.max(0, Math.min(len - 1, fxSum('trip:' + PLACE[dest].r) + (d.trips ? 0 : fxSum('tripfirst')))),
  );
  // rested at this camp today (2.6): AP off this one trip
  const rest = tripRest(m.at, len, petOff);
  if (rest) restUsed();
  const off = r1(petOff + rest);
  d.trips = (d.trips || 0) + 1;
  const use = r1(Math.min(m.ap, len - off));
  m.ap = r1(m.ap - use);
  m.prog = r1(use + off);
  m.off = off; // not refunded on turning back
  const aid = (petOff ? ` (your pet saved ${apf(petOff)} AP)` : '') + (rest ? ` (rested: ${apf(rest)} AP less)` : '');
  if (!pre || !apAtLeast(m.prog, len))
    toast(
      pre +
        (apAtLeast(m.prog, len)
          ? `You spend ${apf(use)} AP${aid}`
          : `${pre ? 'On to' : 'You set out for'} ${PLACE[dest].n}` +
            (use ? ` (${apf(use)} AP spent, ${apf(len - m.prog)} to go)` : ` (${apf(len - m.prog)} AP to go)`) +
            aid),
    );
  if (apAtLeast(m.prog, len)) arrive(true);
  else {
    save();
    render();
  }
}
// Turn back: return to where you set out; the AP spent on the road goes back to the pool, less 1
// fx 'turnfree': turning back refunds everything (a pet's Light step)
const turnRefund = () => {
  const spent = Math.max(0, state.map.prog - (+state.map.off || 0));
  return fxSum('turnfree') > 0 ? spent : refundOf(spent);
};
let turnArmed = false;
// what's left of a planned route, on the journey card (on the road) or the here card (waiting at a new place)
function routeLine() {
  const m = state.map,
    left = routeLeft();
  if (!left.length) return '';
  const ap = routeAP(m.to || m.at, left),
    end = esc(PLACE[left[left.length - 1]]?.n || '?');
  return m.to
    ? `<p class="sub routeline">Then: ${routeNames(left)} · ${apf(ap)} AP more.</p><button class="ghost" data-routestop style="margin-top:8px;margin-right:8px">Stop at ${esc(PLACE[m.to].n)}</button>`
    : `<p class="sub routeline">Your route goes on to ${end}${left.length > 1 ? ` by ${routeNames(left.slice(0, -1))}` : ''} · ${apf(ap)} AP.</p><div class="tripbtns"><button class="big" data-routego>Continue to ${end}</button><button class="qb ghost" data-routestop>Stop here</button></div>`;
}
const turnBtn = () =>
  `<button class="ghost" data-turnback style="margin-top:8px">${turnArmed ? `Tap again: back to ${esc(PLACE[state.map.at].n)}, +${apf(poolAdd(state.map.ap, turnRefund(), AP.cap(), AP.over()).got)} AP` : 'Turn back'}</button>`;
function turnBack() {
  const m = state.map;
  if (!m.to) return;
  if (!turnArmed) {
    turnArmed = true;
    renderMap();
    return;
  }
  turnArmed = false;
  const { got, half } = AP.add(turnRefund());
  const from = PLACE[m.to].n;
  m.to = '';
  m.prog = 0;
  m.off = 0;
  m.route = []; // turning back ends the route
  selPlace = '';
  toast(`You turned back from the road to ${from}. +${apf(got)} AP back${half ? ' (pool full)' : ''}`);
  save();
  render();
}
// Trips got cheaper while she was on the road: what she has already put in may be enough, so she arrives, and arrive()
// puts what's left over in the pool
function tripDue() {
  const m = state.map;
  if (loaded && m.to && apAtLeast(m.prog, roadLen(m.at, m.to))) arrive();
}
function arrive(join) {
  const m = state.map,
    len = roadLen(m.at, m.to),
    p = PLACE[m.to];
  const pre = join ? toastTxt : '';
  AP.add(m.prog - len);
  m.at = m.to;
  m.to = '';
  m.prog = 0;
  m.off = 0;
  selPlace = '';
  const first = !m.visited.includes(p.id);
  if (first) m.visited.push(p.id);
  const msg = award({
    xp: first ? DISCOVER_XP[p.k] : 15,
    prof: null,
    st: 'END',
    txt: `${first ? 'Discovered' : 'Arrived at'} ${p.n}`,
    nohit: true,
  });
  toast(`${pre ? pre + ' · ' : ''}${first ? 'Discovered' : 'Arrived at'} ${p.n}! ${msg}`);
  emit('arrive', { place: p.id, first });
  if (first) emit('discover', { place: p.id });
  routeOn(first);
}
// `src` is today's total (typed in, or #steps-N) or { week } from the Shortcut's week list. Each day keeps the highest
// total it has seen and only the steps above that count, so running the Shortcut again never counts a step twice.
function logSteps(src) {
  const day = gameDay(),
    m = state.map;
  const report =
    typeof src === 'object' && src
      ? parseStepWeek(src.week, dkey(new Date(now())))
      : { [day]: Math.max(0, Math.round(+src || 0)) };
  const todo = stepsToCredit(m.steps, report, day);
  if (!todo.length) {
    const prev = m.steps[day] || 0;
    toast(prev ? `Today's ${prev.toLocaleString()} steps are already counted` : 'No new steps to count');
    return;
  }
  let walked = 0,
    xp = 0;
  for (const x of todo) {
    m.steps[x.day] = x.total;
    walked += x.total - x.prev;
    xp += stepXp(x.prev, x.total);
  }
  emit('steps', { days: todo }); // real-life stats keep every day's new steps (life.js)
  const ks = Object.keys(m.steps).sort();
  while (ks.length > 60) delete m.steps[ks.shift()];
  const back = todo.filter(x => x.day !== day).length;
  const txt = `Walked ${walked.toLocaleString()} steps${back ? ` (caught up ${back} earlier day${back > 1 ? 's' : ''})` : ''}`;
  if (xp > 0) award({ xp, prof: null, st: 'END', txt, nohit: true });
  else toast(txt);
  if (!earnAP(walked / AP.steps(), 'steps', true)) {
    save();
    render();
  }
  const hit = encHit(Math.floor((walked / 100) * (1 + 0.01 * statPts('END'))), 'steps');
  if (hit) {
    toast(toastTxt + ' · ' + hit);
    save();
    render();
  }
}
// Shortcut steps belong to whoever is signed in on that phone, not to a shared hero they last played
function takePending() {
  if (pendingSteps != null) {
    const n = pendingSteps;
    setPendingSteps(null);
    if (!lab && ownCid && active !== ownCid && chars[ownCid]) {
      loadChar(ownCid);
      setDraft(null);
      render();
    }
    logSteps(n);
  }
}
const pxg = (svgStr, x, y) => `<g transform="translate(${x},${y})">${svgStr}</g>`;
// the SVG layer over the map art: fog, route, labels, tap areas and heroes (redrawn when the zoom changes)
const placeBox = p => (typeof LMBOX !== 'undefined' && LMBOX[p.id]) || [p.x - 24, p.y - 28, p.x + 24, p.y + 12];
// her name in a gold tag over her hero, the tag's pointer tip at (x, tip); w = the tag's base size in map units
function youTag(x, tip, w, name, inv) {
  const fs = Math.max(w * 0.55, 13 * inv),
    tw = Math.max(fs * 2.2, name.length * fs * 0.62 + fs * 0.9),
    th = fs * 1.45,
    by = tip - fs * 0.35 - th,
    sw = fs * 0.1;
  return `<g class="youmk" aria-hidden="true"><path d="M${x - fs * 0.35},${by + th - inv} L${x},${tip} L${x + fs * 0.35},${by + th - inv} Z" fill="#f4c34f" stroke="#2a1a08" stroke-width="${sw}" stroke-linejoin="round"/><rect x="${x - tw / 2}" y="${by}" width="${tw}" height="${th}" rx="${th * 0.35}" fill="#f4c34f" stroke="#2a1a08" stroke-width="${sw}"/><text x="${x}" y="${by + th * 0.72}" text-anchor="middle" class="youname" style="font-size:${fs}px">${esc(name)}</text></g>`;
}
// Where the overlay's things land. Flat: the overlay is laid out in map units. 3D: in CSS px, on the turned land.
// k = overlay units a map unit, inv = overlay units a CSS px, dy = how much shorter up-and-down ground looks.
const FLAT = {
  at: (x, y) => [x, y],
  box: placeBox,
  feet(p) {
    const [x0, , x1, y1] = placeBox(p);
    return [(x0 + x1) / 2, y1];
  },
  shows: () => true,
  k: 1,
  dy: 1,
};
const REACH = { town: 24, mark: 11, camp: 9 }; // how far a place's 3D ground reaches from its middle, in map units
const SIGNS_FROM = 3; // the zoom (CSS px a map unit) shop signs show from
function solidMap(v) {
  const s = cam.s,
    at = (x, y) => v.plane(x, y).map(n => n * s),
    reach = {};
  for (const b of v.shops) {
    const P = PLACE[b.town];
    if (P.k !== 'town') continue;
    reach[P.id] = Math.max(reach[P.id] || 0, Math.hypot(b.x - P.x, b.y - P.y) + 5);
  }
  return {
    at,
    box(p) {
      const [x, y] = at(p.x, p.y),
        r = (reach[p.id] || REACH[p.k] || 11) * s;
      return [x - r, y - r * v.tilt - 6 * s, x + r, y + r * v.tilt];
    },
    // where heroes stand at a place: in a built town that is its square, not the edge of it
    feet(p) {
      if (reach[p.id]) return at(p.x, p.y + 4);
      const [x0, , x1, y1] = this.box(p);
      return [(x0 + x1) / 2, y1];
    },
    shows: (x, y) => v.inside(x, y),
    k: s,
    dy: v.tilt,
  };
}
// the whole map's regions: the land is the button, its name says which level opens it
function overTags(lv, inv) {
  const mine = heroRegion(),
    side = 70 * inv, // half a name, so none runs off the edge or under the buttons on the right
    foot = heroXY()[1] + 28 * inv;
  return REGIONS.map(r => {
    const ps = PLACES.filter(p => p.r === r.id),
      cx = Math.min(1000 - side - 50 * inv, Math.max(side, ps.reduce((a, p) => a + p.x, 0) / ps.length)),
      // under the hero in her own region, clear of her name
      cy = r.id === mine ? foot : ps.reduce((a, p) => a + p.y, 0) / ps.length - 12 * inv,
      shut = lv < r.lv,
      sub = shut ? `Opens at level ${showLv(r.lv)}` : 'Tap to go in';
    return `<g class="region${shut ? ' locked' : ''}" data-region="${r.id}"><title>${esc(r.n)}: ${sub}</title><path d="${r.shape}" fill="transparent"/><text x="${cx}" y="${cy}" text-anchor="middle" class="rlabel">${esc(r.n)}</text><text x="${cx}" y="${cy + 14 * inv}" text-anchor="middle" class="rlv">${shut ? sub : 'Level ' + showLv(r.lv) + (r.max < 99 ? '–' + showLvTop(r.max) : '+')}</text></g>`;
  }).join('');
}
// a signpost where a trail leaves the 3D region, naming the place it goes to: a tap looks at that region
function signs(v3, V, lv) {
  const out = {};
  for (const [a, b] of ROADS)
    for (const [here, there] of [
      [a, b],
      [b, a],
    ]) {
      const T = PLACE[there];
      if (PLACE[here].r !== v3.region || T.r === v3.region) continue;
      const pts = roadPoints(here, there),
        i = pts.findIndex(p => !V.shows(...p)),
        out0 = Math.max(0, (i < 0 ? pts.length : i) - 2),
        at = pts[out0],
        // on from there, for a place so near the edge that its post would stand on it
        on = pts.slice(out0).filter(p => Math.hypot(p[0] - at[0], p[1] - at[1]) < 75);
      // two trails out by the same gap share a post
      const near = Object.values(out).find(o => o.r === T.r && Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) < 26);
      if (near) near.n.push(T.n);
      else out[there] = { r: T.r, at, on, n: [T.n] };
    }
  const boards = [],
    boxes = PLACES.filter(p => V.shows(p.x, p.y)).map(p => V.box(p));
  return Object.values(out)
    .map(o => {
      const shut = lv < REGION[o.r].lv,
        name = REGION[o.r].n + (shut ? ` · level ${showLv(REGION[o.r].lv)}` : ' ›');
      const w = name.length * 7 + 18,
        // clear of every place, the name under it and the hero's over it
        clear = ([x, y]) =>
          boxes.every(
            ([x0, y0, x1, y1]) => x + w / 2 < x0 - 12 || x - w / 2 > x1 + 12 || y - 18 < y0 - 24 || y - 41 > y1 + 26,
          );
      const spots = o.on.map(q => V.at(...q)),
        ok = spots.filter(clear);
      return { ...o, shut, name, ok, p: ok[0] || spots[0], w };
    })
    .sort((a, b) => b.p[1] - a.p[1])
    .map(({ r, n, shut, name, ok, p, w }) => {
      const over = (x, top) => boards.some(b => Math.abs(b.x - x) < (b.w + w) / 2 + 4 && Math.abs(b.top - top) < 27);
      // a board that would cover another stands farther along its trail, or on a taller post
      const [x, y] = ok.find(q => !over(q[0], q[1] - 41)) || p;
      let top = y - 41;
      while (over(x, top)) top -= 6;
      boards.push({ x, w, top });
      return `<g class="exit${shut ? ' locked' : ''}" data-region="${r}"><title>To ${esc(n.join(' and '))}</title><rect x="${x - w / 2 - 6}" y="${top - 5}" width="${w + 12}" height="${shut ? 33 : y - top + 10}" fill="transparent"/><path d="M${x - 2},${y} V${top + 20} h4 V${y} z" fill="#6a4732" stroke="#2a1a08"/><rect x="${x - w / 2}" y="${top}" width="${w}" height="23" rx="5" fill="#8a6140" stroke="#2a1a08" stroke-width="1.5"/><text x="${x}" y="${top + 16}" text-anchor="middle">${esc(name)}</text></g>`;
    })
    .reverse() // taller posts stand behind the boards in front
    .join('');
}
// each shop building's sign: the shop's icon, once the map is close enough to tell the buildings apart. Signs
// are only to look at: a tap on them is a tap on the town.
// The shop button on the map turns them off and on; this device remembers.
const signsOn = () => {
  try {
    return localStorage.getItem('hq-mapsigns') !== 'off';
  } catch (e) {
    return true;
  }
};
// the button is there only while the map has shop buildings to put signs on
function signsBtn(v3) {
  const b = document.querySelector('[data-mapsigns]'),
    on = signsOn();
  b.hidden = !v3?.shops.length;
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on);
}
function shopSigns(v3, hero) {
  const s = cam.s,
    w = Math.max(20, Math.min(34, s * 5.5)),
    put = [...hero], // what is taken: middle, half width, half height
    free = (x, y) => !put.some(p => Math.abs(p[0] - x) < p[2] + w / 2 + 1 && Math.abs(p[1] - y) < p[3] + w / 2 + 1);
  if (s < SIGNS_FROM || !signsOn()) return '';
  return v3.shops
    .map(b => ({ S: shopSign(b.town, b.k), foot: v3.plane(b.x, b.y), tip: v3.plane(b.x, b.y, b.top) }))
    .filter(o => o.S)
    .sort((a, b) => b.foot[1] - a.foot[1])
    .map(({ S, tip }) => {
      const mx = tip[0] * s,
        my = tip[1] * s - w * 0.4;
      // a sign that would cover another, or the hero, moves to the nearest free spot
      let x = mx,
        y = my;
      for (let d = 2; d < 3 * w && !free(x, y); d += 2)
        for (const [a, b] of [
          [0, -1],
          [-0.8, -0.6],
          [0.8, -0.6],
          [-1, 0],
          [1, 0],
        ]) {
          x = mx + a * d;
          y = my + b * d;
          if (free(x, y)) break;
        }
      put.push([x, y, w / 2, w / 2]);
      return `<g class="shopmk"><path d="M${x - w * 0.2},${y + w * 0.4} h${w * 0.4} L${mx},${my + w * 0.75} z" fill="#2a1a08"/><rect x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}" rx="${w * 0.22}" fill="#f6e7c1" stroke="#2a1a08" stroke-width="1.5"/><image href="art/icons/${S.ic}.png" x="${x - w * 0.4}" y="${y - w * 0.4}" width="${w * 0.8}" height="${w * 0.8}"/></g>`;
    })
    .reverse()
    .join('');
}
function mapLayer(art, cstyle) {
  if (!loaded) return;
  if (art === undefined) {
    const st =
      (() => {
        try {
          return localStorage.getItem('hq-mapstyle');
        } catch (e) {
          return null;
        }
      })() ||
      settings.mapStyle ||
      'pixel';
    art = st === 'pixel';
    cstyle = st === 'classic' ? 'pixel' : st;
  }
  const m = state.map,
    lv = myLevel(),
    here = PLACE[m.at],
    to = PLACE[m.to],
    v3 = view3(),
    V = v3 ? solidMap(v3) : FLAT,
    inv = V.k / cam.s,
    hk = Math.max(2 / WORLD_S, 0.8 / cam.s) * V.k;
  v3?.drawn(cam);
  signsBtn(v3);
  // a trail as the overlay's points, only the part that is on this map
  const line = pts =>
    pts
      .filter(p => V.shows(...p))
      .map(p =>
        V.at(...p)
          .map(n => +n.toFixed(1))
          .join(','),
      )
      .join(' ');
  const P = MAPSTYLES[cstyle] || MAPSTYLES.pixel;
  let s = '';
  const fogOf = r =>
    art
      ? `<image href="art/fog-${r.id}.png" x="0" y="0" width="1000" height="640" preserveAspectRatio="none" class="fog"/>`
      : `<path d="${r.shape}" fill="${P.fog}"/>`;
  if (!v3)
    REGIONS.forEach(r => {
      if (lv < r.lv) s += fogOf(r);
    });
  // M7 (switch `placefog`): the open regions wear a light mist, lifted around the places she has been
  if (flag('placefog')) {
    const holes = fogHoles({
      visited: m.visited,
      roads: ROADS,
      place: PLACE,
      here: heroXY(),
      pts: roadPoints,
    });
    if (v3) v3.mist(holes);
    else
      s += `<defs><radialGradient id="fogHole"><stop offset=".5" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><mask id="fogMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="640"><rect width="1000" height="640" fill="#fff"/>${holes
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#fogHole)"/>`)
        .join('')}</mask></defs><g class="mist" mask="url(#fogMask)">${REGIONS.filter(r => lv >= r.lv)
        .map(fogOf)
        .join('')}</g>`;
  } else v3?.mist(null);
  const along = (a, b, f) => {
    const pts = roadPoints(a, b);
    const n = Math.max(1, Math.round(f * (pts.length - 1)));
    return pts.slice(0, n + 1);
  };
  // the ferry's way over the water (plan 68), painted map only
  if (!v3)
    for (const way of ferryWays())
      s += `<polyline class="ferryway" points="${line(way)}" fill="none" stroke="#e8f4ff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 6"/>`;
  if (to) {
    const f = Math.min(1, m.prog / roadLen(m.at, m.to));
    const pts = along(m.at, m.to, f);
    s += `<polyline points="${line(pts)}" fill="none" stroke="#f4c34f" stroke-width="${(v3 ? 1.6 : 5) * V.k}" stroke-linecap="round" stroke-dasharray="${v3 ? `${V.k} ${3 * V.k}` : '2 6'}"/>`;
  }
  // the legs of a planned route still ahead, fainter than the leg she's on
  {
    let at = m.to || m.at;
    for (const id of routeLeft()) {
      if (roadLen(at, id))
        s += `<polyline class="routeleg" points="${line(roadPoints(at, id))}" fill="none" stroke="#f4c34f" stroke-opacity=".5" stroke-width="${(v3 ? 1.3 : 4) * V.k}" stroke-linecap="round" stroke-dasharray="${v3 ? `${V.k} ${4 * V.k}` : '2 8'}"/>`;
      at = id;
    }
  }
  // the whole map, seen from far off, is a picture of the regions: a tap on one goes in
  const over = !v3 && flag('map3d') && !flatStyle() && cam.s <= camFit() * 1.15;
  if (over) s += overTags(lv, inv);
  (v3 || over ? [] : REGIONS).forEach(r => {
    const ps = PLACES.filter(p => p.r === r.id);
    const cx = Math.min(900, Math.max(100, ps.reduce((a, p) => a + p.x, 0) / ps.length)),
      cy = Math.min(...ps.map(p => p.y)) - 52;
    s += `<text x="${cx}" y="${cy}" text-anchor="middle" class="rlabel">${esc(r.n)}</text><text x="${cx}" y="${cy + 18}" text-anchor="middle" class="rlv">Level ${showLv(r.lv)}${r.max < 99 ? '–' + showLvTop(r.max) : '+'}${lv < r.lv ? ' · locked' : ''}</text>`;
  });
  PLACES.forEach(p => {
    if (over || !V.shows(p.x, p.y)) return;
    const seen = m.visited.includes(p.id);
    const [x0, y0, x1, y1] = V.box(p),
      pad = Math.max(3, 14 * inv - (x1 - x0) / 2);
    s += `<g data-place="${p.id}" class="place${selPlace === p.id ? ' sel' : ''}${p.id === m.at ? ' here' : ''}${canEnter(p.id) ? '' : ' locked'}"><rect x="${x0 - pad}" y="${y0 - pad}" width="${x1 - x0 + 2 * pad}" height="${y1 - y0 + 2 * pad}" rx="6" fill="transparent" stroke="${selPlace === p.id ? '#f4c34f' : 'none'}" stroke-width="${2 * inv}"/><text x="${(x0 + x1) / 2}" y="${y1 + pad + 13 * inv}" text-anchor="middle" class="plabel">${esc(p.n)}${seen ? '' : ' ?'}</text></g>`;
  });
  if (v3) {
    // the hero standing in a town's square, and her name: signs keep clear of both
    const [x, y] = V.feet(here),
      w = 12 * hk,
      fs = Math.max(w * 0.52, 13 * inv); // youTag's own size
    s += shopSigns(
      v3,
      to
        ? []
        : [
            [x + w * 0.6, y - w * 0.8, w * 0.4, w * 0.8],
            [x + w * 0.6, y - w * 1.3 - fs * 1.1, ((profile.name || 'You').length * 0.31 + 0.45) * fs, fs * 0.75],
          ],
    );
  }
  // monsters waiting near places
  // overworld scale (Josh's pick B): small figures with a soft ground shadow, big invisible tap areas
  const shd = (cx, cy, w) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${w * 0.34}" ry="${w * 0.11}" fill="#0d1408" opacity=".4"/>`;
  const SPOT = Object.fromEntries((WORLD.spots || []).map(s => [s.id, s]));
  const encAt = {};
  (state.enc || []).forEach(e => {
    const P = PLACE[e.at];
    if (over || !P || !V.shows(P.x, P.y)) return;
    const sp = SPOT[e.spot];
    const k = sp ? 1 : (encAt[e.at] = (encAt[e.at] || 0) + 1);
    const [, y0, x1] = V.box(P),
      w = 16 * hk,
      on = sp && V.at(sp.x, sp.y);
    const cx = on ? on[0] : x1 - w * 0.1 + (k - 1) * w * 0.8,
      foot = on ? on[1] : y0 + w * 0.9,
      hit = Math.max(w, 30 * inv);
    s += `<g class="monmk" data-enc="${e.id}"><title>${esc(MONSTERS[e.m].n)}: fight</title><rect x="${cx - hit / 2}" y="${foot - w / 2 - hit / 2}" width="${hit}" height="${hit}" fill="transparent"/>${shd(cx, foot - w * 0.08, w)}<image href="art/mon/${e.m}.png" x="${cx - w / 2}" y="${foot - w}" width="${w}" height="${w}"/></g>`;
  });
  // the regions' Elites (plan 64) on the left of their place, a little bigger, with the rank badge. A tap picks the place.
  eliteList().forEach(e => {
    const P = PLACE[e.at];
    if (over || e.back || !P || !V.shows(P.x, P.y)) return;
    const [x0, y0] = V.box(P),
      w = 22 * hk,
      cx = x0 - w * 0.2,
      foot = y0 + w * 0.8,
      hit = Math.max(w, 30 * inv);
    s += `<g class="monmk elite" data-place="${e.at}"><title>${esc(e.n)}: an Elite</title><rect x="${cx - hit / 2}" y="${foot - w / 2 - hit / 2}" width="${hit}" height="${hit}" fill="transparent"/>${shd(cx, foot - w * 0.08, w)}<image href="art/mon/${e.m}.png" x="${cx - w / 2}" y="${foot - w}" width="${w}" height="${w}"/><image href="art/icons/rank_elite.png" x="${cx - w * 0.62}" y="${foot - w * 1.12}" width="${w * 0.5}" height="${w * 0.5}"/></g>`;
  });
  // quest markers from the Map editor (hidden under fog and once done)
  (WORLD.marks || []).forEach(q => {
    const P = PLACE[q.at];
    if (!P || (state.qm || []).includes(q.id) || lv < lvOf(P.id) || !V.shows(q.x, q.y)) return;
    const [x, y] = V.at(q.x, q.y),
      w = 14 * hk,
      hit = Math.max(w, 30 * inv);
    s += `<g class="qmk${selQM === q.id ? ' sel' : ''}" data-qm="${q.id}"><title>${esc(q.n)}</title><rect x="${x - hit / 2}" y="${y - w - hit / 2 + w / 2}" width="${hit}" height="${hit}" fill="transparent"/>${shd(x, y, w)}<path d="M${x},${y} l${-w * 0.42},${-w * 0.72} a${w * 0.48},${w * 0.48} 0 1,1 ${w * 0.84},0 z" fill="${selQM === q.id ? '#ffe08a' : '#f4c34f'}" stroke="#2a1a08" stroke-width="${w * 0.07}"/><text x="${x}" y="${y - w * 0.8}" text-anchor="middle" class="qbang" style="font-size:${w * 0.66}px">!</text></g>`;
  });
  if (v3) s += signs(v3, V, lv);
  // a planned route (2.8): a waystone on each stop, the flag where it ends, the tent where it waits for her
  const rt = routeLeft();
  const rmk = (P, pic) => {
    const [x0, y0, x1] = V.box(P),
      w = 20 * hk;
    return `<image class="rmk" href="art/icons/route_${pic}.png" x="${(x0 + x1) / 2 - w / 2}" y="${y0 - w * 0.8}" width="${w}" height="${w}"/>`;
  };
  rt.forEach(
    (id, i) =>
      PLACE[id] && V.shows(PLACE[id].x, PLACE[id].y) && (s += rmk(PLACE[id], i === rt.length - 1 ? 'flag' : 'stop')),
  );
  const away = v3 && v3.region !== heroRegion(); // looking at a region she isn't in
  if (rt.length && !to && !away) s += rmk(here, 'wait');
  // family members
  let famPets = '';
  const spots = {};
  Object.entries(chars).forEach(([id, c]) => {
    if (id === active) return;
    const at = c.state?.map?.at;
    if (!PLACE[at] || !V.shows(PLACE[at].x, PLACE[at].y)) return;
    const k = (spots[at] = (spots[at] || 0) + 1);
    const [mx, y1] = V.feet(PLACE[at]),
      hw = 12 * hk,
      cx = mx - k * hw * 0.6;
    // their companion sits at their feet, smaller than yours and drawn after every hero so none hides it
    const fw = hw * 0.7,
      fp = mapActors(fw, id);
    if (fp) famPets += pxg(fp, cx - hw * 0.35 - fw / 2, y1 + hw * 0.18 - fw * 0.97);
    s += shd(cx, y1, hw) + pxg(heroSvg(c.look, hw, false), cx - hw / 2, y1 - (hw * 76) / 48);
  });
  s += famPets;
  // you
  let yx = here.x,
    yy = here.y;
  if (to) {
    const f = Math.min(1, m.prog / roadLen(m.at, m.to));
    const pts = along(m.at, m.to, f);
    [yx, yy] = V.at(...pts[pts.length - 1]);
  }
  const hw = 12 * hk;
  if (!to) {
    const [mx, y1] = V.feet(here);
    yx = mx + hw * 0.6;
    yy = y1 + 2 * V.k;
  } else yy += (v3 ? 1 : 6) * V.k;
  // the companion (pets) at the hero's side, feet on the same ground line. Family members stand to the left
  // of a place and the hero to the right, so the pet goes on the far right, clear of them.
  const pw = hw * 1.15,
    px = yx + hw * 0.95,
    pal = mapActors(pw);
  if (pal && !away) s += shd(px, yy, pw * 0.8) + pxg(pal, px - pw / 2, yy - pw * 0.97);
  if (!away) {
    s += shd(yx, yy, hw) + pxg(heroSvg(profile.look, hw, false), yx - hw / 2, yy - (hw * 76) / 48);
    // her name in a gold tag over her head so she can find herself at any zoom (never smaller than ~13 px text)
    s += youTag(
      yx,
      yy - (hw * 76) / 48 + hw * 0.3 - 3 * inv,
      Math.max(hw * 0.95, 22 * inv),
      profile.name || 'You',
      inv,
    );
  }
  $('worldMap').innerHTML = s;
}
const villageLine = id =>
  villageAt(id)
    ? `<p class="sub">A village with a <b>${villageAt(id)
        .map(w => esc(WORKSHOPS[w].n))
        .join(' and ')}</b>, for the basics.</p>`
    : '';
const setOutBtn = (id, len) =>
  `<button class="big" data-setout="${id}">${apAtLeast(state.map.ap, len) ? 'Travel now' : 'Set out now'} · ${apf(len)} AP</button>`;
// the trip card's AP meter: one light-blue block per AP the trip costs (docs/UI-STYLE.md "Map")
function apMeter(have, need) {
  const n = Math.max(1, Math.min(16, Math.ceil(need - 1e-9))),
    f = apAtLeast(have, need) ? n : Math.min(n, Math.floor(have + 1e-9)); // enough for 1.5 AP fills both blocks
  return `<div class="segbar apseg" role="img" aria-label="${apf(Math.min(have, need))} of ${apf(need)} AP">${Array.from({ length: n }, (_, i) => `<i class="${i < f ? 'ap' : ''}"></i>`).join('')}</div>`;
}
function apCard() {
  const m = state.map,
    d = AP.today(),
    cap = AP.cap();
  const src = [
    ['steps', 'Steps'],
    ['quest', 'Quests'],
    ['road', 'Road quest'],
    ['play', 'Active play'],
    ['lab', 'Test lab'],
  ]
    .filter(([k]) => d[k])
    .map(([k, n]) => `${n} ${apf(d[k])}`)
    .join(' · ');
  return `<div class="card apcard"><header>${spr('boot', 22, '#7fd3ff')}<h2>Earn AP</h2><span class="badge">${apf(m.ap)} / ${apf(cap)} AP</span></header><div class="body">
  <div class="bar ap"><i style="width:${Math.min(100, (100 * m.ap) / cap)}%"></i></div>
  <p class="sub" style="margin-top:6px">${m.to ? 'You are on the road, so new AP go straight into the journey.' : m.keep === m.at && m.keep ? 'You are gathering here, so new AP go into it.' : 'Roads cost AP. Setting out spends what you have, and AP you earn after that keep you moving.'}</p>
  <p class="sub">Earned today: ${src || 'nothing yet'}.</p>
  <ul class="aphow"><li><b>Steps:</b> 1 AP per ${AP.steps().toLocaleString()}</li><li><b>Quests:</b> 1 AP per ${AP.min()} minutes, +${AP.boss} for a boss, reading 1 per ${AP.pages} pages</li><li><b>Road quest:</b> ${apf(AP.road())} AP a day</li>${flag('playtime') && isKid() ? (c => `<li><b>Active play:</b> 1 AP per ${c.per} minutes, up to ${c.day} minutes a day</li>`)(playCfg(settings)) : ''}${fxSum('ap') ? `<li><b>Gear and spells:</b> +${fxSum('ap')}% on all AP</li>` : ''}</ul>
  <p class="sub">Your pool holds ${apf(cap)} AP (20, plus ${apf(AP.str())} for each Strength point above 1).${AP.over() ? ` When it is full, new AP still count, but only ${overTxt()}. Travel or gather to make room.` : ''}</p></div></div>`;
}
// The painted world (2 MB, ~40 MB decoded) and its fog layer load only once the Map tab is first opened.
let mapSeen = false;
function renderMap() {
  if (!loaded) return;
  const m = state.map,
    lv = myLevel();
  const here = PLACE[m.at],
    to = PLACE[m.to];
  if (!mapSeen && $('v-map').classList.contains('on')) mapSeen = true;
  // the 3D map, where it is on and this region has been made; "Whole map" is still the painted one
  if (look3 && lookFrom !== heroRegion()) look3 = ''; // she walked into another region: follow her
  const solid = mapSeen && mapZoom() !== 'fit' && !flatStyle() && solidFor(shownRegion());
  if ($('v-map').classList.contains('on') || !solid) show3(solid ? shownRegion() : '', open3);
  if (!solid && cam.solid) cam.ready = false; // the camera was last over the 3D map
  if (solid) {
    if (view3()) {
      if (cam.ready) mapLayer();
      requestAnimationFrame(camInit);
    }
  } else if (mapSeen) {
    const style =
      (() => {
        try {
          return localStorage.getItem('hq-mapstyle');
        } catch (e) {
          return null;
        }
      })() ||
      settings.mapStyle ||
      'pixel';
    const cv = $('mapCanvas'),
      art = style === 'pixel';
    $('mapImg').hidden = !art;
    cv.hidden = art;
    const cstyle = style === 'classic' ? 'pixel' : style;
    if (!art && cv.dataset.style !== cstyle) {
      drawWorld(cv, cstyle);
      cv.dataset.style = cstyle;
    }
    if (art && !$('mapImg').getAttribute('src')) $('mapImg').src = $('mapImg').dataset.src;
    mapLayer(art, cstyle);
    requestAnimationFrame(camInit);
  }
  // panel
  const reg = REGION[here.r];

  let h = '';
  if (to) {
    const len = roadLen(m.at, m.to);
    h += `<div class="card tripcard"><div class="body"><div class="triplabel">On the road</div><h2 class="tripname">${esc(here.n)} to ${esc(to.n)}</h2>${apMeter(m.prog, len)}<p class="sub">${apf(m.prog)} of ${apf(len)} AP · ${apf(len - m.prog)} more to go. Every Action Point you earn moves you along.</p>${routeLine()}${turnBtn()}</div></div>`;
  } else
    h += `<div class="card herecard"><div class="body"><div class="hererow">${spr(here.k, 28, '#ff8a2a')}<div><div class="triplabel">You're in</div><b class="hname">${esc(here.n)}</b></div>${here.k === 'town' || villageAt(here.id) ? `<button class="qb" data-town="${here.id}">Enter ${here.k === 'town' ? 'town' : 'village'}</button>` : ''}</div><p class="sub">${esc(here.d)} ${esc(reg.n)}: <b>${esc(PROF[reg.bonus].n)}</b> quests earn 10% more XP here.</p>${routeLine()}</div></div>`;
  h += storyCard();
  // with the Battle screen on (plan 35), fights have their own place: the Map keeps one big button to it
  h += hubOn()
    ? battleBtn()
    : `<div class="card"><header>${ico('fang', 22)}<h2>Monsters nearby</h2></header><div class="body">${monRows()}</div></div>` +
      eliteCard() +
      huntCard() +
      towerCard();
  h += placeCard() + ferryCard() + apCard() + gatherCard();
  const QM = (WORLD.marks || []).find(q => q.id === selQM);
  if (QM) {
    const P = PLACE[QM.at],
      done = (state.qm || []).includes(QM.id),
      there = m.at === QM.at && !m.to,
      rw = qmReward(QM, qmCap()),
      pay = `${difEarn(rw.xp)} XP${rw.gold ? ` + ${difEarn(rw.gold)} gold` : ''}`;
    h =
      `<div class="card" id="qmCard"><header>${ico('scroll', 22)}<h2>${esc(QM.n)}</h2><span class="badge">Map quest</span></header><div class="body"><p>${esc(QM.d || '')}</p>
   <p class="sub">At ${esc(P?.n || '?')} · ${pay} for getting there</p>${qmLinkHtml(QM)}
   ${done ? '<p class="sub">Found.</p>' : there ? `<button class="go" data-qmdone="${QM.id}">Claim ${pay}</button>` : `<p class="sub">Travel to ${esc(P?.n || 'it')} to find it.</p>`}</div></div>` +
      h;
  }
  const sel = PLACE[selPlace];
  if (sel && sel.id !== m.at) {
    const len = roadLen(m.at, sel.id),
      R2 = REGION[sel.r];
    const seen = m.visited.includes(sel.id);
    const hh = h;
    const go = len && canEnter(sel.id) && !m.to;
    // a planned route: the only way (no road from here) or cheaper than the road
    const rt = !m.to && canEnter(sel.id) ? routeTo(sel.id) : null,
      far = rt && rt.path.length > 1 && (!len || rt.ap < len) ? rt : null;
    if (far) {
      const stops = far.path.slice(0, -1),
        fresh = far.path.filter(id => !m.visited.includes(id)).length;
      h =
        `<div class="card tripcard" id="selCard"><div class="body"><div class="triplabel">Route</div><h2 class="tripname">${esc(here.n)} to ${esc(sel.n)}</h2>
  ${apMeter(m.ap, far.ap)}<p class="sub">${apf(Math.min(m.ap, far.ap))} of ${apf(far.ap)} AP${apAtLeast(m.ap, far.ap) ? ' · ready to go' : ` · ${apf(far.ap - m.ap)} more to go`}</p>
  <p class="sub routeline">By ${routeNames(stops)} · ${stops.length} stop${stops.length > 1 ? 's' : ''}${len ? ` · saves ${apf(len - far.ap)} AP on the road` : ''}.${fresh ? ` You'll discover ${fresh} new place${fresh > 1 ? 's' : ''}.` : ''}${stops.some(id => !m.visited.includes(id)) ? ' Your route waits at each new stop so you can look around.' : ''}</p>
  <p class="sub">${esc(R2.n)} · level ${showLv(lvOf(sel.id))}+${seen ? ' · visited' : ' · undiscovered, ' + DISCOVER_XP[sel.k] + ' XP for finding it'}. ${esc(sel.d)}</p>${spotLine(sel.id)}${villageLine(sel.id)}${actLine(sel.id)}${eliteLine(sel.id)}${ferryLine(sel.id)}
  <div class="tripbtns">${routeBtn(sel.id)}${go ? `<button class="qb ghost" data-setout="${sel.id}">Road · ${apf(len)} AP</button>` : ''}<button class="qb ghost" data-selclear>Change</button></div></div></div>` +
        hh;
    } else
      h =
        `<div class="card tripcard" id="selCard"><div class="body"><div class="triplabel">${go ? 'Next trip' : { town: 'Settlement', mark: 'Landmark', camp: 'Waypoint' }[sel.k]}</div><h2 class="tripname">${go ? `${esc(here.n)} to ${esc(sel.n)}` : esc(sel.n)}</h2>
  ${go ? `${apMeter(m.ap, len)}<p class="sub">${apf(Math.min(m.ap, len))} of ${apf(len)} AP${apAtLeast(m.ap, len) ? ' · ready to go' : ` · ${apf(len - m.ap)} more to go`}</p>` : ''}
  <p class="sub">${esc(R2.n)} · level ${showLv(lvOf(sel.id))}+${seen ? ' · visited' : ' · undiscovered, ' + DISCOVER_XP[sel.k] + ' XP for finding it'}. ${esc(sel.d)}</p>${spotLine(sel.id)}${villageLine(sel.id)}${actLine(sel.id)}${eliteLine(sel.id)}${ferryLine(sel.id)}
  ${!len ? `<p class="sub">${flag('routes') && canEnter(sel.id) && !m.to ? esc(wayTxt(sel.id).replace(/\.$/, '')) + '.' : m.to && flag('routes') ? 'Finish your current journey first.' : levelOk(sel.id) ? 'No road from where you are. Travel through a neighbouring place.' : `Opens at level ${showLv(lvOf(sel.id))}.`}</p>` : !canEnter(sel.id) ? (levelOk(sel.id) ? '' : `<p class="sub">Opens at level ${showLv(lvOf(sel.id))}.</p>`) : m.to ? '<p class="sub">Finish your current journey first.</p>' : ''}
  ${needHtml(placeNeed(sel.id))}<div class="tripbtns">${go ? setOutBtn(sel.id, len) : ''}<button class="qb ghost" data-selclear>${go ? 'Change' : 'Close'}</button></div></div></div>` +
        hh;
  }
  h += `<div class="card"><header><h2>Roads from ${esc(here.n)}</h2></header><div class="body">${roadsFrom(m.at)
    .map(r => {
      const P = PLACE[r.to],
        ok = canEnter(r.to);
      return qRow({
        icon: P.k,
        col: ok ? '#e3b35b' : '#8a8790',
        nm: esc(P.n) + (m.visited.includes(P.id) ? '' : ' (new)'),
        meta: `${apf(r.len)} AP · ${esc(REGION[P.r].n)}${ok ? '' : levelOk(P.id) ? ` · ${esc(needShort(placeNeed(P.id)))}` : ' · level ' + showLv(lvOf(P.id))}`,
        cls: ok ? '' : 'lock',
        btn: ok && !m.to ? `<button class="qb ghost" data-setout="${P.id}">Set out</button>` : '',
      });
    })
    .join('')}</div></div>`;
  const today = m.steps[gameDay()] || 0;
  h += `<div class="card"><header>${spr('boot', 22, '#e3b35b')}<h2>Steps</h2></header><div class="body"><form id="stepForm" class="row"><label>Steps so far today<input id="stepIn" type="number" min="0" max="200000" value="${today || ''}" placeholder="0"></label><button class="go">Log steps</button></form>
  <p class="sub" style="margin-top:6px">Enter your total for today; only the new steps count. Every ${AP.steps().toLocaleString()} steps earn 1 AP, and every 200 steps give 1 XP (up to 100 a day).</p>
  <details><summary>Send steps from an iPhone automatically</summary><ol class="howto">
   <li>Open <b>Shortcuts</b>, tap <b>+</b>, and name it "Log quest steps".</li>
   <li>Add <b>Find Health Samples</b>: Type is <b>Steps</b>, filter <b>Start Date is in the last 7 days</b>, <b>Group by Day</b>, turn on <b>Fill Missing</b>, <b>Sort by Start Date</b>, <b>Oldest First</b>.</li>
   <li>Add <b>Combine Text</b>: the Health Samples, with <b>Custom</b> separator <code>;</code></li>
   <li>Add <b>URL</b> (or Text) and type <code id="stepUrl">${esc(siteUrl)}#steps7-</code>, then insert the <b>Combined Text</b> right after it.</li>
   <li>Add <b>Open URLs</b>. Run it once and allow Health access.</li>
   <li>Optional: in the <b>Automation</b> tab, add a daily <b>Time of Day</b> automation (say 8 PM) set to <b>Run Immediately</b> that runs this shortcut.</li>
  </ol><p class="sub">It sends the last 7 days, so a day you missed, or a walk after the last run, is caught up next time. Running it again never counts a step twice. It opens the site signed in on that phone and credits that person's own character. Android: type your steps in above.</p></details></div></div>`;
  const opened = [...$('mapPanel').querySelectorAll('details')].map(d => d.open);
  if (setHTML('mapPanel', h))
    $('mapPanel')
      .querySelectorAll('details')
      .forEach((d, i) => {
        if (opened[i]) d.open = true;
      });
}
// a map style picked in Admin or on this device other than the painted one
const flatStyle = () => {
  let own = null;
  try {
    own = localStorage.getItem('hq-mapstyle');
  } catch (e) {}
  return (own || settings.mapStyle || 'pixel') !== 'pixel';
};
// The region the hero is in. On a trail between two: the one whose land she is on, and off both, the nearer end's.
// It goes by her spot alone, so the view never flips back and forth at a border.
const lands = {};
let landPen = null;
function inRegion(id, x, y) {
  landPen ||= document.createElement('canvas').getContext('2d');
  return landPen.isPointInPath((lands[id] ||= new Path2D(REGION[id].shape)), x, y);
}
function heroRegion() {
  const m = state.map,
    a = PLACE[m.at].r,
    b = m.to ? PLACE[m.to].r : a;
  if (a === b) return a;
  const at = heroXY(),
    ends = m.prog / roadLen(m.at, m.to) >= 0.5 ? [b, a] : [a, b];
  return ends.find(id => inRegion(id, ...at)) || ends[0];
}
// the region she tapped on the whole map or went to by a signpost, until the hero moves on or "Me" is tapped
let look3 = '',
  lookFrom = '';
const shownRegion = () => look3 || heroRegion();
// a region still shut to her stays on the painted map, under its fog
const solidFor = id => can3(id) && (id === heroRegion() || myLevel() >= REGION[id].lv);
function lookAt(id) {
  const R = REGION[id];
  if (!R) return;
  if (myLevel() < R.lv) return toast(`${R.n} opens at level ${showLv(R.lv)}`);
  lookFrom = heroRegion();
  look3 = id === lookFrom ? '' : id;
  setMapZoom('close');
  selPlace = '';
  cam.ready = false;
  renderMap();
}
// Opens the Map with a place in the middle and picked, so its card is up. For links from other screens: a town's
// sheet stays shut, and a place she can't enter yet shows too, with what it asks for on its card.
let shown = '';
function showPlace(id) {
  const P = PLACE[id];
  if (!P || !loaded) return;
  lookFrom = heroRegion();
  look3 = P.r === lookFrom ? '' : P.r;
  setMapZoom('close');
  selQM = '';
  selPlace = shown = id;
  cam.ready = false;
  if (location.hash === '#map') {
    renderMap();
    $('mapView').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    // the camera can only be set once the Map is on screen
    addEventListener('hashchange', () => requestAnimationFrame(renderMap), { once: true });
    location.hash = 'map';
  }
}
// where the map opens: on a place she was sent to, on the hero, or on the place nearest to her in the region being looked at
function homeXY() {
  if (shown && shown === selPlace) return [PLACE[shown].x, PLACE[shown].y];
  const [x, y] = heroXY();
  if (!look3) return [x, y];
  const off = p => Math.hypot(p.x - x, p.y - y),
    p = PLACES.filter(p => p.r === look3).reduce((a, b) => (off(b) < off(a) ? b : a));
  return [p.x, p.y];
}
// the 3D map has opened, or could not: start the camera again for the map now in use
function open3() {
  cam.ready = false;
  renderMap();
}
// map camera: drag to pan, pinch / wheel / buttons / double tap to zoom. screen = map * s + (x, y)
const cam = { s: 1, x: 0, y: 0, ready: false, solid: false };
let mapDragged = false,
  camT = 0;
const mapZoom = () => {
  try {
    return localStorage.getItem('hq-mapzoom') || 'close';
  } catch (e) {
    return 'close';
  }
};
const setMapZoom = k => {
  try {
    localStorage.setItem('hq-mapzoom', k);
  } catch (_) {}
};
const WORLD_S = 4,
  CLOSE = WORLD_S,
  MAXZ = WORLD_S * 2.5,
  close = () => (view3() ? CLOSE_3D : CLOSE); // WORLD_S = world.webp px per map unit (art-src/build.py S); Close up shows the art 1:1
function camFit() {
  const v = $('mapView');
  if (view3()) return view3().min();
  return Math.min(v.clientWidth / 1000, v.clientHeight / 640);
}
function camApply(redraw = true) {
  const v = $('mapView');
  if (!v.clientWidth) return;
  const fit = camFit(),
    vw = v.clientWidth,
    vh = v.clientHeight;
  cam.s = Math.min(MAXZ, Math.max(fit, cam.s));
  const v3 = view3();
  if (v3) {
    // screen = v3.plane(spot) * s + (x, y): the same camera as below, on land seen at a slant
    v3.place(cam);
    v.style.setProperty('--inv', 1);
    v.classList.remove('crisp', 'far', 'near');
    document.querySelectorAll('[data-mapzoom=fit]').forEach(b => b.classList.remove('on'));
    document.querySelectorAll('[data-mapzoom=close]').forEach(b => b.classList.add('on'));
    redrawSoon(redraw);
    return;
  }
  const W = 1000 * cam.s,
    H = 640 * cam.s;
  cam.x = W <= vw ? (vw - W) / 2 : Math.min(0, Math.max(vw - W, cam.x));
  cam.y = H <= vh ? (vh - H) / 2 : Math.min(0, Math.max(vh - H, cam.y));
  // the stage is laid out at the zoomed size (not scaled with a transform), so the browser draws the
  // SVG labels and the map art at full screen resolution. iPad Safari kept a scaled transform's
  // picture at its 1x size, so text got blurrier the further in you zoomed.
  const st = $('mapStage');
  st.style.width = `${W}px`;
  st.style.height = `${H}px`;
  st.style.transform = `translate(${cam.x}px,${cam.y}px)`;
  v.style.setProperty('--inv', 1 / cam.s);
  v.classList.toggle('crisp', cam.s >= WORLD_S * 0.75);
  v.classList.toggle('far', cam.s < 0.7);
  v.classList.toggle('near', cam.s >= CLOSE * 1.5);
  document.querySelectorAll('[data-mapzoom=fit]').forEach(b => b.classList.toggle('on', cam.s <= fit * 1.02));
  document
    .querySelectorAll('[data-mapzoom=close]')
    .forEach(b => b.classList.toggle('on', Math.abs(cam.s - CLOSE) < 0.05));
  redrawSoon(redraw);
}
function redrawSoon(redraw) {
  if (!redraw) return;
  clearTimeout(camT);
  camT = setTimeout(() => mapLayer(), 120);
}
function camZoomAt(f, px, py) {
  const ns = Math.min(MAXZ, Math.max(camFit(), cam.s * f));
  cam.x = px - ((px - cam.x) * ns) / cam.s;
  cam.y = py - ((py - cam.y) * ns) / cam.s;
  cam.s = ns;
  camApply();
}
function camCenter(x, y, s) {
  const v = $('mapView');
  if (s) cam.s = s;
  if (view3()) [x, y] = view3().plane(x, y);
  cam.x = v.clientWidth / 2 - x * cam.s;
  cam.y = v.clientHeight / 2 - y * cam.s;
  camApply();
}
function heroXY() {
  const m = state.map,
    A = PLACE[m.at];
  if (m.to) {
    const pts = roadPoints(m.at, m.to);
    const f = Math.min(1, m.prog / roadLen(m.at, m.to));
    return pts[Math.round(f * (pts.length - 1))];
  }
  return [A.x, A.y];
}
// full-screen map: the map card fills the window (and the screen, where the browser allows it)
let fullApi = false,
  fullY = 0;
const fsIcon = d =>
  `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FULL_ON = fsIcon('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'),
  FULL_OFF = fsIcon('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5');
function mapFull(on) {
  const b = document.body;
  if (b.classList.contains('mapfull') === on) return;
  // keep the same spot in the middle as the box changes size
  const mid = camSpot();
  if (on) fullY = scrollY;
  b.classList.toggle('mapfull', on);
  document.querySelectorAll('[data-mapzoom=full]').forEach(x => {
    x.classList.toggle('on', on);
    x.setAttribute('aria-pressed', on);
    x.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen map');
    x.innerHTML = on ? FULL_OFF : FULL_ON;
  });
  try {
    if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      fullApi = true;
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => (fullApi = false));
    } else if (!on && fullApi && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (_) {
    fullApi = false;
  }
  if (!on) fullApi = false;
  requestAnimationFrame(() => {
    camCenter(...mid);
    if (!on) scrollTo(0, fullY);
  });
}
// the map spot in the middle of the view
function camSpot() {
  const v = $('mapView'),
    a = (v.clientWidth / 2 - cam.x) / cam.s,
    b = (v.clientHeight / 2 - cam.y) / cam.s;
  return view3() ? view3().spot(a, b) : [a, b];
}
function camInit() {
  if (cam.ready || !loaded || !$('mapView').clientWidth) return;
  cam.ready = true;
  cam.solid = !!view3();
  if (mapZoom() === 'fit') {
    cam.s = 0;
    camApply();
  } else {
    const [x, y] = homeXY();
    camCenter(x, y, close());
    if (view3()) mapLayer();
  }
}
function centerOnHero() {
  if (!loaded || !$('mapView').clientWidth) return false;
  const [x, y] = heroXY();
  camCenter(x, y, Math.max(cam.s, close()));
  return true;
}

function pickQM(id) {
  if (!loaded) return;
  selQM = id;
  selPlace = '';
  renderMap();
  const c = $('qmCard');
  if (c && innerWidth < 900) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function pickPlace(id) {
  if (!loaded) return;
  selQM = '';
  if (PLACE[id]?.k === 'town') {
    selPlace = id;
    renderMap();
    openTown(id);
    return;
  }
  selPlace = id;
  renderMap();
  const c = $('selCard');
  if (c && innerWidth < 900) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// the caps on a marker's arrival bonus (Admin can change them in meta/settings)
const qmCap = () => ({ xp: +(settings.qmXp ?? QM_CAP.xp) || 0, gold: +(settings.qmGold ?? QM_CAP.gold) || 0 });
// the real-life quest a marker points at, where the big reward is
function qmLinkHtml(QM) {
  const { st, quest: q } = qmLink(
    QM,
    { mine: myQuests(), house: houseQuests(), offers: offers() },
    state.prog,
    state.fin,
  );
  if (!st) return '';
  const nm = `<b>${esc(q.n)}</b>`;
  if (st === 'done') return `<p>Real quest: ${nm} · done ✓</p>`;
  if (st === 'offer')
    return `<p>Real quest: ${nm}. The big reward is for doing it for real.</p><div class="row"><button class="qb" data-accept="${esc(q.id)}">Take this quest</button></div>`;
  return `<p>Real quest: ${nm}. The big reward is for doing it for real.</p><div class="row"><button class="qb ghost" data-qmboard>See it on the board</button></div>`;
}

function completeQM(id) {
  const q = (WORLD.marks || []).find(x => x.id === id),
    m = state.map;
  if (!q || (state.qm || []).includes(id) || m.at !== q.at || m.to) return;
  withUndo(() => {
    state.qm = [...(state.qm || []), id];
    selQM = '';
    const rw = qmReward(q, qmCap());
    const msg = award({ xp: rw.xp, prof: null, txt: `Map quest: ${q.n}` });
    const rg = difEarn(rw.gold);
    if (rg) {
      state.gold += rg;
      state.log[0].gold = (state.log[0].gold || 0) + rg;
    }
    const link = qmLink(q, { mine: myQuests(), house: houseQuests(), offers: offers() }, state.prog, state.fin);
    const next = link.st === 'board' || link.st === 'offer' ? ` · Now do “${link.quest.n}” for real!` : '';
    if (rg || next) toast(msg + (rg ? ` · +${rg} gold` : '') + next);
    save();
    render();
  }, 'Quest complete!');
}

// other modules change these through setters (an imported binding is read-only)
const setSelPlace = x => (selPlace = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  init3(renderMap);
  feature('routes', 'Map: plan a route to a far-off place');
  feature('placefog', 'Map: a light mist over open lands that lifts around each place you visit (M7)');
  onReady(takePending);
  onReady(tripDue);
  onLoadChar(() => setTimeout(tripDue, 0));
  settingDefaults({
    apSteps: 1000,
    apMin: 10,
    apOver: 50,
    apStr: 1,
    roadAP: 5,
    qmXp: QM_CAP.xp,
    qmGold: QM_CAP.gold,
  });
  labCard(
    'Map quest markers',
    `<p class="sub">A marker pays at most ${QM_CAP.xp} XP and ${QM_CAP.gold} gold (settings <b>qmXp</b>, <b>qmGold</b>) and can point at a real quest. Drop a test marker where you stand, linked to the first open offer or board quest, then tap it on the map.</p>
    <div class="row"><button class="ghost" data-labact="qmDrop">Drop a test marker here</button><button class="ghost" data-labact="qmForget">Forget found markers</button></div>`,
  );
  labAct('qmDrop', labDo =>
    labDo(
      () => {
        const P = PLACE[state.map.at],
          q = offers()[0] || myQuests()[0] || houseQuests()[0];
        WORLD.marks = (WORLD.marks || []).filter(x => x.id !== 'labqm');
        WORLD.marks.push({
          id: 'labqm',
          x: P.x + 18,
          y: P.y - 6,
          n: 'Test marker',
          d: 'A marker from the Test lab, paying more than the cap.',
          at: P.id,
          xp: 2000,
          gold: 2000,
          q: q?.id || '',
        });
        state.qm = (state.qm || []).filter(x => x !== 'labqm');
        selQM = 'labqm';
      },
      () => 'Test marker dropped (set to 2,000 XP and gold, so the cap shows)',
    ),
  );
  labAct('qmForget', labDo =>
    labDo(
      () => (state.qm = []),
      () => 'Found markers forgotten',
    ),
  );
  headerChip(
    () => `<span class="a">➤ ${apf(state.map.ap)} AP</span>`,
    () => `${apf(state.map.ap)} AP`,
  );
  onRender(renderMap, { view: 'map' });
  addEventListener('hashchange', () => {
    if (location.hash !== '#map') mapFull(false);
    if (location.hash === '#map')
      requestAnimationFrame(() => {
        camInit();
        camApply();
      });
  });
  new ResizeObserver(() => {
    if (!cam.ready) camInit();
    else camApply(false);
  }).observe($('mapView'));
  document.querySelector('[data-mapsigns]').addEventListener('click', () => {
    try {
      localStorage.setItem('hq-mapsigns', signsOn() ? 'off' : 'on');
    } catch (_) {}
    mapLayer();
  });
  document.addEventListener('click', e => {
    const z = e.target.closest('[data-mapzoom]');
    if (!z) return;
    const v = $('mapView');
    let k = z.dataset.mapzoom;
    // from the painted whole map, "Me" goes back into the 3D region
    const away = !!look3;
    if (k === 'me') look3 = shown = '';
    if (k === 'me' && !flatStyle() && can3(heroRegion()) && (away || !view3())) k = 'close';
    if (k === 'in') camZoomAt(1.6, v.clientWidth / 2, v.clientHeight / 2);
    else if (k === 'out') camZoomAt(1 / 1.6, v.clientWidth / 2, v.clientHeight / 2);
    else if (k === 'me') centerOnHero();
    else if (k === 'full') mapFull(!document.body.classList.contains('mapfull'));
    else {
      setMapZoom(k);
      // between the painted whole map and the 3D region
      if (
        flag('map3d') &&
        (view3()?.region || '') !== (k !== 'fit' && !flatStyle() && solidFor(shownRegion()) ? shownRegion() : '')
      ) {
        cam.ready = false;
        renderMap();
      } else if (k === 'fit') {
        cam.s = 0;
        camApply();
      } else {
        const [x, y] = homeXY();
        camCenter(x, y, close());
      }
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-map3dturn]');
    if (!b || !view3()) return;
    const [x, y] = camSpot();
    view3().turn(+b.dataset.map3dturn);
    const [a, c] = view3().plane(x, y, 3),
      v = $('mapView');
    cam.x = v.clientWidth / 2 - a * cam.s;
    cam.y = v.clientHeight / 2 - c * cam.s;
    camApply(false);
    mapLayer();
  });
  // Map gestures: one finger (or mouse) pans, two fingers pinch-zoom. Taps pick a place.
  // Pointers are captured on the map box: the SVG layer is redrawn during zooms and family updates,
  // and a finger resting on a removed element would otherwise never report lifting (it then
  // looked like a second finger, so the next one-finger drag zoomed).
  (() => {
    const v = $('mapView'),
      ptr = new Map();
    let g = null,
      lastTouch = 0;
    const pos = e => {
      const r = v.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const start = () => {
      const p = [...ptr.values()];
      if (p.length === 1) g = { pan: true, sx: p[0].x, sy: p[0].y, cx: cam.x, cy: cam.y, moved: g?.moved || false };
      else if (p.length >= 2) {
        const [a, b] = p;
        g = {
          pan: false,
          d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          mx: (a.x + b.x) / 2,
          my: (a.y + b.y) / 2,
          s: cam.s,
          cx: cam.x,
          cy: cam.y,
          moved: true,
        };
      }
    };
    v.addEventListener('pointerdown', e => {
      if (e.target.closest('.mapctl, .skytag button')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType !== 'mouse') lastTouch = Date.now();
      if (e.isPrimary) ptr.clear(); // a new touch sequence: forget anything stale
      try {
        v.setPointerCapture(e.pointerId);
      } catch (_) {}
      ptr.set(e.pointerId, pos(e));
      if (ptr.size === 1) {
        mapDragged = false;
        g = null;
      }
      start();
    });
    v.addEventListener('pointermove', e => {
      if (!ptr.has(e.pointerId) || !g) return;
      ptr.set(e.pointerId, pos(e));
      const p = [...ptr.values()];
      if (g.pan && p.length === 1) {
        const dx = p[0].x - g.sx,
          dy = p[0].y - g.sy;
        if (!g.moved && Math.hypot(dx, dy) < 8) return;
        g.moved = mapDragged = true;
        v.classList.add('drag');
        cam.x = g.cx + dx;
        cam.y = g.cy + dy;
        camApply(false);
      } else if (!g.pan && p.length >= 2) {
        const [a, b] = p,
          d = Math.hypot(a.x - b.x, a.y - b.y) || 1,
          mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2;
        mapDragged = true;
        const ns = Math.min(MAXZ, Math.max(camFit(), (g.s * d) / g.d)),
          ux = (g.mx - g.cx) / g.s,
          uy = (g.my - g.cy) / g.s;
        cam.s = ns;
        cam.x = mx - ux * ns;
        cam.y = my - uy * ns;
        camApply();
      }
    });
    const end = e => {
      if (!ptr.has(e.pointerId)) return;
      ptr.delete(e.pointerId);
      v.classList.remove('drag');
      if (!ptr.size) {
        const tap = g && !g.moved;
        g = null;
        setTimeout(() => {
          mapDragged = false;
        }, 0);
        if (tap && e.type === 'pointerup') {
          const hit = document.elementFromPoint(e.clientX, e.clientY),
            en = hit?.closest('[data-enc]');
          if (hit?.closest('[data-enc],[data-qm],[data-place]')) mapFull(false);
          if (en) {
            openBattle(en.dataset.enc);
            return;
          }
          const qm = hit?.closest('[data-qm]');
          if (qm) {
            pickQM(qm.dataset.qm);
            return;
          }
          const rg = hit?.closest('[data-region]');
          if (rg) return lookAt(rg.dataset.region);
          const el = hit?.closest('[data-place]');
          if (el) pickPlace(el.dataset.place);
        }
      } else start();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => v.addEventListener(t, end));
    v.addEventListener('dblclick', e => {
      if (Date.now() - lastTouch < 1000 || e.target.closest('.mapctl, .skytag button')) return;
      const p = pos(e);
      camZoomAt(2, p.x, p.y);
    });
    v.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        const p = pos(e);
        camZoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
      },
      { passive: false },
    );
    // Safari's own pinch gesture would zoom the whole page
    ['gesturestart', 'gesturechange'].forEach(t => v.addEventListener(t, e => e.preventDefault()));
  })();
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('mapfull')) mapFull(false);
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && fullApi) mapFull(false);
  });
  document.addEventListener(
    'click',
    e => {
      if (mapDragged && e.target.closest('#mapView')) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  document.addEventListener('click', e => {
    // "Show on the map" on an Elite's row: the link opens the Map, this picks the place
    const em = e.target.closest('[data-elitemap]');
    if (em) {
      if (selPlace !== em.dataset.elitemap && state.map.at !== em.dataset.elitemap) pickPlace(em.dataset.elitemap);
      return;
    }
    const g = e.target.closest('[data-place]');
    if (g) {
      if (selPlace !== g.dataset.place) pickPlace(g.dataset.place);
      return;
    }
    const b = e.target.closest('[data-setout]');
    if (b && loaded) setOut(b.dataset.setout);
    const rb = e.target.closest('[data-setroute]');
    if (rb && loaded) setOutRoute(rb.dataset.setroute);
    if (e.target.closest('[data-routego]') && loaded) routeContinue();
    if (e.target.closest('[data-routestop]') && loaded) routeStop();
    if (e.target.closest('[data-turnback]') && loaded) turnBack();
    else if (turnArmed && loaded) {
      turnArmed = false;
      renderMap();
    }
    if (e.target.closest('[data-selclear]') && loaded) {
      selPlace = '';
      renderMap();
    }
    if (e.target.closest('[data-qmboard]')) {
      location.hash = 'board';
      return;
    }
    const q = e.target.closest('[data-qmdone]');
    if (q && loaded) completeQM(q.dataset.qmdone);
  });
  document.addEventListener('submit', e => {
    if (e.target.id === 'stepForm') {
      e.preventDefault();
      document.activeElement?.blur();
      logSteps(+$('stepIn').value || 0);
    }
  });
}

export {
  AP,
  apf,
  arrive,
  cam,
  canEnter,
  placeNeed,
  earnAP,
  logSteps,
  lvOf,
  mapDragged,
  mapSeen,
  myLevel,
  renderMap,
  setOutBtn,
  routeBtn,
  setSelPlace,
  showPlace,
  takePending,
};
