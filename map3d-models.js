// The 3D map's trees, buildings and bridges (docs/plans/66-map-3d.md): turns a region's file (art/map3d/<region>.json,
// from art-src/build3d.py) into shapes standing on its land. No browser needed: tests/plan66.test.js checks the layout.
import { Mesh, PAT, R, mk, rng } from './map3d-shapes.js';
import { KEEP, placesKit } from './map3d-places.js';
import { SHOP_SIZE, TOWN_SHOPS, shopBuilding } from './map3d-shops.js';

// trees, one unit tall
export const leafTree = mk(m => {
  m.drum(0, 0, 0.42, 0, 0.075, 0.05, 5, R.timber, PAT.planks);
  m.part = 4;
  m.blob(0, 0.62, 0, 0.36, 0.34, 0.36, R.leaf, PAT.leaf);
  m.blob(-0.2, 0.45, 0.13, 0.24, 0.2, 0.24, R.leaf, PAT.leaf, 0);
  m.blob(0.23, 0.48, 0.05, 0.23, 0.2, 0.23, R.leaf, PAT.leaf, 0);
  m.blob(0.02, 0.46, -0.22, 0.23, 0.2, 0.22, R.leaf, PAT.leaf, 0);
  m.blob(0.05, 0.82, 0.05, 0.21, 0.18, 0.2, R.leaf, PAT.leaf, 0);
});
// the same crown with far fewer sides, for trees deep in a forest where only the top shows
export const deepTree = mk(m => {
  m.part = 4;
  m.blob(0, 0.62, 0, 0.38, 0.36, 0.38, R.leaf, PAT.leaf, 0);
  m.blob(-0.18, 0.46, 0.14, 0.27, 0.23, 0.27, R.leaf, PAT.leaf, 0);
  m.blob(0.2, 0.48, -0.08, 0.27, 0.23, 0.27, R.leaf, PAT.leaf, 0);
});
export const pineTree = mk(m => {
  m.drum(0, 0, 0.2, 0, 0.06, 0.05, 5, R.timber, PAT.planks);
  m.part = 4;
  for (const [y, r, t] of [
    [0.1, 0.33, 0.5],
    [0.32, 0.26, 0.72],
    [0.55, 0.18, 1],
  ])
    m.drum(0, y, t, 0, r, 0, 9, R.pine, PAT.pine);
});
export const bush = mk(m => {
  m.part = 4;
  m.blob(0, 0.3, 0, 0.5, 0.42, 0.45, R.leaf, PAT.leaf);
  m.blob(0.32, 0.2, 0.2, 0.3, 0.26, 0.3, R.leaf, PAT.leaf, 0);
  m.blob(-0.35, 0.2, 0.1, 0.28, 0.26, 0.28, R.leaf, PAT.leaf, 0);
});
export const rock = mk(m => {
  m.part = 4;
  m.blob(0, 0.2, 0, 0.55, 0.42, 0.42, R.rock, PAT.plaster, 0);
  m.blob(0.5, 0.1, 0.25, 0.28, 0.26, 0.26, R.rock, PAT.plaster, 0);
  m.blob(-0.45, 0.08, 0.3, 0.24, 0.2, 0.2, R.rock, PAT.plaster, 0);
});
export const sailMesh = mk(m => {
  m.part = 5;
  m.box(-0.45, -0.45, -0.3, 0.45, 0.45, 0.4, R.timber);
  for (let i = 0; i < 4; i++) {
    const c = Math.cos(i * 1.5708),
      s = Math.sin(i * 1.5708),
      t = ([x, y, z]) => [x * c - y * s, x * s + y * c, z];
    const q = m.m;
    m.m = t;
    m.part = 6 + i;
    m.box(-0.16, 0, 0, 0.16, 7.4, 0.25, R.timber);
    m.quad(
      [
        [0.16, 1.4, 0.1],
        [2, 1.4, 0.1],
        [2, 7.2, 0.1],
        [0.16, 7.2, 0.1],
      ],
      R.plaster,
      PAT.planks,
      1.8,
      5.8,
    );
    m.m = q;
  }
});
export const wheelMesh = mk(m => {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832,
      b = ((i + 1) / n) * 6.2832;
    const P = (g, r, z) => [Math.cos(g) * r, Math.sin(g) * r, z];
    m.part = 5;
    for (const z of [-1, 1])
      m.quad(
        z > 0
          ? [P(a, 3.3, z), P(a, 4, z), P(b, 4, z), P(b, 3.3, z)]
          : [P(b, 3.3, z), P(b, 4, z), P(a, 4, z), P(a, 3.3, z)],
        R.timber,
      );
    m.quad([P(a, 4, 1), P(a, 4, -1), P(b, 4, -1), P(b, 4, 1)], R.timber, PAT.plain);
    m.part = 6;
    m.quad([P(a, 2.9, 1), P(a, 4.6, 1), P(a, 4.6, -1), P(a, 2.9, -1)], R.timber, PAT.planks);
    if (i % 2 === 0)
      for (const z of [-1, 1]) {
        const d = [-Math.sin(a) * 0.2, Math.cos(a) * 0.2];
        m.quad(
          [
            [-d[0], -d[1], z],
            [P(a, 3.4, 0)[0] - d[0], P(a, 3.4, 0)[1] - d[1], z],
            [P(a, 3.4, 0)[0] + d[0], P(a, 3.4, 0)[1] + d[1], z],
            [d[0], d[1], z],
          ],
          R.timber,
        );
      }
  }
});
export const puff = mk(m => m.blob(0, 0, 0, 1, 1, 1, R.smoke, PAT.smoke, 0));
export const flame = mk(m => {
  for (const [x, z, r, t] of [
    [0, 0, 0.8, 3.2],
    [0.5, 0.3, 0.5, 2],
    [-0.5, 0.1, 0.5, 2.3],
  ])
    m.drum(x, 0, t, z, r, 0, 5, R.fire, PAT.fire);
});
export const gull = mk(m => {
  m.part = 5;
  m.quad(
    [
      [-2, 0.7, 0],
      [0, 0, 0.35],
      [0, 0, -0.35],
      [-2, 0.7, -0.3],
    ],
    R.snow,
  );
  m.quad(
    [
      [0, 0, 0.35],
      [2, 0.7, 0],
      [2, 0.7, -0.3],
      [0, 0, -0.35],
    ],
    R.snow,
  );
});

