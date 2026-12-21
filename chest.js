// Home Quests: the 3D reward chest (docs/plans/65-chest-3d.md). Behind flag('chest3d').
// A chest is {gold, head, loot: [{ic, n, t}], bg}: gold is the gilded one, ic a picture in art/icons, bg a fight
// backdrop in art/battle. Its loot is in the save before it is shown: a chest only shows what was won, so closing
// the page early loses nothing. With the switch off, or on a browser with no WebGL, screens work as before.
import { createChest } from './chest3d.js';
import { $, esc } from './util.js';
import { feature, flag, labAct, labCard, state } from './core.js';
import { ico } from './town.js';

export const chestOn = () => flag('chest3d');
const pic = src =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
// the fight backdrop of the region the hero is in
const bgHere = () => PLACE[state.map?.at]?.r || 'vale';
const countOf = l => (l.n ? `<b>${(+l.n).toLocaleString()}</b>` : '');
export const lootChips = loot => loot.map(l => `<span>${ico(l.ic, 28)}${countOf(l)}${esc(l.t)}</span>`).join('');

// The closed chest on a result screen: "Tap to open". The big one opens over it (combat.js), and the list under it
// stays for afterwards.
export const chestBox = c =>
  `<div class="twchest2${c.gold ? ' guard' : ''}"><button type="button" class="twchestbtn" data-twchest aria-expanded="false">${ico(c.gold ? 'tower_chest_guard' : 'tower_chest', 72)}<b>Tap to open</b></button>
 <div class="twloot" hidden><p class="clsup"><b>${esc(c.head)}</b></p><div class="twlootrow">${lootChips(c.loot)}</div>${c.lost ? `<p class="sub">Left behind, your pack is full: ${esc(c.lost)}.</p>` : ''}<p class="sub">It is all in your pack already. <a href="#character" data-twpack>See it in your pack</a></p></div></div>`;

