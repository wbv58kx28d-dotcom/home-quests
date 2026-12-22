// Home Quests: the 3D map in the Map tab (docs/plans/66-map-3d.md). Behind feature('map3d'), which travel.js registers.
// map3d.js draws the land; this file opens and closes it, runs its clock and says where a spot on the map lands on
// screen. travel.js keeps the camera (cam) and draws the hero, trails, monsters and labels over either map.
import { $ } from './util.js';
import { feature, flag, labAct, labCard } from './core.js';
import { MIST } from './map3d-land.js';
import { todaySky } from './livemap.js';

export const REGIONS_3D = ['vale', 'wood']; // the regions art-src/build3d.py has made
export const CLOSE_3D = 3.6; // how close it opens, in CSS px a map unit
const STRIP = 30, // how much of the neighbours shows past the border, in map units (build3d.py)
  HOUR = { dawn: 'dusk', day: 'day', dusk: 'dusk', night: 'night' },
  SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const local = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {}
  return null;
};
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = () => reduce() || local('hq-mapmotion') === 'off';

let view = null, // the region on screen
  opening = '', // the region being loaded
  failed = false,
  losses = 0,
  leaving = 0;
export const view3 = () => view;
export const can3 = region => flag('map3d') && !failed && REGIONS_3D.includes(region);

// Shows a region, or with '' puts the 3D map away. redraw() runs once the region is up, or when it could not open.
export function show3(region, redraw) {
  if (region === (view?.region || opening)) return;
  close3();
  if (!region) return;
  opening = region;
  $('mapView').classList.add('in3d', 'wait3d');
  const canvas = document.createElement('canvas');
  canvas.id = 'map3d';
  canvas.setAttribute('aria-hidden', 'true');
  $('mapView').prepend(canvas);
  import('./map3d.js')
    .then(async js => {
      const map = await js.createMap(canvas, `art/map3d/${region}`);
      if (opening !== region || !canvas.isConnected) return map.close();
      opening = '';
      view = start(region, canvas, map, js.axes, redraw);
      $('mapView').classList.remove('wait3d');
      redraw(true);
    })
    .catch(e => {
      if (opening !== region) return;
      console.warn('3D map:', e.message);
      giveUp(redraw);
    });
}
// The painted map is the fallback for the rest of this visit.
function giveUp(redraw) {
  failed = true;
  close3();
  const p = document.createElement('p');
  p.id = 'map3dNote';
  p.setAttribute('role', 'status');
  p.textContent = "The 3D map can't open on this device, so here is the painted one.";
  $('mapTop').append(p);
  setTimeout(() => p.remove(), 9000);
  redraw(true);
}
export function close3() {
  opening = '';
  view?.stop();
  view = null;
  $('map3d')?.remove();
  $('map3dFps')?.remove();
  $('mapView')?.classList.remove('in3d', 'wait3d');
}

