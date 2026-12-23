// Map editor (owner only): move and add places, trails, props, monster spots and quest markers.
// Edits live in a draft (Firestore meta/worlddraft) and preview over the current art. Publish sends world.js
// to the map-publish branch, where a GitHub Action re-renders the art (art-src/build.py) and puts it all on main.
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { MAT_TIER, SPOTS } from './gather-rules.js';
import { STAT_N, WORKOUT_STATS, withStat } from './req-rules.js';
import { DEF_ART, parseImport, setReq, worldText } from './editor-rules.js';
import { QM_CAP } from './travel-rules.js';

const S = 4; // world.webp px per map unit (build.py S)
const REPO = 'wbv58kx28d-dotcom/home-quests',
  BRANCH = 'map-publish',
  GH = 'https://api.github.com';
const TOKEN_KEY = 'hq-ghtoken';
const $ = id => document.getElementById(id);
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const clone = o => JSON.parse(JSON.stringify(o));
const rid = () => Math.random().toString(36).slice(2, 8);
// a quest marker's arrival bonus caps, from the game's settings (decided 2026-12-16)
const qmCap = () => {
  const c = ctx?.qmCap?.() || {};
  return { xp: +(c.xp ?? QM_CAP.xp) || 0, gold: +(c.gold ?? QM_CAP.gold) || 0 };
};
const KINDS = { town: 'Settlement', mark: 'Landmark', camp: 'Camp' };
// sprites a place can use (art-src/sprites/<name>.png): every landmark take, plus small buildings
const PLACE_ART = [
  'hearth_1',
  'hearth_2',
  'moss_1',
  'moss_2',
  'moss_3',
  'moss_4',
  'brine_1',
  'brine_2',
  'brine_3',
  'brine_4',
  'cross_1',
  'cross_2',
  'cross_11',
  'cross_12',
  'anvil_1',
  'anvil_2',
  'anvil_3',
  'anvil_4',
  'cinder_1',
  'cinder_2',
  'mill_1',
  'mill_2',
  'bramble_1',
  'bramble_2',
  'moon_1',
  'moon_2',
  'moon_3',
  'stones_1',
  'stones_2',
  'tide_1',
  'tide_2',
  'tooth_1',
  'tooth_2',
  'rift_1',
  'rift_2',
  'rift_3',
  'sky_1',
  'sky_2',
  'sky_3',
  'sky_4',
  'gearlock_1',
  'stair_1',
  'cinderford_1',
  'glasswalk_1',
  'ashfall_1',
  'frostgate_1',
  'stargazer_1',
  'gullwing_1',
  'cove_1',
  'wayfarer_1',
  'volcano_1',
  'volcano_2',
  'hamlet_11',
  'hamlet_12',
  'chapel_11',
  'chapel_12',
  'tower_11',
  'tower_12',
  'lodge_11',
  'lodge_12',
  'mine_11',
  'mine_12',
  'windmill_11',
  'windmill_12',
  'farm_11',
  'farm_12',
  'cottage_11',
  'cottage2_11',
  'hut_11',
  'hut_12',
  'dock_11',
  'dock_12',
];
// props: build.py's DECO kinds, two takes each
const PROPS = [
  [
    'Buildings',
    {
      farm: 'Farm',
      field: 'Field',
      windmill: 'Windmill',
      cottage: 'Cottage',
      cottage2: 'Cottage (blue)',
      hamlet: 'Hamlet',
      chapel: 'Chapel',
      lodge: 'Lodge',
      mine: 'Mine',
      tower: 'Tower',
    },
  ],
  [
    'Nature',
    {
      tree1: 'Tree',
      tree2: 'Pine',
      tree3: 'Round tree',
      oak: 'Big oak',
      bush: 'Bush',
      rock: 'Rock',
      wheat: 'Haystack',
      deadtree: 'Dead tree',
      snowpine: 'Snowy pine',
      vent: 'Steam vent',
    },
  ],
  [
    'Mountains',
    {
      rk1: 'Crag',
      rk2: 'Crag (small)',
      rk3: 'Crag (wide)',
      rk4: 'Spire',
      sn1: 'Snowy peak',
      sn2: 'Snowy peak (small)',
      sn3: 'Snowy range',
      volcano: 'Volcano',
      ridge: 'Ridge',
      snowridge: 'Snowy ridge',
      greatpeak: 'Great peak',
      greatsnow: 'Great snowy peak',
    },
  ],
  [
    'Coast',
    {
      dune: 'Dune',
      palm: 'Palm',
      boat: 'Boat',
    },
  ],
];
const PROPN = Object.assign({}, ...PROPS.map(g => g[1]));
const propFile = (k, v) =>
  `${k}_${(['farm', 'field', 'windmill', 'cottage', 'cottage2', 'hamlet', 'chapel', 'lodge', 'mine', 'tower'].includes(k) ? [11, 12] : ['rk1', 'rk2', 'rk3', 'rk4', 'sn1', 'sn2', 'sn3', 'oak'].includes(k) ? [31, 32] : [1, 2])[v % 2]}`;
const TOOLS = [
  ['select', 'Select'],
  ['paint', 'Paint terrain'],
  ['town', '+ Town'],
  ['mark', '+ Landmark'],
  ['camp', '+ Camp'],
  ['trail', 'Trail'],
  ['prop', 'Prop'],
  ['spot', 'Monster spot'],
  ['qmark', 'Quest marker'],
];
const HELP = {
  select: 'Tap something to select it, then drag it to move it. Drag empty ground to pan; pinch or scroll to zoom.',
  town: 'Tap the map where the new settlement should stand.',
  mark: 'Tap the map where the new landmark should stand.',
  camp: 'Tap the map where the new camp should be.',
  trail: 'Tap one place, then another, to draw a trail between them. Tap a trail to select it.',
  prop: 'Pick a prop below, then tap the map to stamp it. Stamp as many as you like.',
  spot: 'Tap the map where a monster should wait.',
  qmark: 'Tap the map to drop a quest marker.',
  paint:
    'Pick a brush, then drag with one finger or the mouse to paint. Two fingers (or the + and − buttons) move the map. The real look appears when you publish.',
};
// terrain brushes: letters build.py understands (world.js paint.ter / paint.hi, one per 4 map units)
const BRUSHES = [
  ['ter', 'O', 'Sea', '#1f5a86'],
  ['ter', 'W', 'Lake or river', '#4fb0e0'],
  ['ter', 'S', 'Sand', '#e8d08c'],
  ['ter', 'G', 'Grass', '#79b452'],
  ['ter', 'M', 'Wheat', '#e0c24e'],
  ['ter', 'F', 'Forest', '#1f5c33'],
  ['ter', 'R', 'Rock', '#8f8e8a'],
  ['ter', 'A', 'Ash', '#5b463f'],
  ['ter', 'N', 'Snow', '#f4f7fb'],
  ['ter', '.', 'Erase ground', ''],
  ['hi', 'H', 'High ground', '#ff8a2a'],
  ['hi', 'L', 'Low ground', '#c58cff'],
  ['hi', '.', 'Erase height', ''],
];
const PCELL = 4,
  PW = 251,
  PH = 161;
let brush = ['ter', 'G'],
  bsize = 3,
  showPaint = true,
  PT = null,
  PHI = null;

let ctx = null,
  W = null,
  BASE = null,
  hist = [],
  fut = [],
  tool = 'select',
  sel = null,
  trailFrom = '',
  propKind = 'tree1',
  propVar = 0,
  ready = false,
  draftAt = null,
  saveT = 0,
  showRegions = false,
  pub = null;
const cam = { s: 1, x: 0, y: 0, ready: false };

// ---------- sprite sizes (trimmed like build.py does) ----------
const SPR = {};
function spr(name) {
  let o = SPR[name];
  if (o) return o;
  o = SPR[name] = { url: `art-src/sprites/${name}.png`, ok: false };
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas');
    c.width = im.width;
    c.height = im.height;
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, im.height).data;
    let x0 = im.width,
      y0 = im.height,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < im.height; y++)
      for (let x = 0; x < im.width; x++)
        if (d[(y * im.width + x) * 4 + 3]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 < 0) {
      x0 = y0 = 0;
      x1 = im.width - 1;
      y1 = im.height - 1;
    }
    Object.assign(o, { w: im.width, h: im.height, bx: x0, by: y0, bw: x1 - x0 + 1, bh: y1 - y0 + 1, ok: true });
    queueDraw();
  };
  im.src = o.url;
  return o;
}
// a sprite's box in map units: places stand 5 units below their point (build.py: y*S+20), props on it
function sprBox(name, x, y, place) {
  const o = spr(name);
  if (!o.ok) return { x0: x - 10, y0: y - 15, x1: x + 10, y1: y + 5, o };
  const w = o.bw / S,
    h = o.bh / S,
    bot = place ? y + 5 : y;
  return { x0: x - w / 2, y0: bot - h, x1: x + w / 2, y1: bot, o };
}
const sprImg = (b, flip) => {
  const o = b.o;
  if (!o.ok) return '';
  const x = b.x0 - o.bx / S,
    y = b.y0 - o.by / S,
    w = o.w / S,
    h = o.h / S;
  return `<image href="${o.url}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"${flip ? ` transform="translate(${2 * b.x0 + (b.x1 - b.x0)},0) scale(-1,1)"` : ''}/>`;
};

