// The land of one 3D map region, read from its picture (art/map3d/<region>.png, from art-src/build3d.py). Pure: no browser.
export const MIST = 0.5; // land with more mist than this belongs to the neighbours

// data: the picture's pixels, 4 bytes each, stride pixels a row. D: the region's json.
export function readLand(data, stride, D) {
  const W = D.w,
    H = D.h,
    gw = W + 1,
    gh = H + 1,
    near = new Uint8Array(gw * gh * 4), // distance to water, sand, forest, trail
    land = new Float32Array(gw * gh * 4); // height, distance to a river, mist
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const i = (y * gw + x) * 4,
        px = k => (y * stride + x + k * gw) * 4;
      near.set([data[px(0)], data[px(0) + 1], data[px(0) + 2], data[px(1) + 2]], i);
      land[i] = (data[px(1)] * 256 + data[px(1) + 1]) / 1024 - 4;
      land[i + 1] = (data[px(2)] - 128) / 5;
      land[i + 2] = data[px(2) + 1] / 255;
    }
  const at = (x, z) => {
    const i = Math.max(0, Math.min(W, Math.round(x))),
      j = Math.max(0, Math.min(H, Math.round(z)));
    return (j * gw + i) * 4;
  };
  const height = (x, z) => {
    x = Math.max(0, Math.min(W - 0.001, x));
    z = Math.max(0, Math.min(H - 0.001, z));
    const i = x | 0,
      j = z | 0,
      u = x - i,
      v = z - j,
      a = (j * gw + i) * 4,
      b = a + gw * 4;
    return (land[a] * (1 - u) + land[a + 4] * u) * (1 - v) + (land[b] * (1 - u) + land[b + 4] * u) * v;
  };
  return {
    gw,
    gh,
    near,
    land,
    height,
    waterAt: (x, z) => (near[at(x, z)] - 128) / 5,
    woodAt: (x, z) => (near[at(x, z) + 2] - 128) / 8,
    mistAt: (x, z) => land[at(x, z) + 2],
  };
}