function start(region, canvas, map, axes, redraw) {
  const { D, land, st } = map,
    host = $('mapView');
  let px = 1, // CSS px an art pixel
    tall = 0, // the canvas's height, CSS px
    raf = 0,
    last = 0,
    dirty = true,
    moved = 0,
    slow = 0,
    drawnAt = 1, // the zoom the overlay was last drawn at
    fogKey = '',
    ends = false,
    frames = [];
  st.yaw = Math.PI / 4;
  let ax = axes(st.yaw);

  const size = () => {
    const dpr = devicePixelRatio || 1,
      n = Math.max(1, Math.round(dpr * 1.35)), // one art pixel is a whole number of screen pixels
      w = Math.ceil((host.clientWidth * dpr) / n),
      h = Math.ceil((host.clientHeight * dpr) / n);
    if (!w || !h) return false;
    if (w !== st.w || h !== st.h || px !== n / dpr) {
      px = n / dpr;
      map.resize(w, h);
      canvas.style.width = `${w * px}px`;
      canvas.style.height = `${h * px}px`;
      tall = h * px;
      dirty = true;
    }
    return true;
  };
  // the ground, or the deck of a bridge
  const ground = (x, z) => {
    for (const b of map.bridges) {
      const c = Math.cos(b.rot),
        s = Math.sin(b.rot),
        dx = x - b.mid[0],
        dz = z - b.mid[1],
        t = (dx * c - dz * s) / b.len + 0.5;
      if (t > 0 && t < 1 && Math.abs(dx * s + dz * c) < 3) return b.arch(t);
    }
    return Math.max(0, land.height(x, z));
  };
  // a map spot on the flat screen plane, before zoom and pan
  const plane = (x, y, h) => {
    const p = [x - D.x, h ?? ground(x - D.x, y - D.y), y - D.y],
      dot = a => a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
    return [dot(ax.right), -dot(ax.up)];
  };
  // the map spot at a point of that plane, for ground about 3 units up
  const spot = (a, b) => {
    const c = ax.right[0],
      s = -ax.right[2],
      e = (b + 3 * ax.up[1]) / ax.back[1];
    return [c * a + s * e + D.x, -s * a + c * e + D.y];
  };
  const sky = () => {
    const s = flag('livemap') ? todaySky() : null;
    map.set('time', HOUR[s?.ph.phase] || 'day');
    map.set('season', s ? Math.max(0, SEASONS.indexOf(s.season)) : 1);
    st.calm = still();
    dirty = true;
  };
  const shown = () => $('v-map').classList.contains('on') && document.visibilityState !== 'hidden';
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!shown() || !size()) {
      last = 0;
      return;
    }
    const gap = last ? now - last : 16,
      meter = $('map3dFps'),
      quick = dirty || now - moved < 300;
    if (!quick && st.calm) return;
    // the wind and water move a few times a second, so 30 pictures a second is plenty until she moves the map
    if (!quick && !meter && gap < 30) return;
    if (!last) st.t += 0.016;
    else st.t += Math.min(0.1, gap / 1000);
    last = now;
    if (dirty) moved = now;
    dirty = false;
    map.draw();
    if (gap < 1000) frames.push(gap);
    if (frames.length < 45) return;
    const mean = frames.reduce((a, b) => a + b) / frames.length;
    if (meter)
      meter.textContent = `${Math.round(1000 / mean)} fps · ${st.w}x${st.h}${st.mirror ? '' : ' · no reflections'}`;
    // too slow for two counts running: leave out the water's reflections
    slow = mean > 42 ? slow + 1 : 0;
    if (slow > 1) st.mirror = false;
    frames = [];
  }
  const wake = () => {
    last = 0;
    if (shown()) sky();
  };
  const lost = e => {
    e.preventDefault();
    if (ends) return;
    if (++losses > 2) return giveUp(redraw);
    close3(); // iPhones take the drawing back from a page left in the background: open it again
    redraw(true);
  };
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', wake);
  const clock = setInterval(sky, 60e3);
  meterOn();
  size();
  sky();
  raf = requestAnimationFrame(frame);

  return {
    region,
    min: () => Math.max(1.2, Math.min(host.clientWidth / 420, 2.4)),
    max: 9,
    tilt: ax.back[1],
    inside: (x, y) => x > D.x && y > D.y && x < D.x + D.w && y < D.y + D.h && land.mistAt(x - D.x, y - D.y) < MIST,
    plane,
    spot,
    // a town's shop buildings: which shop, where on the map, and how high its sign goes
    shops: map.shops.map(s => ({ ...s, x: s.x + D.x, y: s.z + D.y })),
    sky,
    // the camera moved: keeps it over the region, then moves the picture and the overlay together
    place(cam) {
      size();
      const w = host.clientWidth / 2,
        h = host.clientHeight / 2,
        [x, y] = spot((w - cam.x) / cam.s, (h - cam.y) / cam.s),
        x1 = Math.min(D.x + D.w - STRIP, Math.max(D.x + STRIP, x)),
        y1 = Math.min(D.y + D.h - STRIP, Math.max(D.y + STRIP, y));
      if (x1 !== x || y1 !== y) {
        const [a, b] = plane(x1, y1, 3);
        cam.x = w - a * cam.s;
        cam.y = h - b * cam.s;
      }
      st.S = cam.s / px;
      st.org = [Math.round(cam.x / px), Math.round((tall - cam.y) / px)];
      const stage = $('mapStage').style;
      stage.width = '1000px';
      stage.height = '640px';
      stage.transform = `translate(${st.org[0] * px}px,${tall - st.org[1] * px}px) scale(${cam.s / drawnAt})`;
      dirty = true;
    },
    // the overlay is about to be drawn for this zoom
    drawn(cam) {
      drawnAt = cam.s;
      this.place(cam);
    },
    turn(by) {
      st.yaw += (by * Math.PI) / 4;
      ax = axes(st.yaw);
      dirty = true;
    },
    // light mist over land she hasn't been to: holes are circles [x, y, r] in map units, null for none anywhere
    mist(holes) {
      const key = JSON.stringify(holes);
      if (key === fogKey) return;
      fogKey = key;
      const c = document.createElement('canvas'),
        w = (c.width = Math.ceil(D.w / 4)),
        h = (c.height = Math.ceil(D.h / 4)),
        g = c.getContext('2d', { willReadFrequently: true });
      if (holes) {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'destination-out';
        for (const [x, y, r] of holes) {
          const q = [(x - D.x) / 4, (y - D.y) / 4],
            f = g.createRadialGradient(...q, r / 8, ...q, r / 4);
          f.addColorStop(0, '#000');
          f.addColorStop(1, '#0000');
          g.fillStyle = f;
          g.fillRect(0, 0, w, h);
        }
      }
      const a = g.getImageData(0, 0, w, h).data;
      map.mist(
        Uint8Array.from({ length: w * h }, (_, i) => a[i * 4 + 3]),
        w,
        h,
      );
      dirty = true;
    },
    stop() {
      ends = true;
      cancelAnimationFrame(raf);
      clearInterval(clock);
      document.removeEventListener('visibilitychange', wake);
      map.close();
    },
  };
}
// frames a second in the map's corner, kept on this device until it is turned off in the Test lab
function meterOn() {
  const on = local('hq-map3dfps') === 'on';
  if (!on || !view3) $('map3dFps')?.remove();
  if (!on || $('map3dFps')) return;
  const p = document.createElement('p');
  p.id = 'map3dFps';
  p.textContent = 'Counting…';
  $('mapTop').append(p);
}

