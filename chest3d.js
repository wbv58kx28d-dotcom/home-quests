// A small 3D treasure chest drawn like pixel art. Plain WebGL, no library.
// Pass 1 draws the 3D shapes at pixel-art size, but writes a palette row and a tone instead of a colour.
// Pass 2 adds the dark outline and looks every pixel up in a palette taken from the game's own chest and coin art,
// so no colour appears on the chest that is not in a palette. chest.js puts it on the screen
// (docs/plans/65-chest-3d.md).
const hex = s => s.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
// palette rows, dark to light, 8 tones each
const RAMPS = {
  wood_guard: hex('230e11 371814 4c2519 63321f 7a4028 944f2e aa6a35 c98a47'),
  trim_guard: hex('4a230d 80491a b0702a d3933b e8b14a f5cd63 fdea96 fffde7'),
  wood_plain: hex('170d0a 271815 3c2216 553121 6b4225 83532c 9a6a3f b98a55'),
  trim_plain: hex('24140d 3f281a 62402a 855c39 a37443 bd9052 dcb57a f4dba0'),
  inside: hex('120608 1e0d10 2f1510 47241a 6b4322 9a6632 d69c4a fad95e'),
  coin: hex('3a2016 7c4326 ad6736 d08c3a eab04c f6cb63 fbe39a fff6d8'),
  gem: hex('0b2038 123a66 1a5da0 2a86d6 4bb1f0 8ad6fa c8f0ff ffffff'),
  spark: hex('b16a36 d9a441 f3c464 f8d775 fde97f fdf3a7 fffbdc ffffff'),
};
const ROW = Object.fromEntries(Object.keys(RAMPS).map((k, i) => [k, i]));
const ICON_ROW = 16;
const M = { wood: 0, trim: 1, inside: 2, lock: 3, coin: 4, gem: 5, icon: 6, spark: 7, hole: 8 };

// ---- shapes: 12 numbers a corner: position, normal, face position (in pixels), face size, material, part ----
class Mesh {
  constructor() {
    this.v = [];
  }
  quad(p, n, uv, size, mat, part) {
    const N = n.length === 4 ? n : [n, n, n, n];
    for (const i of [0, 1, 2, 0, 2, 3]) this.v.push(...p[i], ...N[i], ...uv[i], ...size, mat, part);
  }
  flat(p, n, w, h, mat, part) {
    this.quad(
      p,
      n,
      [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ],
      [w, h],
      mat,
      part,
    );
  }
  box(x0, y0, z0, x1, y1, z1, mat, part, skip = '') {
    const w = x1 - x0,
      h = y1 - y0,
      d = z1 - z0;
    if (!skip.includes('f'))
      this.flat(
        [
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ],
        [0, 0, 1],
        w,
        h,
        mat,
        part,
      );
    if (!skip.includes('b'))
      this.flat(
        [
          [x1, y0, z0],
          [x0, y0, z0],
          [x0, y1, z0],
          [x1, y1, z0],
        ],
        [0, 0, -1],
        w,
        h,
        mat,
        part,
      );
    if (!skip.includes('r'))
      this.flat(
        [
          [x1, y0, z1],
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
        ],
        [1, 0, 0],
        d,
        h,
        mat,
        part,
      );
    if (!skip.includes('l'))
      this.flat(
        [
          [x0, y0, z0],
          [x0, y0, z1],
          [x0, y1, z1],
          [x0, y1, z0],
        ],
        [-1, 0, 0],
        d,
        h,
        mat,
        part,
      );
    if (!skip.includes('t'))
      this.flat(
        [
          [x0, y1, z1],
          [x1, y1, z1],
          [x1, y1, z0],
          [x0, y1, z0],
        ],
        [0, 1, 0],
        w,
        d,
        mat,
        part,
      );
    if (!skip.includes('u'))
      this.flat(
        [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ],
        [0, -1, 0],
        w,
        d,
        mat,
        part,
      );
  }
  disc(r, t, m, part, sides = 12) {
    const at = (a, y) => m([Math.cos(a) * r, y, Math.sin(a) * r]);
    const o = m([0, 0, 0]),
      dir = v => {
        const q = m(v);
        return [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
      };
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 6.2832,
        b = ((i + 1) / sides) * 6.2832;
      const uv = g => [Math.cos(g) * r + r, Math.sin(g) * r + r];
      for (const s of [1, -1]) {
        const c = m([0, (s * t) / 2, 0]);
        this.quad(
          [c, at(a, (s * t) / 2), at(b, (s * t) / 2), c],
          dir([0, s, 0]),
          [[r, r], uv(a), uv(b), [r, r]],
          [2 * r, 2 * r],
          M.coin,
          part,
        );
      }
      const na = dir([Math.cos(a), 0, Math.sin(a)]),
        nb = dir([Math.cos(b), 0, Math.sin(b)]);
      this.quad(
        [at(a, -t / 2), at(b, -t / 2), at(b, t / 2), at(a, t / 2)],
        [na, nb, nb, na],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        [-1, -1],
        M.coin,
        part,
      );
    }
  }
}

const X = 31,
  Z = 20,
  H = 25,
  LY = 17; // half width, half depth, body height, lid height