// ---------- the world being edited ----------
const placeById = id => W.places.find(p => p.id === id);
const basePlace = id => BASE.places.find(p => p.id === id);
const moved = p => {
  const b = basePlace(p.id);
  return !b || b.x !== p.x || b.y !== p.y || b.art !== p.art;
};
const roadKey = r => r[0] + '|' + r[1];
const sig = o => {
  const s = JSON.stringify(o);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + s.length;
};
let regionCv = null;
const regionPaths = REGIONS.map(r => ({ r, p: new Path2D(r.shape) }));
function regionAt(x, y) {
  regionCv = regionCv || document.createElement('canvas').getContext('2d');
  const hit = regionPaths.find(o => regionCv.isPointInPath(o.p, x, y));
  if (hit) return hit.r.id;
  const n = nearest(x, y);
  return n ? n.r : REGIONS[0].id;
}
function nearest(x, y, skip) {
  let best = null,
    bd = 1e9;
  for (const p of W.places) {
    if (p.id === skip) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}
function newId(name) {
  let b =
      (name || 'place')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .slice(0, 10) || 'place',
    id = b,
    k = 2;
  while (placeById(id)) id = b + k++;
  return id;
}
function trailPts(a, b) {
  const A = placeById(a),
    B = placeById(b);
  if (!A || !B) return [];
  const same = !moved(A) && !moved(B) && typeof ROADPATHS !== 'undefined';
  if (same) {
    const p = ROADPATHS[a + '|' + b] || ROADPATHS[b + '|' + a];
    if (p) return p;
  }
  const mx = (A.x + B.x) / 2,
    my = (A.y + B.y) / 2,
    dx = B.x - A.x,
    dy = B.y - A.y,
    L = Math.hypot(dx, dy) || 1,
    off = L * 0.08,
    cx = mx - (dy / L) * off,
    cy = my + (dx / L) * off,
    pts = [];
  for (let t = 0; t <= 20; t++) {
    const u = t / 20;
    pts.push([
      (1 - u) * (1 - u) * A.x + 2 * (1 - u) * u * cx + u * u * B.x,
      (1 - u) * (1 - u) * A.y + 2 * (1 - u) * u * cy + u * u * B.y,
    ]);
  }
  return pts;
}
const apFor = (a, b) => {
  const A = placeById(a),
    B = placeById(b);
  return Math.max(2, Math.round(Math.hypot(A.x - B.x, A.y - B.y) / 27));
};

// ---------- terrain paint (decoded grids; world.js keeps them run-length coded) ----------
function rleDec(code) {
  const a = new Uint8Array(PW * PH).fill(46);
  if (!code) return a;
  let k = 0,
    num = '';
  for (const ch of code) {
    if (ch >= '0' && ch <= '9') {
      num += ch;
      continue;
    }
    const n = +(num || 1);
    num = '';
    a.fill(ch.charCodeAt(0), k, Math.min(a.length, k + n));
    k += n;
  }
  return a;
}
function rleEnc(a) {
  let s = '',
    k = 0;
  while (k < a.length) {
    const c = a[k];
    let n = 1;
    while (k + n < a.length && a[k + n] === c) n++;
    s += (n > 1 ? n : '') + String.fromCharCode(c);
    k += n;
  }
  return s;
}
function loadPaint() {
  const p = W.paint || {};
  PT = rleDec(p.ter);
  PHI = rleDec(p.hi);
  drawPaint();
}
function storePaint() {
  const ter = rleEnc(PT),
    hi = rleEnc(PHI);
  if (/^\d*\.$/.test(ter) && /^\d*\.$/.test(hi)) {
    delete W.paint;
    return;
  }
  W.paint = { cell: PCELL, w: PW, h: PH, ter, hi };
}
const paintCount = () => {
  if (!PT) return 0;
  let n = 0;
  for (let i = 0; i < PT.length; i++) if (PT[i] !== 46 || PHI[i] !== 46) n++;
  return n;
};
function stamp(mx, my) {
  const [lay, ch] = brush,
    g = lay === 'ter' ? PT : PHI,
    c = ch.charCodeAt(0),
    ci = mx / PCELL,
    cj = my / PCELL,
    r = bsize - 0.5;
  let hit = false;
  for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(PH - 1, Math.ceil(cj + r)); j++)
    for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(PW - 1, Math.ceil(ci + r)); i++) {
      if ((i - ci) ** 2 + (j - cj) ** 2 > r * r) continue;
      const k = j * PW + i;
      if (g[k] !== c) {
        g[k] = c;
        hit = true;
      }
    }
  if (hit) drawPaint();
  return hit;
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BCOL = {};
BRUSHES.forEach(([l, c, , col]) => {
  if (col) BCOL[l + c] = hex(col);
});
function drawPaint() {
  const cv = $('edPaint');
  if (!cv || !PT) return;
  cv.hidden = !showPaint;
  const g = cv.getContext('2d'),
    im = g.createImageData(PW, PH),
    d = im.data;
  for (let k = 0; k < PT.length; k++) {
    const t = BCOL['ter' + String.fromCharCode(PT[k])],
      h = BCOL['hi' + String.fromCharCode(PHI[k])];
    if (!t && !h) continue;
    const c = t && h ? t.map((v, i) => v * 0.55 + h[i] * 0.45) : t || h;
    d[k * 4] = c[0];
    d[k * 4 + 1] = c[1];
    d[k * 4 + 2] = c[2];
    d[k * 4 + 3] = t ? 200 : 130;
  }
  g.putImageData(im, 0, 0);
}

// ---------- history and saving ----------
function snap() {
  hist.push(JSON.stringify(W));
  if (hist.length > 150) hist.shift();
  fut = [];
}
function edit(fn, keepPanel) {
  snap();
  fn();
  changed(keepPanel);
}
function changed(keepPanel) {
  queueDraw();
  if (!keepPanel) panel();
  else status();
  scheduleSave();
}
function undo() {
  if (!hist.length) return;
  fut.push(JSON.stringify(W));
  W = JSON.parse(hist.pop());
  loadPaint();
  fixSel();
  changed();
}
function redo() {
  if (!fut.length) return;
  hist.push(JSON.stringify(W));
  W = JSON.parse(fut.pop());
  loadPaint();
  fixSel();
  changed();
}
function fixSel() {
  if (sel && !getSel()) sel = null;
}
function scheduleSave() {
  clearTimeout(saveT);
  status('Saving draft…');
  saveT = setTimeout(saveDraft, 1200);
}
async function saveDraft() {
  const db = ctx.fs();
  if (!db) return;
  try {
    if (sig(W) === sig(BASE)) {
      await deleteDoc(doc(db, 'meta', 'worlddraft'));
      draftAt = null;
      status();
    } else {
      await setDoc(doc(db, 'meta', 'worlddraft'), { w: JSON.stringify(W), base: sig(BASE), at: serverTimestamp() });
      draftAt = new Date();
      status();
    }
  } catch (e) {
    status('Couldn’t save the draft: ' + e.message);
  }
}
async function loadDraft() {
  const db = ctx.fs();
  if (!db) return;
  try {
    const d = await getDoc(doc(db, 'meta', 'worlddraft'));
    if (!d.exists()) return;
    const x = d.data(),
      w = JSON.parse(x.w || 'null');
    if (!w || !w.places) return;
    if (sig(w) === sig(BASE)) {
      await deleteDoc(doc(db, 'meta', 'worlddraft'));
      return;
    } // already published
    W = w;
    draftAt = x.at?.toDate?.() || new Date();
    draftBase = x.base || '';
  } catch (e) {
    console.warn('draft', e);
  }
}
let draftBase = '';

