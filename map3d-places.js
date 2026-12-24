// The 3D map's own places past Emberhollow Vale (docs/plans/66-map-3d.md): one function each, called by buildRegion() in
// map3d-models.js with its tools. A place listed here needs no picture from art-src/build3d.py (MODELS there).
import { PAT, R } from './map3d-shapes.js';

// ground a place keeps for itself before its shops and homes are set down: [x, z, half width, half depth, turn] from its middle
export const KEEP = {
  moss: [
    [0, 0, 4, 4, 0],
    [-14, 2, 3.6, 3.6, 0],
    [12, -10, 3.6, 3.6, 0],
  ],
  moon: [[0, 0, 13, 13, 0]],
  timberholl: [
    [0, 0, 3, 3, 0],
    [-5, -10, 4, 4, 0],
    [2, 11, 5, 3, 0],
  ],
  glimmercov: [
    [0, 0, 3, 3, 0],
    [9, -8, 5, 4.5, 0],
    [-15, 3, 5, 4.5, 0],
    [-5, 11, 3.4, 3.4, 0],
  ],
  rustrockqu: [[0, -1, 12.5, 10.5, 0]],
};

// kit: B (the mesh), next (a new part, so it gets its own outline), pt, place, put, post, lamps, fires, height
export function placesKit({ B, next, pt, place, put, post, lamps, fires, height }) {
  const box = (...a) => B.box(...a),
    drum = (...a) => B.drum(...a);
  // a gabled cabin with its floor at y
  function cabin(y, w, d, hh, rh, roof) {
    const a = w / 2,
      b = d / 2;
    next();
    box(-a, y, -b, a, y + hh, b, R.plaster, PAT.plaster);
    for (const s of [-1, 1]) {
      B.tri(
        [
          [a * s, y + hh, b * s],
          [a * s, y + hh, -b * s],
          [a * s, y + hh + rh, 0],
        ],
        null,
        [
          [0, 0],
          [d, 0],
          [b, rh],
        ],
        R.plaster,
        PAT.plaster,
      );
      for (const x of [-a, a]) box(x - 0.2, y, s * b - 0.12, x + 0.2, y + hh, s * b + 0.12, R.timber);
      box(-a, y + hh - 0.3, s * b - 0.1, a, y + hh, s * b + 0.1, R.timber);
      for (const x of [-a * 0.5, a * 0.5])
        box(x - 0.55, y + 1.1, s * b - 0.16, x + 0.55, y + 2.3, s * b + 0.16, R.glass, PAT.window);
    }
    box(-0.6, y, b, 0.6, y + 2.3, b + 0.2, R.timber, PAT.planks);
    next();
    const o = 0.8,
      low = y + hh - (rh * o) / b,
      ax = a + 0.8,
      len = Math.hypot(b + o, rh + (rh * o) / b);
    for (const s of [-1, 1]) {
      const e = [
          [-ax * s, low, (b + o) * s],
          [ax * s, low, (b + o) * s],
          [ax * s, y + hh + rh, 0],
          [-ax * s, y + hh + rh, 0],
        ],
        u = e.map(p => [p[0], p[1] + 0.6, p[2]]);
      B.quad(u, roof, PAT.tiles, 2 * ax, len);
      B.quad([e[0], e[1], u[1], u[0]], roof);
      B.quad([e[1], e[2], u[2], u[1]], R.timber);
      B.quad([e[3], e[0], u[0], u[3]], R.timber);
    }
  }
  const lantern = (x, y, z, r = 13) => {
    next();
    box(x - 0.4, y - 0.5, z - 0.4, x + 0.4, y + 0.5, z + 0.4, R.fire, PAT.window);
    lamps.push([...pt(x, y, z), r]);
  };
  const campfire = (x, z) => {
    next();
    for (let i = 0; i < 8; i++) {
      const c = x + Math.cos(i * 0.785) * 1.5,
        s = z + Math.sin(i * 0.785) * 1.5;
      box(c - 0.42, -0.4, s - 0.42, c + 0.42, 0.7, s + 0.42, R.rock);
    }
    const f = pt(x, 0.4, z);
    fires.push(f);
    lamps.push([f[0], f[1] + 2.4, f[2], 22]);
  };
  // a tent: two slopes of canvas, open to the front
  const tent = (w, d, h, row) => {
    next();
    for (const s of [-1, 1])
      B.quad(
        [
          [w * s, -0.2, d * s],
          [w * s, -0.2, -d * s],
          [0, h, -d * s],
          [0, h, d * s],
        ],
        row,
        PAT.plaster,
        d * 2,
        h,
      );
    B.tri(
      [
        [w, -0.2, -d],
        [-w, -0.2, -d],
        [0, h, -d],
      ],
      null,
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      row,
    );
    B.tri(
      [
        [-w, -0.2, d - 0.3],
        [w, -0.2, d - 0.3],
        [0, h, d - 0.3],
      ],
      null,
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      R.timber,
    );
    next();
    box(-0.18, -0.3, d - 0.3, 0.18, h + 0.7, d, R.timber);
  };
  const logs = (x, z, rows) => {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < rows - j; i++) {
        next();
        const a = x + (i - (rows - j - 1) / 2) * 1.5,
          y = 0.6 + j * 1.25;
        box(a - 0.65, y - 0.65, z - 3, a + 0.65, y + 0.65, z + 3, R.timber, PAT.planks);
        for (const s of [-1, 1])
          box(a - 0.45, y - 0.45, z + s * 3.05 - 0.05, a + 0.45, y + 0.45, z + s * 3.05 + 0.05, R.sand);
      }
  };
  const stump = (x, z, r = 0.9) => {
    next();
    drum(x, -0.5, 1, z, r * 1.25, r, 8, R.timber, PAT.planks);
    drum(x, 1, 1.05, z, r * 0.8, r * 0.8, 8, R.sand);
  };
  // crystals growing out of dark rock
  function crystals(x, z, s = 1, n = 6) {
    next();
    B.blob(x, 0.3 * s, z, 2.8 * s, 1.5 * s, 2.3 * s, R.slate, PAT.plaster, 0);
    B.blob(x + 1.7 * s, 0.1, z + 1.1 * s, 1.5 * s, 1.1 * s, 1.3 * s, R.slate, PAT.plaster, 0);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + x,
        r = (i ? 0.9 + (i % 3) * 0.45 : 0) * s,
        h = (i ? 2.4 + (i % 3) * 0.9 : 5.6) * s,
        cx = x + Math.cos(a) * r,
        cz = z + Math.sin(a) * r,
        w = (i ? 0.5 : 0.8) * s;
      next();
      drum(cx, 0.6 * s, h * 0.72, cz, w * 0.8, w, 5, R.gem, PAT.gem);
      drum(cx, h * 0.72, h, cz, w, 0, 5, R.gem, PAT.gem);
    }
  }
  // red iron showing in broken grey rock
  function ore(x, z, s = 1) {
    for (const [dx, dz, r, h] of [
      [0, 0, 2.6, 2.3],
      [2.7, 0.9, 1.7, 1.3],
      [-2.3, 1.1, 1.5, 1],
    ]) {
      const a = x + dx * s,
        b = z + dz * s;
      next();
      B.blob(a, 0.3 * s, b, r * s, h * s, r * 0.85 * s, R.rock, PAT.stones, 0);
      next();
      B.blob(
        a + 0.4 * s,
        h * 0.55 * s,
        b + r * 0.42 * s,
        r * 0.5 * s,
        h * 0.42 * s,
        r * 0.5 * s,
        R.roof,
        PAT.plaster,
        0,
      );
    }
  }
  // a tree wide enough to live in: roots, a platform round the trunk, a cabin on it, the crown behind
  const DECK = 10;
  function homeTree(x, z, turn, s, roof) {
    place(x, z, turn, s);
    next();
    drum(0, -1.5, 3, 0, 3.6, 2.5, 9, R.timber, PAT.planks);
    drum(0, 3, 19, 0, 2.5, 1.5, 9, R.timber, PAT.planks);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.4;
      drum(Math.cos(a) * 3, -1.5, 1.6, Math.sin(a) * 3, 1.5, 0.3, 5, R.timber, PAT.planks);
    }
    next();
    drum(0, DECK - 0.8, DECK, 1.6, 5, 5.6, 12, R.timber, PAT.planks);
    next();
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236,
        c = Math.cos(a) * 5.3,
        d = 1.6 + Math.sin(a) * 5.3;
      box(c - 0.18, DECK, d - 0.18, c + 0.18, DECK + 1.5, d + 0.18, R.timber);
    }
    B.shift(0, 2.6);
    cabin(DECK, 5.6, 4.4, 3.4, 3.4, roof);
    lantern(3.6, DECK + 2.2, 2.4, 12);
    B.shift(0, -2.6);
    for (const [cx, cy, cz, r] of [
      [0, 21.5, -2.6, 6],
      [-4.6, 18.6, -2.4, 4.2],
      [4.8, 19, -2, 4.2],
      [0, 18.2, -6, 4.4],
      [1.5, 25, -3, 3.8],
    ]) {
      next();
      B.blob(cx, cy, cz, r, r * 0.86, r, R.leaf, PAT.leaf);
    }
    // the way up
    next();
    for (let i = 0; i < 9; i++) {
      const a = 2.5 - i * 0.26,
        y = 0.6 + i * 1.05;
      box(
        Math.cos(a) * 3.3 - 0.8,
        y,
        Math.sin(a) * 3.3 - 0.5,
        Math.cos(a) * 3.3 + 0.8,
        y + 0.35,
        Math.sin(a) * 3.3 + 0.5,
        R.timber,
      );
    }
    return [x, pt(0, DECK, 1.6)[1], z];
  }
  // a rope bridge from deck to deck, sagging in the middle
  function ropeBridge([x0, y0, z0], [x1, y1, z1]) {
    const l = Math.hypot(x1 - x0, z1 - z0),
      a = 5.4 / l,
      n = 9;
    B.at(x0, 0, z0, -Math.atan2(z1 - z0, x1 - x0), 1);
    const at = i => {
      const t = i / n;
      return [l * (a + (1 - 2 * a) * t), y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1.6];
    };
    next();
    for (let i = 0; i < n; i++) {
      const [u, y] = at(i),
        [v, w] = at(i + 1);
      box(u, Math.min(y, w) - 0.25, -1, v - 0.15, Math.max(y, w) - 0.05, 1, R.timber);
      for (const s of [-1, 1]) box(u, y + 1.1, s - 0.1, v, y + 1.35, s + 0.1, R.thatch);
    }
  }

  const make = {
    // Mossgate: three great trees with homes in them, rope bridges between, the shops on the ground around
    moss(x, z) {
      const decks = [
        homeTree(x, z, 0.5, 1.05, R.brick),
        homeTree(x - 14, z + 2, 0.9, 0.86, R.teal),
        homeTree(x + 12, z - 10, 0.2, 0.92, R.plum),
      ];
      ropeBridge(decks[1], decks[0]);
      ropeBridge(decks[0], decks[2]);
      for (const [dx, dz] of [
        [-6, 7],
        [7, 5],
      ]) {
        place(x + dx, z + dz);
        next();
        post(0, 0, 3.4);
        lantern(0, 3.9, 0, 17);
      }
    },
    // Moonwell Ruins: a silver pool in a ring of broken columns
    moon(x, z) {
      place(x, z);
      next();
      drum(0, -1, 0.35, 0, 9.5, 9.2, 20, R.cobble, PAT.stones);
      next();
      drum(0, 0.3, 1.5, 0, 5.2, 5, 16, R.rock, PAT.stones);
      next();
      drum(0, 1.45, 1.6, 0, 4.1, 4.1, 16, R.gem, PAT.gem);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + 0.2,
          h = [9, 9, 4.6, 7.4, 2.4, 9, 9, 5.6, 3][i],
          c = Math.cos(a) * 11,
          s = Math.sin(a) * 11;
        next();
        drum(c, -1, 0.8, s, 1.6, 1.5, 8, R.rock, PAT.stones);
        drum(c, 0.8, h, s, 1.05, 0.95, 8, R.snow, PAT.stones);
        if (h > 8) drum(c, h, h + 0.8, s, 1.4, 1.4, 8, R.rock);
        else {
          next();
          B.blob(c * 1.18, 0.2, s * 1.18 + 1, 1.1, 0.7, 0.9, R.rock, PAT.plaster, 0);
        }
      }
      // two pairs still hold their lintels
      for (const i of [0, 5]) {
        const p = j => [Math.cos(j * 0.698 + 0.2) * 11, Math.sin(j * 0.698 + 0.2) * 11],
          [a, b] = [p(i), p(i + 1)];
        place(x + (a[0] + b[0]) / 2, z + (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]), 1, height(x, z));
        next();
        box(-5, 9.8, -1, 5, 11.4, 1, R.rock, PAT.stones);
      }
      for (const [dx, dz] of [
        [-14, 6],
        [13, 8],
        [2, -15],
        [-10, -12],
      ])
        put('bush', x + dx, z + dz, 3);
    },
    // Timber Hollow: a loggers' camp round a fire, the sawmill beside it
    timberholl(x, z) {
      place(x, z);
      campfire(0, 0);
      stump(3.2, 1.6);
      stump(-2.8, 2.2, 0.8);
      stump(0.4, -3.6, 0.8);
      place(x - 5, z - 10, 0.7);
      tent(3, 3.4, 4.6, R.thatch);
      place(x + 2, z + 11, 1.35);
      logs(0, 0, 3);
      for (const [dx, dz] of [
        [-14, -6],
        [-4, 15],
        [15, -2],
        [-12, 11],
      ]) {
        place(x + dx, z + dz);
        stump(0, 0);
      }
    },
    // Glimmer Cove: a glassblower's camp among blue crystals
    glimmercov(x, z) {
      place(x, z);
      campfire(0, 0);
      place(x + 9, z - 8);
      crystals(0, 0, 1.35, 7);
      place(x - 15, z + 3);
      crystals(0, 0, 1.15, 7);
      place(x - 5, z + 11, 0.9);
      tent(2.8, 3.2, 4.4, R.teal);
      for (const [dx, dz, s] of [
        [16, 0, 0.6],
        [-13, 12, 0.7],
        [2, -13, 0.6],
      ]) {
        place(x + dx, z + dz);
        crystals(0, 0, s, 4);
      }
      lamps.push([x + 9, height(x + 9, z - 8) + 5, z - 8, 12]);
    },
    // Rustrock Quarry: a timbered way into a red-streaked rock face, a loaded cart and the stones broken off it
    rustrockqu(x, z) {
      place(x, z, 0, 1.3);
      for (const [dx, dz, r, h] of [
        [-5.4, -4.6, 3.6, 5.4],
        [0, -6, 4.4, 7.6],
        [5.2, -4.8, 3.7, 5.8],
      ]) {
        next();
        B.blob(dx, 0, dz, r, h, r * 0.85, R.rock, PAT.stones, 0);
      }
      for (const [dx, y, dz, r] of [
        [-5, 3, -2.4, 1.3],
        [4.6, 3.4, -2.5, 1.4],
        [2.2, 6, -3.4, 1],
      ]) {
        next();
        B.blob(dx, y, dz, r, r * 0.7, r * 0.8, R.roof, PAT.plaster, 0);
      }
      // the way in
      next();
      box(-1.7, -0.5, -3, 1.7, 3.8, -1.9, R.glass);
      next();
      for (const s of [-1, 1]) box(s * 1.9 - 0.35, -0.5, -2.4, s * 1.9 + 0.35, 4, -1.5, R.timber, PAT.planks);
      box(-2.7, 3.8, -2.5, 2.7, 4.6, -1.4, R.timber, PAT.planks);
      // rails and the cart
      next();
      for (const s of [-1, 1]) box(s * 0.8 - 0.12, 0, -1.8, s * 0.8 + 0.12, 0.25, 6.4, R.slate);
      for (let i = 0; i < 6; i++) box(-1.3, -0.1, -1 + i * 1.4, 1.3, 0.12, -0.5 + i * 1.4, R.timber);
      next();
      box(-1.3, 0.7, 2, 1.3, 2.3, 5, R.timber, PAT.planks);
      next();
      B.blob(0, 2.3, 3.5, 1.1, 0.9, 1.3, R.roof, PAT.plaster, 0);
      ore(6, 3, 0.8);
      ore(-6, 3.4, 0.65);
      next();
      post(3.4, -0.4, 3.4);
      lantern(3.4, 3.9, -0.4, 14);
    },
  };
  return { make, crystals, logs, ore, stump };
}
