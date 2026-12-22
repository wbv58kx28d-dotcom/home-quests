// Home Quests: fight scenes with depth (docs/plans/72-scene-depth.md). Behind flag('scenedepth').
// The flat backdrop is cut into layers (art-src/scene-depth/cut.py) that slide past each other as the view moves:
// a slow drift, a pan as the fight opens, a push in on every hit, and a drag to look around. Plain WebGL 2, one
// rectangle, no library. The flat picture stays under the canvas, so a browser that can't draw this, or is too
// slow for it, shows the scene as before.
import { feature, flag, labAct, labCard } from './core.js';
import { SCENES, groundAt } from './scene-depth-rules.js';

export const depthOn = () => flag('scenedepth');

const VS = `#version 300 es
void main(){ gl_Position = vec4(gl_VertexID==1 ? 3. : -1., gl_VertexID==2 ? 3. : -1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D pic; uniform vec2 res, size; uniform vec3 cam; uniform float k, t, hor, top, air; uniform int n, scene; uniform vec3 lay[8];
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float ground(float y){ return mix(top, 1., clamp((y-hor)/(size.y*.88-hor), 0., 1.2)); }
// the spot in a layer that shows at p
vec2 seen(vec2 p, float f){ vec2 c=vec2(size.x*.5, hor); return c + (p-c)/(1.+cam.z*f) + cam.xy*f; }
// past its sides a layer carries on mirrored
vec4 take(int i, vec2 q){
  if(q.y>=size.y) return vec4(0.);
  q.y=max(q.y, 0.); float w=size.x, x=mod(q.x, 2.*w); x = x<w ? x : 2.*w-x-.01;
  return texelFetch(pic, ivec2(int(clamp(x, 0., w-1.)), int(q.y)+i*int(size.y)), 0);
}
bool dith(vec2 q){ return mod(floor(q.x)+floor(q.y), 2.) < .5; }
float steps(float g, float n, vec2 q){ return floor(g*n + (dith(q) ? .5 : 0.))/n; }
// specks in the air: one to a cell, each on its own slow path
float specks(vec2 q, float cell, vec2 v, float keep){
  q -= v*t; vec2 c=floor(q/cell); float a=h2(c), b=h2(c+7.3); if(a>keep) return 0.;
  vec2 s=(vec2(b, h2(c+3.1))*.6+.2)*cell + vec2(sin(t*(.5+b)+a*20.)*3., cos(t*(.4+a)+b*20.)*2.), d=abs(floor(q)-floor(c*cell+s));
  return d.x+d.y<.5 ? .55+.45*sin(t*(1.5+b*2.)+a*30.) : 0.;
}
void main(){
  vec2 s=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y), p=vec2((s.x-res.x*.5)/k+size.x*.5, size.y-(res.y-s.y)/k);
  vec3 c=vec3(0.);
  for(int i=0; i<n; i++){
    float f=lay[i].x, kind=lay[i].y; if(kind==3.) f=ground(p.y);
    vec2 q=seen(p, f);
    if(air>0.){
      q.x += t*lay[i].z;
      if(kind==4. && q.y<hor+4.) q.x += floor(.5+.75*sin(t*1.1+q.y*.09+(q.x>size.x*.5?2.:0.))*smoothstep(hor+4., 0., q.y));  // the treetops sway
      if(kind==5.) q.x += floor(.5+1.3*(sin(t*1.7+q.x*.05)+.5*sin(t*2.9+q.x*.11))*smoothstep(size.y, size.y-34., q.y));      // so does the grass
      if(scene==2 && kind==2.) q.x += floor(.5+.8*sin(q.y*.55+t*3.2)*smoothstep(28., 60., q.y));                             // heat over the ash
    }
    vec4 a=take(i, q); vec3 b=a.rgb;
    if(air>0. && a.a>.5){
      if((scene==0||scene==4||scene==6) && (kind==3.||(kind==2.&&scene==0))){ float g=ns(vec2(q.x*.017-t*.045, q.y*(kind==3.?.045:.02))); if(g>.66||(g>.61&&dith(q))) b*=vec3(.87,.9,.95); }  // cloud shadows
      if(scene==1 && kind==3.){ float g=ns(vec2(q.x*.05-t*.02+q.y*.03, q.y*.11+t*.03)); if(g>.66||(g>.6&&dith(q))) b=min(b*vec3(1.16,1.15,1.02), 1.); }  // sun through the leaves
      if(scene==2 && b.r>.72 && b.b<.42 && b.r>b.b*2.) b*=.84+.34*ns(vec2(q.x*.09, q.y*.09-t*.35)+t*.25);                  // the lava breathes
      if(scene==3 && kind==3. && b.b>b.r+.12 && q.y>hor){ float g=ns(vec2(q.x*.11+t*.2, q.y*.5-t*.55)); if(g>.76||(g>.7&&dith(q))) b=mix(b, vec3(.93,.98,.96), .32); }  // light on the waves
      if(scene==6 && kind==3. && q.y<92. && b.r>.68 && b.b<.5){ float g=ns(vec2(q.x*.045-t*.55, q.y*.07)); if(g>.68||(g>.6&&dith(q))) b=min(b*1.13, 1.); }  // gusts over the wheat
      if(scene==7 && kind!=2.){ vec2 u=abs(q-vec2(size.x*.5, 52.)); float g=smoothstep(54., 6., length(vec2(u.x-95., (q.y-52.)*.8)))*(.6+.4*ns(vec2(t*5., q.x>size.x*.5?9.:2.))); b+=vec3(.30,.17,.04)*steps(g, 4., q)*.42; }  // the torches flicker
    }
    c=mix(c, b, step(.5, a.a));
    if(air>0. && scene==1 && i==2){ vec2 m=floor(q); float g=ns(vec2(m.x*.028+t*.12, m.y*.09))*smoothstep(44., 68., m.y); c=mix(c, vec3(.62,.82,.68), steps(g, 5., m)*.42); }  // mist down the valley
    if(air>0. && scene==4 && i==2){ vec2 m=floor(q); float g=ns(vec2(m.x*.025+t*.1, m.y*.08))*smoothstep(52., 80., m.y); c=mix(c, vec3(.78,.88,.95), steps(g, 5., m)*.45); }
    if(air>0. && scene==1 && i==4){ vec2 m=floor(seen(p, .35)); float u=m.x+m.y*.62, g=ns(vec2(u*.055, t*.13))*ns(vec2(u*.16+9., t*.09)); g=smoothstep(.2, .62, g)*smoothstep(112., 20., m.y); c+=vec3(.36,.34,.15)*steps(g, 4., m)*.55; }  // shafts of light
  }
  if(air>0.){
    vec3 tint=vec3(1.,.96,.78); vec2 v=vec2(3.2,-.6);                    // pollen, spray, dust
    if(scene==1){ tint=vec3(.93,1.,.6); v=vec2(.8,-.7); }                // fireflies
    if(scene==2){ tint=vec3(1.,.55,.2); v=vec2(2.,-9.); }                // embers
    if(scene==5||scene==8){ tint=vec3(1.,.86,.62); v=vec2(-2.4,-.5); }
    if(scene==7) v=vec2(.5,.7);
    float e=specks(seen(p, .6), 25., v, .42), g=specks(seen(p, 1.2), 42., v*1.7, .5);
    c=mix(c, tint, max(e, g)*(scene==1||scene==2 ? 1. : .8));
  }
  o=vec4(c, 1.);
}`;