function bodyMesh(guard, rnd) {
  const m = new Mesh(),
    e = 1.5,
    foot = guard ? 3 : 0;
  // planks sit between the metal bands
  m.box(-X, 0, -Z, X, H, Z, M.wood, 1, 'tu');
  const c = 7;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x0 = sx < 0 ? -X - e : X + e - c,
        z0 = sz < 0 ? -Z - e : Z + e - c;
      m.box(x0, -foot, z0, x0 + c, H, z0 + c, M.trim, 2, 't');
    }
  for (const [y0, y1] of [
    [0, 5],
    [H - 5, H],
  ]) {
    m.box(-X + c - e, y0, Z, X - c + e, y1, Z + e, M.trim, 3, 'lr');
    m.box(-X + c - e, y0, -Z - e, X - c + e, y1, -Z, M.trim, 3, 'lr');
    m.box(X, y0, -Z + c - e, X + e, y1, Z - c + e, M.trim, 3, 'fb');
    m.box(-X - e, y0, -Z + c - e, -X, y1, Z - c + e, M.trim, 3, 'fb');
  }
  // the rim, the inside walls and the bed of coins
  const w = 4,
    xi = X - w,
    zi = Z - w,
    t = [0, 1, 0],
    xo = X + e,
    zo = Z + e;
  m.flat(
    [
      [-xo, H, zo],
      [xo, H, zo],
      [xo, H, zi],
      [-xo, H, zi],
    ],
    t,
    2 * xo,
    zo - zi,
    M.trim,
    4,
  );
  m.flat(
    [
      [-xo, H, -zi],
      [xo, H, -zi],
      [xo, H, -zo],
      [-xo, H, -zo],
    ],
    t,
    2 * xo,
    zo - zi,
    M.trim,
    4,
  );
  m.flat(
    [
      [-xo, H, zi],
      [-xi, H, zi],
      [-xi, H, -zi],
      [-xo, H, -zi],
    ],
    t,
    xo - xi,
    2 * zi,
    M.trim,
    4,
  );
  m.flat(
    [
      [xi, H, zi],
      [xo, H, zi],
      [xo, H, -zi],
      [xi, H, -zi],
    ],
    t,
    xo - xi,
    2 * zi,
    M.trim,
    4,
  );
  const f = 10;
  m.flat(
    [
      [-xi, f, -zi],
      [xi, f, -zi],
      [xi, H, -zi],
      [-xi, H, -zi],
    ],
    [0, 0, 1],
    2 * xi,
    H - f,
    M.inside,
    5,
  );
  m.flat(
    [
      [xi, f, zi],
      [-xi, f, zi],
      [-xi, H, zi],
      [xi, H, zi],
    ],
    [0, 0, -1],
    2 * xi,
    H - f,
    M.inside,
    5,
  );
  m.flat(
    [
      [-xi, f, zi],
      [-xi, f, -zi],
      [-xi, H, -zi],
      [-xi, H, zi],
    ],
    [1, 0, 0],
    2 * zi,
    H - f,
    M.inside,
    5,
  );
  m.flat(
    [
      [xi, f, -zi],
      [xi, f, zi],
      [xi, H, zi],
      [xi, H, -zi],
    ],
    [-1, 0, 0],
    2 * zi,
    H - f,
    M.inside,
    5,
  );
  m.flat(
    [
      [-xi, f + 4, zi],
      [xi, f + 4, zi],
      [xi, f + 4, -zi],
      [-xi, f + 4, -zi],
    ],
    t,
    2 * xi,
    2 * zi,
    M.inside,
    5,
  );
  const n = guard ? 46 : 26;
  for (let i = 0; i < n; i++) {
    const x = (rnd() * 2 - 1) * (xi - 6),
      z = (rnd() * 2 - 1) * (zi - 6);
    const hump = (guard ? 11 : 6) * (1 - (x / xi) ** 2) * (1 - (z / zi) ** 2);
    const y = f + 5 + hump * (0.55 + 0.45 * rnd()),
      a = (rnd() - 0.5) * 0.9 + x * 0.012,
      b = (rnd() - 0.3) * 0.9 + z * 0.02;
    m.disc(
      5,
      2,
      ([px, py, pz]) => {
        const x1 = px * Math.cos(a) + py * Math.sin(a),
          y1 = -px * Math.sin(a) + py * Math.cos(a);
        return [x + x1, y + y1 * Math.cos(b) - pz * Math.sin(b), z + y1 * Math.sin(b) + pz * Math.cos(b)];
      },
      20 + i,
    );
  }
  return m.v;
}