// ---------- drawing ----------
let drawQ = false;
function queueDraw() {
  if (drawQ) return;
  drawQ = true;
  requestAnimationFrame(() => {
    drawQ = false;
    draw();
  });
}
const isSel = (t, id) => sel && sel.t === t && sel.id === id;
function draw() {
  if (!ready) return;
  const inv = 1 / cam.s;
  let s = '';
  if (showRegions)
    REGIONS.forEach(r => {
      s += `<path d="${r.shape}" fill="${r.c}" fill-opacity=".18" stroke="${r.c}" stroke-width="${2 * inv}" stroke-dasharray="${6 * inv} ${4 * inv}"/>`;
      s += `<text class="edreg" x="${regionMid(r).x}" y="${regionMid(r).y}" text-anchor="middle">${esc(r.n)}</text>`;
    });
  // old art that a publish will paint over: places moved, re-drawn or removed
  for (const b of BASE.places) {
    const p = placeById(b.id);
    if (p && !moved(p)) continue;
    const bx = typeof LMBOX !== 'undefined' && LMBOX[b.id];
    if (!bx) continue;
    s += `<rect class="edold" x="${bx[0]}" y="${bx[1]}" width="${bx[2] - bx[0]}" height="${bx[3] - bx[1]}" stroke-width="${1.5 * inv}" stroke-dasharray="${4 * inv} ${3 * inv}"><title>${esc(b.n)}: old art, repainted when you publish</title></rect>`;
  }
  // trails
  W.roads.forEach(r => {
    const pts = trailPts(r[0], r[1]);
    if (!pts.length) return;
    const k = roadKey(r),
      on = isSel('road', k),
      line = pts.map(p => p.join(',')).join(' ');
    const isNew = !BASE.roads.some(b => (b[0] === r[0] && b[1] === r[1]) || (b[0] === r[1] && b[1] === r[0]));
    const changedT = isNew || moved(placeById(r[0])) || moved(placeById(r[1]));
    const m = pts[Math.floor(pts.length / 2)];
    s +=
      `<g data-ed="road:${k}" class="edroad${on ? ' on' : ''}"><polyline points="${line}" fill="none" stroke="transparent" stroke-width="${16 * inv}"/>` +
      `<polyline points="${line}" fill="none" stroke="${on ? '#f4c34f' : changedT ? '#7fd3ff' : '#fff6'}" stroke-width="${(on ? 3 : 2) * inv}" stroke-dasharray="${2 * inv} ${4 * inv}" stroke-linecap="round"/>` +
      `<text class="edap" x="${m[0]}" y="${m[1] - 4 * inv}" text-anchor="middle">${tripAP(r[2])} AP</text></g>`;
  });
  // props
  (W.props || []).forEach(pr => {
    const b = sprBox(propFile(pr.k, pr.v || 0), pr.x, pr.y, false),
      on = isSel('prop', pr.id);
    s += `<g data-ed="prop:${pr.id}" class="edprop">${sprImg(b, pr.flip)}<rect x="${b.x0}" y="${b.y0}" width="${b.x1 - b.x0}" height="${b.y1 - b.y0}" fill="transparent" stroke="${on ? '#f4c34f' : 'none'}" stroke-width="${1.5 * inv}"/></g>`;
  });
  // places
  W.places.forEach(p => {
    const on = isSel('place', p.id),
      mv = moved(p),
      b = sprBox(p.art || DEF_ART[p.k], p.x, p.y, true);
    const pad = Math.max(2, 10 * inv - (b.x1 - b.x0) / 2);
    s +=
      `<g data-ed="place:${p.id}" class="edplace${on ? ' on' : ''}${trailFrom === p.id ? ' from' : ''}">${mv ? sprImg(b) : ''}` +
      `<rect x="${b.x0 - pad}" y="${b.y0 - pad}" width="${b.x1 - b.x0 + 2 * pad}" height="${b.y1 - b.y0 + 2 * pad}" rx="${3 * inv}" fill="transparent" stroke="${on || trailFrom === p.id ? '#f4c34f' : mv ? '#7fd3ff' : 'none'}" stroke-width="${1.5 * inv}"/>` +
      `<circle cx="${p.x}" cy="${p.y}" r="${2.2 * inv}" fill="#f4c34f" stroke="#0b1a22" stroke-width="${inv}"/>` +
      `<text class="edlabel" x="${p.x}" y="${b.y1 + pad + 12 * inv}" text-anchor="middle">${esc(p.n)}</text></g>`;
  });
  // monster spots
  (W.spots || []).forEach(sp => {
    const M = MONSTERS[sp.m],
      on = isSel('spot', sp.id),
      w = Math.max(9, 22 * inv);
    s +=
      `<g data-ed="spot:${sp.id}" class="edspot"><circle cx="${sp.x}" cy="${sp.y - w * 0.4}" r="${w * 0.62}" fill="#3a0d10aa" stroke="${on ? '#f4c34f' : '#ff6b5e'}" stroke-width="${1.5 * inv}"/>` +
      (M
        ? `<image href="art/mon/${M.id}.png" x="${sp.x - w / 2}" y="${sp.y - w * 0.9}" width="${w}" height="${w}"/>`
        : '') +
      `<title>${esc(M ? M.n : 'Monster')}</title></g>`;
  });
  // quest markers
  (W.marks || []).forEach(q => {
    const on = isSel('qmark', q.id),
      w = Math.max(8, 18 * inv);
    s +=
      `<g data-ed="qmark:${q.id}" class="edqm"><path d="M${q.x},${q.y} l${-w * 0.45},${-w * 0.75} a${w * 0.5},${w * 0.5} 0 1,1 ${w * 0.9},0 z" fill="${on ? '#f4c34f' : '#e3b35b'}" stroke="#2a1a08" stroke-width="${1.2 * inv}"/>` +
      `<text x="${q.x}" y="${q.y - w * 0.82}" text-anchor="middle" class="edbang" style="font-size:${w * 0.72}px">!</text><title>${esc(q.n || 'Quest')}</title></g>`;
  });
  if (trailFrom && hover) {
    const A = placeById(trailFrom);
    if (A)
      s += `<line x1="${A.x}" y1="${A.y}" x2="${hover[0]}" y2="${hover[1]}" stroke="#f4c34f" stroke-width="${2 * inv}" stroke-dasharray="${3 * inv} ${4 * inv}" pointer-events="none"/>`;
  }
  $('edSvg').innerHTML = s;
  $('edSvg').classList.toggle('painting', tool === 'paint');
}
const regionMid = r => {
  const n = r.shape.match(/-?\d+(\.\d+)?/g).map(Number);
  let x = 0,
    y = 0;
  for (let i = 0; i < n.length; i += 2) {
    x += n[i];
    y += n[i + 1];
  }
  return { x: x / (n.length / 2), y: y / (n.length / 2) };
};
let hover = null;

// ---------- selection and the side panel ----------
function getSel() {
  if (!sel) return null;
  const { t, id } = sel;
  if (t === 'place') return placeById(id);
  if (t === 'road') return W.roads.find(r => roadKey(r) === id);
  return (W[{ prop: 'props', spot: 'spots', qmark: 'marks' }[t]] || []).find(x => x.id === id);
}
function select(t, id) {
  sel = t ? { t, id } : null;
  trailFrom = '';
  queueDraw();
  panel();
}
const brushBtn = ([l, c, n, col]) =>
  `<button type="button" class="edbrush${brush[0] === l && brush[1] === c ? ' on' : ''}" data-brush="${l}${c}"><i style="background:${col || 'repeating-linear-gradient(45deg,#555 0 4px,#333 4px 8px)'}"></i>${esc(n)}</button>`;
const opt = (v, n, cur) =>
  `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(n)}</option>`;
const fld = (k, label, v, type = 'text', extra = '') =>
  `<label>${label}<input data-f="${k}" type="${type}" value="${esc(v)}" ${extra}></label>`;
