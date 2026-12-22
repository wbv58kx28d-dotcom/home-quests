// The 3D map's colours and shapes (docs/plans/66-map-3d.md). A shape is a list of triangles; each corner carries a
// palette row, a pattern and a part number instead of a colour, which the shaders in map3d.js turn into pixel art.
export const hex = s => s.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
export const RAMPS = {
  // dark to light, 8 tones each
  grass: '1b3830 27493a 3a6034 4e7536 668a3a 80a043 a0b650 c6cf70',
  sand: '5d3f2a 86603c ad8350 cba663 e2c27a eed596 f6e6b8 fff6dc',
  path: '4a2f24 6a4732 8a6140 a87c50 c09563 d3ad7c e4c799 f3e2bd',
  soil: '241618 382322 4d3127 65422f 7e563a 986e4a b1865b c8a072',
  rock: '1f212c 323543 494c5a 636570 7f7f87 9d9a9b bbb6b0 dad5c9',
  leaf: '0a1c26 0f3038 1a4540 2d5b43 477445 668c45 8fa94c bcc260',
  pine: '08161f 0b2630 113840 1a4c48 2b634b 45794f 68955a 94b271',
  ember: '371a20 5c2823 87392a b0502d d06d30 e78f3c f3b252 fbd883',
  roof: '35151e 57202a 7c2c2c a13b2f bf5235 d76e46 ea9362 f6bd8a',
  thatch: '3a2420 5f3b27 86582d ae7836 cb9944 e2b75a f0d17e fae8aa',
  slate: '171d2e 232e43 354558 4b5f74 687d90 8a9cab b1bec6 dae1e2',
  plaster: '4b3850 6f556c 9c7c82 cba596 ebd1b0 f9e8c8 fff4dc fffcf0',
  timber: '160b14 25141f 3b2024 542f28 734833 96663f bb8b5a d6ab78',
  sea: '0e2446 123157 163e6b 1a4f7e 216592 2f80ab 57a9c6 9cdbe2',
  fresh: '103955 154a69 1a5b7c 226f91 2f87a6 4ba5bc 7dc7d3 c4ebec',
  snow: '4a6188 6d86aa 93aac8 b6c9df d2e0ee e6f0f8 f5fafd ffffff',
  fire: '7c241a b83a1e e0602a f28a35 fbb348 fdd66b fff0a6 fffbe0',
  smoke: '7d7a88 9895a1 b0adb7 c5c2ca d7d5da e5e4e7 f1f0f0 fbfaf7',
  pink: '4a2238 6e3350 994a69 c26a86 de8ea2 efb1bd f9d1d5 ffeef0',
  glass: '141b2b 1b2740 24365a 2f4a75 416392 6288b0 96b8d0 d3e6ec',
  // the towns' roofs, and the stones of their squares
  brick: '2c1220 4f1b30 7b2a3a a73f41 cc5f4e e58668 f3b18d fbdac0',
  teal: '132534 1c3f4e 235f68 33807f 4fa094 7bbca4 aad6b6 dcedce',
  plum: '24152f 3f2549 5c3168 7a4684 97629a b688ae d5afc0 f1dbda',
  navy: '141832 1f2850 31406d 465e90 647fad 8ba6c6 b7cad9 e2eaed',
  gold: '3a1f1c 673a24 97602f c0843a dfa74a f1c66e fae09a fff4cc',
  sage: '1a2830 28443f 3e614c 5a7e5a 7c9d70 a2bb8c c8d4ad ebedd2',
  cobble: '2c2136 473650 675161 867076 a88f8c c6ab9c dfc6b0 f3e2cc',
  gem: '182a5c 23468a 2f6cb4 3f95d2 62bde6 93dcf2 c6f1fa f4ffff', // crystals, and the Moonwell
};
export const R = Object.fromEntries(Object.keys(RAMPS).map((k, i) => [k, i]));
export const SPR = 32; // palette rows from here on belong to the flat pictures
export const PAT = {
  plain: 0,
  planks: 1,
  tiles: 2,
  stones: 3,
  leaf: 4,
  window: 5,
  plaster: 6,
  crop: 7,
  thatch: 8,
  fire: 9,
  smoke: 10,
  pine: 11,
  wheat: 12,
  ground: 13,
  wall: 14,
  gem: 16,
  sprite: 20,
};