// redraw: draws the Map tab again
export function init(redraw) {
  feature(
    'map3d',
    'The map in 3D: Emberhollow Vale and Whisperwood drawn as real land you can turn. Other regions stay painted for now',
  );
  // Leaving the tab gives the drawing back after a while: iPhones allow only a few at once.
  addEventListener('hashchange', () => {
    clearTimeout(leaving);
    setTimeout(() => {
      if (!$('v-map').classList.contains('on')) return;
      if (view) view.sky();
      else if (!opening && flag('map3d')) redraw();
    }, 60);
    if (!view) return;
    leaving = setTimeout(() => {
      if (!$('v-map').classList.contains('on')) close3();
    }, 15e3);
  });
  addEventListener('hq-sky', () => view?.sky());
  document.addEventListener('click', e => {
    if (e.target.closest('[data-mapmotion]')) setTimeout(() => view?.sky(), 0);
  });
  labCard(
    'Map in 3D (plan 66)',
    `<p class="sub">Turn on "The map in 3D" under Features in this tab, then open the Map while the hero is in Emberhollow Vale or Whisperwood.</p>
     <div class="row"><button data-labact="m3-fps">Show or hide frames a second</button></div>`,
  );
  labAct('m3-fps', () => {
    local('hq-map3dfps', local('hq-map3dfps') === 'on' ? 'off' : 'on');
    if (view) meterOn();
  });
}