// Level needed and gathering spot (economy G0, map review M1). Blank = the game's own default.
const MAT_N = {
  herb: 'Herbs',
  wood: 'Wood',
  fish: 'Fish',
  grain: 'Grain',
  ore: 'Iron ore',
  crystal: 'Crystal',
  obsidian: 'Obsidian',
  star: 'Star crystal',
};
// What something asks for (economy G4): one stat, or every stat, and how much. where: 'req' (a place's first visit,
// a monster spot's fight) or 'greq' (the place's gathering spot).
function reqFields(where, label, req) {
  const k = Object.keys(req?.st || {})[0] || '';
  return `<div class="row"><label>${label}<select data-f="${where}k">${opt('', 'Nothing', k)}${opt('all', 'Every stat', k)}${Object.entries(
    STAT_N,
  )
    .map(([s, n]) => opt(s, WORKOUT_STATS.includes(s) ? `${n} (workouts and gentle quests only)` : n, k))
    .join(
      '',
    )}</select></label>${k ? fld(where + 'n', 'How much', req.st[k], 'number', 'min="1" max="999" step="1"') : ''}</div>`;
}
function placeExtra(p) {
  const R = REGIONS.find(r => r.id === p.r),
    def = SPOTS[p.id],
    g = p.gather && typeof p.gather === 'object' ? p.gather : null,
    cur = g ? g.mat || 'none' : '';
  const mats = Object.keys(MAT_TIER)
    .map(k => opt(k, `${MAT_N[k] || k} (tier ${MAT_TIER[k]})`, cur))
    .join('');
  return `<div class="row">${fld('lv', 'Level needed', p.lv || '', 'number', `min="1" max="99" step="1" placeholder="${R ? R.lv : 1} (region)"`)}
   <label>Gathering<select data-f="gmat">${opt('', def ? `Game default (${MAT_N[def.mat]})` : 'Game default (none)', cur)}${opt('none', 'None here', cur)}${mats}</select></label>
   ${fld('gap', 'AP a unit', g && g.ap ? g.ap : '', 'number', 'min="0.1" max="20" step="0.1" placeholder="by tier"')}</div>
   ${reqFields('req', 'A first visit asks for', p.req)}${(g || def)?.mat ? reqFields('greq', 'Gathering here asks for', g?.req) : ''}`;
}
function panel() {
  if (!ready) return;
  document.querySelectorAll('[data-edtool]').forEach(b => b.classList.toggle('on', b.dataset.edtool === tool));
  $('edUndo').disabled = !hist.length;
  $('edRedo').disabled = !fut.length;
  $('edHelp').textContent = trailFrom
    ? `Now tap the place to connect to ${placeById(trailFrom)?.n || ''}. Tap empty ground to cancel.`
    : HELP[tool];
  $('edPropPick').hidden = tool !== 'prop' && tool !== 'paint';
  if (tool === 'paint')
    $('edPropPick').innerHTML = `<div class="edpgroup"><b>Ground</b><div class="edbrushes">${BRUSHES.filter(
      b => b[0] === 'ter',
    )
      .map(brushBtn)
      .join('')}</div></div>
  <div class="edpgroup"><b>Height</b> <span class="sub">High ground gets cliffs where it drops to lower land; low ground never does.</span><div class="edbrushes">${BRUSHES.filter(
    b => b[0] === 'hi',
  )
    .map(brushBtn)
    .join('')}</div></div>
  <div class="row edbsize"><label>Brush size<input type="range" id="edBsize" min="1" max="12" value="${bsize}"></label><span class="sub">${bsize * 2 * PCELL} map units across</span>
  <label class="edcheck"><input type="checkbox" id="edShowPaint" ${showPaint ? 'checked' : ''}> Show paint</label></div>
  <p class="sub"><span id="edPCount">${paintCount().toLocaleString()}</span> painted spots. Shallows, foam and beaches follow the shore on their own.</p>`;
  if (tool === 'prop')
    $('edPropPick').innerHTML = PROPS.map(
      ([g, ks]) =>
        `<div class="edpgroup"><b>${g}</b><div class="edthumbs">${Object.entries(ks)
          .map(
            ([k, n]) =>
              `<button type="button" class="edthumb${k === propKind ? ' on' : ''}" data-propkind="${k}" title="${esc(n)}"><img src="art-src/sprites/${propFile(k, 0)}.png" alt=""><span>${esc(n)}</span></button>`,
          )
          .join('')}</div></div>`,
    ).join('');
  const it = getSel();
  let h = '';
  if (!it)
    h = `<p class="sub">Nothing selected. ${tool === 'select' ? 'Tap a place, trail, prop, monster spot or quest marker on the map.' : ''}</p>`;
  else if (sel.t === 'place') {
    const p = it,
      town = p.k === 'town',
      T = typeof TOWNS !== 'undefined' && TOWNS[p.id];
    h = `<div class="edform">${fld('n', 'Name', p.n)}
   <div class="row"><label>Kind<select data-f="k">${Object.entries(KINDS)
     .map(([k, n]) => opt(k, n, p.k))
     .join('')}</select></label>
   <label>Region<select data-f="r">${REGIONS.map(r => opt(r.id, `${r.n} (level ${r.lv}+)`, p.r)).join('')}</select></label></div>
   <label>Description<textarea data-f="d" rows="3">${esc(p.d)}</textarea></label>
   <div class="row">${fld('x', 'X', p.x, 'number', 'min="10" max="990" step="1"')}${fld('y', 'Y', p.y, 'number', 'min="10" max="630" step="1"')}</div>
   ${placeExtra(p)}
   ${
     town
       ? `<div class="row"><label>Shop tier<select data-f="tier">${opt('', 'From the region' + (T && !p.tier ? ` (${T.tier})` : ''), p.tier || '')}${[1, 2, 3].map(t => opt(t, 'Tier ' + t, p.tier || '')).join('')}</select></label>
    <label>Town scene<select data-f="scene">${opt('', 'Its own' + (['hearth', 'moss', 'brine', 'cross', 'anvil', 'cinder'].includes(p.id) ? '' : ' (borrows Hearthstead)'), p.scene || '')}${['hearth', 'moss', 'brine', 'cross', 'anvil', 'cinder'].map(t => opt(t, (BASE.places.find(q => q.id === t) || { n: t }).n, p.scene || '')).join('')}</select></label></div>`
       : ''
   }
   <div><span class="sub">Art</span><div class="edthumbs edart">${PLACE_ART.map(a => `<button type="button" class="edthumb${a === p.art ? ' on' : ''}" data-art="${a}"><img src="art-src/sprites/${a}.png" alt="${a}"></button>`).join('')}</div></div>
   <div><span class="sub">Trails from here</span>${
     W.roads
       .filter(r => r[0] === p.id || r[1] === p.id)
       .map(r => {
         const o = placeById(r[0] === p.id ? r[1] : r[0]);
         return `<div class="edrow"><button type="button" class="link" data-selroad="${roadKey(r)}">${esc(o?.n || '?')}</button><span>${tripAP(r[2])} AP</span></div>`;
       })
       .join('') || '<p class="sub">None yet. Use the Trail tool to connect it.</p>'
   }</div>
   <div class="row"><button type="button" data-edact="center">Show on map</button><button type="button" data-edact="del" ${p.id === 'hearth' ? 'disabled title="Everyone starts in Hearthstead"' : ''}>Remove place</button></div></div>`;
  } else if (sel.t === 'road') {
    const [a, b, ap] = it;
    h = `<div class="edform"><p>${esc(placeById(a)?.n)} ↔ ${esc(placeById(b)?.n)}</p>${fld('ap', 'Trail length (a trip costs half this in AP)', ap, 'number', 'min="0.5" max="60" step="0.1"')}
   <p class="sub">A trip here costs ${tripAP(ap)} AP. Straight-line suggestion for the length: ${apFor(a, b)}. The painted trail winds around water and hills when you publish.</p>
   <div class="row"><button type="button" data-edact="del">Remove trail</button></div></div>`;
  } else if (sel.t === 'prop') {
    const pr = it;
    h = `<div class="edform"><div class="row"><label>Prop<select data-f="k">${PROPS.map(
      ([g, ks]) =>
        `<optgroup label="${g}">${Object.entries(ks)
          .map(([k, n]) => opt(k, n, pr.k))
          .join('')}</optgroup>`,
    ).join('')}</select></label>
   <label>Take<select data-f="v">${opt(0, '1', pr.v || 0)}${opt(1, '2', pr.v || 0)}</select></label></div>
   <label class="edcheck"><input type="checkbox" data-f="flip" ${pr.flip ? 'checked' : ''}> Mirror it</label>
   <p class="sub">Hand-placed props are always painted; the random trees and houses keep clear of them.</p>
   <div class="row"><button type="button" data-edact="dup">Duplicate</button><button type="button" data-edact="del">Remove prop</button></div></div>`;
  } else if (sel.t === 'spot') {
    const sp = it,
      at = placeById(sp.at);
    h = `<div class="edform"><label>Monster<select data-f="m">${REGIONS.map(
      r =>
        `<optgroup label="${esc(r.n)}">${Object.values(MONSTERS)
          .filter(m => m.r === r.id)
          .map(m => opt(m.id, m.n, sp.m))
          .join('')}</optgroup>`,
    ).join('')}</select></label>
   <label>Near<select data-f="at">${W.places.map(p => opt(p.id, p.n, sp.at)).join('')}</select></label>
   <p class="sub">Linked to ${esc(at?.n || '?')}${at ? ` (${Math.round(Math.hypot(at.x - sp.x, at.y - sp.y))} units away)` : ''}.</p>
   ${reqFields('req', 'A fight asks for', sp.req)}<p class="sub">Nothing: the monster's own rule, if it has one.</p>
   <div class="row"><button type="button" data-edact="del">Remove spot</button></div></div>`;
  } else if (sel.t === 'qmark') {
    const q = it,
      cap = qmCap(),
      real = (ctx.quests?.() || []).filter(x => x && x.id && x.n);
    h = `<div class="edform">${fld('n', 'Quest title', q.n)}<label>What to do<textarea data-f="d" rows="3">${esc(q.d)}</textarea></label>
   <div class="row"><label>Near<select data-f="at">${W.places.map(p => opt(p.id, p.n, q.at)).join('')}</select></label>${fld('xp', 'XP', q.xp || 0, 'number', `min="0" max="${cap.xp}" step="5"`)}${fld('gold', 'Gold', q.gold || 0, 'number', `min="0" max="${cap.gold}" step="5"`)}</div>
   <p class="sub">Paid once for getting there: at most ${cap.xp} XP and ${cap.gold} gold (about a discovery's worth). Higher values are cut to that in the game.</p>
   <label>Real quest<select data-f="q">${opt('', 'None', q.q || '')}${real.map(x => opt(x.id, x.n, q.q || '')).join('')}${q.q && !real.some(x => x.id === q.q) ? opt(q.q, 'Removed quest', q.q) : ''}</select></label>
   <p class="sub">The marker points at this real-life quest; the big reward comes from doing it.</p>
   <div class="row"><button type="button" data-edact="del">Remove marker</button></div></div>`;
  }
  $('edSelTitle').textContent = !it
    ? 'Selected'
    : sel.t === 'place'
      ? KINDS[it.k]
      : { road: 'Trail', prop: 'Prop', spot: 'Monster spot', qmark: 'Quest marker' }[sel.t];
  $('edSel').innerHTML = h;
  warnings();
  status();
  lists();
}
function lists() {
  const c = (W.props || []).length,
    sp = (W.spots || []).length,
    qm = (W.marks || []).length;
  $('edCounts').textContent =
    `${W.places.length} places · ${W.roads.length} trails · ${c} props · ${sp} monster spots · ${qm} quest markers`;
  $('edPlaces').innerHTML = W.places
    .map(
      p =>
        `<button type="button" class="chipbtn${isSel('place', p.id) ? ' on' : ''}${moved(p) ? ' mv' : ''}" data-selplace="${p.id}">${esc(p.n)}</button>`,
    )
    .join('');
}
let waterPx = null;
function loadWater() {
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas');
    c.width = 500;
    c.height = 320;
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0, 500, 320);
    waterPx = g.getImageData(0, 0, 500, 320).data;
    warnings();
  };
  im.src = 'art/world.webp';
}
// open water in the painted art (blue, not the grey-blue of rock or snow)
const wet = (x, y) => {
  if (!waterPx) return false;
  let n = 0;
  for (const [dx, dy] of [
    [0, 0],
    [-3, 0],
    [3, 0],
    [0, -3],
    [0, 3],
  ]) {
    const i = (Math.round((y + dy) / 2) * 500 + Math.round((x + dx) / 2)) * 4,
      r = waterPx[i],
      g = waterPx[i + 1],
      b = waterPx[i + 2];
    if (b > r + 40 && b > g + 10) n++;
  }
  return n >= 3;
};
function warnings() {
  const out = [];
  const adj = {};
  W.places.forEach(p => (adj[p.id] = []));
  W.roads.forEach(([a, b]) => {
    if (adj[a] && adj[b]) {
      adj[a].push(b);
      adj[b].push(a);
    }
  });
  const seen = new Set(['hearth']),
    q = ['hearth'];
  while (q.length) {
    const c = q.shift();
    (adj[c] || []).forEach(n => {
      if (!seen.has(n)) {
        seen.add(n);
        q.push(n);
      }
    });
  }
  W.places.forEach(p => {
    if (!adj[p.id].length) out.push(`${p.n} has no trail, so nobody can get there.`);
    else if (!seen.has(p.id)) out.push(`${p.n} can’t be reached from Hearthstead.`);
  });
  for (let i = 0; i < W.places.length; i++)
    for (let j = i + 1; j < W.places.length; j++) {
      const a = W.places[i],
        b = W.places[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 28) out.push(`${a.n} and ${b.n} are very close; their art will overlap.`);
    }
  const names = {};
  W.places.forEach(p => {
    const k = p.n.trim().toLowerCase();
    if (names[k]) out.push(`Two places are called ${p.n}.`);
    names[k] = 1;
  });
  W.places.forEach(p => {
    if (moved(p) && wet(p.x, p.y))
      out.push(
        `${p.n} stands on water in the current art. Publishing makes land under it, but a river or lake may still cut through.`,
      );
  });
  (W.spots || []).forEach(s => {
    if (!placeById(s.at)) out.push('A monster spot is linked to a removed place.');
  });
  (W.marks || []).forEach(s => {
    if (!placeById(s.at)) out.push(`Quest marker “${s.n}” is linked to a removed place.`);
    const cap = qmCap();
    if ((+s.xp || 0) > cap.xp || (+s.gold || 0) > cap.gold)
      out.push(`Quest marker “${s.n}” pays more than the cap (${cap.xp} XP, ${cap.gold} gold); the game pays the cap.`);
    if (s.q && ctx.quests && !ctx.quests().some(x => x.id === s.q))
      out.push(`Quest marker “${s.n}” points at a removed real quest.`);
  });
  $('edWarn').innerHTML = out.length
    ? `<ul class="edwarn">${out.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`
    : '<p class="sub">No problems found.</p>';
}
function diffSummary() {
  const ch = [];
  const bp = Object.fromEntries(BASE.places.map(p => [p.id, p]));
  W.places.forEach(p => {
    const b = bp[p.id];
    if (!b) ch.push('added ' + p.n);
    else if (b.x !== p.x || b.y !== p.y) ch.push('moved ' + p.n);
    else if (JSON.stringify(b) !== JSON.stringify(p)) ch.push('edited ' + p.n);
  });
  BASE.places.forEach(b => {
    if (!placeById(b.id)) ch.push('removed ' + b.n);
  });
  const rk = r => [r[0], r[1]].sort().join('|') + ':' + r[2],
    br = new Set(BASE.roads.map(rk)),
    wr = new Set(W.roads.map(rk));
  const ra = W.roads.filter(r => !br.has(rk(r))).length,
    rr = BASE.roads.filter(r => !wr.has(rk(r))).length;
  if (ra || rr) ch.push(`trails ${ra ? '+' + ra : ''}${ra && rr ? ' ' : ''}${rr ? '−' + rr : ''}`);
  if (JSON.stringify(W.paint || null) !== JSON.stringify(BASE.paint || null)) ch.push('terrain painted');
  for (const [k, n] of [
    ['props', 'props'],
    ['spots', 'monster spots'],
    ['marks', 'quest markers'],
  ])
    if (JSON.stringify(W[k] || []) !== JSON.stringify(BASE[k] || [])) ch.push(n + ' changed');
  return ch;
}
function status(msg) {
  if (!ready) return;
  const pc = $('edPCount');
  if (pc) pc.textContent = paintCount().toLocaleString();
  const ch = diffSummary(),
    tok = token();
  $('edDraft').innerHTML =
    (msg ? `<p class="sub">${esc(msg)}</p>` : '') +
    (ch.length
      ? `<p>Draft: ${esc(ch.slice(0, 8).join(', '))}${ch.length > 8 ? ` and ${ch.length - 8} more` : ''}.</p><p class="sub">${draftAt ? 'Saved ' + draftAt.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Not saved yet'}. Only you can see it until you publish.</p>`
      : '<p class="sub">No changes from the live map.</p>');
  $('edPublish').disabled = !ch.length || !!pub?.busy;
  $('edDiscard').disabled = !ch.length;
  $('edTokenBox').hidden = !!tok;
  $('edTokenSet').hidden = !tok;
}