// ---------- shapes: position 3, normal 3, row, pattern, part, face position 2 ----------
export class Mesh {
  constructor() {
    this.v = [];
    this.m = p => p;
    this.part = 3;
  }
  at(x, y, z, rot = 0, s = 1) {
    const c = Math.cos(rot),
      n = Math.sin(rot);
    this.m = ([a, b, d]) => [x + (a * c + d * n) * s, y + b * s, z + (-a * n + d * c) * s];
    return this;
  }
  // moves everything drawn after this along the shape's own floor
  shift(x, z) {
    const m = this.m;
    this.m = ([a, b, d]) => m([a + x, b, d + z]);
  }
  tri(ps, ns, uvs, row, pat = 0, raw = false) {
    const q = raw ? ps : ps.map(this.m),
      o = this.m([0, 0, 0]);
    const N = ns
      ? ns.map(n => {
          const t = this.m(n);
          return [t[0] - o[0], t[1] - o[1], t[2] - o[2]];
        })
      : null;
    let f;
    if (!N) {
      const [a, b, c] = q,
        u = b.map((v, i) => v - a[i]),
        w = c.map((v, i) => v - a[i]);
      f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...f) || 1;
      f = f.map(v => v / l);
    }
    for (let i = 0; i < 3; i++) this.v.push(...q[i], ...(N ? N[i] : f), row, pat, this.part, ...uvs[i]);
  }
  quad(p, row, pat = 0, w = 1, h = 1) {
    const u = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ];
    this.tri([p[0], p[1], p[2]], null, [u[0], u[1], u[2]], row, pat);
    this.tri([p[0], p[2], p[3]], null, [u[0], u[2], u[3]], row, pat);
  }
  box(x0, y0, z0, x1, y1, z1, row, pat = 0) {
    const w = x1 - x0,
      h = y1 - y0,
      d = z1 - z0;
    this.quad(
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      row,
      pat,
      w,
      h,
    );
    this.quad(
      [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
      ],
      row,
      pat,
      w,
      h,
    );
    this.quad(
      [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
      ],
      row,
      pat,
      d,
      h,
    );
    this.quad(
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ],
      row,
      pat,
      d,
      h,
    );
    this.quad(
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      row,
      pat,
      w,
      d,
    );
  }
  // a tapered column: r0 at the bottom, r1 at the top
  drum(x, y0, y1, z, r0, r1, n, row, pat = 0, cap = true) {
    const c = (i, r, y) => [x + Math.cos((i / n) * 6.2832) * r, y, z + Math.sin((i / n) * 6.2832) * r],
      w = (6.2832 * r0) / n;
    for (let i = 0; i < n; i++) {
      const a = c(i + 1, r0, y0),
        b = c(i, r0, y0),
        d = c(i, r1, y1),
        e = c(i + 1, r1, y1),
        h = y1 - y0;
      this.tri(
        [a, b, d],
        null,
        [
          [i * w, 0],
          [i * w + w, 0],
          [i * w + w, h],
        ],
        row,
        pat,
      );
      if (r1 > 0)
        this.tri(
          [a, d, e],
          null,
          [
            [i * w, 0],
            [i * w + w, h],
            [i * w, h],
          ],
          row,
          pat,
        );
      if (cap && r1 > 0)
        this.tri(
          [[x, y1, z], e, d],
          null,
          [
            [0, 0],
            [1, 0],
            [1, 1],
          ],
          row,
          pat,
        );
    }
  }
  blob(x, y, z, rx, ry, rz, row, pat, sub = 1) {
    for (const t of ICO[sub])
      this.tri(
        t.map(p => [x + p[0] * rx, y + p[1] * ry, z + p[2] * rz]),
        t,
        t.map(p => [p[0], p[1]]),
        row,
        pat,
      );
  }
}
const ICO = (() => {
  const t = 1.618,
    n = p => {
      const l = Math.hypot(...p);
      return p.map(v => v / l);
    };
  const V = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ].map(n);
  const F =
    '0 11 5 0 5 1 0 1 7 0 7 10 0 10 11 1 5 9 5 11 4 11 10 2 10 7 6 7 1 8 3 9 4 3 4 2 3 2 6 3 6 8 3 8 9 4 9 5 2 4 11 6 2 10 8 6 7 9 8 1'
      .split(' ')
      .map(Number);
  const a = [];
  for (let i = 0; i < 60; i += 3) a.push([V[F[i]], V[F[i + 1]], V[F[i + 2]]]);
  const mid = (p, q) => n(p.map((v, i) => v + q[i]));
  return [
    a,
    a.flatMap(([p, q, r]) => {
      const x = mid(p, q),
        y = mid(q, r),
        z = mid(r, p);
      return [
        [p, x, z],
        [x, q, y],
        [z, y, r],
        [x, y, z],
      ];
    }),
  ];
})();
export const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

export const mk = f => {
  const m = new Mesh();
  f(m);
  return m.v;
};