// The lid is built with its hinge at the origin: y up from the rim, z forward from the back edge.
function lidMesh(guard) {
  const m = new Mesh(),
    S = 14,
    e = 1.5,
    c = 7;
  const arc = (rz, ry, i) => {
    const a = (i / S) * Math.PI;
    return [Math.sin(a) * ry, Z + e + Math.cos(a) * rz, Math.sin(a) / ry, Math.cos(a) / rz];
  };
  const strip = (x0, x1, rz, ry, mat, part, inward) => {
    let len = 0;
    const P = [];
    for (let i = 0; i <= S; i++) {
      const p = arc(rz, ry, i);
      if (i) len += Math.hypot(p[0] - P[i - 1].p[0], p[1] - P[i - 1].p[1]);
      P.push({ p, len });
    }
    const nn = p => {
      const l = Math.hypot(p[2], p[3]) * (inward ? -1 : 1);
      return [0, p[2] / l, p[3] / l];
    };
    for (let i = 0; i < S; i++) {
      const a = P[i],
        b = P[i + 1],
        w = x1 - x0;
      m.quad(
        [
          [x0, ...a.p.slice(0, 2)],
          [x1, ...a.p.slice(0, 2)],
          [x1, ...b.p.slice(0, 2)],
          [x0, ...b.p.slice(0, 2)],
        ],
        [nn(a.p), nn(a.p), nn(b.p), nn(b.p)],
        [
          [0, a.len],
          [w, a.len],
          [w, b.len],
          [0, b.len],
        ],
        [w, len],
        mat,
        part,
      );
    }
  };
  const ring = (x, dir, ro, ri, mat, part) => {
    // the half-round ends
    for (let i = 0; i < S; i++) {
      const [oy, oz] = arc(ro[0], ro[1], i),
        [py, pz] = arc(ro[0], ro[1], i + 1),
        [qy, qz] = arc(ri[0], ri[1], i + 1),
        [ry, rz] = arc(ri[0], ri[1], i);
      const uv = (y, z) => (mat === M.wood ? [z, y] : [0, 0]);
      if (mat === M.wood)
        m.quad(
          [
            [x, oy, oz],
            [x, py, pz],
            [x, qy, qz],
            [x, ry, rz],
          ],
          [dir, 0, 0],
          [uv(oy, oz), uv(py, pz), uv(qy, qz), uv(ry, rz)],
          [-1, -1],
          mat,
          part,
        );
      else {
        const u0 = i * 4,
          u1 = u0 + 4;
        m.quad(
          [
            [x, oy, oz],
            [x, py, pz],
            [x, qy, qz],
            [x, ry, rz],
          ],
          [dir, 0, 0],
          [
            [u0, 5],
            [u1, 5],
            [u1, 0],
            [u0, 0],
          ],
          [S * 4, 5],
          mat,
          part,
        );
      }
    }
  };
  strip(-X, X, Z, LY, M.wood, 6);
  const ribs = guard
    ? [
        [-X - e, -X - e + c],
        [-4, 4],
        [X + e - c, X + e],
      ]
    : [
        [-X - e, -X - e + c],
        [X + e - c, X + e],
      ];
  for (const [a, b] of ribs) strip(a, b, Z + e, LY + e, M.trim, 7);
  for (const s of [-1, 1]) {
    ring(s * (X + e), s, [Z + e, LY + e], [Z - 3.5, LY - 3.5], M.trim, 7);
    ring(s * X, s, [Z - 3, LY - 3], [0, 0], M.wood, 6);
    ring(s * (X - 4), -s, [Z - 4, LY - 4], [0, 0], M.inside, 9);
  }
  strip(-X + 4, X - 4, Z - 4, LY - 4, M.inside, 9, true);
  const zf = 2 * Z + e; // the front and back bands
  m.box(-X + c - e, 0, zf, X - c + e, 5, zf + e, M.trim, 8, 'lr');
  m.box(-X + c - e, 0, 0, X - c + e, 5, e, M.trim, 8, 'lrf');
  // the underside of the rim, seen when it is open
  const dn = [0, -1, 0],
    xo = X + e,
    xi = X - 4,
    a = 0,
    b = e + 4,
    d = zf - 4,
    g = zf + e;
  m.flat(
    [
      [-xo, 0, d],
      [xo, 0, d],
      [xo, 0, g],
      [-xo, 0, g],
    ],
    dn,
    2 * xo,
    g - d,
    M.trim,
    8,
  );
  m.flat(
    [
      [-xo, 0, a],
      [xo, 0, a],
      [xo, 0, b],
      [-xo, 0, b],
    ],
    dn,
    2 * xo,
    b - a,
    M.trim,
    8,
  );
  m.flat(
    [
      [-xo, 0, b],
      [-xi, 0, b],
      [-xi, 0, d],
      [-xo, 0, d],
    ],
    dn,
    xo - xi,
    d - b,
    M.trim,
    8,
  );
  m.flat(
    [
      [xi, 0, b],
      [xo, 0, b],
      [xo, 0, d],
      [xi, 0, d],
    ],
    dn,
    xo - xi,
    d - b,
    M.trim,
    8,
  );
  // the lock
  m.box(-7, -9, zf + e, 7, 7, zf + e + 3, M.lock, 10, 'b');
  if (guard) {
    m.box(-3, 9, zf - 1, 3, 15, zf + 3.5, M.gem, 11, 'b');
  }
  return m.v;
}

