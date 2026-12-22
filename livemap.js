// Home Quests: the living map (docs/plans/31-seasons-weather.md, switch `livemap`). Looks only.
// Over the painted map, all drawn in code:
//   in the map (moves and zooms with it): the season (snow, blossom, autumn leaves) from art/world-fx.png, the light of
//   the time of day, and the night lights of the towns;
//   over the view (one canvas, never takes taps): wisps of wind, rain, snow, fog, cloud
//   shadows, petals and leaves, fireflies, stars, glints on the water, lightning.
// Reduce motion (the device's setting, or Map motion off on the map) keeps the still parts and stops everything moving.
import {
  SEASON_NAME,
  WIND,
  dayPhase,
  festivalOn,
  madeUpWeather,
  seasonOf,
  skyLine,
  weatherElement,
  weatherFromCode,
} from './sky-rules.js';
import { $, esc } from './util.js';
import {
  adminCard,
  feature,
  flag,
  isOwner,
  labAct,
  labCard,
  loaded,
  now,
  onRender,
  settings,
  setSettings,
  toast,
  fs,
} from './core.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const on_ = () => flag('livemap');
const dkey = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      /* private mode: fine */
    }
  },
};

// ---------- the sky right now ----------
// The Test lab can pin the season, the weather and the hour (this tab only).
const labSky = { season: '', weather: '', hour: null };
const sky = () => settings.sky || {};
let fetching = false;
// today's weather: the real one at home when a town is set and fetched within the hour, otherwise made up
function weatherNow(d, season) {
  if (labSky.weather) return labSky.weather;
  const s = sky();
  if (s.lat != null && s.real !== false) {
    let c = null;
    try {
      c = JSON.parse(store.get('hq-weather') || 'null');
    } catch (e) {
      c = null;
    }
    const fresh = c && c.lat === s.lat && c.lon === s.lon && Date.now() - c.at < 36e5;
    if (!fresh) fetchWeather(s);
    if (c && c.lat === s.lat && c.lon === s.lon && c.day === dkey(d)) return c.w;
  }
  return madeUpWeather(dkey(d), season);
}
function fetchWeather(s) {
  if (fetching || typeof fetch !== 'function' || (typeof navigator !== 'undefined' && navigator.onLine === false))
    return;
  fetching = true;
  fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lon}&current=weather_code,wind_speed_10m`,
  )
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (!j?.current) return;
      const w = weatherFromCode(j.current.weather_code, j.current.wind_speed_10m);
      store.set('hq-weather', JSON.stringify({ lat: s.lat, lon: s.lon, at: Date.now(), day: dkey(new Date()), w }));
      if (w !== cur.weather) mapSky(true);
    })
    .catch(() => {})
    .finally(() => (fetching = false));
}
// everything the drawing needs, and what combat and festivals read
export function todaySky() {
  const d = new Date(now());
  if (labSky.hour != null) d.setHours(labSky.hour, 0, 0, 0);
  const so = seasonOf(d);
  if (labSky.season) Object.assign(so, { season: labSky.season, blend: 0 });
  const ph = dayPhase(d, !!sky().alwaysDay);
  const weather = weatherNow(d, so.season);
  return { ...so, ph, night: ph.phase === 'night', weather, date: d };
}
// the time of day alone, for the hero scene behind the player (scene.js): the Test lab's pinned hour and the
// Always daytime setting count, the way they do on the map
export function phaseNow() {
  const d = new Date(now());
  if (labSky.hour != null) d.setHours(labSky.hour, 0, 0, 0);
  return dayPhase(d, !!sky().alwaysDay);
}
export { festivalOn, weatherElement };

// ---------- the effects mask and the season layer ----------
let mask = null; // ImageData of art/world-fx.png (2000 x 1280)
let maskLoading = false;
const MW = 2000,
  MH = 1280;
let treePts = [],
  waterPts = [],
  seaPts = []; // sample points in map units
function loadMask() {
  if (mask || maskLoading) return;
  maskLoading = true;
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas');
    c.width = MW;
    c.height = MH;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    mask = g.getImageData(0, 0, MW, MH);
    buildMasks();
    seasonKey = '';
    mapSky(true);
  };
  im.onerror = () => (maskLoading = false);
  im.src = 'art/world-fx.png';
}
// a cheap stable hash of a pixel, 0..1
const ph01 = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// smooth value noise over the mask grid (cells of `sc` px), 0..1
function vn(x, y, sc, s) {
  const fx = x / sc,
    fy = y / sc,
    x0 = Math.floor(fx),
    y0 = Math.floor(fy),
    tx = fx - x0,
    ty = fy - y0;
  const sm = t => t * t * (3 - 2 * t);
  const a = ph01(x0, y0, s),
    b = ph01(x0 + 1, y0, s),
    c = ph01(x0, y0 + 1, s),
    d = ph01(x0 + 1, y0 + 1, s);
  const u = sm(tx),
    v = sm(ty);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function buildMasks() {
  const D = mask.data;
  treePts = [];
  waterPts = [];
  seaPts = [];
  for (let y = 4; y < MH; y += 6)
    for (let x = 4; x < MW; x += 6) {
      const i = (y * MW + x) * 4;
      // a tree's top edge, for fireflies
      if (D[i] === 255 && D[i - MW * 4 * 3] !== 255 && ph01(x, y, 3) < 0.5) treePts.push([x / 2, y / 2]);
      if (D[i + 2] === 255) {
        waterPts.push([x / 2, y / 2]);
        // open sea: water all around, far out
        let open = true;
        for (const [dx, dy] of [
          [-40, 0],
          [40, 0],
          [0, -40],
          [0, 40],
        ]) {
          const xx = x + dx,
            yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= MW || yy >= MH || D[(yy * MW + xx) * 4 + 2] !== 255) open = false;
        }
        if (open) seaPts.push([x / 2, y / 2]);
      }
    }
}
// the regions that do not get snow: the warm coast and the ash fields
const NO_SNOW = ['coast', 'ash'];
let regionCv = null;
function regionMask() {
  if (regionCv) return regionCv;
  const c = document.createElement('canvas');
  c.width = MW;
  c.height = MH;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(MW / 1000, MH / 640);
  g.fillStyle = '#fff';
  REGIONS.filter(r => NO_SNOW.includes(r.id)).forEach(r => g.fill(new Path2D(r.shape)));
  regionCv = c;
  return c;
}
// One season painted over the map: an RGBA layer the size of the mask.
function paintSeason(season, out) {
  const D = mask.data,
    o = out.data;
  const warm = regionMask().getContext('2d').getImageData(0, 0, MW, MH).data;
  const isT = i => D[i * 4] === 255,
    standing = i => D[i * 4] >= 85;
  const put = (i, r, g, b, a) => {
    o[i * 4] = r;
    o[i * 4 + 1] = g;
    o[i * 4 + 2] = b;
    o[i * 4 + 3] = a;
  };
  for (let y = 1; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const i = y * MW + x,
        R = D[i * 4],
        G = D[i * 4 + 1],
        B = D[i * 4 + 2];
      const n = vn(x, y, 22, 7),
        h = ph01(x, y, 11);
      if (season === 'winter') {
        if (warm[i * 4 + 3] > 0) {
          if (B === 255 && h < 0.04) put(i, 235, 245, 255, 120); // a little frost on the shore water
          continue;
        }
        if (G === 255) {
          // snow on open ground, thinner in patches so the grass shows through
          const t = n + (h - 0.5) * 0.25;
          if (t > 0.3) put(i, 240, 245, 252, t > 0.42 ? 225 : 150);
        } else if (R >= 85) {
          // snow on the top of whatever stands there: trees, roofs, mountains
          const above = i - MW,
            above2 = i - 2 * MW;
          const top = !standing(above) || D[above * 4] !== R;
          const near = top || (above2 >= 0 && (!standing(above2) || D[above2 * 4] !== R));
          if (top) put(i, 248, 250, 255, 235);
          else if (near && h < 0.7) put(i, 236, 242, 252, 200);
          else if (R === 255 && h < 0.08) put(i, 240, 245, 255, 170);
        } else if (B === 255) {
          // pale ice along the banks of rivers and lakes (land close on both sides), never out at sea
          const land = (dx, dy) => {
            const xx = x + dx,
              yy = y + dy;
            return xx >= 0 && yy >= 0 && xx < MW && yy < MH && D[(yy * MW + xx) * 4 + 2] !== 255;
          };
          const bank = land(-4, 0) || land(4, 0) || land(0, -4) || land(0, 4);
          const narrow = (land(-14, 0) && land(14, 0)) || (land(0, -14) && land(0, 14));
          if (bank && narrow && n + (h - 0.5) * 0.3 > 0.35) put(i, 222, 236, 246, 150);
        }
      } else if (season === 'spring') {
        if (isT(i)) {
          // some trees are in bloom, thick with pink; the rest stay green
          const bloom = vn(x, y, 16, 31);
          if (bloom > 0.5 && h < 0.16 + 0.2 * (bloom - 0.5))
            put(i, ...(h < 0.05 ? [255, 150, 196] : [255, 190, 216]), 235);
          else if (bloom > 0.5 && h < 0.2) put(i, 255, 236, 244, 220);
        } else if (G === 255) {
          if (h < 0.004) put(i, ...(h < 0.002 ? [255, 236, 120] : [250, 250, 255]), 230);
          else if (n > 0.6) put(i, 150, 230, 90, 30);
        }
      } else if (season === 'summer') {
        if (G === 255 && n > 0.62) put(i, 240, 214, 110, 34);
        else if (isT(i) && h < 0.02) put(i, 255, 240, 160, 60);
      } else if (season === 'autumn') {
        if (isT(i)) {
          // whole trees turn, each its own colour
          const k = vn(x, y, 14, 21);
          const col = k < 0.45 ? [226, 120, 40] : k < 0.8 ? [236, 178, 60] : [200, 70, 44];
          if (k > 0.22) put(i, ...col, 105);
        } else if (G === 255) {
          if (h < 0.006) put(i, 214, 110, 40, 220);
          else put(i, 210, 170, 70, Math.round(30 + 30 * n));
        }
      }
    }
}
let seasonKey = '';
const seasonLayers = {};
function seasonLayer(season) {
  if (seasonLayers[season]) return seasonLayers[season];
  const c = document.createElement('canvas');
  c.width = MW;
  c.height = MH;
  const g = c.getContext('2d'),
    o = g.createImageData(MW, MH);
  paintSeason(season, o);
  g.putImageData(o, 0, 0);
  return (seasonLayers[season] = c);
}
// ---------- the layers in the map ----------
function ensureLayers() {
  const st = $('mapStage');
  if (!st || $('mapSeason')) return;
  const svg = $('worldMap');
  const mkc = (id, w, h) => {
    const c = document.createElement('canvas');
    c.id = id;
    c.width = w;
    c.height = h;
    c.setAttribute('aria-hidden', 'true');
    st.insertBefore(c, svg);
    return c;
  };
  mkc('mapSeason', MW, MH);
  // a festival's decorations over Hearthstead's square (Pixel Lab, art/fest/deco_<id>.png)
  const deco = document.createElement('img');
  deco.id = 'mapDeco';
  deco.alt = '';
  deco.hidden = true;
  deco.setAttribute('aria-hidden', 'true');
  deco.draggable = false;
  st.insertBefore(deco, svg);
  const L = document.createElement('div');
  L.id = 'mapLight';
  L.setAttribute('aria-hidden', 'true');
  st.insertBefore(L, svg);
  mkc('mapGlow', 1000, 640);
  const v = $('mapView');
  const fx = document.createElement('canvas');
  fx.id = 'mapFx';
  fx.setAttribute('aria-hidden', 'true');
  v.insertBefore(fx, v.querySelector('.mapctl'));
  const tag = document.createElement('div');
  tag.id = 'skyTag';
  tag.className = 'skytag';
  v.appendChild(tag);
}
function dropLayers() {
  ['mapSeason', 'mapDeco', 'mapLight', 'mapGlow', 'mapFx', 'skyTag'].forEach(id => $(id)?.remove());
  stopLoop();
}
const painted = () => {
  try {
    return (store.get('hq-mapstyle') || settings.mapStyle || 'pixel') === 'pixel';
  } catch (e) {
    return true;
  }
};
// the light of the hour as a colour to multiply the map by
function lightColour(ph, weather) {
  const dim = { cloudy: 0.06, rain: 0.12, storm: 0.2, fog: 0.05, snow: 0.04 }[weather] || 0;
  // night: deep blue, dark enough to read as night, light enough to find everything
  const night = [92, 108, 168],
    dusk = [255, 170, 120],
    day = [255, 255, 255];
  const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
  let c = mix(day, night, ph.dark * 0.92);
  if (ph.warm) c = mix(c, dusk, ph.warm * 0.45);
  return mix(c, [150, 156, 170], dim * 2.2);
}
let cur = { weather: '', season: '', phase: '', night: false };
// draw the still parts (season, light, glows, the tag); force: even if nothing changed
export function mapSky(force) {
  if (!loaded) return;
  if (!on_()) {
    if ($('mapSeason')) dropLayers();
    return;
  }
  if (!$('v-map')?.classList.contains('on') && !force) return;
  ensureLayers();
  loadMask();
  const s = todaySky();
  const k = `${s.season}|${s.next}|${Math.round(s.blend * 8)}|${painted()}`;
  const art = painted();
  const sc = $('mapSeason');
  sc.hidden = !art || !mask;
  if (mask && art && (k !== seasonKey || force)) {
    seasonKey = k;
    const g = sc.getContext('2d');
    g.clearRect(0, 0, MW, MH);
    g.globalAlpha = 1 - s.blend * 0.6;
    g.drawImage(seasonLayer(s.season), 0, 0);
    if (s.blend > 0) {
      g.globalAlpha = s.blend;
      g.drawImage(seasonLayer(s.next), 0, 0);
    }
    g.globalAlpha = 1;
  }
  drawDeco(s.date);
  const [r, gg, b] = lightColour(s.ph, s.weather);
  $('mapLight').style.background = `rgb(${r},${gg},${b})`;
  drawGlows(s);
  cur = { weather: s.weather, season: s.season, phase: s.ph.phase, night: s.night, ph: s.ph };
  const el = flag('seasons') ? weatherElement(s.weather, s.night) : '';
  const icon = { clear: s.night ? '☾' : '☀', cloudy: '☁', rain: '☂', storm: '⚡', snow: '❄', windy: '≋', fog: '〰' }[
    s.weather
  ];
  $('skyTag').innerHTML =
    `<span>${icon} ${esc(skyLine(s.weather, s.ph, WORLD_NAME))} · ${SEASON_NAME[s.season]}${el ? ` · <b>${esc(ELNAME[el])} +15%</b>` : ''}</span><button type="button" data-mapmotion aria-pressed="${motionOk()}" title="Map motion">${motionWanted() ? 'Motion on' : 'Motion off'}</button>`;
  startLoop();
}
// Where the decorations stand: the most open ground (no buildings, trees or water, from the effects mask) close
// to Hearthstead, so posts and the bonfire never sit on a roof. Worked out once the mask has loaded.
let decoAt = null;
// the picture's size on the map in units: 160 x 128 px drawn at three quarters of the map's 4 px per unit
const DW = 30,
  DH = 24;
function decoSpot() {
  if (decoAt || !mask) return decoAt;
  const P = PLACE.hearth,
    D = mask.data;
  const box = (typeof LMBOX !== 'undefined' && LMBOX.hearth) || [P.x - 16, P.y - 16, P.x + 16, P.y + 16];
  const tx = (box[0] + box[2]) / 2,
    ty = (box[1] + box[3]) / 2;
  // the nearest spot that is nine tenths open; failing that, the most open one
  let best = null,
    near = null;
  for (let dy = -50; dy <= 50; dy += 2)
    for (let dx = -60; dx <= 60; dx += 2) {
      const cx = tx + dx,
        cy = ty + dy;
      let open = 0,
        n = 0;
      for (let y = cy - DH / 2; y <= cy + DH / 2; y += 1.5)
        for (let x = cx - DW / 2; x <= cx + DW / 2; x += 1.5) {
          const mx = Math.round(x * 2),
            my = Math.round(y * 2);
          n++;
          if (mx >= 0 && my >= 0 && mx < MW && my < MH && D[(my * MW + mx) * 4 + 1] === 255) open++;
        }
      const f = open / n,
        dist = Math.hypot(dx, dy);
      if (f >= 0.9 && (!near || dist < near[0])) near = [dist, cx, cy];
      if (!best || f > best[0]) best = [f, cx, cy];
    }
  best = near || best;
  decoAt = best ? [best[1], best[2]] : null;
  return decoAt;
}
function drawDeco(d) {
  const im = $('mapDeco'),
    f = flag('seasons') && painted() ? festivalOn(d, settings) : null,
    P = PLACE.hearth;
  if (!im || !f || !P) {
    if (im) im.hidden = true;
    return;
  }
  const spot = decoSpot();
  if (!spot) {
    im.hidden = true;
    return;
  }
  const [cx, cy] = spot;
  const src = `art/fest/deco_${f.id}.png`;
  if (im.getAttribute('src') !== src) im.src = src;
  // in per cent of the stage, which is laid out at the zoomed size
  Object.assign(im.style, {
    left: ((cx - DW / 2) / 10).toFixed(3) + '%',
    top: (((cy - DH / 2) / 640) * 100).toFixed(3) + '%',
    width: DW / 10 + '%',
    height: (DH / 640) * 100 + '%',
  });
  im.hidden = false;
}
const ELNAME = {
  fire: 'Fire',
  leaf: 'Leaf',
  water: 'Water',
  stone: 'Stone',
  storm: 'Storm',
  light: 'Light',
  shadow: 'Shadow',
};
// warm lights in the towns at night, softer at the landmarks
function drawGlows(s) {
  const c = $('mapGlow'),
    g = c.getContext('2d');
  g.clearRect(0, 0, 1000, 640);
  const k = s.ph.phase === 'night' ? 1 : s.ph.phase === 'dusk' || s.ph.phase === 'dawn' ? s.ph.dark : 0;
  c.hidden = k <= 0.05;
  if (c.hidden) return;
  // the festival's lanterns glow too
  const dk = $('mapDeco');
  if (dk && !dk.hidden && decoAt) {
    const [x, y] = decoAt,
      gr = g.createRadialGradient(x, y, 0, x, y, 24);
    gr.addColorStop(0, `rgba(255,190,100,${0.55 * k})`);
    gr.addColorStop(1, 'rgba(255,160,70,0)');
    g.fillStyle = gr;
    g.fillRect(x - 24, y - 24, 48, 48);
  }
  PLACES.forEach(p => {
    const box = (typeof LMBOX !== 'undefined' && LMBOX[p.id]) || [p.x - 10, p.y - 14, p.x + 10, p.y + 4];
    const cx = (box[0] + box[2]) / 2,
      cy = box[1] + (box[3] - box[1]) * 0.62,
      r = (p.k === 'town' ? 1.15 : p.k === 'mark' ? 0.75 : 0.5) * Math.max(14, (box[2] - box[0]) * 0.9);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(255,190,90,${0.75 * k})`);
    gr.addColorStop(0.35, `rgba(255,150,60,${0.35 * k})`);
    gr.addColorStop(1, 'rgba(255,140,50,0)');
    g.fillStyle = gr;
    g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    // a few lit windows
    if (p.k === 'town')
      for (let n = 0; n < 6; n++) {
        const wx = box[0] + (box[2] - box[0]) * (0.2 + 0.6 * ph01(n, p.x, 1)),
          wy = box[1] + (box[3] - box[1]) * (0.45 + 0.4 * ph01(n, p.y, 2));
        g.fillStyle = `rgba(255,226,140,${0.9 * k})`;
        g.fillRect(Math.round(wx * 4) / 4, Math.round(wy * 4) / 4, 0.75, 0.75);
      }
  });
}