// ---------- form edits ----------
function onField(e) {
  const t = e.target,
    k = t.dataset.f;
  if (!k || !sel) return;
  const it = getSel();
  if (!it) return;
  let v = t.type === 'checkbox' ? t.checked : t.value;
  if (sel.t === 'road') {
    if (k === 'ap') {
      const n = Math.max(0.5, Math.min(60, Math.round((+v || 1) * 10) / 10)); // to the nearest tenth
      if (n !== it[2])
        edit(() => {
          getSel()[2] = n;
        }, true);
    }
    return;
  }
  if (sel.t === 'place' && (k === 'gmat' || k === 'gap')) {
    gatherField(it, k, v);
    return;
  }
  const rq = /^(g?req)([kn])$/.exec(k);
  if (rq) return reqField(it, rq[1], rq[2], v);
  if (k === 'lv') v = v === '' ? '' : Math.max(1, Math.min(99, Math.round(+v || 1)));
  if (['x', 'y', 'xp', 'gold', 'v'].includes(k)) v = Math.round(+v || 0);
  if (sel.t === 'qmark' && (k === 'xp' || k === 'gold')) v = Math.max(0, Math.min(qmCap()[k], v));
  if (k === 'x') v = Math.max(10, Math.min(990, v));
  if (k === 'y') v = Math.max(10, Math.min(630, v));
  if (k === 'tier') v = v ? +v : '';
  if (it[k] === v) return;
  const structural = ['k', 'r', 'at', 'v', 'tier', 'scene', 'lv', 'q'].includes(k) || (sel.t === 'prop' && k === 'k');
  // typing coalesces into one undo step per field
  if (e.type === 'input' && lastField === k + sel.id) {
    it[k] = v;
    changed(true);
    return;
  }
  lastField = e.type === 'input' ? k + sel.id : '';
  edit(() => {
    const x = getSel();
    if (v === '' && (k === 'tier' || k === 'scene' || k === 'lv' || k === 'q')) delete x[k];
    else x[k] = v;
  }, !structural);
}
// a requirement's stat or number changed (reqFields). A stat picked for the first time starts at 10.
function reqField(it, where, part, v) {
  const g = where === 'greq',
    host = g ? (it.gather && typeof it.gather === 'object' ? it.gather : SPOTS[it.id]) : it,
    old = host?.req,
    cur = Object.entries(old?.st || {})[0] || ['', 10];
  if (!host || (part === 'n' && v === '')) return;
  const req = withStat(old, part === 'k' ? v : cur[0], part === 'k' ? (v ? cur[1] : 0) : Math.max(1, +v || 1));
  if (JSON.stringify(req || null) === JSON.stringify(old || null)) return;
  edit(() => {
    const x = getSel();
    if (g) x.gather = setReq(host, req);
    else setReq(x, req, true);
  }, part === 'n');
}
// gather: {mat, ap, req} on the place. No field = the game's default spot; {mat: ''} = no spot here.
function gatherField(p, k, v) {
  const g = p.gather && typeof p.gather === 'object' ? { ...p.gather } : null;
  let next;
  if (k === 'gmat') {
    if (v === '') next = null;
    else next = { ...(g || {}), mat: v === 'none' ? '' : v };
  } else {
    const ap = v === '' ? 0 : Math.max(0.1, Math.min(20, Math.round((+v || 0) * 10) / 10));
    const base = g || (SPOTS[p.id] ? { mat: SPOTS[p.id].mat } : null);
    if (!base) return; // AP alone means nothing without a material
    next = { ...base };
    if (ap) next.ap = ap;
    else delete next.ap;
  }
  if (next && !next.mat) delete next.ap;
  if (JSON.stringify(next) === JSON.stringify(g)) return;
  edit(() => {
    const x = getSel();
    if (next) x.gather = next;
    else delete x.gather;
  }, true);
}
// a place that isn't published yet takes its id from its name once you finish typing it
function renameId() {
  if (!sel || sel.t !== 'place') return;
  const p = getSel();
  if (!p || basePlace(p.id) || p.id === 'hearth') return;
  const old = p.id,
    id = newId(p.n);
  if (id === old || id.replace(/\d+$/, '') === old.replace(/\d+$/, '')) return;
  p.id = id;
  W.roads.forEach(r => {
    if (r[0] === old) r[0] = id;
    if (r[1] === old) r[1] = id;
  });
  (W.spots || []).concat(W.marks || []).forEach(x => {
    if (x.at === old) x.at = id;
  });
  if (trailFrom === old) trailFrom = id;
  sel.id = id;
  draw();
  changed();
}
let lastField = '';