// An icon from the game cut out as a solid piece, one pixel at a time.
function iconMesh(ic, k) {
  const m = new Mesh(),
    S = 48,
    t = 2,
    on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && ic.idx[y * S + x] !== 255;
  const part = 200 + k,
    u = k * S;
  m.quad(
    [
      [-24, -24, t],
      [24, -24, t],
      [24, 24, t],
      [-24, 24, t],
    ],
    [0, 0, 1],
    [
      [u, S],
      [u + S, S],
      [u + S, 0],
      [u, 0],
    ],
    [0, k],
    M.icon,
    part,
  );
  m.quad(
    [
      [-24, -24, -t],
      [24, -24, -t],
      [24, 24, -t],
      [-24, 24, -t],
    ],
    [0, 0, -1],
    [
      [u, S],
      [u + S, S],
      [u + S, 0],
      [u, 0],
    ],
    [0, k],
    M.icon,
    part,
  );
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!on(x, y)) continue;
      const X0 = x - 24,
        Y1 = 24 - y,
        uv = Array(4).fill([u + x + 0.5, y + 0.5]);
      const side = (p, n) => m.quad(p, n, uv, [1, k], M.icon, part);
      if (!on(x - 1, y))
        side(
          [
            [X0, Y1 - 1, -t],
            [X0, Y1 - 1, t],
            [X0, Y1, t],
            [X0, Y1, -t],
          ],
          [-1, 0, 0],
        );
      if (!on(x + 1, y))
        side(
          [
            [X0 + 1, Y1 - 1, -t],
            [X0 + 1, Y1 - 1, t],
            [X0 + 1, Y1, t],
            [X0 + 1, Y1, -t],
          ],
          [1, 0, 0],
        );
      if (!on(x, y - 1))
        side(
          [
            [X0, Y1, -t],
            [X0 + 1, Y1, -t],
            [X0 + 1, Y1, t],
            [X0, Y1, t],
          ],
          [0, 1, 0],
        );
      if (!on(x, y + 1))
        side(
          [
            [X0, Y1 - 1, -t],
            [X0 + 1, Y1 - 1, -t],
            [X0 + 1, Y1 - 1, t],
            [X0, Y1 - 1, t],
          ],
          [0, -1, 0],
        );
    }
  return m.v;
}

