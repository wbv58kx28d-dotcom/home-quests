// The 3D map's shop buildings (docs/plans/66-map-3d.md): one shape for each kind of shop, the same in every town, so a
// town's shops can be told from the map. Each stands with its door toward +z. Keys are SHOPS's (shop.js).
import { PAT, R } from './map3d-shapes.js';

// The shops with a building in each town built so far, the ones only some towns have first: they stand nearest the square.
// tests/plan66.test.js checks this against shop.js.
export const TOWN_SHOPS = {
  hearth: [
    ...['ws_forge', 'ws_kitchen', 'ws_sawmill', 'ws_tannery', 'ws_tailor', 'ws_herbalist', 'ws_glassworks'],
    ...['landoffice', 'smith', 'outfit', 'mage', 'trainer', 'stable'],
  ],
  moss: [
    ...['ws_sawmill', 'ws_herbalist', 'ws_forge', 'ws_kitchen', 'ws_tannery', 'ws_tailor', 'ws_glassworks'],
    ...['smith', 'outfit', 'mage', 'trainer', 'stable'],
  ],
  // villages (VILLAGES in shop.js): one workshop each
  mill: ['ws_kitchen'],
  bramble: ['ws_herbalist'],
  timberholl: ['ws_sawmill'],
  glimmercov: ['ws_glassworks'],
};
// ground each one takes: half its width, half its depth; then how high its sign floats
export const SHOP_SIZE = {
  smith: [5.4, 5.2, 9],
  outfit: [5.2, 4.8, 9.5],
  mage: [3.8, 3.8, 19],
  trainer: [6.6, 5.2, 9.5],
  stable: [6.4, 6, 9.5],
  landoffice: [4, 4.2, 8.8],
  ws_forge: [4, 3.8, 11],
  ws_kitchen: [5.2, 4.2, 8.8],
  ws_sawmill: [5.4, 4, 6.5],
  ws_tannery: [5.2, 4.2, 8.6],
  ws_tailor: [5.2, 4.2, 8.8],
  ws_herbalist: [4.6, 4.4, 6.5],
  ws_glassworks: [4, 4, 10.6],
};