// D: the region's file. height(x, z) and waterAt(x, z): the land under it, waterAt below 0 in water.
const DEEP = -7; // this far into a forest a tree is drawn with fewer sides
const FIELD_GAP = 32; // map units from a town's middle to the nearest big field
// woodAt(x, z): how far a spot is from the edge of the forest, below 0 inside it.
export function buildRegion(D, height, waterAt, woodAt = () => 9) {
  const { w: W, h: HH } = D,
    rnd = rng(11);
  const inst = { leaf: [], deep: [], pine: [], bush: [], rock: [] };
  const put = (k, x, z, s, kind = 0, y = height(x, z)) =>
    inst[k].push(x, y - 0.15, z, s, rnd() * 6.283, 3 + (((inst[k].length * 7 + rnd() * 9) | 0) % 240), kind, rnd());
  // a big field right under a town's walls crowds it, so those are left out
  const byTown = (x, z) => D.places.some(p => p.k === 'town' && Math.hypot(p.x - x, p.y - z + 6) < FIELD_GAP);
  const homes = [],
    spots = []; // buildings: kept from today's map, one for one
  for (const [k, x, z, hh] of D.props) {
    const y = z - 0.6;
    if (['leaf', 'pine', 'tree1', 'tree2', 'tree3', 'bush'].includes(k) && waterAt(x, y) < 0.8) continue;
    if (k === 'leaf') put(woodAt(x, y) < DEEP ? 'deep' : 'leaf', x, y, hh * 0.92 + 1);
    else if (k === 'pine') put('pine', x, y, hh * 1.05 + 1.5);
    else if (k === 'tree1') put('leaf', x, y, hh * 1.05);
    else if (k === 'tree2') put('pine', x, y, hh * 1.2);
    else if (k === 'tree3') put('leaf', x, y, hh * 1.1, 1);
    else if (k === 'bush') put('bush', x, y, 4);
    else if (k === 'rock') put('rock', x, y, 4.6);
    else if (k !== 'field' || !byTown(x, z)) spots.push([k, x, z]);
  }
  // ---------- buildings ----------
  const B = new Mesh(),
    sails = [],
    wheels = [],
    lamps = [],
    fires = [],
    chim = [];
  let part = 20;
  const next = () => {
    B.part = part = part > 235 ? 20 : part + 1;
  };
  const pt = (x, y, z) => B.m([x, y, z]);
  function house({
    w = 9,
    d = 7.5,
    hh = 4.6,
    rh = 5,
    roof = R.roof,
    wall = R.plaster,
    beams = true,
    chimney = 1,
    tiles = PAT.tiles,
    door = true,
  }) {
    const a = w / 2,
      b = d / 2,
      o = 0.9;
    next();
    B.box(-a - 0.2, -2.5, -b - 0.2, a + 0.2, 0.7, b + 0.2, R.rock, PAT.stones);
    B.box(-a, 0.7, -b, a, hh, b, wall, wall === R.rock ? PAT.stones : PAT.plaster);
    for (const s of [-1, 1]) {
      const x = a * s;
      const g = [
        [x, hh, b * s],
        [x, hh, -b * s],
        [x, hh + rh - 0.2, 0],
      ];
      B.tri(
        g,
        null,
        [
          [0, 0],
          [d, 0],
          [b, rh],
        ],
        wall,
        PAT.plaster,
      );
    }
    if (beams)
      for (const s of [-1, 1]) {
        for (const x of [-a, -a / 3, a / 3, a]) B.box(x - 0.2, 0.7, s * b - 0.12, x + 0.2, hh, s * b + 0.12, R.timber);
        for (const z of [-b, 0, b])
          B.box(s * a - 0.12, 0.7, z - 0.2, s * a + 0.12, z ? hh : hh + rh - 0.6, z + 0.2, R.timber);
        B.box(s * a - 0.14, hh - 0.3, -b, s * a + 0.14, hh + 0.1, b, R.timber);
        B.box(-a, 2.6, s * b - 0.1, a, 2.9, s * b + 0.1, R.timber);
      }
    const win = (x, y, z, side) => {
      const e = 0.7,
        q = 0.17,
        g = e + 0.26; // the frame
      if (side) B.box(x - 0.13, y - g, z - g, x + 0.13, y + g, z + g, R.timber);
      else B.box(x - g, y - g, z - 0.13, x + g, y + g, z + 0.13, R.timber);
      if (side) {
        const f = side * q;
        B.quad(
          [
            [x + f, y - e, z + e * side],
            [x + f, y - e, z - e * side],
            [x + f, y + e, z - e * side],
            [x + f, y + e, z + e * side],
          ],
          R.glass,
          PAT.window,
        );
      } else {
        const f = z > 0 ? q : -q,
          s = z > 0 ? 1 : -1;
        B.quad(
          [
            [x - e * s, y - e, z + f],
            [x + e * s, y - e, z + f],
            [x + e * s, y + e, z + f],
            [x - e * s, y + e, z + f],
          ],
          R.glass,
          PAT.window,
        );
      }
    };
    for (const s of [-1, 1]) {
      win(-a * 0.66, 2, b * s, 0);
      win(a * 0.66, 2, b * s, 0);
      win(a * s, 2, b * 0.5, s);
      win(a * s, 2, -b * 0.5, s);
      win(a * s, hh + 1.3, 0, s);
    }
    if (door) {
      B.box(-1.2, 0, b, 1.2, 3.45, b + 0.14, R.timber);
      B.box(-0.85, 0, b, 0.85, 3.1, b + 0.22, R.timber, PAT.planks);
      B.box(-1.3, 0, b, 1.3, 0.45, b + 1.1, R.rock, PAT.stones);
      const l = pt(0, 2.5, b + 2.2);
      lamps.push([...l, 11]);
    }
    next(); // roof: two slabs and their edges
    const k = o / (b + 0.001),
      low = hh - rh * k + 0.15,
      L2 = Math.hypot(b + o, rh * (1 + k)),
      th = 0.75,
      ax = a + 0.9;
    for (const s of [-1, 1]) {
      const e = [
          [-ax * s, low, (b + o) * s],
          [ax * s, low, (b + o) * s],
          [ax * s, hh + rh, 0],
          [-ax * s, hh + rh, 0],
        ],
        u = e.map(p => [p[0], p[1] + th, p[2]]);
      B.quad(u, roof, tiles, 2 * ax, L2);
      B.quad([e[0], e[1], u[1], u[0]], roof, 0);
      B.quad([e[1], e[2], u[2], u[1]], tiles === PAT.tiles ? R.timber : roof, 0);
      B.quad([e[3], e[0], u[0], u[3]], tiles === PAT.tiles ? R.timber : roof, 0);
    }
    B.box(-ax, hh + rh + th - 0.35, -0.3, ax, hh + rh + th + 0.25, 0.3, roof, 0);
    if (chimney) {
      next();
      const x = a * 0.5 * chimney;
      B.box(x - 0.85, hh + 1, -b * 0.5 - 0.85, x + 0.85, hh + rh + 2.4, -b * 0.5 + 0.85, R.rock, PAT.stones);
      B.box(x - 1.1, hh + rh + 2, -b * 0.5 - 1.1, x + 1.1, hh + rh + 2.5, -b * 0.5 + 1.1, R.rock);
      chim.push(pt(x, hh + rh + 3, -b * 0.5));
    }
  }
  const post = (x, z, t = 1.5) => B.box(x - 0.22, -0.8, z - 0.22, x + 0.22, t, z + 0.22, R.timber);
  const rail = (x0, z0, x1, z1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.2));
    for (let i = 0; i <= n; i++) post(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
    for (const y of [0.5, 1.05])
      B.box(
        Math.min(x0, x1) - 0.1,
        y,
        Math.min(z0, z1) - 0.1,
        Math.max(x0, x1) + 0.1,
        y + 0.3,
        Math.max(z0, z1) + 0.1,
        R.timber,
      );
  };
  // Fields lie on the slope instead of cutting into it: every corner drawn after this is set down on the land
  const drape = () => {
    const m = B.m,
      size = m([0, 1, 0])[1] - m([0, 0, 0])[1];
    B.m = ([a, b, d]) => {
      const [x, , z] = m([a, 0, d]);
      return [x, height(x, z) + b * size, z];
    };
  };
  // a box in short lengths, so a long one can bend with the land
  const strip = (x0, y0, z0, x1, y1, z1, row, pat) => {
    const nx = Math.ceil((x1 - x0) / 2.4),
      nz = Math.ceil((z1 - z0) / 2.4),
      at = (a, b, i, n) => a + ((b - a) * i) / n;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        B.box(at(x0, x1, i, nx), y0, at(z0, z1, j, nz), at(x0, x1, i + 1, nx), y1, at(z0, z1, j + 1, nz), row, pat);
  };
  function field(w, d) {
    drape();
    next();
    rail(-w, -d, w, -d);
    rail(-w, d, -2, d);
    rail(2, d, w, d);
    rail(-w, -d, -w, d);
    rail(w, -d, w, d);
    next();
    strip(-w + 0.6, -1, -d + 0.6, w - 0.6, 0.25, d - 0.6, R.soil, PAT.planks);
    const rows = [R.snow, R.leaf, R.thatch, R.roof, R.leaf];
    for (let i = 0; i < 5; i++) {
      next();
      const x = -w + 1.6 + (i * (2 * w - 3.2)) / 4;
      strip(x - 0.5, 0.2, -d + 1.3, x + 0.5, i === 2 ? 1.7 : 1.15, d - 1.3, rows[i], PAT.crop);
    }
  }
  const place = (x, z, rot = 0, s = 1, y = height(x, z)) => B.at(x, y, z, rot, s);
  const PLC = Object.fromEntries(D.places.map(p => [p.id, p]));
  const corners = (f, g = 0) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => {
      const c = Math.cos(f[4]),
        s = Math.sin(f[4]),
        u = a * (f[2] + g),
        v = b * (f[3] + g);
      return [f[0] + u * c + v * s, f[1] - u * s + v * c];
    });
  const touch = (f, g, gap = 0) => {
    const A1 = corners(f, gap),
      B1 = corners(g);
    for (const r of [f[4], f[4] + Math.PI / 2, g[4], g[4] + Math.PI / 2]) {
      const d = [Math.cos(r), -Math.sin(r)],
        a = A1.map(q => q[0] * d[0] + q[1] * d[1]),
        b = B1.map(q => q[0] * d[0] + q[1] * d[1]);
      if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false;
    }
    return true;
  };
  // how far the land climbs above the middle of a piece of ground
  const rise = ([x, z, a, b, turn]) => {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    let top = -99;
    for (let u = -1; u <= 1; u += 0.25)
      for (let v = -1; v <= 1; v += 0.25)
        top = Math.max(top, height(x + u * a * c + v * b * s, z - u * a * s + v * b * c));
    return top - height(x, z);
  };
  // A town's shops stand in rings round its square, doors to the middle, each on the nearest dry ground that is free
  function townOf(id) {
    const { x, y: z, k: kind } = PLC[id];
    if (kind === 'town') towns.push([x, z]);
    const ways = Object.entries(D.roads)
      .filter(([k]) => k.split('|').includes(id))
      .flatMap(([, p]) => p);
    TOWN_SHOPS[id].forEach((k, n) => {
      const [a, b, top] = SHOP_SIZE[k];
      for (let r = ({ town: 11, camp: 12 }[kind] ?? 7) + b; r < 46; r += 0.5)
        for (let i = 0; i < 48; i++) {
          // start each one a golden angle on from the last, so the rings fill evenly
          const t = n * 2.4 + i * 0.1309,
            px = x + Math.cos(t) * r,
            pz = z + Math.sin(t) * r,
            f = [px, pz, a, b, Math.atan2(x - px, z - pz)];
          if (homes.some(q => touch(f, q, 2.8)) || corners(f, 1.5).some(c => waterAt(...c) < 1.5)) continue;
          if (kind !== 'town' && rise(f) > 0.9) continue;
          if (ways.some(p => touch([p[0], p[1], 1.2, 1.2, 0], f))) continue;
          homes.push(f);
          yards.push([...f]);
          place(px, pz, f[4], 1, height(px, pz) + Math.min(0.7, rise(f) * 0.8));
          shopBuilding(k, { B, next, pt, house, post, rail, lamps, fires, chim });
          shops.push({ town: id, k, x: px, z: pz, top: height(px, pz) + top });
          return;
        }
    });
  }
  const { make, crystals, logs, ore, stump } = placesKit({ B, next, pt, place, put, post, lamps, fires, height });
  for (const id in KEEP)
    if (PLC[id]) for (const [dx, dz, ...f] of KEEP[id]) homes.push([PLC[id].x + dx, PLC[id].y + dz, ...f]);
  const shops = [], // where each town's shops stand, for their signs
    yards = [], // and the ground they take: middle, half width, half depth, turn
    towns = [];
  if (PLC.hearth) {
    // Hearthstead: its shops round a well
    const { x, y: z } = PLC.hearth;
    townOf('hearth');
    place(x, z);
    next();
    B.drum(0, -0.5, 1.5, 0, 1.7, 1.7, 9, R.rock, PAT.stones);
    B.drum(0, 1.45, 1.52, 0, 1.25, 1.25, 9, R.fresh);
    next();
    for (const s of [-1, 1]) B.box(s * 1.4 - 0.2, 1, -0.2, s * 1.4 + 0.2, 4.2, 0.2, R.timber);
    B.quad(
      [
        [-2.1, 3.9, 1.5],
        [2.1, 3.9, 1.5],
        [2.1, 5.1, 0],
        [-2.1, 5.1, 0],
      ],
      R.roof,
      PAT.tiles,
      4,
      2,
    );
    B.quad(
      [
        [2.1, 3.9, -1.5],
        [-2.1, 3.9, -1.5],
        [-2.1, 5.1, 0],
        [2.1, 5.1, 0],
      ],
      R.roof,
      PAT.tiles,
      4,
      2,
    );
    for (const [dx, dz] of [
      [-7, -15],
      [8, -14],
      [-18, -8],
      [18, -8],
      [-16.5, 10],
      [16.5, 10],
      [-3, 17.5],
    ])
      put('leaf', x + dx, z + dz, 6.4);
    for (const [dx, dz] of [
      [-5.5, -8],
      [5.8, -8],
      [-9, 5],
      [9, 5],
    ])
      put('bush', x + dx, z + dz, 2.4);
    for (const s of [-1, 1]) {
      place(x + s * 5, z + 3.5);
      next();
      post(0, 0, 3.4);
      B.box(-0.45, 3.2, -0.45, 0.45, 4.1, 0.45, R.fire, PAT.window);
      lamps.push([x + s * 5, height(x + s * 5, z + 3.5) + 4, z + 3.5, 17]);
    }
  }
  if (PLC.moss) townOf('moss');
  for (const id in make) if (PLC[id]) make[id](PLC[id].x, PLC[id].y);
  if (PLC.mill) {
    // The Old Mill: thatched house, turning wheel, pond
    const { x, y: z } = PLC.mill,
      y = 1.5;
    place(x, z - 2, -0.12, 1.18, y);
    house({ w: 12, d: 9, hh: 5.4, rh: 6.4, roof: R.thatch, tiles: PAT.thatch, chimney: -1 });
    next();
    B.box(6, -2, -1.2, 9.4, 1, -0.6, R.timber, PAT.planks);
    B.box(8.6, -2, -1.4, 9.4, 4.6, -0.5, R.timber);
    B.box(8.6, -2, 1.7, 9.4, 4.6, 2.5, R.timber);
    B.box(5.8, 3.4, 0.1, 9.6, 4.2, 0.8, R.timber);
    const w = pt(7.7, 3.6, 0.5);
    wheels.push([...w, 1.18, -0.12 + Math.PI / 2]);
    for (const [dx, dz] of [
      [-9, 4],
      [-8, -6],
      [2, -10],
      [13, -5],
    ])
      put('bush', x + dx, z + dz, 3.2);
    for (const [dx, dz] of [
      [4.5, 8],
      [13, 3.4],
    ])
      put('rock', x + dx, z + dz, 2.6);
    place(x - 4, z + 7.5, 0, 1, y);
    next();
    for (const q of [-1, 0, 1]) {
      B.drum(q * 1.6, -0.5, 1.6, 0, 0.7, 0.62, 7, R.thatch, PAT.planks);
    }
  }
  if (PLC.bramble) {
    // Bramble Crossing: signpost, campfire, bench
    const { x, y: z } = PLC.bramble;
    place(x, z, 0.35);
    next();
    B.drum(0, -0.5, 0.9, 0, 1.9, 1.3, 8, R.rock, PAT.stones);
    B.box(-0.38, 0, -0.38, 0.38, 10, 0.38, R.timber, PAT.planks);
    next();
    B.box(-0.2, 8, 0.38, 4.6, 9.4, 0.72, R.timber, PAT.planks);
    next();
    B.box(-4.6, 6.4, 0.38, 0.4, 7.7, 0.72, R.timber, PAT.planks);
    next();
    B.box(-0.3, 5, -0.72, 3.8, 6.1, -0.38, R.timber, PAT.planks);
    place(x - 5, z + 7);
    next();
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      B.box(
        Math.cos(a) * 1.5 - 0.42,
        -0.4,
        Math.sin(a) * 1.5 - 0.42,
        Math.cos(a) * 1.5 + 0.42,
        0.7,
        Math.sin(a) * 1.5 + 0.42,
        R.rock,
      );
    }
    next();
    B.box(-1.1, 0, -0.25, 1.1, 0.5, 0.25, R.timber);
    B.box(-0.25, 0.1, -1.1, 0.25, 0.6, 1.1, R.timber);
    const f = pt(0, 0.4, 0);
    fires.push(f);
    lamps.push([f[0], f[1] + 2.4, f[2], 24]);
    place(x + 6, z + 6, -0.6);
    next();
    B.box(-2.6, 1, -0.6, 2.6, 1.4, 0.6, R.timber, PAT.planks);
    B.box(-2.2, -0.5, -0.4, -1.7, 1, 0.4, R.timber);
    B.box(1.7, -0.5, -0.4, 2.2, 1, 0.4, R.timber);
    B.box(-2.6, 1.8, -0.8, 2.6, 2.5, -0.55, R.timber, PAT.planks);
    for (const [dx, dz] of [
      [-11, -1],
      [10, -1],
      [-5, -8],
      [6, -8],
      [1, 11],
    ])
      put('bush', x + dx, z + dz, 3);
  }
  // Ground each building stands on: middle, half width, half depth, turn. The 3D homes are bigger than their pictures were,
  // so a farm or field that would touch one moves to the nearest free ground, clear of water and trails.
  const FOOT = {
    farm: [1.7, 0.3, 8.2, 5.2, 0.25],
    field: [0, -2, 7.2, 6.8, 0],
    cottage: [0, 0, 4.6, 4.2, -0.4],
    cottage2: [0, 0, 4.8, 4.4, 0.5],
    gather_field: [0, -2, 6.4, 4.6, 0],
    windmill: [0, 0, 4.4, 4.4, 0.5],
    lodge: [0, 0, 5, 4.4, 0.3],
    gather_grove: [0, 0, 7, 5, 0],
    gather_crystal: [0, 0, 5, 4.4, 0],
    gather_ore: [0, 0, 4.8, 3.4, 0],
    chapel: [1.6, 0, 8, 5, -0.35],
    wheat: [0, 0, 5.4, 4, 0.2],
  };
  // Hearthstead's homes are taller than the hero, so its trails end at the edge of the village
  const far = p => Math.hypot(p[0] - PLC.hearth.x, p[1] - PLC.hearth.y) > 21;
  if (PLC.hearth) for (const k in D.roads) if (k.split('|').includes('hearth')) D.roads[k] = D.roads[k].filter(far);
  if (PLC.mill) homes.push([PLC.mill.x + 1, PLC.mill.y - 2, 9.5, 6.5, -0.12]);
  for (const p of D.places) if (p.k !== 'town' && TOWN_SHOPS[p.id]) townOf(p.id); // villages
  const solid = homes.map(f => [...f]),
    trail = Object.values(D.roads).flat(),
    moved = [];
  for (const s of spots) {
    const [k, x, z0] = s,
      f = FOOT[k];
    if (!f) continue;
    let best = null;
    const walls = !['field', 'gather_field', 'wheat', 'gather_grove', 'gather_crystal', 'gather_ore'].includes(k); // walls need level ground, or the hill comes in
    for (let r = 0; r <= 26 && !best; r += 0.5)
      for (let i = 0; i < (r ? 24 : 1); i++) {
        const dx = Math.cos(i * 0.2618) * r,
          dz = Math.sin(i * 0.2618) * r,
          g = [x + dx + f[0], z0 - 4 + dz + f[1], f[2], f[3], f[4]];
        if (
          solid.some(q => touch(g, q, 0.9)) ||
          corners(g, 1).some(c => c[0] < 2 || c[1] < 2 || c[0] > W - 2 || c[1] > HH - 2 || waterAt(...c) < 1) ||
          trail.some(t => touch([t[0], t[1], 0.9, 0.9, 0], g)) ||
          (walls && rise(g) > 0.9)
        )
          continue;
        best = [dx, dz, g];
        break;
      }
    if (!best) continue;
    solid.push(Object.assign(best[2], { walls }));
    if (best[0] || best[1]) {
      moved.push([k, Math.round(x), Math.round(z0), +Math.hypot(best[0], best[1]).toFixed(1)]);
      s[3] = best[0];
      s[4] = best[1];
    }
  }
  // forest trees stand back from a settlement, so they don't hide it whichever way the map is turned
  const room = D.places.filter(p => KEEP[p.id]).map(p => [p.x, p.y, { town: 44, mark: 20 }[p.k] ?? 25]);
  const crowds = (x, z, size) => size > 9 && room.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
  for (const k of Object.keys(inst)) {
    const keep = [];
    for (let i = 0; i < inst[k].length; i += 8) {
      const v = inst[k].slice(i, i + 8),
        g = k === 'bush' ? 1.2 : 1.6;
      if (!crowds(v[0], v[2], v[3]) && !solid.some(q => touch([v[0], v[2], g, g, 0], q))) keep.push(...v);
    }
    inst[k] = keep;
  }
  for (const [k, x0, z0, dx = 0, dz = 0] of spots) {
    const x = x0 + dx,
      z = z0 - 4 + dz;
    if (k === 'farm') {
      place(x - 1.5, z, 0.25, 0.86);
      house({ chimney: 1 });
      place(x + 6.4, z + 1.2, 0.25, 0.62);
      field(3.6, 4.4);
    }
    if (k === 'cottage') {
      place(x, z, -0.4, 0.84);
      house({ w: 8 });
    }
    if (k === 'cottage2') {
      place(x, z, 0.5, 0.88);
      house({ w: 8, roof: R.thatch, tiles: PAT.thatch });
    }
    if (k === 'lodge') {
      place(x, z, 0.3, 0.9);
      house({ w: 9, roof: R.thatch, tiles: PAT.thatch, wall: R.timber, beams: false });
    }
    if (k === 'gather_crystal') {
      place(x, z);
      crystals(0, 0, 1.5, 8);
    }
    if (k === 'gather_ore') {
      place(x, z);
      ore(0, 0, 1.1);
    }
    if (k === 'gather_grove') {
      // felled ground: stumps, a stack of logs, three trees still up
      place(x, z);
      stump(-1, 3);
      stump(2.6, 1.6);
      stump(-4, 1);
      place(x + 3, z - 2, 0.4, 0.8);
      logs(0, 0, 2);
      for (const [dx, dz] of [
        [-5.5, -3],
        [-1, -5],
        [6.5, 3],
      ])
        put('leaf', x + dx, z + dz, 11);
    }
    if (k === 'field') {
      place(x, z - 2);
      field(6.6, 6.2);
    }
    if (k === 'gather_field') {
      place(x, z - 2);
      wheat(6, 4, 26, 2.6);
      next();
      B.drum(4.4, 0, 2.6, 1.6, 1.5, 0.7, 8, R.thatch, PAT.wheat);
      B.drum(4.4, 2.4, 3.4, 1.6, 0.6, 1.1, 8, R.thatch, PAT.wheat);
    }
    if (k === 'wheat') {
      place(x, z, 0.2);
      wheat(5, 3.6, 22);
    }
    if (k === 'palm') palm(x, z + 3.5);
    if (k === 'jetty') jetty(x, z + 3);
    if (k === 'windmill') {
      place(x, z, 0.5, 1);
      next();
      B.drum(0, -1.5, 1, 0, 4, 3.7, 10, R.rock, PAT.stones);
      next();
      B.drum(0, 1, 10, 0, 3.4, 2.3, 10, R.plaster, PAT.plaster);
      B.box(-0.8, 1, 2.9, 0.8, 3.8, 3.5, R.timber, PAT.planks);
      B.quad(
        [
          [-0.6, 6, 3],
          [0.6, 6, 3],
          [0.6, 7.3, 2.85],
          [-0.6, 7.3, 2.85],
        ],
        R.glass,
        PAT.window,
      );
      next();
      B.drum(0, 9.8, 13.6, 0, 3.1, 0, 10, R.thatch, PAT.thatch);
      B.box(-0.35, 9.8, 1.5, 0.35, 10.5, 3.9, R.timber);
      sails.push([...pt(0, 10.1, 4), 1, 0.5]);
      lamps.push([...pt(0, 3, 5), 11]);
    }
    if (k === 'chapel') {
      place(x, z, -0.35, 1);
      house({ w: 11, d: 7, hh: 5, rh: 5, roof: R.slate, wall: R.plaster, beams: false, chimney: 0, door: false });
      next();
      B.box(4.4, -2.5, -2.4, 9, 11, 2.4, R.plaster, PAT.stones);
      B.quad(
        [
          [5.9, 7.6, 2.55],
          [7.5, 7.6, 2.55],
          [7.5, 9.8, 2.55],
          [5.9, 9.8, 2.55],
        ],
        R.glass,
        PAT.window,
      );
      B.box(5.7, 0, 2.4, 7.7, 3.4, 2.65, R.timber, PAT.planks);
      next();
      B.at(...pt(6.7, 0, 0), -0.35 + 0.785, 1);
      B.drum(0, 11, 17, 0, 4, 0, 4, R.slate, PAT.tiles);
      place(x, z, -0.35);
      lamps.push([...pt(6.7, 2.5, 5), 12]);
    }
    if (k === 'boat') {
      place(x, z, 0.5, 1, Math.max(0.1, height(x, z)));
      boatInto(B);
    }
  }
  function wheat(w, d, n, clear = 0) {
    drape();
    next();
    strip(-w, -1, -d, w, 0.15, d, R.soil, PAT.planks);
    for (let i = 0; i < n; i++) {
      next();
      const a = -w + 0.6 + rnd() * (2 * w - 1.2 - clear),
        b = -d + 0.6 + rnd() * (2 * d - 1.4),
        t = 2.4 + rnd() * 1.4;
      B.box(a - 0.35, 0, b - 0.3, a + 0.35, t, b + 0.3, R.thatch, PAT.wheat);
    }
  }
  function palm(x, z) {
    place(x, z, rnd() * 6);
    next();
    for (let i = 0; i < 4; i++)
      B.drum(i * i * 0.16, i * 1.7 - 0.3, i * 1.7 + 1.6, 0, 0.42 - i * 0.05, 0.36 - i * 0.05, 6, R.timber, PAT.planks);
    next();
    const top = [1.7, 6.5, 0];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        c = Math.cos(a),
        s = Math.sin(a),
        q = (r, y, w) => [
          [top[0] + c * r - s * w, top[1] + y, s * r + c * w],
          [top[0] + c * r + s * w, top[1] + y, s * r - c * w],
        ];
      const [p0, p1] = q(0, 0.1, 0.25),
        [p2, p3] = q(2.2, 0.7, 0.75),
        [p4, p5] = q(4, -1, 0.15);
      B.quad([p1, p3, p2, p0], R.leaf);
      B.quad([p3, p5, p4, p2], R.leaf);
      B.quad([p0, p2, p3, p1], R.leaf);
      B.quad([p2, p4, p5, p3], R.leaf);
    }
  }
  // a small pier out over the sea, from the nearest shore toward open water
  function jetty(x, z) {
    let best = [0, 9];
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927,
        d = waterAt(x + Math.cos(a) * 7, z + Math.sin(a) * 7);
      if (d < best[1]) best = [a, d];
    }
    place(x, z, -best[0], 1, 0);
    next();
    B.box(-5, 0.9, -1.3, 6, 1.25, 1.3, R.timber, PAT.planks);
    for (const a of [-4, 0, 5])
      for (const s of [-1.3, 1.3]) B.box(a - 0.25, -2.5, s - 0.25, a + 0.25, 2, s + 0.25, R.timber);
  }
  function boatInto(m) {
    next();
    const L1 = 4.2,
      wd = 1.5;
    for (const s of [-1, 1]) {
      m.quad(
        [
          [-L1 * 0.6, 0, 0.5 * s],
          [L1 * 0.6, 0, 0.5 * s],
          [L1 * 0.62, 1.4, wd * s],
          [-L1 * 0.62, 1.4, wd * s],
        ],
        R.timber,
        PAT.planks,
        6,
        1.7,
      );
      m.quad(
        [
          [L1 * 0.6, 0, 0.5 * s],
          [L1 * 0.8, 0.3, 0],
          [L1, 1.9, 0],
          [L1 * 0.62, 1.4, wd * s],
        ],
        R.timber,
        PAT.planks,
        2,
        1.7,
      );
      m.quad(
        [
          [-L1 * 0.6, 0, 0.5 * s],
          [-L1 * 0.8, 0.3, 0],
          [-L1, 1.8, 0],
          [-L1 * 0.62, 1.4, wd * s],
        ],
        R.timber,
        PAT.planks,
        2,
        1.7,
      );
    }
    m.quad(
      [
        [-L1 * 0.7, 0.5, 1],
        [L1 * 0.7, 0.5, 1],
        [L1 * 0.7, 0.5, -1],
        [-L1 * 0.7, 0.5, -1],
      ],
      R.soil,
    );
    m.box(-0.4, 1, -1.3, 0.4, 1.25, 1.3, R.timber);
  }
  // a bridge wherever a trail crosses water; trails that share a crossing share the bridge
  const bridges = [];
  for (const road of Object.values(D.roads))
    for (let i = 0; i < road.length; i++) {
      if (waterAt(...road[i]) >= 0.2) continue;
      const i0 = i;
      while (i < road.length && waterAt(...road[i]) < 0.2) i++;
      if (i0 < 2 || i > road.length - 2) continue; // the trail starts or ends in the water: a picture's own pond
      const a = road[i0 - 2],
        b = road[Math.min(road.length - 1, i + 1)],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 2,
        rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (bridges.some(q => Math.hypot(q.mid[0] - (a[0] + b[0]) / 2, q.mid[1] - (a[1] + b[1]) / 2) < 6)) continue;
      const ha = height(...a),
        hb = height(...b),
        mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      B.at(mid[0], 0, mid[1], rot, 1);
      const n = 11,
        arch = t => ha + (hb - ha) * t + 0.35 + Math.sin(t * 3.14159) * 2.1;
      next();
      for (let i = 0; i < n; i++) {
        const t0 = i / n,
          t1 = (i + 1) / n,
          x0 = (t0 - 0.5) * len,
          x1 = (t1 - 0.5) * len,
          y0 = arch(t0),
          y1 = arch(t1);
        for (const [z0, z1, e] of [[-2, 2, 0]]) {
          B.quad(
            [
              [x0, y0, z1],
              [x1 - 0.12, y1, z1],
              [x1 - 0.12, y1, z0],
              [x0, y0, z0],
            ],
            R.timber,
            PAT.plain,
          );
        }
        for (const s of [-1, 1])
          B.quad(
            s > 0
              ? [
                  [x0, y0 - 0.9, 2],
                  [x1, y1 - 0.9, 2],
                  [x1, y1, 2],
                  [x0, y0, 2],
                ]
              : [
                  [x1, y1 - 0.9, -2],
                  [x0, y0 - 0.9, -2],
                  [x0, y0, -2],
                  [x1, y1, -2],
                ],
            R.timber,
            PAT.planks,
          );
      }
      next();
      for (const s of [-1, 1])
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            x = (t - 0.5) * len,
            y = arch(t);
          if (i % 2 === 0 || i === n) B.box(x - 0.2, y - 1.2, s * 2 - 0.2, x + 0.2, y + 1.7, s * 2 + 0.2, R.timber);
          if (i < n) {
            const x1 = ((i + 1) / n - 0.5) * len,
              y1 = arch((i + 1) / n);
            B.quad(
              [
                [x, y + 1.2, s * 2],
                [x1, y1 + 1.2, s * 2],
                [x1, y1 + 1.6, s * 2],
                [x, y + 1.6, s * 2],
              ],
              R.timber,
            );
          }
        }
      bridges.push({ mid, len, rot, arch });
    }

  return {
    inst,
    build: B.v,
    sails,
    wheels,
    lamps,
    fires,
    chim,
    bridges,
    shops,
    yards,
    towns,
    rise,
    solid,
    moved,
    touch,
    corners,
  };
}