const VS = `
attribute vec3 p; attribute vec3 n; attribute vec2 uv; attribute vec2 sz; attribute vec2 mp;
uniform mat4 mdl; uniform mat3 view; uniform vec2 res, org; uniform float inView;
varying vec3 vn; varying vec2 vuv, vsz; varying vec2 vmp; varying float vz; varying vec3 vw;
void main(){
  vec4 w = mdl*vec4(p,1.); vec3 wn = mat3(mdl[0].xyz,mdl[1].xyz,mdl[2].xyz)*n;
  vec3 v = inView>.5 ? w.xyz : view*w.xyz; vn = inView>.5 ? wn : view*wn;
  vz=v.z; vw=w.xyz; vuv=uv; vsz=sz; vmp=mp;
  gl_Position=vec4((org+v.xy)/res*2.-1., -v.z/160., 1.);
}`;
const FS = `
precision highp float;
varying vec3 vn; varying vec2 vuv, vsz; varying vec2 vmp; varying float vz; varying vec3 vw;
uniform sampler2D atlas; uniform float woodRow, trimRow, glow, frame, partAdd;
float h2(vec2 q){ return fract(sin(dot(q,vec2(41.3,289.1)))*4375.85); }
void main(){
  vec3 N=normalize(vn), L=normalize(vec3(-.42,.78,.5));
  float m=floor(vmp.x+.5), d=max(dot(N,L),0.), row=0., t=0.;
  vec2 q=floor(vuv+.001), far=vsz-1.-q;
  if(m==0.){ // planks
    row=woodRow; t=1.9+d*3.9;
    float plank=floor(q.y/6.), in6=q.y-plank*6.;
    t+=(h2(vec2(plank,3.))-.5)*.7;
    float s=h2(vec2(floor((q.x+plank*5.+h2(vec2(plank,q.y))*9.)/11.),q.y));
    t+= s<.13?-.9:(s>.9?.9:0.);
    if(in6<.5) t-=1.8; else if(in6>4.5) t+=.6;
    if(h2(vec2(floor(q.x/21.),plank))<.6 && abs(mod(q.x+plank*8.,21.)-2.)<.5) t-=1.4;
  } else if(m==1.){ // metal bands: light on the upper left edge, dark on the lower right
    row=trimRow; t=1.2+d*4.6;
    bool wide=vsz.x>vsz.y; vec2 a=wide?q:q.yx, f=wide?far:far.yx;
    if(far.y<.5||q.x<.5) t+=1.; 
    if(q.y<.5||far.x<.5) t-=1.5;
    float r=mod(a.x,11.); 
    if(abs(a.y-floor((min(vsz.x,vsz.y)-1.)/2.))<.6){ if(abs(r-5.)<.5) t+=2.; else if(abs(r-6.)<.5) t-=1.6; }
    float s=h2(vec2(floor(a.x/3.),7.)); t+= s<.2?-.7:(s>.8?.7:0.);
  } else if(m==2.){ // inside
    row=4.; t=.6+d*1.6+glow*3.6*(h2(floor(q/vec2(6.,2.)))*.35+.65);
    if(mod(q.y,6.)<.5) t-=.8;
  } else if(m==3.){ // lock plate and keyhole
    row=trimRow; t=1.6+d*4.4;
    if(vsz.x>12.&&vsz.y>12.){
      vec2 c=q-vec2(6.5,8.5);
      if(far.y<.5||q.x<.5) t+=1.4; else if(q.y<.5||far.x<.5) t-=2.;
      else if(far.y<1.5||q.x<1.5) t+=.5;
      if(length(c)<2.2 || (abs(c.x)<1. && c.y<0. && c.y>-5.)) { row=4.; t=.5+glow*5.; }
    }
  } else if(m==4.){ // coins: rim, dip, shine
    row=5.; t=1.4+d*4.2;
    if(vsz.x>0.){ float r=length(vuv-vsz*.5); if(r>vsz.x*.5-1.3) t+=1.1; else if(r>vsz.x*.5-2.4) t-=1.1;
      vec3 R=reflect(-L,N); if(R.z>.95) t+=1.; }
    else t-=.8;
    t+=glow*.4;
  } else if(m==5.){ row=6.; t=1.5+d*4.; if(far.y<1.5&&q.x<2.5) t+=2.5; if(q.y<.5||far.x<.5) t-=1.5; }
  else if(m==6.){ // one of the game's icons
    float id=texture2D(atlas,(q+.5)/vec2(480.,48.)).r*255.;
    if(id>254.) discard;
    bool dark = vsz.x>.5 || abs(N.z)<.55;
    gl_FragColor=vec4((${ICON_ROW}.+vsz.y*2.+(dark?1.:0.))/255.,(id+.25)/255.,(vmp.y+partAdd)/255.,.5+vz/256.); return;
  } else { // sparkle, four sizes
    vec2 c=abs(q-3.); float a=c.x+c.y;
    if(!(min(c.x,c.y)<.5 && a<=frame+.5)) discard;
    row=7.; t=a<.5?7.:6.-a*1.4;
  }
  gl_FragColor=vec4(row/255.,(clamp(floor(t+.5),0.,7.)+.25)/255.,(vmp.y+partAdd)/255.,.5+vz/256.);
}`;
const VS2 = `attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS2 = `
precision highp float;
uniform sampler2D buf, pal; uniform vec2 res, org; uniform float rays, time, shade, flash, palH;
vec4 at(vec2 o){ return texture2D(buf,(gl_FragCoord.xy+o)/res); }
vec3 col(float r,float i){ return texture2D(pal,vec2((i+.5)/64.,(r+.5)/palH)).rgb; }
void main(){
  vec4 c=at(vec2(0.)); float part=floor(c.b*255.+.5);
  vec2 g=floor(gl_FragCoord.xy);
  vec4 n[4]; n[0]=at(vec2(1.,0.)); n[1]=at(vec2(-1.,0.)); n[2]=at(vec2(0.,1.)); n[3]=at(vec2(0.,-1.));
  if(part<.5){
    for(int i=0;i<4;i++){ float q=floor(n[i].b*255.+.5); if(q>.5&&q<199.5){ gl_FragColor=vec4(col(4.,0.),1.); return; } }
    vec4 o=vec4(0.);
    vec2 e=(g-org-vec2(3.,2.))/vec2(47.,17.)/max(shade,.2); float r=length(e);
    if(r<1.) o=vec4(vec3(.09,.03,.11)*.5,.5);
    if(r>=1.&&r<1.12&&mod(g.x+g.y,2.)<.5) o=vec4(vec3(.09,.03,.11)*.5,.5);
    if(rays>.01){
      vec2 v=g-org-vec2(0.,34.); float len=length(v), a=atan(v.x,v.y);
      float beam=sin(a*9.+time*.5)+.6*sin(a*5.-time*.8);
      float reach=(118.+18.*sin(a*4.+time))*rays;
      float k=0.;
      float far=1.-len/reach, chk=mod(g.x+g.y,2.)*.12;
      if(v.y>-8.&&beam>.25&&far>0.) k=floor((far+chk)*5.)*.055+(beam>.85?.05*step(.2,far+chk):0.);
      if(v.y>-26.){ if(len<60.*rays) k+=.08; if(len<43.*rays) k+=.12; }
      k*=1.+flash;
      vec3 y=vec3(1.,.83,.42);
      o=vec4(y*k,k)+o*(1.-k);
    }
    gl_FragColor=o; return;
  }
  float row=floor(c.r*255.+.5), idx=floor(c.g*255.);
  if(row<${ICON_ROW}.-.5 && row!=7.){
    float cut=0.;
    for(int i=0;i<4;i++){ float q=floor(n[i].b*255.+.5);
      if(q>.5&&q<199.5&&abs(q-part)>.5&&n[i].a-c.a>2.6/256.) cut=2.; }
    idx=clamp(idx-cut+floor(flash*2.),0.,7.);
  }
  gl_FragColor=vec4(col(row,idx),1.);
}`;

const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const clamp01 = x => Math.max(0, Math.min(1, x));
const mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return [
    // turn about z, then x, then y
    (c * e + d * b * f) * sx,
    a * f * sx,
    (-d * e + c * b * f) * sx,
    0,
    (-c * f + d * b * e) * sy,
    a * e * sy,
    (d * f + c * b * e) * sy,
    0,
    d * a * sz,
    -b * sz,
    c * a * sz,
    0,
    x,
    y,
    z,
    1,
  ];
};
const mul = (A, B) => {
  const o = [];
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o.push(A[r] * B[c * 4] + A[4 + r] * B[c * 4 + 1] + A[8 + r] * B[c * 4 + 2] + A[12 + r] * B[c * 4 + 3]);
  return o;
};

const nearest = (pal, r, g, b) => {
  let at = 0,
    best = 1e9;
  pal.forEach((c, i) => {
    const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
    if (d < best) {
      best = d;
      at = i;
    }
  });
  return at;
};
const readIcon = src =>
  new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const g = c.getContext('2d'),
        w = Math.min(48, im.naturalWidth),
        h = Math.min(48, im.naturalHeight);
      g.imageSmoothingEnabled = false;
      g.drawImage(im, Math.floor((48 - w) / 2), Math.floor((48 - h) / 2), w, h);
      const d = g.getImageData(0, 0, 48, 48).data,
        idx = new Uint8Array(2304).fill(255),
        pal = [],
        seen = new Map();
      for (let i = 0; i < 2304; i++) {
        if (d[i * 4 + 3] < 128) continue;
        const k = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
        if (!seen.has(k)) {
          if (pal.length === 64) {
            idx[i] = nearest(pal, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
            continue;
          }
          seen.set(k, pal.length);
          pal.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
        }
        idx[i] = seen.get(k);
      }
      ok({ idx, pal });
    };
    im.onerror = no;
    im.src = src;
  });

// createChest(canvas, {name: picture URL}) gives {state, resize, setChest, open, reset, isOpen, done, step, draw, close}.
// The pictures are 48 x 48; a smaller one is centred.
export async function createChest(canvas, icons) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('no webgl');
  const names = Object.keys(icons),
    ics = await Promise.all(names.map(n => readIcon(icons[n])));
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const a = gl.getActiveUniform(p, i);
      u[a.name] = gl.getUniformLocation(p, a.name);
    }
    return { p, u };
  };
  const P1 = prog(VS, FS),
    P2 = prog(VS2, FS2);
  const tex = (w, h, data, fmt = gl.RGBA) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const palH = ICON_ROW + names.length * 2,
    pd = new Uint8Array(64 * palH * 4);
  const put = (r, i, c, k = 1) => pd.set([c[0] * k, c[1] * k, c[2] * k, 255], (r * 64 + i) * 4);
  Object.values(RAMPS).forEach((r, y) => r.forEach((c, i) => put(y, i, c)));
  ics.forEach((ic, k) =>
    ic.pal.forEach((c, i) => {
      put(ICON_ROW + k * 2, i, c);
      put(ICON_ROW + k * 2 + 1, i, c, 0.62);
    }),
  );
  const palTex = tex(64, palH, pd);
  const ad = new Uint8Array(480 * 48).fill(255);
  ics.forEach((ic, k) => {
    for (let y = 0; y < 48; y++) ad.set(ic.idx.subarray(y * 48, y * 48 + 48), y * 480 + k * 48);
  });
  const atlas = tex(480, 48, ad, gl.LUMINANCE);
  const vb = v => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    return { b, n: v.length / 12 };
  };
  const one = new Mesh();
  one.disc(5, 2, v => v, 100);
  const sp = new Mesh();
  sp.quad(
    [
      [-3.5, -3.5, 0],
      [3.5, -3.5, 0],
      [3.5, 3.5, 0],
      [-3.5, 3.5, 0],
    ],
    [0, 0, 1],
    [
      [0, 0],
      [7, 0],
      [7, 7],
      [0, 7],
    ],
    [7, 7],
    M.spark,
    230,
  );
  // where 1 to 5 things hang in the air: across (of the room there is) and up
  const SPOTS = [
    [[0, 108]],
    [
      [-0.62, 104],
      [0.62, 104],
    ],
    [
      [-1, 86],
      [0, 112],
      [1, 86],
    ],
    [
      [-1, 80],
      [-0.42, 118],
      [0.42, 118],
      [1, 80],
    ],
    [
      [-1, 70],
      [-0.92, 114],
      [0, 120],
      [0.92, 114],
      [1, 70],
    ],
  ];
  const G = {
    guard: [vb(bodyMesh(true, rng(7))), vb(lidMesh(true))],
    plain: [vb(bodyMesh(false, rng(9))), vb(lidMesh(false))],
    coin: vb(one.v),
    spark: vb(sp.v),
    icon: ics.map((ic, k) => vb(iconMesh(ic, k))),
  };
  const tri = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tri);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const fb = gl.createFramebuffer(),
    rb = gl.createRenderbuffer();
  let bt = null;

  const S = {
    W: 0,
    H: 0,
    ox: 0,
    oy: 0,
    kind: 'guard',
    loot: [],
    t: 0,
    open: -1,
    turn: 0,
    coins: [],
    sparks: [],
    items: [],
    burst: false,
    calm: false,
    rnd: rng(3),
  };
  const YAW = -0.5,
    PITCH = 0.5;

  const api = {
    state: S,
    resize(W, H, ox, oy) {
      Object.assign(S, { W, H, ox, oy: H - oy });
      canvas.width = W;
      canvas.height = H;
      if (bt) gl.deleteTexture(bt);
      bt = tex(W, H, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bt, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    },
    setChest(kind, loot) {
      S.kind = kind;
      S.loot = loot;
      api.reset();
    },
    reset() {
      S.open = -1;
      S.burst = false;
      S.coins = [];
      S.sparks = [];
      S.items = [];
      S.t = 0;
      S.lid = S.lidV = 0;
      S.sq = 1;
      S.sqV = 0;
      S.rays = 0;
      S.flash = 0;
    },
    open() {
      if (S.open < 0) S.open = 0;
    },
    isOpen: () => S.burst,
    done: () => S.items.length > 0 && S.items.every(i => i.age > i.dur),
    close() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    step(dt) {
      for (dt = Math.min(dt, 0.1); dt > 0; dt -= 1 / 120) tick(Math.min(dt, 1 / 120));
    },
    draw,
  };
  api.reset();

  function sparkle(x, y, z, life = 0.6, vy = 0) {
    S.sparks.push({ x, y, z, vy, age: 0, life });
  }
  const BURST = 1.15;
  function tick(dt) {
    S.t += dt;
    const r = S.rnd;
    if (S.open >= 0) S.open += dt;
    if (S.open >= 0 && !S.burst && (S.calm || S.open > BURST)) {
      S.burst = true;
      S.lidV = S.calm ? 6 : 17;
      S.sqV = S.calm ? 0 : 7;
      S.flash = S.calm ? 0 : 1;
      const n = S.calm ? 0 : S.kind === 'guard' ? 30 : 16;
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283,
          sp = 12 + r() * 44;
        S.coins.push({
          x: (r() - 0.5) * 34,
          y: 22,
          z: (r() - 0.5) * 16,
          vx: Math.cos(a) * sp * 1.15,
          vz: Math.sin(a) * sp * 0.8 + 12,
          vy: 120 + r() * 110,
          rx: r() * 6,
          ry: r() * 6,
          wx: 7 + r() * 12,
          wy: 3 + r() * 5,
          wait: i * 0.018,
          down: 0,
        });
      }
      S.items = S.loot.slice(0, 5).map((name, i) => ({ k: names.indexOf(name), i, age: -0.12 - i * 0.16, dur: 0.95 }));
    }
    if (S.burst) {
      const goal = 1.88;
      S.lidV += ((goal - S.lid) * 170 - S.lidV * 13) * dt;
      S.lid += S.lidV * dt;
      S.rays += (1 - S.rays) * Math.min(1, dt * 5);
      S.flash = Math.max(0, S.flash - dt * 5);
      S.sqV += ((1 - S.sq) * 420 - S.sqV * 16) * dt;
      S.sq += S.sqV * dt;
      if (r() < dt * 7) sparkle((r() - 0.5) * 46, 24 + r() * 8, (r() - 0.5) * 20, 0.7, 14 + r() * 18);
    }
    for (const c of S.coins) {
      if ((c.wait -= dt) > 0 || c.rest) continue;
      c.vy -= 330 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rx += c.wx * dt;
      c.ry += c.wy * dt;
      // keep coins from landing inside the wood
      const floor = Math.abs(c.x) < X + 6 && Math.abs(c.z) < Z + 6 ? (c.y > 14 && c.vy < 0 ? 0 : 1) : 1;
      if (floor && c.y < 25 && c.vy < 0 && Math.abs(c.x) < X + 6 && Math.abs(c.z) < Z + 6) {
        if (Math.abs(c.x) / X > Math.abs(c.z) / Z) {
          c.x = Math.sign(c.x) * (X + 7);
          c.vx = Math.sign(c.x) * 26;
        } else {
          c.z = Math.sign(c.z || 1) * (Z + 7);
          c.vz = Math.sign(c.z) * 26;
        }
      }
      const edge = S.W / 2 - 7; // stay on the terrace and on the screen
      if (Math.abs(c.x) > edge) {
        c.x = Math.sign(c.x) * edge;
        c.vx *= -0.5;
      }
      if (c.z > 33) {
        c.z = 33;
        c.vz *= -0.4;
      }
      if (c.y < 1.2 && c.vy < 0) {
        c.y = 1.2;
        c.vy *= -0.42;
        c.vx *= 0.55;
        c.vz *= 0.55;
        c.wx *= 0.6;
        if (++c.down > 2 || c.vy < 18) {
          c.rest = 1;
          c.rx = 0;
          c.y = 1.2;
          if (r() < 0.4) sparkle(c.x, 4, c.z + 4, 0.5);
        }
      }
    }
    for (const s of S.sparks) {
      s.age += dt;
      s.y += s.vy * dt;
    }
    S.sparks = S.sparks.filter(s => s.age < s.life);
    for (const it of S.items) {
      const was = it.age;
      it.age += dt;
      if (was < it.dur && it.age >= it.dur)
        for (let i = 0; i < 4; i++)
          S.sparks.push({
            view: 1,
            x: slot(it)[0] + (r() - 0.5) * 44,
            y: slot(it)[1] + (r() - 0.5) * 40,
            z: 78,
            vy: 0,
            age: -i * 0.09,
            life: 0.45,
          });
    }
  }
  function slot(it) {
    const room = Math.min(62, S.W / 2 - 21),
      L = SPOTS[S.items.length - 1];
    const [x, y] = L[it.i];
    return [Math.round(x * room), y];
  }

  function draw() {
    const W = S.W,
      H = S.H,
      ox = S.ox,
      yaw = YAW + S.turn,
      view = (() => {
        const [a, b, c, d] = [Math.cos(yaw), Math.sin(yaw), Math.cos(PITCH), Math.sin(PITCH)];
        return [a, d * b, -c * b, 0, c, d, b, -d * a, c * a];
      })();
    // the shake builds up, then a crouch, then the burst
    let hop = 0,
      tilt = 0,
      sq = S.sq,
      crack = 0,
      jx = 0;
    if (S.open < 0 && !S.calm) {
      const p = S.t % 3.2;
      if (p > 2.5) {
        const q = (p - 2.5) / 0.7;
        hop = Math.abs(Math.sin(q * 6.283)) * 3 * (1 - q);
        tilt = Math.sin(q * 18.8) * 0.045 * (1 - q);
      }
    } else if (S.open >= 0 && !S.burst) {
      const q = S.open / BURST,
        k = Math.min(1, q * 1.25);
      if (q < 0.82) {
        hop = Math.abs(Math.sin(S.open * 13)) * (2 + k * 7);
        tilt = Math.sin(S.open * 26) * (0.03 + 0.09 * k);
        jx = Math.sin(S.open * 41) * 2 * k;
        crack = Math.max(0, Math.sin(S.open * 26)) * 0.16 * k + 0.05 * k;
      } else {
        sq = 1 - 0.24 * Math.sin(clamp01((q - 0.82) / 0.14) * 1.57);
        crack = 0.05;
      }
    }
    const glow = S.burst ? 1 : clamp01(crack * 7),
      oy = S.oy;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(P1.p);
    const u = P1.u;
    gl.uniformMatrix3fv(u.view, false, view);
    gl.uniform2f(u.res, W, H);
    gl.uniform2f(u.org, ox, oy);
    gl.uniform1f(u.woodRow, ROW['wood_' + S.kind]);
    gl.uniform1f(u.trimRow, ROW['trim_' + S.kind]);
    gl.uniform1f(u.glow, glow);
    gl.uniform1f(u.partAdd, 0);
    gl.uniform1f(u.frame, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.uniform1i(u.atlas, 0);
    let inV = -1;
    const put1 = (g, m, v = 0) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.b);
      [
        ['p', 3, 0],
        ['n', 3, 3],
        ['uv', 2, 6],
        ['sz', 2, 8],
        ['mp', 2, 10],
      ].forEach(([n, c, o]) => {
        const l = loc[n];
        if (l >= 0) {
          gl.enableVertexAttribArray(l);
          gl.vertexAttribPointer(l, c, gl.FLOAT, false, 48, o * 4);
        }
      });
      if (inV !== v) gl.uniform1f(u.inView, (inV = v));
      gl.uniformMatrix4fv(u.mdl, false, m);
      gl.drawArrays(gl.TRIANGLES, 0, g.n);
    };
    const wide = 1 / Math.sqrt(Math.max(0.3, sq)),
      foot = S.kind === 'guard' ? 3 : 0;
    const base = mul(mat(jx, hop + foot * sq, 0, 0, 0, tilt), mat(0, 0, 0, 0, 0, 0, wide, sq, wide));
    put1(G[S.kind][0], base);
    put1(G[S.kind][1], mul(base, mat(0, H0, -Z - 1.5, -(S.burst ? S.lid : crack))));
    S.coins.forEach((c, i) => {
      if (c.wait > 0) return;
      gl.uniform1f(u.partAdd, i);
      put1(G.coin, mat(c.x, c.y, c.z, c.rx, c.ry));
    });
    gl.uniform1f(u.partAdd, 0);
    for (const it of S.items) {
      if (it.age < 0) continue;
      const k = clamp01(it.age / it.dur),
        e = 1 - (1 - k) ** 3,
        [sx, sy] = slot(it);
      const after = it.age - it.dur,
        cyc = after - 1.2 - it.i * 0.5,
        show = cyc > 0 && !S.calm ? clamp01((cyc % 5.5) / 1.1) : 0;
      const ease = show * show * (3 - 2 * show),
        spin = S.calm ? 0 : (1 - e) * 9.4 + ease * 6.2832;
      const bob = after > 0 && !S.calm ? Math.round(Math.sin(after * 2.2 + it.i)) : 0;
      let x = sx * e,
        y = 26 + (sy - 26) * e + Math.sin(k * 3.1416) * 10 + bob,
        z = 0 + 72 * clamp01(k * 1.4 - 0.15),
        s = 0.35 + 0.65 * clamp01(k * 1.25);
      if (k >= 1) {
        x = Math.round(x);
        y = Math.round(y);
        s = 1;
      }
      put1(G.icon[it.k], mat(x, y, z, 0, spin % 6.2832 < 0.001 ? 0 : spin, 0, s), 1);
    }
    for (const s of S.sparks) {
      if (s.age < 0) continue;
      gl.uniform1f(u.frame, Math.round(Math.sin((s.age / s.life) * 3.1416) * 3));
      const v = s.view
        ? [s.x, s.y, s.z]
        : [
            view[0] * s.x + view[6] * s.z,
            view[1] * s.x + view[4] * s.y + view[7] * s.z,
            view[2] * s.x + view[5] * s.y + view[8] * s.z + 8,
          ];
      put1(G.spark, mat(Math.round(v[0]) + 0.5, Math.round(v[1]) + 0.5, v[2]), 1);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P2.p);
    const w = P2.u;
    gl.bindTexture(gl.TEXTURE_2D, bt);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, palTex);
    gl.uniform1i(w.buf, 0);
    gl.uniform1i(w.pal, 1);
    gl.uniform2f(w.res, W, H);
    gl.uniform2f(w.org, ox, oy);
    gl.uniform1f(w.palH, palH);
    gl.uniform1f(w.rays, S.rays);
    gl.uniform1f(w.time, S.calm ? 0 : S.t);
    gl.uniform1f(w.shade, 1 - hop * 0.025);
    gl.uniform1f(w.flash, S.flash);
    for (const l of Object.values(loc)) if (l > 0) gl.disableVertexAttribArray(l);
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const H0 = H;
  const loc = Object.fromEntries(['p', 'n', 'uv', 'sz', 'mp'].map(n => [n, gl.getAttribLocation(P1.p, n)]));
  return api;
}