// ---------- motion ----------
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionWanted = () => store.get('hq-mapmotion') !== 'off';
const motionOk = () => motionWanted() && !reduce();
let raf = 0,
  last = 0,
  t0 = 0,
  parts = [],
  partKey = '',
  flash = 0,
  nextFlash = 0;
const visible = () =>
  on_() &&
  !$('mapView')?.classList.contains('in3d') &&
  $('v-map')?.classList.contains('on') &&
  document.visibilityState !== 'hidden' &&
  !!$('mapFx');
let retry = 0;
function startLoop() {
  if (raf || !motionOk()) {
    if (!motionOk()) clearFx();
    return;
  }
  // the map tab may be switching in right now: look again shortly
  if (!visible()) {
    clearTimeout(retry);
    if (on_()) retry = setTimeout(() => visible() && startLoop(), 400);
    return;
  }
  last = 0;
  raf = requestAnimationFrame(frame);
}
function stopLoop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
function clearFx() {
  const c = $('mapFx');
  if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
}
// the map camera, read from the stage's translate and laid-out width: screen = map * s + (x, y)
function camNow() {
  const st = $('mapStage'),
    m = /translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/.exec(st?.style.transform || ''),
    s = parseFloat(st?.style.width) / 1000;
  return m && s > 0 ? { x: +m[1], y: +m[2], s } : { x: 0, y: 0, s: 1 };
}
const rnd = (a, b) => a + Math.random() * (b - a);
function frame(ts) {
  raf = 0;
  if (!visible() || !motionOk()) return clearFx();
  raf = requestAnimationFrame(frame);
  if (last && ts - last < 32) return; // about 30 a second
  const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0.033;
  last = ts;
  if (!t0) t0 = ts;
  const t = (ts - t0) / 1000;
  const c = $('mapFx'),
    v = $('mapView'),
    dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = v.clientWidth,
    H = v.clientHeight;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const cam = camNow();
  const w = cur.weather,
    wind = WIND[w] ?? 0.3,
    // the wind blows from the west, a little from the north, and swells in gusts
    gust = 0.6 + 0.4 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1),
    wx = (40 + 220 * wind) * (0.7 + 0.5 * gust),
    wy = 18 * wind;
  const key = `${w}|${cur.season}|${cur.phase}|${W}x${H}`;
  if (key !== partKey) {
    partKey = key;
    parts = spawnAll(W, H);
  }
  // map-anchored things: cloud shadows, glints, fireflies, stars
  const mx = x => x * cam.s + cam.x,
    my = y => y * cam.s + cam.y;
  for (const p of parts) {
    if (p.k === 'cloud') {
      p.x += (wx * 0.08 * dt) / 1;
      if (p.x - p.r > 1000) p.x = -p.r;
      const sx = mx(p.x),
        sy = my(p.y),
        r = p.r * cam.s;
      if (sx + r < 0 || sx - r > W || sy + r < 0 || sy - r > H) continue;
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, `rgba(20,30,50,${p.a})`);
      gr.addColorStop(1, 'rgba(20,30,50,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(sx, sy, r, r * 0.6, 0, 0, Math.PI * 2);
      g.fill();
    } else if (p.k === 'glint' || p.k === 'star' || p.k === 'fly' || p.k === 'ripple') {
      const life = (t + p.ph) % p.per,
        f = Math.sin((life / p.per) * Math.PI);
      if (life < dt * 1.5) {
        // a new spot each time it comes back
        const src = p.k === 'fly' ? treePts : p.k === 'star' ? seaPts : waterPts;
        if (src.length) [p.x, p.y] = src[(Math.random() * src.length) | 0];
      }
      let sx = mx(p.x),
        sy = my(p.y);
      if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
      if (p.k === 'glint') {
        const z = Math.max(1.5, cam.s * 0.6);
        g.fillStyle = `rgba(255,255,255,${0.8 * f})`;
        g.fillRect(sx - z, sy, z * 2, z * 0.5);
        g.fillRect(sx - z * 0.25, sy - z * 0.5, z * 0.5, z * 1.5);
      } else if (p.k === 'ripple') {
        g.strokeStyle = `rgba(220,235,255,${0.6 * (1 - life / p.per)})`;
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(
          sx,
          sy,
          (1 + 3 * (life / p.per)) * Math.max(1, cam.s * 0.5),
          (0.5 + 1.5 * (life / p.per)) * Math.max(1, cam.s * 0.5),
          0,
          0,
          Math.PI * 2,
        );
        g.stroke();
      } else if (p.k === 'star') {
        g.fillStyle = `rgba(255,255,240,${0.9 * f})`;
        const z = 1.5;
        g.fillRect(sx - z * 1.5, sy - z * 0.25, z * 3, z * 0.5);
        g.fillRect(sx - z * 0.25, sy - z * 1.5, z * 0.5, z * 3);
      } else {
        sx += Math.sin(t * 1.3 + p.ph) * 4;
        sy += Math.cos(t * 1.1 + p.ph) * 3;
        const gr = g.createRadialGradient(sx, sy, 0, sx, sy, 6);
        gr.addColorStop(0, `rgba(230,255,140,${0.9 * f})`);
        gr.addColorStop(1, 'rgba(230,255,140,0)');
        g.fillStyle = gr;
        g.fillRect(sx - 6, sy - 6, 12, 12);
      }
    }
  }
  // screen things: fog, rain, snow, petals, wind streaks
  for (const p of parts) {
    if (p.k === 'fog') {
      p.x += wx * 0.05 * dt;
      if (p.x - p.r > W) p.x = -p.r;
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      gr.addColorStop(0, 'rgba(235,240,245,.38)');
      gr.addColorStop(1, 'rgba(235,240,245,0)');
      g.fillStyle = gr;
      g.fillRect(p.x - p.r, p.y - p.r, 2 * p.r, 2 * p.r);
    } else if (p.k === 'rain') {
      p.x += (wx * 1.4 + 40) * dt;
      p.y += p.v * dt;
      if (p.y > H || p.x > W + 20) Object.assign(p, { x: rnd(-60, W), y: rnd(-40, 0) });
      const len = p.l,
        sl = (wx * 1.4 + 40) / p.v;
      g.strokeStyle = 'rgba(205,220,255,.75)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - sl * len, p.y - len);
      g.stroke();
    } else if (p.k === 'snow') {
      p.x += (wx * 0.35 + Math.sin(t * p.f + p.ph) * 14) * dt;
      p.y += p.v * dt;
      if (p.y > H + 4) Object.assign(p, { x: rnd(-40, W), y: -4 });
      if (p.x > W + 4) p.x = -4;
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.fillRect(Math.round(p.x), Math.round(p.y), p.z, p.z);
    } else if (p.k === 'leaf') {
      p.x += (wx * 0.6 + 10) * dt;
      p.y += (p.v + Math.sin(t * 2 + p.ph) * 20) * dt;
      if (p.x > W + 10 || p.y > H + 10) Object.assign(p, { x: rnd(-60, -5), y: rnd(0, H * 0.8) });
      const sp = Math.abs(Math.sin(t * 3 + p.ph));
      g.fillStyle = p.c;
      g.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, Math.round(3 * sp)), 2);
    } else if (p.k === 'streak') {
      // a wisp: a soft, tapered curl of air that fades in, drifts with the wind and fades out
      p.age += dt;
      if (p.age > p.life) Object.assign(p, newStreak(W, H));
      p.x += Math.min(120, wx * 0.45 + 25) * dt;
      p.y += wy * 0.5 * dt;
      const fade = Math.sin((p.age / p.life) * Math.PI) ** 1.5;
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const f = k / 24,
          x = p.x - p.len * (1 - f);
        // a gentle wave along its length, and at the head a small curl for some of them
        let y = p.y + Math.sin(x / p.wl + p.ph + p.age * 0.8) * p.amp;
        let xx = x;
        if (p.loop && f > 0.8) {
          const c = (f - 0.8) / 0.2;
          xx += Math.sin(c * Math.PI * 1.6) * p.amp * 1.2;
          y -= (1 - Math.cos(c * Math.PI * 1.6)) * p.amp * 0.9;
        }
        pts.push([xx, y]);
      }
      const gr = g.createLinearGradient(p.x - p.len, 0, p.x, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.55, `rgba(255,255,255,${0.7 * fade})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = gr;
      for (const [lw, al] of [
        [5, 0.25],
        [1.6, 1],
      ]) {
        g.globalAlpha = al;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(...pts[0]);
        for (let k = 1; k < pts.length - 1; k++) {
          const mxp = (pts[k][0] + pts[k + 1][0]) / 2,
            myp = (pts[k][1] + pts[k + 1][1]) / 2;
          g.quadraticCurveTo(pts[k][0], pts[k][1], mxp, myp);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  // lightning: a soft flash every 10 to 20 seconds, no strobe
  if (w === 'storm') {
    if (!nextFlash) nextFlash = t + rnd(10, 20);
    if (t > nextFlash) {
      flash = 1;
      nextFlash = t + rnd(10, 20);
    }
    if (flash > 0) {
      g.fillStyle = `rgba(235,240,255,${0.32 * flash})`;
      g.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 3);
    }
  }
}
function newStreak(W, H) {
  return {
    k: 'streak',
    x: rnd(-W * 0.2, W * 0.9),
    y: rnd(H * 0.05, H * 0.95),
    len: rnd(90, 170),
    amp: rnd(3, 7),
    wl: rnd(18, 32),
    life: rnd(4, 6.5),
    ph: rnd(0, 6),
    loop: Math.random() < 0.45,
    age: 0,
  };
}
// the moving things for today's weather, season and hour; counts scale with the view's area
function spawnAll(W, H) {
  const area = (W * H) / 1e5,
    out = [],
    w = cur.weather,
    nightish = cur.phase === 'night' || cur.phase === 'dusk';
  const n = k => Math.max(1, Math.round(k * area));
  const add = (count, f) => {
    for (let i = 0; i < count; i++) out.push(f(i));
  };
  const windy = w === 'windy' || w === 'storm';
  add(windy ? n(1.4) : n(0.6), () => {
    const p = newStreak(W, H);
    p.age = rnd(0, p.life);
    return p;
  });
  if (w === 'rain' || w === 'storm')
    add(Math.min(220, n(w === 'storm' ? 30 : 20)), () => ({
      k: 'rain',
      x: rnd(-60, W),
      y: rnd(-H, H),
      v: rnd(420, 620),
      l: rnd(7, 13),
    }));
  if (w === 'snow')
    add(Math.min(150, n(14)), () => ({
      k: 'snow',
      x: rnd(0, W),
      y: rnd(0, H),
      v: rnd(18, 45),
      z: Math.random() < 0.3 ? 3 : 2,
      f: rnd(0.6, 1.6),
      ph: rnd(0, 6),
    }));
  if (w === 'fog') add(6, () => ({ k: 'fog', x: rnd(0, W), y: rnd(0, H), r: rnd(160, 300) }));
  if (w === 'cloudy' || w === 'rain' || w === 'storm' || w === 'windy')
    add(w === 'windy' ? 5 : 8, () => ({
      k: 'cloud',
      x: rnd(0, 1000),
      y: rnd(0, 640),
      r: rnd(70, 140),
      a: w === 'windy' ? 0.14 : 0.22,
    }));
  if (cur.season === 'spring' || cur.season === 'autumn')
    add(windy ? n(1.6) : n(0.7), () => ({
      k: 'leaf',
      x: rnd(-60, W),
      y: rnd(0, H),
      v: rnd(8, 25),
      ph: rnd(0, 6),
      c:
        cur.season === 'spring'
          ? Math.random() < 0.6
            ? '#ffc0dc'
            : '#fff4fa'
          : ['#d6602a', '#e8a830', '#b0342a'][(Math.random() * 3) | 0],
    }));
  if (waterPts.length && w !== 'fog')
    add(w === 'rain' || w === 'storm' ? 0 : 40, () => ({ k: 'glint', x: 0, y: 0, per: rnd(1.5, 3.5), ph: rnd(0, 4) }));
  if (waterPts.length && (w === 'rain' || w === 'storm'))
    add(60, () => ({ k: 'ripple', x: 0, y: 0, per: rnd(0.6, 1.2), ph: rnd(0, 2) }));
  if (nightish && cur.season === 'summer' && treePts.length && w !== 'rain' && w !== 'storm')
    add(40, () => ({ k: 'fly', x: 0, y: 0, per: rnd(2, 4), ph: rnd(0, 4) }));
  if (cur.phase === 'night' && seaPts.length && (w === 'clear' || w === 'windy'))
    add(30, () => ({ k: 'star', x: 0, y: 0, per: rnd(2, 5), ph: rnd(0, 5) }));
  // the sample points are picked when each first shows
  out.forEach(p => {
    const src =
      p.k === 'fly' ? treePts : p.k === 'star' ? seaPts : p.k === 'glint' || p.k === 'ripple' ? waterPts : null;
    if (src?.length) [p.x, p.y] = src[(Math.random() * src.length) | 0];
  });
  return out;
}

// ---------- Admin: where home is ----------
function drawAdmin(body) {
  const s = sky();
  if (body.dataset.drawn === JSON.stringify(s)) return;
  body.dataset.drawn = JSON.stringify(s);
  body.innerHTML = `<p class="sub">The map follows the real calendar and clock. With your town set, it also shows the real weather outside (from the free Open-Meteo service; only the town's rough position is sent). Without one, the weather is made up each day to suit the season.</p>
  <form class="row" id="skyFind"><label>Your town <input id="skyTown" value="${esc(s.town || '')}" placeholder="e.g. Portland"></label><button class="go">Find</button></form>
  <div id="skyHits"></div>
  ${s.lat != null ? `<p class="sub">Home: <b>${esc(s.town || '')}</b> (${(+s.lat).toFixed(2)}, ${(+s.lon).toFixed(2)}).</p>` : ''}
  <label class="row"><input type="checkbox" data-skyset="real" ${s.real !== false ? 'checked' : ''}> Use the real weather at home</label>
  <label class="row"><input type="checkbox" data-skyset="alwaysDay" ${s.alwaysDay ? 'checked' : ''}> Always daytime on the map and behind the hero (no night)</label>`;
}
function saveSky(o) {
  setSettings({ ...settings, sky: { ...sky(), ...o } });
  setDoc(doc(fs, 'meta', 'settings'), settings)
    .then(() => toast('Saved'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
  mapSky(true);
  window.dispatchEvent(new Event('hq-sky'));
}

export function init() {
  feature('livemap', 'Map: seasons, weather, day and night, and things moving in the wind (plan 31)');
  adminCard('aSky', 'Map weather and seasons', drawAdmin);
  onRender(() => mapSky(), { view: 'map' });
  addEventListener('hashchange', () => setTimeout(() => on_() && mapSky(), 60));
  document.addEventListener('visibilitychange', () =>
    document.visibilityState === 'visible' ? mapSky(true) : stopLoop(),
  );
  if (typeof matchMedia === 'function')
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => mapSky(true));
  // the hour moves on: redraw the light every few minutes
  setInterval(() => on_() && mapSky(), 5 * 60e3);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-mapmotion]')) {
      store.set('hq-mapmotion', motionWanted() ? 'off' : 'on');
      stopLoop();
      clearFx();
      mapSky(true);
      if (reduce() && motionWanted()) toast('This device asks for less motion, so the map stays still');
      return;
    }
    const hit = e.target.closest('[data-skyhit]');
    if (hit && isOwner) {
      const [lat, lon, ...n] = hit.dataset.skyhit.split('|');
      saveSky({ lat: +lat, lon: +lon, town: n.join('|') });
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'skyFind') return;
    e.preventDefault();
    const q = $('skyTown').value.trim();
    if (!q) return;
    fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5`)
      .then(r => r.json())
      .then(j => {
        const hits = j.results || [];
        $('skyHits').innerHTML = hits.length
          ? hits
              .map(h => {
                const n = [h.name, h.admin1, h.country].filter(Boolean).join(', ');
                return `<button type="button" class="qb ghost" data-skyhit="${h.latitude.toFixed(2)}|${h.longitude.toFixed(2)}|${esc(n)}">${esc(n)}</button>`;
              })
              .join(' ')
          : '<p class="sub">No town by that name.</p>';
      })
      .catch(() => toast('Could not look that up (offline?)'));
  });
  document.addEventListener('change', e => {
    const k = e.target.dataset?.skyset;
    if (k && isOwner) saveSky({ [k]: e.target.checked });
  });
  // Test lab: pin the season, the weather and the hour on this tab
  labCard(
    'Map sky (plan 31)',
    `<div class="row">${['winter', 'spring', 'summer', 'autumn', ''].map(s => `<button data-labact="sky-s-${s || 'real'}">${s || 'Real season'}</button>`).join('')}</div>
     <div class="row">${['clear', 'cloudy', 'rain', 'storm', 'snow', 'windy', 'fog', ''].map(w => `<button data-labact="sky-w-${w || 'real'}">${w || 'Real weather'}</button>`).join('')}</div>
     <div class="row">${[7, 12, 18, 22, ''].map(h => `<button data-labact="sky-h-${h === '' ? 'real' : h}">${h === '' ? 'Real hour' : h + ':00'}</button>`).join('')}</div>`,
  );
  ['winter', 'spring', 'summer', 'autumn', 'real'].forEach(s =>
    labAct('sky-s-' + s, () => ((labSky.season = s === 'real' ? '' : s), mapSky(true))),
  );
  ['clear', 'cloudy', 'rain', 'storm', 'snow', 'windy', 'fog', 'real'].forEach(w =>
    labAct('sky-w-' + w, () => ((labSky.weather = w === 'real' ? '' : w), mapSky(true))),
  );
  [7, 12, 18, 22, 'real'].forEach(h =>
    labAct(
      'sky-h-' + h,
      () => ((labSky.hour = h === 'real' ? null : h), mapSky(true), window.dispatchEvent(new Event('hq-sky'))),
    ),
  );
}