const load = src =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
function painter(cv, S, img) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) throw new Error('no WebGL 2');
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VS],
    [gl.FRAGMENT_SHADER, FS],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('scene shader: ' + gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
  for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
  const u = n => gl.getUniformLocation(prog, n);
  gl.uniform2f(u('size'), S.w, S.h);
  gl.uniform1f(u('hor'), S.hor);
  gl.uniform1f(u('top'), S.top);
  gl.uniform1i(u('n'), S.layers.length);
  gl.uniform1i(u('scene'), S.air);
  gl.uniform3fv(
    u('lay'),
    S.layers.flatMap(([kind, f = 0, drift = 0]) => [f, kind, drift]),
  );
  const at = Object.fromEntries(['res', 'cam', 'k', 't', 'air'].map(n => [n, u(n)]));
  return {
    draw(cam, k, t, air) {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(at.res, cv.width, cv.height);
      gl.uniform3f(at.cam, cam.x, cam.y, cam.z);
      gl.uniform1f(at.k, k);
      gl.uniform1f(at.t, t % 3600);
      gl.uniform1f(at.air, air ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    lost: () => gl.isContextLost(),
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

const PAD = 0.085, // drawn a little closer than the flat picture, so the edges have room to slide
  SLOW = 1 / 22; // seconds a frame; slower than this and it draws less, then stops
let live = null; // the scene on the screen: {box, close, kick}

// Draws `name` in depth inside the scene box `box`; the fighters (.ftr) keep their feet on the ground as it moves.
export async function mountDepth(box, name) {
  live?.close();
  const S = SCENES[name];
  if (!depthOn() || !box || !S) return;
  const cv = document.createElement('canvas'),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    asked = performance.now(),
    look = { x: 0, y: 0 },
    kick = { x: 0, z: 0, shake: 0 },
    cam = { x: 0, y: 0, z: PAD };
  let paint = null,
    raf = 0,
    room = null,
    gone = false,
    drag = null,
    meter = null,
    pace = 0, // 0 everything, 1 fewer pixels, 2 no moving air either
    k = 1, // screen pixels to one art pixel
    dpr = 1,
    foot = 125, // the art row the fighters stand on
    intro = 1,
    clock = 0,
    kx = 0,
    kz = 0;
  cv.className = 'bdepth';
  cv.setAttribute('aria-hidden', 'true');
  const fighters = () => box.querySelectorAll('.ftr');
  const me = {
    box,
    kick(dir) {
      kick.x = dir * 9;
      kick.z = 0.1;
      kick.shake = 1;
    },
    close() {
      if (gone) return;
      gone = true;
      if (live === me) live = null;
      cancelAnimationFrame(raf);
      room?.disconnect();
      paint?.close();
      cv.remove();
      meter?.remove();
      box.classList.remove('deep');
      for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) box.removeEventListener(ev, point);
      for (const el of fighters()) el.style.translate = el.style.scale = '';
    },
  };
  live = me;

  // a drag that starts on the picture looks around; buttons and monsters to pick keep their taps
  const point = e => {
    if (e.type === 'pointerdown') {
      if (!e.target.closest('button, a, input, select')) drag = { x: e.clientX, y: e.clientY, lx: look.x, ly: look.y };
    } else if (e.type !== 'pointermove') drag = null;
    else if (drag) {
      if (!drag.far && Math.abs(e.clientX - drag.x) > 6) {
        drag.far = true;
        box.setPointerCapture(e.pointerId);
      }
      if (!drag.far) return;
      look.x = Math.max(-8, Math.min(8, drag.lx - (e.clientX - drag.x) / 12));
      if (e.pointerType === 'mouse') look.y = Math.max(-3, Math.min(0, drag.ly - (e.clientY - drag.y) / 40));
    }
  };
  const fit = () => {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w || !h) return;
    dpr = pace ? 1 : Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    // like background-size: cover, held to the bottom middle
    k = Math.max(cv.width / S.w, cv.height / S.h);
    const hero = box.querySelector('.ftr.hero');
    if (hero) foot = Math.min(S.h - 4, S.h - ((h - hero.offsetTop - hero.offsetHeight + 4) * dpr) / k);
    step(0);
  };
  function step(dt) {
    const still = calm.matches;
    if (!still) clock += dt;
    intro = still ? 1 : Math.min(1, intro + dt / 1.8);
    if (!drag) for (const a of ['x', 'y']) look[a] *= Math.exp(-dt * 1.6);
    const near = 1 - Math.exp(-dt * 14),
      fade = Math.exp(-dt * 4);
    kx += (kick.x - kx) * near;
    kz += (kick.z - kz) * near;
    kick.x *= fade;
    kick.z *= fade;
    kick.shake = Math.max(0, kick.shake - dt * 3.2);
    const open = (1 - intro) ** 3, // the pan as the fight opens
      shake = still ? 0 : kick.shake ** 2 * Math.sin(clock * 70) * 1.6;
    cam.x = look.x + (still ? 0 : kx + Math.sin(clock * 0.42) * 3.5) - open * 20 + shake;
    const lift = look.y + shake * 0.4 - (still ? 0 : 0.4 + 0.4 * Math.sin(clock * 0.31));
    cam.z = PAD + (still ? 0 : kz) + open * 0.07;
    // the zoom is held at the fighters' feet, so nobody slides off the bottom
    const f = groundAt(S, foot),
      grow = 1 + cam.z * f;
    cam.y = lift + ((foot - S.hor) * (1 - 1 / grow)) / f;
    paint.draw(cam, k, clock, !still && pace < 2);
    const css = k / dpr,
      size = grow / (1 + PAD * f);
    for (const el of fighters()) {
      const mid = el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
      el.style.translate = `${(mid * (size - 1) - cam.x * f * grow * css).toFixed(2)}px ${(-lift * f * grow * css).toFixed(2)}px`;
      el.style.scale = size.toFixed(4);
    }
  }

  try {
    const img = await load(`art/battle/depth/${name}.png`);
    if (gone || !box.isConnected) return me.close();
    paint = painter(cv, S, img);
    box.prepend(cv);
    box.classList.add('deep');
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) box.addEventListener(ev, point);
    if (performance.now() - asked < 400) intro = 0; // later than that the fight has been on screen: no jump
    fit();
    room = new ResizeObserver(fit);
    room.observe(box);
  } catch (e) {
    console.warn('Scene drawn flat', e);
    return me.close();
  }
  let last = 0,
    sum = 0,
    count = 0,
    warm = 30;
  const loop = now => {
    if (!box.isConnected || paint.lost()) return me.close();
    raf = requestAnimationFrame(loop);
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    step(Math.min(dt, 0.05));
    if (dt > 0.4 || warm-- > 0) return; // the tab was away, or the page is still settling
    sum += dt;
    if (++count < 60) return;
    if (meterOn()) {
      if (!meter) {
        meter = document.createElement('span');
        meter.className = 'pill num bfps';
        box.append(meter);
      }
      meter.textContent = `${Math.round(count / sum)} fps`;
    }
    if (sum / count > SLOW) {
      if (++pace > 2) return me.close();
      fit();
    }
    sum = count = 0;
  };
  raf = requestAnimationFrame(loop);
}
// a hit landed: who took it, 'hero' or a monster
export const kickDepth = who => live?.kick(who === 'hero' ? -1 : 1);

// the frame count is a choice of this device; storage can be blocked
const KEY = 'hq-depthfps';
function meterOn(set) {
  try {
    if (set !== undefined) localStorage.setItem(KEY, set ? 'on' : 'off');
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}
export function init() {
  feature(
    'scenedepth',
    'Fight scenes with depth: the backdrop moves in layers, leans in on hits, and can be dragged (plan 72)',
  );
  labCard(
    'Fight scenes with depth',
    `<p class="sub">Turn the switch on under Features, then start a fight. The count shows in the corner of the scene, on this device only.</p><div class="row"><button class="ghost" data-labact="sd-fps">Show or hide frames a second</button></div>`,
  );
  labAct('sd-fps', () => {
    if (!meterOn(!meterOn())) document.querySelector('.bfps')?.remove();
  });
}