// ---------- actions ----------
function addAt(x, y) {
  x = Math.round(x);
  y = Math.round(y);
  if (['town', 'mark', 'camp'].includes(tool)) {
    const k = tool,
      n = { town: 'New Town', mark: 'New Landmark', camp: 'New Camp' }[k];
    const p = { id: newId(n), n, r: regionAt(x, y), k, x, y, d: '', art: DEF_ART[k] };
    edit(() => W.places.push(p));
    tool = 'select';
    select('place', p.id);
    setTimeout(() => {
      const i = $('edSel').querySelector('[data-f=n]');
      if (i && matchMedia('(pointer:fine)').matches) {
        i.focus();
        i.select();
      }
    }, 0);
    return;
  }
  if (tool === 'prop') {
    const pr = { id: rid(), k: propKind, v: propVar, x, y };
    propVar = (propVar + 1) % 2;
    edit(() => (W.props = W.props || []).push(pr), true);
    sel = { t: 'prop', id: pr.id };
    queueDraw();
    panel();
    return;
  }
  if (tool === 'spot') {
    const at = nearest(x, y),
      r = at?.r || regionAt(x, y),
      pool = Object.values(MONSTERS).filter(m => m.r === r);
    const sp = { id: rid(), x, y, m: (pool[0] || Object.values(MONSTERS)[0]).id, at: at?.id || 'hearth' };
    edit(() => (W.spots = W.spots || []).push(sp));
    tool = 'select';
    select('spot', sp.id);
    return;
  }
  if (tool === 'qmark') {
    const at = nearest(x, y);
    const q = { id: rid(), x, y, n: 'New quest', d: '', at: at?.id || 'hearth', xp: 50, gold: 10 };
    edit(() => (W.marks = W.marks || []).push(q));
    tool = 'select';
    select('qmark', q.id);
    return;
  }
}
function tapTrail(pid) {
  if (!placeById(pid)) return;
  if (trailFrom && !placeById(trailFrom)) trailFrom = '';
  if (!trailFrom) {
    trailFrom = pid;
    queueDraw();
    panel();
    return;
  }
  if (pid === trailFrom) return;
  const a = trailFrom,
    b = pid;
  trailFrom = '';
  const ex = W.roads.find(r => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a));
  if (ex) {
    select('road', roadKey(ex));
    return;
  }
  const r = [a, b, apFor(a, b)];
  edit(() => W.roads.push(r));
  select('road', roadKey(r));
  ctx.toast(`Trail added: ${tripAP(r[2])} AP a trip`);
}
// a pasted list of places and trails (editor-rules.js reads it): everything it could read goes in as one undo step
function importList() {
  const res = parseImport($('edImportIn').value, W, REGIONS);
  if (res.places.length || res.roads.length)
    edit(() => {
      W.places.push(...res.places);
      res.roads.forEach(r => W.roads.push([r[0], r[1], r[2] || apFor(r[0], r[1])]));
    });
  const said = [];
  if (res.places.length || res.roads.length)
    said.push(
      `Added ${res.places.length} place${res.places.length === 1 ? '' : 's'} and ${res.roads.length} trail${res.roads.length === 1 ? '' : 's'}. Undo takes them all back.`,
    );
  if (res.auto.length) said.push(`No spot given, so drag these into place: ${res.auto.join(', ')}.`);
  $('edImportMsg').innerHTML =
    (said.length ? `<p class="sub">${esc(said.join(' '))}</p>` : '') +
    (res.errors.length
      ? `<ul class="edwarn">${res.errors.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`
      : said.length
        ? ''
        : '<p class="sub">Nothing to add.</p>');
  if (!res.errors.length && said.length) $('edImportIn').value = '';
}
function delSel() {
  if (!sel) return;
  const { t, id } = sel;
  if (t === 'place' && id === 'hearth') return;
  edit(() => {
    if (t === 'place') {
      W.places = W.places.filter(p => p.id !== id);
      W.roads = W.roads.filter(r => r[0] !== id && r[1] !== id);
    } else if (t === 'road') W.roads = W.roads.filter(r => roadKey(r) !== id);
    else {
      const k = { prop: 'props', spot: 'spots', qmark: 'marks' }[t];
      W[k] = W[k].filter(x => x.id !== id);
    }
  });
  select(null);
}
function centerOn(x, y) {
  const v = $('edView');
  cam.s = Math.max(cam.s, S * 0.75);
  cam.x = v.clientWidth / 2 - x * cam.s;
  cam.y = v.clientHeight / 2 - y * cam.s;
  camApply();
}

