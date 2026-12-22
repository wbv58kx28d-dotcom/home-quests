// The fight scenes drawn in depth (plan 73): their layers and how far each slides. Pure data, no DOM.
// The pictures are art/battle/depth/<scene>.png, made by art-src/scene-depth/cut.py; scene-depth.js draws them.
const SKY = 0,
  CLOUD = 1,
  FAR = 2,
  GROUND = 3,
  TREE = 4,
  GRASS = 5,
  NEAR = 6;
// For each scene, w and h of the flat picture; air, which moving air it gets (see the shader); hor, the row where the
// ground starts, and top, how far that row slides (the ground has no one depth: every row slides a little more than
// the one above it). Then its layers, back to front: [kind, how far it slides for each pixel the view moves (0 the
// sky, 1 the fighters' feet), its own drift in pixels a second].
export const SCENES = {
  vale: {
    w: 249,
    h: 141,
    air: 0,
    hor: 37,
    top: 0.05,
    layers: [[SKY, 0], [CLOUD, 0.02, 1.1], [FAR, 0.05], [GROUND], [TREE, 0.5], [GRASS, 1.18]],
  },
  wood: {
    w: 248,
    h: 142,
    air: 1,
    hor: 74,
    top: 0.2,
    layers: [[SKY, 0], [CLOUD, 0.02, 0.5], [FAR, 0.1], [GROUND], [FAR, 0.27], [NEAR, 0.5], [GRASS, 1.2]],
  },
  ash: {
    w: 256,
    h: 143,
    air: 2,
    hor: 58,
    top: 0.08,
    layers: [[SKY, 0], [FAR, 0.07], [GROUND], [NEAR, 0.3], [NEAR, 0.46], [NEAR, 1.18]],
  },
  coast: {
    w: 250,
    h: 142,
    air: 3,
    hor: 41,
    top: 0.05,
    layers: [[SKY, 0], [CLOUD, 0.02, 0.9], [GROUND], [NEAR, 0.29], [NEAR, 0.42], [NEAR, 0.61], [GRASS, 1.18]],
  },
  crag: {
    w: 254,
    h: 142,
    air: 4,
    hor: 92,
    top: 0.46,
    layers: [[SKY, 0], [CLOUD, 0.02, 0.9], [FAR, 0.07], [NEAR, 0.32], [GROUND], [NEAR, 0.48], [GRASS, 1.18]],
  },
  peaks: {
    w: 207,
    h: 122,
    air: 5,
    hor: 84,
    top: 0.55,
    layers: [[SKY, 0.02], [CLOUD, 0.08, 0.35], [CLOUD, 0.17, 0.9], [GROUND], [NEAR, 0.55], [GRASS, 1.18]],
  },
  plains: {
    w: 254,
    h: 142,
    air: 6,
    hor: 38,
    top: 0.06,
    layers: [[SKY, 0], [CLOUD, 0.02, 1], [GROUND], [TREE, 0.42], [NEAR, 0.6], [GRASS, 1.18]],
  },
  tower_1: { w: 256, h: 144, air: 7, hor: 99, top: 0.5, layers: [[FAR, 0.12], [GROUND], [NEAR, 0.5], [NEAR, 0.6]] },
  tower_2: { w: 256, h: 144, air: 7, hor: 99, top: 0.5, layers: [[FAR, 0.12], [GROUND], [NEAR, 0.5], [NEAR, 0.6]] },
  tower_3: {
    w: 256,
    h: 144,
    air: 8,
    hor: 109,
    top: 0.6,
    layers: [[SKY, 0], [CLOUD, 0.06, 0.5], [GROUND], [NEAR, 0.6]],
  },
};
// how far the ground at art row y slides; the shader's ground() is the same sum
export const groundAt = (S, y) => S.top + (1 - S.top) * Math.min(1.2, Math.max(0, (y - S.hor) / (S.h * 0.88 - S.hor)));
