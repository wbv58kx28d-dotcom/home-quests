// Home Quests: draws one region of the map in 3D as pixel art (docs/plans/66-map-3d.md). Plain WebGL 2, no library.
// 1. Land, trees and buildings are real shapes drawn at pixel-art size. Each pixel keeps a palette row and a tone, not a colour.
// 2. A second pass adds dark outlines, looks the colours up in palettes taken from the painted map, and tints them for the hour.
// The camera has no perspective and moves by whole pixels, so nothing shimmers when the map is dragged.
// This file only draws. Where the camera is, when to draw and everything laid over the picture is map3d-view.js.
import { readLand } from './map3d-land.js';
import {
  buildRegion,
  bush,
  deepTree,
  flame,
  gull,
  leafTree,
  pineTree,
  puff,
  rock,
  sailMesh,
  wheelMesh,
} from './map3d-models.js';
import { PAT, R, RAMPS, SPR, hex } from './map3d-shapes.js';
import { FS, FS2, RANGE, VS, VS2 } from './map3d-shaders.js';

export const PITCH = 0.66; // how steeply the camera looks down, in radians
const TILE = 32, // the land is drawn in squares this many units wide, so squares off screen are skipped
  SHADOW = 3072;
const TIMES = {
  day: { L: [-0.36, 0.69, 0.7], tint: [1.02, 0.99, 0.97], night: 0, low: 0 },
  dusk: { L: [-0.86, 0.38, 0.34], tint: [1.04, 0.87, 0.8], night: 0, low: 1 },
  night: { L: [0.42, 0.74, 0.53], tint: [0.46, 0.54, 0.8], night: 1, low: 0 },
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = v => {
  const l = Math.hypot(...v);
  return v.map(x => x / l);
};
// the camera's three directions for a turn of yaw radians
export function axes(yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    p = Math.cos(PITCH),
    q = Math.sin(PITCH);
  return { right: [c, 0, -s], up: [-s * q, p, -c * q], back: [s * p, q, c * p] };
}
async function pixels(src) {
  const i = new Image();
  i.src = src;
  await i.decode();
  const c = document.createElement('canvas');
  c.width = i.naturalWidth;
  c.height = i.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(i, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

// base: where the region's files are, without the ending. Rejects when the browser has no WebGL 2 or a file is missing.
export async function createMap(canvas, base) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no webgl2');
  const get = async () => {
    const r = await fetch(base + '.json');
    if (!r.ok) throw new Error(`${base}.json ${r.status}`);
    return r.json();
  };
  const [D, pic] = await Promise.all([get(), pixels(base + '.png')]);
  const art = Object.keys(D.spr).length ? await pixels(base + '-art.png') : null;
  const land = readLand(pic.data, pic.width, D),
    { gw, gh, height } = land,
    W = D.w,
    H = D.h;
  const B = buildRegion(D, height, land.waterAt, land.woodAt);

  // ---------- programs and textures ----------
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(
        [gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(o => gl.getShaderInfoLog(o))].join('\n'),
      );
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const a = gl.getActiveUniform(p, i);
      u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name);
    }
    return { p, u };
  };
  const P1 = program(VS, FS),
    P2 = program(VS2, FS2);
  const tex = (w, h, inner, fmt, type, data, filter = gl.NEAREST) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const fA = tex(gw, gh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, land.near, gl.LINEAR),
    fH = tex(gw, gh, gl.RGBA16F, gl.RGBA, gl.FLOAT, land.land, gl.LINEAR);
  // how far each spot is from its town's nearest building (up to 8 units) and from the town's middle (up to 85)
  const town = new Uint8Array(gw * gh * 2).fill(255);
  for (const [x, z] of B.towns.map(p => p.map(Math.round)))
    for (let j = Math.max(0, z - 85); j < Math.min(gh, z + 85); j++)
      for (let i = Math.max(0, x - 85); i < Math.min(gw, x + 85); i++) {
        const k = (j * gw + i) * 2 + 1;
        town[k] = Math.min(town[k], Math.hypot(i - x, j - z) * 3);
      }
  for (const [x, z, a, b, turn] of B.yards) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      r = Math.ceil(Math.hypot(a, b) + 8);
    for (let j = Math.max(0, Math.floor(z) - r); j < Math.min(gh, z + r); j++)
      for (let i = Math.max(0, Math.floor(x) - r); i < Math.min(gw, x + r); i++) {
        const u = Math.abs((i - x) * c - (j - z) * s) - a,
          v = Math.abs((i - x) * s + (j - z) * c) - b,
          k = (j * gw + i) * 2;
        town[k] = Math.min(town[k], Math.max(0, Math.hypot(Math.max(u, 0), Math.max(v, 0))) * 31.875);
      }
  }
  const fT = tex(gw, gh, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, town, gl.LINEAR);
  let fM = tex(1, 1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1), gl.LINEAR);
  const colours = new Uint8Array(64 * 40 * 4).fill(255);
  Object.values(RAMPS).forEach((r, y) => hex(r).forEach((c, i) => colours.set(c, (y * 64 + i) * 4)));
  for (let i = 0; i < D.pal.length / 6; i++)
    colours.set(hex(D.pal.slice(i * 6, i * 6 + 6))[0], ((SPR + (i >> 6)) * 64 + (i & 63)) * 4);
  const pal = tex(64, 40, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, colours),
    spr = art
      ? tex(
          art.width,
          art.height,
          gl.R8,
          gl.RED,
          gl.UNSIGNED_BYTE,
          new Uint8Array(art.data.filter((_, i) => i % 4 === 0)),
        )
      : pal;

  // ---------- things to draw: one shape, many places ----------
  // a place is 8 numbers: x y z size, turn part kind seed
  const thing = (verts, places) => {
    const a = gl.createVertexArray();
    gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    [
      [0, 3, 0],
      [1, 3, 12],
      [2, 3, 24],
      [3, 2, 36],
    ].forEach(([l, n, o]) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o);
    });
    const at = gl.createBuffer(),
      all = new Float32Array(places);
    gl.bindBuffer(gl.ARRAY_BUFFER, at);
    gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW);
    for (const l of [4, 5]) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 4) * 16);
      gl.vertexAttribDivisor(l, 1);
    }
    gl.bindVertexArray(null);
    return { a, at, all, n: verts.length / 11, k: all.length / 8 };
  };
  const moveTo = (m, places) => {
    m.k = places.length / 8;
    if (!m.k) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.at);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, places);
  };
  const ONE = [0, 0, 0, 1, 0, 3, 0, 0];
  const square = [],
    tiles = [];
  for (let z = 0; z < TILE; z++)
    for (let x = 0; x < TILE; x++)
      for (const [a, b] of [
        [x, z + 1],
        [x + 1, z + 1],
        [x + 1, z],
        [x, z + 1],
        [x + 1, z],
        [x, z],
      ])
        square.push(a, 0, b, 0, 1, 0, R.grass, PAT.ground, 1, 0, 0);
  for (let z = 0; z < H; z += TILE)
    for (let x = 0; x < W; x += TILE) {
      let dry = false;
      for (let j = z; j <= Math.min(H, z + TILE) && !dry; j++)
        for (let i = x; i <= Math.min(W, x + TILE); i++) if (land.land[(j * gw + i) * 4] > -0.4) dry = true;
      if (dry) tiles.push(x, 0, z, 1, 0, 3, 0, 0);
    }
  // the water, carried on past the edges so the region never ends at a cliff
  const E = 500,
    wet = [
      [-E, H + E],
      [W + E, H + E],
      [W + E, -E],
      [-E, H + E],
      [W + E, -E],
      [-E, -E],
    ].flatMap(([x, z]) => [x, 0, z, 0, 1, 0, R.sea, 15, 2, 0, 0]);
  const card = k => {
    const [x, y, w, h] = D.spr[k],
      c = [
        [-w / 2, 0, x, y + h],
        [w / 2, 0, x + w, y + h],
        [w / 2, h, x + w, y],
        [-w / 2, h, x, y],
      ];
    return [0, 1, 2, 0, 2, 3].flatMap(i => [c[i][0], c[i][1], 0, 0, 1, 0, SPR, PAT.sprite, 3, c[i][2], c[i][3]]);
  };
  const turning = (list, part, seed) => list.flatMap(([x, y, z, size, turn]) => [x, y, z, size, turn, part, 0, seed]);
  const M = {
    land: thing(square, tiles),
    wet: thing(wet, ONE),
    leaf: thing(leafTree, B.inst.leaf),
    deep: thing(deepTree, B.inst.deep),
    pine: thing(pineTree, B.inst.pine),
    bush: thing(bush, B.inst.bush),
    rock: thing(rock, B.inst.rock),
    build: thing(B.build, ONE),
    sails: thing(sailMesh, turning(B.sails, 30, 0.3)),
    wheel: thing(wheelMesh, turning(B.wheels, 40, 0.6)),
    puff: thing(puff, new Float32Array(B.chim.length * 32)),
    flame: thing(
      flame,
      B.fires.flatMap((f, i) => [...f, 1, 0, 60 + i, 0, 0]),
    ),
    gull: thing(gull, new Float32Array(40)),
  };
  // places with no model yet stand as their picture, facing the camera
  const cards = D.places
    .filter(p => D.spr[p.id])
    .map((p, i) => thing(card(p.id), [p.x, height(p.x, p.y + 5) - 0.3, p.y + 5, 0.25, 0, 60 + (i % 30) * 5, 0, 0]));
  const spread = { land: TILE, leaf: 12, deep: 12, pine: 14, bush: 5, rock: 5 }; // kept in view this far past the screen's edge

  // ---------- where it is drawn ----------
  const shadow = tex(SHADOW, SHADOW, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null),
    shadowTo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  const T1 = { f: gl.createFramebuffer() },
    T2 = { f: gl.createFramebuffer() };
  const fit = (t, w, h) => {
    if (t.c) {
      gl.deleteTexture(t.c);
      gl.deleteTexture(t.d);
    }
    t.c = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
    t.d = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.c, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t.d, 0);
  };
  const screen = gl.createVertexArray();
  gl.bindVertexArray(screen);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  {
    const l = gl.getAttribLocation(P2.p, 'p');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  }
  gl.bindVertexArray(null);

  // org: where the map's corner (at sea level) lands, in art pixels from the picture's bottom left. S: art pixels a map unit
  const st = { w: 0, h: 0, org: [0, 0], S: 2.6, yaw: 0, time: 'day', season: 1, t: 0, calm: false, mirror: true };
  let sunMoved = true,
    viewKey = '';
  const bind = (n, x) => {
    gl.activeTexture(gl.TEXTURE0 + n);
    gl.bindTexture(gl.TEXTURE_2D, x);
  };
  const show = (m, spin = 0) => {
    if (!m.k || !m.n) return;
    gl.uniform1f(P1.u.spin, spin);
    gl.bindVertexArray(m.a);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.k);
  };
  function solids(shade, mirror) {
    for (const k of ['leaf', 'deep', 'pine', 'bush', 'rock', 'build']) if (!(mirror && k === 'deep')) show(M[k]); // trees deep in a forest are far from any water
    const s = st.calm || shade ? 0.4 : st.t;
    show(M.sails, 0.35 + s * 0.55);
    show(M.wheel, 0.1 - s * 0.6);
    if (!shade) for (const c of cards) show(c);
  }
  // only what is on screen, worked out again when the view moves
  let lamps = new Float32Array(64);
  function pick(c) {
    const key = [st.w, st.h, ...st.org, st.S, st.yaw].join();
    if (key === viewKey) return;
    viewKey = key;
    for (const k in spread) {
      const { all } = M[k],
        half = k === 'land' ? TILE / 2 : 0,
        e = spread[k] * st.S * 1.05,
        keep = [];
      for (let i = 0; i < all.length; i += 8) {
        const p = [all[i] + half, all[i + 1], all[i + 2] + half],
          x = st.org[0] + dot(p, c.right) * st.S,
          y = st.org[1] + dot(p, c.up) * st.S;
        if (x > -e && y > -e - 8 * st.S && x < st.w + e && y < st.h + e) keep.push(i);
      }
      const at = new Float32Array(keep.length * 8);
      keep.forEach((i, j) => at.set(all.subarray(i, i + 8), j * 8));
      moveTo(M[k], at);
    }
    // the 16 lamps nearest the middle of the screen
    const mid = l =>
      Math.hypot(st.org[0] + dot(l, c.right) * st.S - st.w / 2, st.org[1] + dot(l, c.up) * st.S - st.h / 2);
    lamps = new Float32Array(64);
    [...B.lamps]
      .sort((a, b) => mid(a) - mid(b))
      .slice(0, 16)
      .forEach((l, i) => lamps.set(l, i * 4));
  }
  // the sun's own camera, fitted to the whole region
  function sunView(z) {
    const x = norm([z[2], 0, -z[0]]),
      y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]],
      half = (Math.hypot(W, H) / 2 + 6) * 1.2,
      mid = [W / 2, 0, H / 2];
    let hx = 0,
      hy = 0;
    for (const a of [-W / 2, W / 2])
      for (const b of [-H / 2, H / 2])
        for (const h of [-2, 32]) {
          hx = Math.max(hx, Math.abs(dot([a, h, b], x)));
          hy = Math.max(hy, Math.abs(dot([a, h, b], y)));
        }
    const col = i => [x[i] / hx, y[i] / hy, -z[i] / half, 0];
    return [...col(0), ...col(1), ...col(2), -dot(mid, x) / hx, -dot(mid, y) / hy, dot(mid, z) / half, 1];
  }
  function moving(t) {
    const pf = new Float32Array(M.puff.all.length);
    B.chim.forEach((p, i) => {
      for (let j = 0; j < 4; j++) {
        const q = (t * 0.16 + j / 4 + i * 0.37) % 1,
          size = q > 0.92 ? 0 : 0.45 + Math.sin(q * 3.1) * 0.8,
          x = p[0] + q * q * 5 + Math.sin(t * 0.7 + i + j) * 0.4;
        pf.set([x, p[1] + q * 9, p[2] - q * 1.5, size, j, 70 + ((i * 4 + j) % 160), 0, 0], (i * 4 + j) * 8);
      }
    });
    moveTo(M.puff, pf);
    const gu = new Float32Array(40),
      [gx, gz] = D.gulls || [W / 2, H];
    for (let i = 0; i < 5; i++) {
      const a = t * (0.16 + i * 0.012) + i * 1.3,
        r = 16 + i * 5;
      gu.set(
        [
          gx + Math.cos(a) * r * 1.4,
          21 + i * 1.6 + Math.sin(t + i),
          gz + Math.sin(a) * r,
          0.9 + Math.sin(t * 5 + i * 2) * 0.12,
          -a,
          90 + i,
          0,
          0,
        ],
        i * 8,
      );
    }
    moveTo(M.gull, gu);
  }

  function draw() {
    const c = axes(st.yaw),
      T = TIMES[st.time],
      L = norm(T.L),
      u = P1.u,
      t = st.calm ? 2 : st.t;
    gl.useProgram(P1.p);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.uniform3fv(u.right, c.right);
    gl.uniform3fv(u.up, c.up);
    gl.uniform3fv(u.back, c.back);
    gl.uniform2f(u.res, st.w, st.h);
    gl.uniform2f(u.org, ...st.org);
    gl.uniform2f(u.size, W, H);
    gl.uniform1f(u.mid, dot([W / 2, 0, H / 2], c.back));
    gl.uniform1f(u.S, st.S);
    gl.uniform1f(u.time, t);
    gl.uniform1f(u.sway, st.calm ? 0 : 1);
    gl.uniform1f(u.season, st.season);
    gl.uniform1f(u.night, T.night);
    gl.uniform1f(u.low, T.low);
    gl.uniform1f(u.flip, 0);
    gl.uniformMatrix4fv(u.sun, false, sunView(L));
    gl.uniform3fv(u.L, L);
    ['fA', 'fH', 'shadow', 'spr', 'fM', 'fT'].forEach((k, i) => gl.uniform1i(u[k], i));
    bind(0, fA);
    bind(1, fH);
    bind(3, spr);
    bind(4, fM);
    bind(5, fT);
    if (sunMoved) {
      // shadows are drawn again only when the sun moves, for the whole region
      for (const k in spread) moveTo(M[k], M[k].all);
      viewKey = '';
      bind(2, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTo);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(u.toSun, 1);
      show(M.land);
      solids(true);
      gl.uniform1i(u.toSun, 0);
      sunMoved = false;
    }
    pick(c);
    gl.uniform4fv(u.lamp, lamps);
    moving(t);
    bind(2, shadow);
    gl.viewport(0, 0, st.w, st.h);
    gl.clearColor(0, 0, 0, 0);
    if (st.mirror) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, T2.f);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.flip, 1);
      show(M.land);
      solids(false, true);
      gl.uniform1f(u.flip, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, T1.f);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    solids();
    show(M.land);
    show(M.wet);
    for (const k of ['puff', 'flame', 'gull']) show(M[k]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(P2.p);
    gl.disable(gl.DEPTH_TEST);
    const v = P2.u;
    ['buf', 'dep', 'pal', 'mir'].forEach((k, i) => gl.uniform1i(v[k], i));
    [T1.c, T1.d, pal, T2.c].forEach((x, i) => bind(i, x));
    gl.uniform2f(v.res, st.w, st.h);
    gl.uniform3fv(v.tint, T.tint);
    gl.uniform3f(v.glow, 1.08, 0.86, 0.6);
    gl.uniform1f(v.time, t);
    gl.uniform1f(v.mirror, st.mirror ? 1 : 0);
    gl.bindVertexArray(screen);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (let i = 0; i < 6; i++) bind(i, null);
  }
  return {
    D,
    st,
    land,
    bridges: B.bridges,
    shops: B.shops,
    draw,
    set(k, v) {
      if (st[k] === v) return;
      st[k] = v;
      if (k === 'time') sunMoved = true;
    },
    resize(w, h) {
      st.w = canvas.width = w;
      st.h = canvas.height = h;
      fit(T1, w, h);
      fit(T2, w, h);
    },
    // cover: how misty the land is, one byte a spot, w x h spots over the region
    mist(cover, w, h) {
      gl.deleteTexture(fM);
      fM = tex(w, h, gl.R8, gl.RED, gl.UNSIGNED_BYTE, cover, gl.LINEAR);
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