// k: the shop. kit: the builder's tools from buildRegion(), already moved to where the shop stands.
export function shopBuilding(k, { B, next, pt, house, post, rail, lamps, fires, chim }) {
  const box = (...a) => B.box(...a),
    drum = (...a) => B.drum(...a);
  // a slab of roof on posts, higher at the back
  const lean = (x0, x1, z0, z1, y0, y1, row, pat = PAT.planks) => {
    for (const x of [x0 + 0.3, x1 - 0.3]) box(x - 0.2, -0.6, z1 - 0.5, x + 0.2, y0, z1 - 0.1, R.timber);
    next();
    const top = [
        [x0, y0 + 0.5, z1],
        [x1, y0 + 0.5, z1],
        [x1, y1 + 0.5, z0],
        [x0, y1 + 0.5, z0],
      ],
      low = top.map(([x, y, z]) => [x, y - 0.5, z]);
    B.quad(top, row, pat, x1 - x0, z1 - z0);
    B.quad([low[0], low[1], top[1], top[0]], row);
    B.quad([low[1], low[2], top[2], top[1]], row);
    B.quad([low[3], low[0], top[0], top[3]], row);
  };
  // cloth or hide hung between two posts, seen from both sides
  const sheet = (x0, x1, y0, y1, z, row, pat = PAT.plain) => {
    next();
    box(x0, y0, z - 0.09, x1, y1, z + 0.09, row, pat);
  };
  const glow = (x, y, z, r = 13) => lamps.push([...pt(x, y, z), r]);
  const smoke = (x, y, z) => chim.push(pt(x, y, z));
  const make = {
    smith() {
      // stone house, wide chimney, an open front with the hearth and the anvil
      B.shift(0, -1.6);
      house({ w: 8, d: 5.6, hh: 4.6, rh: 4, roof: R.slate, wall: R.rock, beams: false, chimney: 0, door: false });
      next();
      box(-3.6, -1, -2, -0.6, 10.6, 0.4, R.rock, PAT.stones);
      box(-3.9, 10.2, -2.3, -0.3, 10.9, 0.7, R.rock);
      smoke(-2.1, 11.4, -0.8);
      lean(-4.4, 4.4, 2.6, 6.6, 3.4, 4.6, R.slate, PAT.tiles);
      next();
      box(-3.4, -0.5, 3, -0.8, 1.3, 4.8, R.rock, PAT.stones);
      box(-3, 1.3, 3.3, -1.2, 1.6, 4.5, R.fire, PAT.fire);
      glow(-2.1, 2.6, 5.2, 17);
      next();
      box(1.3, -0.5, 4.2, 2.3, 0.9, 5, R.timber, PAT.planks);
      box(0.7, 0.9, 4.1, 2.9, 1.6, 5.1, R.slate);
    },
    outfit() {
      // plaster front with a striped awning, washing line at the side
      B.shift(-0.9, -1);
      house({ w: 7, d: 6, roof: R.plum, chimney: -1 });
      for (let i = 0; i < 6; i++) {
        next();
        const x = -3.3 + i * 1.1;
        B.quad(
          [
            [x, 2.6, 5.2],
            [x + 1.1, 2.6, 5.2],
            [x + 1.1, 3.9, 3.1],
            [x, 3.9, 3.1],
          ],
          i % 2 ? R.snow : R.roof,
        );
      }
      next();
      for (const x of [-3.1, 3.1]) box(x - 0.12, 0, 4.9, x + 0.12, 2.6, 5.1, R.timber);
      post(4.5, 3.8, 3.6);
      post(5.7, -1.8, 3.6);
      sheet(4.3, 5, 1, 3.4, 2.6, R.fresh);
      sheet(4.6, 5.3, 1.3, 3.4, 0.9, R.thatch);
      sheet(5, 5.7, 1, 3.4, -0.8, R.ember);
    },
    mage() {
      // tall round tower, pointed blue roof, lit windows up its side
      next();
      drum(0, -2, 1, 0, 3.6, 3.4, 10, R.rock, PAT.stones);
      next();
      drum(0, 1, 11, 0, 2.9, 2.4, 10, R.slate, PAT.stones);
      next();
      drum(0, 10.6, 12.8, 0, 3.2, 3.2, 10, R.plaster, PAT.plaster);
      next();
      drum(0, 12.6, 18.6, 0, 3.9, 0, 10, R.navy, PAT.tiles);
      next();
      B.blob(0, 18.9, 0, 0.6, 0.6, 0.6, R.fire, PAT.fire);
      for (const [y, a] of [
        [11.7, 0],
        [11.7, 1.57],
        [11.7, 3.14],
        [11.7, 4.71],
        [6.4, 0.4],
        [6.4, 3.5],
      ]) {
        const r = y > 10 ? 3.25 : 2.85,
          s = Math.sin(a),
          c = Math.cos(a),
          q = (u, h) => [s * r + c * u, y + h, c * r - s * u];
        B.quad([q(-0.55, -0.7), q(0.55, -0.7), q(0.55, 0.7), q(-0.55, 0.7)], R.glass, PAT.window);
      }
      box(-0.9, 0, 2.6, 0.9, 3.2, 3.6, R.timber, PAT.planks);
      glow(0, 3, 5.4, 13);
      glow(0, 19, 0, 10);
    },
    trainer() {
      // a long hall with banners, and dummies to practise on
      B.shift(0, -1.7);
      house({ w: 11.6, d: 5.6, hh: 4.2, rh: 4.6, roof: R.brick, chimney: 0 });
      for (const s of [-1, 1]) {
        next();
        box(s * 2.6 - 0.14, 0, 3.4, s * 2.6 + 0.14, 8.4, 3.7, R.timber);
        sheet(s * 2.6 - (s < 0 ? 1.7 : -0.1), s * 2.6 + (s < 0 ? -0.1 : 1.7), 4.6, 8.1, 3.55, s < 0 ? R.roof : R.fresh);
        next();
        const x = s * 4.6;
        box(x - 0.16, -0.5, 5.3, x + 0.16, 3, 5.6, R.timber);
        box(x - 1.2, 2, 5.32, x + 1.2, 2.3, 5.58, R.timber);
        B.blob(x, 1.7, 5.45, 0.65, 0.8, 0.6, R.thatch, PAT.thatch, 0);
        B.blob(x, 3.2, 5.45, 0.5, 0.5, 0.5, R.thatch, PAT.thatch, 0);
      }
    },
    stable() {
      // a barn with its doors open, hay, and a paddock in front
      B.shift(0, -2);
      house({
        w: 9.6,
        d: 6.4,
        hh: 4.8,
        rh: 4.4,
        roof: R.gold,
        tiles: PAT.thatch,
        wall: R.timber,
        beams: false,
        chimney: 0,
        door: false,
      });
      next();
      box(-1.9, 0, 3.1, 1.9, 4, 3.32, R.soil);
      for (const s of [-1, 1]) box(s * 3 - 1.05, 0, 3.2, s * 3 + 1.05, 4, 3.5, R.roof, PAT.planks);
      next();
      drum(4.2, -0.3, 1.5, 4.6, 0.95, 0.95, 8, R.thatch, PAT.thatch);
      next();
      rail(-5.8, 3.8, -5.8, 7.6);
      rail(-5.8, 7.6, -1.6, 7.6);
      rail(1.6, 7.6, 5.8, 7.6);
      rail(5.8, 3.8, 5.8, 7.6);
      glow(0, 3, 5, 12);
    },
    landoffice() {
      // a small house with a notice board
      B.shift(-0.4, -0.7);
      house({ w: 5.8, d: 5, hh: 4, rh: 4.2, roof: R.sage, tiles: PAT.thatch });
      next();
      box(2.2, -0.5, 3.6, 2.45, 3.4, 3.85, R.timber);
      box(4, -0.5, 3.6, 4.25, 3.4, 3.85, R.timber);
      box(1.9, 1.3, 3.65, 4.5, 3.3, 3.8, R.timber, PAT.planks);
      for (const [x, y, row] of [
        [2.3, 2.3, R.snow],
        [3.3, 2.1, R.sand],
        [2.7, 1.5, R.snow],
      ])
        box(x, y, 3.8, x + 0.7, y + 0.8, 3.9, row);
    },
    ws_forge() {
      // a smelting furnace: a fat stone stack with a fire in its mouth, bars of metal beside it
      next();
      drum(0, -1.5, 5, -0.6, 3, 2.3, 8, R.rock, PAT.stones);
      next();
      drum(0, 5, 11, -0.6, 1.4, 1.1, 8, R.brick, PAT.stones);
      smoke(0, 11.8, -0.6);
      next();
      box(-1.3, 0, 1.4, 1.3, 2.6, 2.6, R.rock, PAT.stones);
      box(-0.8, 0.2, 2.6, 0.8, 1.9, 2.75, R.fire, PAT.fire);
      glow(0, 1.8, 4, 18);
      next();
      for (const [x, y] of [
        [2.1, 0],
        [2.9, 0],
        [2.5, 0.6],
      ])
        box(x - 0.35, y - 0.2, 1.4, x + 0.35, y + 0.5, 3.4, R.thatch);
    },
    ws_kitchen() {
      // a cook house with a domed oven outside
      B.shift(-1.2, -0.6);
      house({ w: 6, d: 5.6, hh: 4, rh: 4.2, roof: R.brick, chimney: -1 });
      next();
      box(3.7, -0.5, 0, 6.3, 1, 3, R.rock, PAT.stones);
      B.blob(5, 1, 1.4, 1.35, 1.6, 1.4, R.sand, PAT.plaster);
      box(4.4, 1, 2.6, 5.6, 1.8, 2.9, R.fire, PAT.fire);
      drum(5, 2.2, 4.6, 0.6, 0.35, 0.3, 6, R.rock);
      smoke(5, 5, 0.6);
      glow(5, 1.8, 4.2, 12);
    },
    ws_sawmill() {
      // an open shed over a big saw blade, logs stacked beside it
      next();
      for (const x of [-4.4, 1.6]) box(x - 0.25, -0.6, -3.2, x + 0.25, 5.4, -2.7, R.timber);
      lean(-5, 2.2, -3.6, 2.6, 4, 5.6, R.timber);
      next();
      box(-3.8, -0.4, -1, 1, 1.2, 0.6, R.timber, PAT.planks);
      next();
      const N = 14;
      for (let i = 0; i < N; i++) {
        const p = (j, r) => [-1.4 + Math.cos((j / N) * 6.2832) * r, 1.4 + Math.sin((j / N) * 6.2832) * r];
        const [a, b] = [p(i, i % 2 ? 1.9 : 1.6), p(i + 1, i % 2 ? 1.6 : 1.9)];
        B.quad(
          [
            [-1.4, 1.4, 0],
            [...a, 0],
            [...b, 0],
            [-1.4, 1.4, 0],
          ],
          R.snow,
        );
        B.quad(
          [
            [-1.4, 1.4, -0.1],
            [...b, -0.1],
            [...a, -0.1],
            [-1.4, 1.4, -0.1],
          ],
          R.snow,
        );
      }
      for (const [x, y] of [
        [3, 0.4],
        [4.4, 0.4],
        [3.7, 1.6],
      ]) {
        next();
        box(x - 0.6, y - 0.6, -2.8, x + 0.6, y + 0.6, 2.8, R.timber, PAT.planks);
        box(x - 0.45, y - 0.45, 2.8, x + 0.45, y + 0.45, 2.9, R.sand);
      }
    },
    ws_tannery() {
      // hides stretched on frames
      B.shift(-1.3, -0.6);
      house({ w: 5.6, d: 5.6, hh: 4, rh: 4, roof: R.gold, wall: R.sand, chimney: 1 });
      for (const [x, z, row] of [
        [4.6, 2.8, R.path],
        [4.9, 0, R.thatch],
        [4.6, -2.8, R.soil],
      ]) {
        next();
        for (const s of [-1, 1]) box(x + s * 1.2 - 0.14, -0.5, z - 0.14, x + s * 1.2 + 0.14, 3.6, z + 0.14, R.timber);
        box(x - 1.4, 3.3, z - 0.14, x + 1.4, 3.6, z + 0.14, R.timber);
        sheet(x - 0.95, x + 0.95, 0.6, 3.2, z, row, PAT.plaster);
      }
    },
    ws_tailor() {
      // long dyed cloths drying on tall poles
      B.shift(-1.3, -0.6);
      house({ w: 5.6, d: 5.6, hh: 4, rh: 4.2, roof: R.teal, chimney: 0 });
      next();
      for (const z of [-3, 3]) box(4.6, -0.5, z - 0.16, 4.9, 6.2, z + 0.16, R.timber);
      box(4.62, 5.9, -3, 4.88, 6.15, 3, R.timber);
      [R.pink, R.thatch, R.fresh, R.roof].forEach((row, i) => {
        next();
        const z = -2.7 + i * 1.4;
        box(4.66, 1, z, 4.84, 5.9, z + 1.15, row);
      });
    },
    ws_herbalist() {
      // a glass house, with beds of herbs in front
      B.shift(0, -1.4);
      next();
      box(-3.6, -1, -2.4, 3.6, 0.8, 2.4, R.rock, PAT.stones);
      box(-3.4, 0.8, -2.2, 3.4, 3.4, 2.2, R.glass);
      B.blob(-1.6, 1.8, 0, 1.3, 1.2, 1.3, R.leaf, PAT.leaf);
      next();
      for (const s of [-1, 1]) {
        const e = [
          [-3.7 * s, 3.2, 2.6 * s],
          [3.7 * s, 3.2, 2.6 * s],
          [3.7 * s, 5.8, 0],
          [-3.7 * s, 5.8, 0],
        ];
        B.quad(e, R.teal, PAT.tiles, 7.4, 3.6);
        B.tri(
          [
            [3.4 * s, 3.4, 2.2 * s],
            [3.4 * s, 3.4, -2.2 * s],
            [3.4 * s, 5.6, 0],
          ],
          null,
          [
            [0, 0],
            [1, 0],
            [0.5, 1],
          ],
          R.glass,
          PAT.plain,
        );
        for (const x of [-3.4, -1.1, 1.1, 3.4])
          box(x - 0.13, 0.8, s * 2.2 - 0.13, x + 0.13, 3.4, s * 2.2 + 0.13, R.plaster);
      }
      box(-3.8, 5.6, -0.2, 3.8, 6, 0.2, R.plaster);
      for (const s of [-3.5, 3.5]) {
        // the frames of its glass ends
        for (const z of [-2.2, -0.75, 0.75, 2.2]) box(s - 0.1, 0.8, z - 0.13, s + 0.1, 3.5, z + 0.13, R.plaster);
        box(s - 0.1, 3.3, -2.3, s + 0.1, 3.6, 2.3, R.plaster);
        box(s - 0.1, 3.4, -0.13, s + 0.1, 5.7, 0.13, R.plaster);
      }
      [R.pink, R.leaf, R.snow].forEach((row, i) => {
        next();
        const x = -2.9 + i * 2.9;
        box(x - 1.15, -0.5, 3.4, x + 1.15, 0.45, 5.4, R.timber, PAT.planks);
        for (const dx of [-0.6, 0.6]) B.blob(x + dx, 0.75, 4.4, 0.55, 0.6, 0.8, row, PAT.leaf, 0);
      });
    },
    ws_glassworks() {
      // a bottle-shaped brick kiln, coloured glass on a bench
      next();
      drum(0, -1.5, 3.4, -0.6, 3.3, 3, 10, R.brick, PAT.stones);
      drum(0, 3.4, 7.4, -0.6, 3, 1.2, 10, R.brick, PAT.stones);
      drum(0, 7.4, 10.4, -0.6, 1.2, 0.9, 10, R.brick, PAT.stones);
      smoke(0, 11, -0.6);
      next();
      box(-0.8, 0.1, 2, 0.8, 1.8, 2.65, R.fire, PAT.fire);
      glow(0, 1.8, 4, 16);
      next();
      box(-3.4, -0.5, 2.8, -1.4, 1, 3.8, R.timber, PAT.planks);
      [R.fresh, R.pink, R.thatch].forEach((row, i) => {
        next();
        drum(-3 + i * 0.65, 1, 2.1, 3.3, 0.26, 0.16, 6, row);
      });
    },
  };
  make[k]();
}