const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // ordered dither, 4 x 4
let stop = null; // closes the chest on the screen
// Opens the chest full screen. True when it is on its way up.
export function showChest(c) {
  if (!chestOn() || stop || !c?.loot?.length) return false;
  const el = document.createElement('div'),
    back = document.activeElement;
  el.id = 'chest3d';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', c.head);
  el.innerHTML = `<div class="c3stage"><canvas class="c3bg"></canvas><i></i><canvas class="c3gl"></canvas></div>
 <div class="c3panel"><div class="c3say" aria-live="polite"><h2>${esc(c.head)}</h2><div class="twlootrow">${lootChips(c.loot)}</div>${c.lost ? `<p class="sub">Left behind, your pack is full: ${esc(c.lost)}.</p>` : ''}</div><button type="button" class="go">Open</button></div>`;
  document.body.append(el);
  const stage = el.querySelector('.c3stage'),
    bg = el.querySelector('.c3bg'),
    cv = el.querySelector('.c3gl'),
    btn = el.querySelector('button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let chest = null,
    raf = 0,
    room = null,
    drag = null,
    shown = false,
    gone = false;

  const close = () => {
    if (gone) return;
    gone = true;
    stop = null;
    cancelAnimationFrame(raf);
    room?.disconnect();
    chest?.close();
    el.remove();
    if (back?.isConnected) back.focus({ preventScroll: true });
  };
  stop = close;

  const layout = img => {
    const r = stage.getBoundingClientRect(),
      dpr = devicePixelRatio || 1;
    if (!r.width || !r.height) return;
    // one picture pixel is a whole number of screen pixels, so nothing blurs or shimmers
    const px = Math.max(1, Math.floor(Math.min(r.width / 128, r.height / 164) * dpr)) / dpr;
    const W = Math.ceil(r.width / px),
      H = Math.ceil(r.height / px),
      foot = Math.round(H - Math.max(26, Math.min(44, (H - 150) * 0.4 + 20)));
    for (const k of [bg, cv]) {
      k.style.width = W * px + 'px';
      k.style.height = H * px + 'px';
    }
    bg.width = W;
    bg.height = H;
    const g = bg.getContext('2d'),
      w = img.naturalWidth,
      h = img.naturalHeight;
    // the fight's backdrop; the ground carries on toward us and to the sides by mirroring it
    const x0 = Math.floor((W - w) / 2),
      y0 = foot - (h - 18);
    for (let i = Math.floor(-x0 / w); x0 + i * w < W; i++)
      for (let j = 0; y0 + j * h < H; j++) {
        const fx = i & 1,
          fy = j & 1;
        g.setTransform(fx ? -1 : 1, 0, 0, fy ? -1 : 1, x0 + (i + fx) * w, y0 + (j + fy) * h);
        g.drawImage(img, 0, 0);
      }
    g.resetTransform();
    // above it the top row's colour, darker, fades in dot by dot
    if (y0 > 0) {
      const top = g.getImageData(0, y0, W, 1).data,
        sum = [0, 0, 0];
      for (let i = 0; i < W * 4; i++) if (i % 4 < 3) sum[i % 4] += top[i];
      g.fillStyle = `rgb(${sum.map(v => Math.round((v / W) * 0.62))})`;
      g.fillRect(0, 0, W, y0);
      const fade = 28;
      for (let y = 0; y < fade; y++)
        for (let x = 0; x < W; x++)
          if ((DOTS[(y & 3) * 4 + (x & 3)] + 0.5) / 16 > y / fade) g.fillRect(x, y0 + y, 1, 1);
    }
    chest.resize(W, H, Math.floor(W / 2), foot);
    chest.draw();
  };
  const words = () => {
    shown = true;
    el.classList.add('open');
    btn.textContent = 'Nice!';
  };
  // a tap opens it; once everything has landed, a tap anywhere closes it
  const go = fromBtn => {
    if (!chest) return;
    if (!chest.isOpen()) chest.open();
    else if (fromBtn || chest.done()) close();
  };
  btn.onclick = () => go(true);
  stage.onpointerdown = e => {
    if (!chest) return;
    drag = { x: e.clientX, turn: chest.state.turn, far: 0 };
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = e => {
    if (!drag) return;
    const d = e.clientX - drag.x;
    drag.far = Math.max(drag.far, Math.abs(d));
    if (drag.far > 8) chest.state.turn = drag.turn + d / 110;
  };
  stage.onpointerup = () => {
    if (drag && drag.far <= 8) go(false);
    drag = null;
  };
  stage.onpointercancel = () => (drag = null);
  el.onkeydown = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') e.preventDefault(); // one button: focus stays on it
    e.stopPropagation();
  };
  btn.focus({ preventScroll: true });

  (async () => {
    const ics = [...new Set(c.loot.slice(0, 5).map(l => l.ic))];
    const [img, made] = await Promise.all([
      pic(`art/battle/${c.bg || bgHere()}.png`),
      createChest(cv, Object.fromEntries(ics.map(k => [k, `art/icons/${k}.png`]))),
    ]);
    if (gone) return made.close();
    chest = made;
    chest.state.calm = calm;
    chest.setChest(
      c.gold ? 'guard' : 'plain',
      c.loot.map(l => l.ic),
    );
    layout(img);
    room = new ResizeObserver(() => layout(img));
    room.observe(stage);
    let last = 0,
      wait = 0.45; // she tapped it already: it sits for a moment, then starts to rattle
    const loop = now => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (wait > 0 && (wait -= dt) <= 0) chest.open();
      const s = chest.state;
      if (!drag && s.turn) s.turn = Math.abs(s.turn) < 0.002 ? 0 : s.turn * Math.exp(-dt * 2.2);
      chest.step(dt);
      chest.draw();
      if (!shown && chest.isOpen()) words();
    };
    raf = requestAnimationFrame(loop);
  })().catch(close); // no WebGL, or a picture that would not load: the screen under it has the list
  return true;
}

export function init() {
  feature(
    'chest3d',
    'Reward chests open in 3D: tower chests, rare drops from fights and the Good Week chest (plan 65)',
  );
  labCard(
    '3D chest',
    `<p class="sub">Shows a chest with sample loot. Nothing is paid.</p><div class="row"><button class="ghost" data-labact="chestPlain">Wooden chest</button><button class="ghost" data-labact="chestGold">Gilded chest</button></div>`,
  );
  labAct('chestPlain', () => showChest({ head: 'The chest opens!', loot: LAB.slice(0, 2) }));
  labAct('chestGold', () => showChest({ gold: true, head: 'The gilded chest opens!', loot: LAB }));
}
const LAB = [
  { ic: 'coin', n: 46, t: 'gold' },
  { ic: 'crystal', n: 2, t: 'Crystal' },
  { ic: 'trophy', n: 1, t: 'Guardian trophy' },
  { ic: 'scroll', t: 'Crafting recipe' },
];