// ---------- camera and gestures (same rules as the game map: one finger pans, two zoom) ----------
const MAXZ = S * 2.5;
const camFit = () => {
  const v = $('edView');
  return Math.min(v.clientWidth / 1000, v.clientHeight / 640);
};
let camT = 0;
function camApply(redraw = true) {
  const v = $('edView');
  if (!v.clientWidth) return;
  const fit = camFit(),
    vw = v.clientWidth,
    vh = v.clientHeight;
  cam.s = Math.min(MAXZ, Math.max(fit, cam.s));
  const Wd = 1000 * cam.s,
    Hd = 640 * cam.s;
  cam.x = Wd <= vw ? (vw - Wd) / 2 : Math.min(0, Math.max(vw - Wd, cam.x));
  cam.y = Hd <= vh ? (vh - Hd) / 2 : Math.min(0, Math.max(vh - Hd, cam.y));
  $('edStage').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
  v.style.setProperty('--inv', 1 / cam.s);
  v.classList.toggle('crisp', cam.s >= S * 0.75);
  v.classList.toggle('far', cam.s < 1);
  if (redraw) {
    clearTimeout(camT);
    camT = setTimeout(queueDraw, 80);
  }
}
function camZoomAt(f, px, py) {
  const ns = Math.min(MAXZ, Math.max(camFit(), cam.s * f));
  cam.x = px - ((px - cam.x) * ns) / cam.s;
  cam.y = py - ((py - cam.y) * ns) / cam.s;
  cam.s = ns;
  camApply();
}
function gestures() {
  const v = $('edView'),
    ptr = new Map();
  let g = null;
  const pos = e => {
    const r = v.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const toMap = p => [(p.x - cam.x) / cam.s, (p.y - cam.y) / cam.s];
  const start = e => {
    const p = [...ptr.values()];
    if (p.length === 1 && tool === 'paint' && e) {
      const [mx, my] = toMap(p[0]);
      const snap = JSON.stringify(W);
      stamp(mx, my);
      g = { paintS: true, snap, last: [mx, my], moved: true };
      return;
    }
    if (p.length === 1) {
      let drag = null;
      const hit = e && e.target.closest && e.target.closest('[data-ed]');
      if (hit && tool === 'select') {
        const [t, id] = hit.dataset.ed.split(/:(.*)/);
        if (isSel(t, id) && t !== 'road') {
          const it = getSel();
          drag = { it, ox: it.x, oy: it.y, snap: JSON.stringify(W) };
        }
      }
      g = { pan: !drag, drag, sx: p[0].x, sy: p[0].y, cx: cam.x, cy: cam.y, moved: false };
    } else if (p.length >= 2) {
      const [a, b] = p;
      if (g?.paintS) endStroke(g);
      if (g?.drag && g.moved) {
        Object.assign(g.drag.it, { x: g.drag.ox, y: g.drag.oy });
        queueDraw();
      }
      g = {
        pan: false,
        pinch: true,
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
    if (e.target.closest('.mapctl')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.isPrimary) ptr.clear();
    try {
      v.setPointerCapture(e.pointerId);
    } catch (_) {}
    ptr.set(e.pointerId, pos(e));
    if (ptr.size === 1) g = null;
    start(e);
  });
  v.addEventListener('pointermove', e => {
    const pp = pos(e);
    if (trailFrom) {
      hover = toMap(pp);
      queueDraw();
    }
    if (!ptr.has(e.pointerId) || !g) return;
    ptr.set(e.pointerId, pp);
    const p = [...ptr.values()];
    if (g.paintS && p.length === 1) {
      const [mx, my] = toMap(pp),
        [lx, ly] = g.last,
        n = Math.max(1, Math.ceil(Math.hypot(mx - lx, my - ly) / (PCELL * 0.7)));
      for (let t = 1; t <= n; t++) stamp(lx + ((mx - lx) * t) / n, ly + ((my - ly) * t) / n);
      g.last = [mx, my];
      return;
    }
    if (p.length === 1 && !g.pinch && !g.paintS) {
      const dx = p[0].x - g.sx,
        dy = p[0].y - g.sy;
      if (!g.moved && Math.hypot(dx, dy) < 6) return;
      g.moved = true;
      if (g.drag) {
        g.drag.it.x = Math.round(Math.max(10, Math.min(990, g.drag.ox + dx / cam.s)));
        g.drag.it.y = Math.round(Math.max(10, Math.min(630, g.drag.oy + dy / cam.s)));
        queueDraw();
      } else {
        v.classList.add('drag');
        cam.x = g.cx + dx;
        cam.y = g.cy + dy;
        camApply(false);
      }
    } else if (p.length >= 2 && g.pinch) {
      const [a, b] = p,
        d = Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2;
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
    if (ptr.size) {
      if (g?.paintS) return;
      start(null);
      if (g) g.pan = true;
      return;
    }
    const gg = g;
    g = null;
    if (!gg) return;
    if (gg.paintS) {
      endStroke(gg);
      return;
    }
    if (gg.drag && gg.moved) {
      hist.push(gg.drag.snap);
      if (hist.length > 150) hist.shift();
      fut = [];
      const it = gg.drag.it;
      if (sel.t === 'place' && it.r !== regionAt(it.x, it.y)) {
        it.r = regionAt(it.x, it.y);
      }
      changed();
      return;
    }
    if (gg.moved || e.type !== 'pointerup') return;
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-ed]'),
      [mx, my] = toMap(pos(e));
    if (tool === 'trail') {
      if (hit && hit.dataset.ed.startsWith('place:')) tapTrail(hit.dataset.ed.slice(6));
      else if (hit && hit.dataset.ed.startsWith('road:') && !trailFrom) select('road', hit.dataset.ed.slice(5));
      else {
        trailFrom = '';
        hover = null;
        queueDraw();
        panel();
      }
      return;
    }
    if (tool === 'select') {
      if (hit) {
        const [t, id] = hit.dataset.ed.split(/:(.*)/);
        select(t, id);
      } else select(null);
      return;
    }
    addAt(mx, my);
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => v.addEventListener(t, end));
  v.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      const p = pos(e);
      camZoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
    },
    { passive: false },
  );
  ['gesturestart', 'gesturechange'].forEach(t => v.addEventListener(t, e => e.preventDefault()));
}

function endStroke(gg) {
  if (gg.done) return;
  gg.done = true;
  const before = JSON.stringify(W.paint || null);
  storePaint();
  if (JSON.stringify(W.paint || null) === before) return;
  hist.push(gg.snap);
  if (hist.length > 150) hist.shift();
  fut = [];
  changed(tool === 'paint');
}

// ---------- publishing ----------
const token = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch (e) {
    return '';
  }
};
async function gh(path, opt = {}, auth = true) {
  const h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (auth) h.Authorization = 'Bearer ' + token();
  if (opt.body) {
    h['Content-Type'] = 'application/json';
    opt.body = JSON.stringify(opt.body);
  }
  const r = await fetch(GH + path, { ...opt, headers: h, cache: 'no-store' });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.message || 'GitHub said ' + r.status);
    e.status = r.status;
    throw e;
  }
  return j;
}
const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
async function publish() {
  if (!token()) {
    status('Add a GitHub token first (below).');
    return;
  }
  const ch = diffSummary();
  if (!ch.length) return;
  pub = { busy: true };
  status();
  pubMsg('Checking the live map…');
  try {
    const main = await gh(`/repos/${REPO}/git/ref/heads/main`);
    const live = await gh(`/repos/${REPO}/contents/world.js?ref=main`);
    const liveW = (() => {
      const t = unb64(live.content);
      try {
        return JSON.parse(
          t
            .slice(t.indexOf('\nconst WORLD=') + 13)
            .trim()
            .replace(/;$/, ''),
        );
      } catch (e) {
        return null;
      }
    })();
    if (liveW && sig(liveW) !== sig(BASE) && !confirmLive) {
      confirmLive = true;
      pub = null;
      pubMsg(
        'The live map changed since this page loaded (an update went out). Reload the page to edit on top of it, or press Publish again to replace it with your draft.',
      );
      status();
      return;
    }
    pubMsg('Sending your map…');
    try {
      await gh(`/repos/${REPO}/git/refs/heads/${BRANCH}`, {
        method: 'PATCH',
        body: { sha: main.object.sha, force: true },
      });
    } catch (e) {
      if (e.status !== 422 && e.status !== 404) throw e;
      await gh(`/repos/${REPO}/git/refs`, {
        method: 'POST',
        body: { ref: 'refs/heads/' + BRANCH, sha: main.object.sha },
      });
    }
    const cur = await gh(`/repos/${REPO}/contents/world.js?ref=${BRANCH}`);
    const msg = 'Map editor: ' + ch.slice(0, 6).join(', ') + (ch.length > 6 ? ' and more' : '');
    const put = await gh(`/repos/${REPO}/contents/world.js`, {
      method: 'PUT',
      body: { message: msg, content: b64(worldText(W)), sha: cur.sha, branch: BRANCH },
    });
    pub = { busy: true, sha: put.commit.sha, t0: Date.now() };
    confirmLive = false;
    pubMsg('Sent. Re-rendering the map art (about 2 to 4 minutes)…');
    watchBuild();
  } catch (e) {
    pub = null;
    pubMsg(
      e.status === 401
        ? 'GitHub didn’t accept the token. Paste a new one below.'
        : e.status === 403 || e.status === 404
          ? 'The token can’t write to the home-quests repository. Check it has Contents: Read and write for that repo.'
          : 'Publishing failed: ' + e.message,
    );
    if (e.status === 401) setToken('');
    status();
  }
}
let confirmLive = false,
  watchT = 0;
async function watchBuild() {
  clearTimeout(watchT);
  if (!pub?.sha) return;
  try {
    const r = await gh(`/repos/${REPO}/actions/runs?branch=${BRANCH}&per_page=5`, {}, false);
    const run = (r.workflow_runs || []).find(x => x.head_sha === pub.sha);
    if (run && run.status === 'completed') {
      if (run.conclusion === 'success') {
        pub = { done: true };
        pubMsg('Published. The new map goes live within a minute or two; reload the page to see it.', run.html_url);
      } else {
        pub = null;
        pubMsg(
          `The map build ${run.conclusion}. Your draft is safe; try again or ask Claude to look at the log.`,
          run.html_url,
        );
      }
      status();
      return;
    }
    pubMsg(
      run
        ? `Rendering the map art (${Math.round((Date.now() - pub.t0) / 1000)}s)…`
        : 'Waiting for the map build to start…',
      run?.html_url,
    );
  } catch (e) {
    pubMsg('Rendering the map art… (can’t read build status right now)');
  }
  if (Date.now() - pub.t0 > 15 * 60e3) {
    pubMsg('The build is taking a long time. Check GitHub Actions, or reload later.');
    pub = null;
    status();
    return;
  }
  watchT = setTimeout(watchBuild, 10000);
}
function pubMsg(t, url) {
  $('edPubMsg').innerHTML = t
    ? `<p class="sub">${esc(t)}${url ? ` <a href="${esc(url)}" target="_blank" rel="noopener">Build log</a>` : ''}</p>`
    : '';
}
function setToken(t) {
  try {
    t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);
  } catch (e) {}
  status();
}
async function lastBuild() {
  try {
    const r = await gh(`/repos/${REPO}/actions/runs?branch=${BRANCH}&per_page=1`, {}, false);
    const run = r.workflow_runs?.[0];
    if (run && !pub)
      pubMsg(
        `Last publish: ${run.status === 'completed' ? run.conclusion : run.status}, ${new Date(run.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`,
        run.html_url,
      );
  } catch (e) {}
}

// ---------- play-testing the draft in the Test lab ----------
function playTest() {
  try {
    localStorage.setItem('hq-worldtry', JSON.stringify(W));
  } catch (e) {
    ctx.toast('Couldn’t store the draft for testing');
    return;
  }
  ctx.labStart();
  location.hash = '#map';
  location.reload();
}

// ---------- setup ----------
export async function initEditor(c) {
  ctx = c;
  if (ready) return;
  BASE = clone(window.WORLD_LIVE || WORLD);
  W = clone(BASE);
  await loadDraft();
  ready = true;
  loadPaint();
  $('edTools').innerHTML = TOOLS.map(([k, n]) => `<button type="button" data-edtool="${k}">${n}</button>`).join('');
  gestures();
  document.addEventListener('click', e => {
    if (!ready || !ctx.isOwner()) return;
    const b = e.target.closest('button');
    if (!b || !b.closest('#v-mapedit')) return;
    const D = b.dataset;
    if (D.edtool) {
      if (D.edtool === 'paint' && !showPaint) {
        showPaint = true;
        drawPaint();
      }
      tool = D.edtool;
      trailFrom = '';
      hover = null;
      if (tool !== 'select' && sel && tool !== 'prop') sel = null;
      queueDraw();
      panel();
      return;
    }
    if (D.propkind) {
      propKind = D.propkind;
      propVar = 0;
      panel();
      return;
    }
    if (D.brush) {
      brush = [D.brush.slice(0, -1), D.brush.slice(-1)];
      panel();
      return;
    }
    if (D.art) {
      edit(() => {
        getSel().art = D.art;
      }, false);
      return;
    }
    if (D.selroad) {
      select('road', D.selroad);
      return;
    }
    if (D.selplace) {
      const p = placeById(D.selplace);
      tool = 'select';
      select('place', p.id);
      centerOn(p.x, p.y);
      return;
    }
    if (D.edact === 'del') return delSel();
    if (D.edact === 'center') {
      const it = getSel();
      if (it) centerOn(it.x, it.y);
      return;
    }
    if (D.edact === 'dup') {
      const pr = clone(getSel());
      pr.id = rid();
      pr.x = Math.min(990, pr.x + 12);
      edit(() => W.props.push(pr));
      select('prop', pr.id);
      return;
    }
    if (b.id === 'edUndo') return undo();
    if (b.id === 'edRedo') return redo();
    if (b.id === 'edRegions') {
      showRegions = !showRegions;
      b.classList.toggle('on', showRegions);
      queueDraw();
      return;
    }
    if (b.id === 'edFit') {
      cam.s = 0;
      camApply();
      return;
    }
    if (D.edzoom) {
      const v = $('edView');
      camZoomAt(D.edzoom === 'in' ? 1.6 : 1 / 1.6, v.clientWidth / 2, v.clientHeight / 2);
      return;
    }
    if (b.id === 'edPublish') return publish();
    if (b.id === 'edDiscard') {
      edit(() => {
        W = clone(BASE);
        loadPaint();
      });
      sel = null;
      panel();
      ctx.toast('Draft cleared. Undo brings it back.');
      return;
    }
    if (b.id === 'edTokenSave') {
      const t = $('edTokenIn').value.trim();
      if (!/^(github_pat_|ghp_)\w{20,}$/.test(t)) {
        ctx.toast('That doesn’t look like a GitHub token');
        return;
      }
      setToken(t);
      $('edTokenIn').value = '';
      ctx.toast('Token saved on this device');
      return;
    }
    if (b.id === 'edTokenForget') {
      setToken('');
      ctx.toast('Token removed from this device');
      return;
    }
    if (b.id === 'edPlay') return playTest();
    if (b.id === 'edImportGo') return importList();
    if (b.id === 'edCopy') {
      navigator.clipboard?.writeText(worldText(W)).then(
        () => ctx.toast('world.js copied'),
        () => ctx.toast('Couldn’t copy'),
      );
      return;
    }
  });
  document.addEventListener('input', e => {
    if (e.target.closest('#edSel')) onField(e);
    if (e.target.id === 'edBsize') {
      bsize = +e.target.value;
      const s = e.target.closest('.edbsize').querySelector('.sub');
      if (s) s.textContent = `${bsize * 2 * PCELL} map units across`;
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'edShowPaint') {
      showPaint = e.target.checked;
      drawPaint();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.closest('#edSel')) {
      lastField = '';
      onField(e);
      if (e.target.dataset.f === 'n') renameId();
    }
  });
  document.addEventListener('keydown', e => {
    if (!$('v-mapedit').classList.contains('on')) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && sel) {
      e.preventDefault();
      delSel();
    } else if (e.key === 'Escape') {
      trailFrom = '';
      tool = 'select';
      select(null);
    }
  });
  new ResizeObserver(() => {
    if (!cam.ready && $('edView').clientWidth) camStart();
    else camApply(false);
  }).observe($('edView'));
  panel();
  queueDraw();
  lastBuild();
}
// first view: the whole map on a wide screen; on a phone, fill the box's height around Hearthstead
function camStart() {
  const v = $('edView');
  if (!v.clientWidth) return;
  cam.ready = true;
  if (v.clientWidth < 700) {
    const h = placeById('hearth') || W.places[0];
    cam.s = v.clientHeight / 640;
    cam.x = v.clientWidth / 2 - h.x * cam.s;
    cam.y = 0;
    camApply();
  } else {
    cam.s = 0;
    camApply();
  }
}
// the 2 MB map art loads only once the editor is opened (most visitors never see it)
let artOn = false;
function loadArt() {
  if (artOn) return;
  artOn = true;
  const im = $('edImg');
  im.src = im.dataset.src;
  loadWater();
}
export function editorShown() {
  if (!ready) return;
  loadArt();
  requestAnimationFrame(() => {
    if (!cam.ready) camStart();
    else camApply();
    queueDraw();
  });
}
