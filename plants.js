// Home Quests: the plant shelf (docs/plans/39-plant-nursery.md, phases N1 and N2). A shelf for the home that holds
// three pots; seeds grow a day for each day they are watered, through four sizes. A plant nobody waters droops,
// then is sick, then shrinks back a size; it never dies. Days on which nobody in the family played don't count as
// dry. N2: plant food and tonic made from herbs at the Herbalist, seeds found while gathering, the uncommon and
// rare kinds, and picking from a plant at its best.
// Behind flag('nursery'), which needs the home. Rules and data in plants-rules.js; the save is state.home.pl.
// No Stars or XP come from plants. The one exception is a grown-up's choice: a hero ticked "Waters real plants
// too" in Admin gets a real-life daily, which pays like any other and waters the shelf when it is done.
import { r1 } from './rules.js';
import { doc, setDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  addView,
  adminCard,
  chars,
  feature,
  flag,
  fs,
  gameDay,
  isKid,
  isOwner,
  labAct,
  labCard,
  loaded,
  on,
  onLeave,
  onRender,
  render,
  save,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
  withUndo,
  because,
} from './core.js';
import { apf } from './travel.js';
import { coin, shopExtra, shopReady } from './town.js';
import { spotAt } from './gather-rules.js';
import { packRoom } from './gather.js';
import { benches, villagesOn } from './villages.js';
import { matUses } from './matuse.js';
import { dailySource } from './board.js';
import { homeHook, homePick, homeSpot } from './home.js';
import { PIECES, ROOMS, addPiece, buyStep, fits, homeOf, ownCount, place, placedCount, spotsOf } from './home-rules.js';
import {
  MAKES,
  PLANTS,
  PLANT_DEFAULTS,
  POTS,
  POT_MAX,
  RARITY,
  SEED_MAX,
  SHELF,
  STARTERS,
  anyToWater,
  bookOf,
  canPick,
  catchUp,
  clearSlot,
  cure,
  daysToNext,
  daysToPick,
  doCatchUp,
  dryDay,
  feed,
  feedWhy,
  gift,
  health,
  introDue,
  make,
  makeWhy,
  marketSeeds,
  needsWater,
  pick,
  pickEvery,
  plOf,
  plant,
  playedDays,
  potCount,
  priceOf,
  seedFrom,
  seedRoll,
  seedShop,
  settle,
  shelfOf,
  slotsOf,
  stageName,
  stageOf,
  SILL,
  SILL_LIGHT,
  SILL_SOIL,
  sillPlaces,
  skyAt,
  stageStart,
  startWith,
  tidyPlants,
  waterAll,
} from './plants-rules.js';

const on_ = () => flag('nursery') && flag('home');
const H = () => homeOf(state);
const PL = () => plOf(H());
// for the menu's row (menu.js): plants to water or pick
export function plantNews() {
  if (!on_() || !H().t) return 0;
  const today = gameDay();
  return Object.values(PL().at).filter(p => needsWater(p, today) || canPick(p)).length;
}
const cfg = () => Object.fromEntries(Object.keys(PLANT_DEFAULTS).map(k => [k, settings[k]]));
const price = g => priceOf(g, settings.plantPricePct ?? 100);
const inHearth = () => state.map?.at === 'hearth' && !state.map?.to;
const real = () => !!chars[active]?.plantsReal; // a grown-up's tick: her watering daily is a real-life quest
const DAILY_ID = 'd-plants',
  REAL_ID = 'd-plants-real';
const low = s => String(s).toLowerCase();

// ---------- pictures ----------
// A pot, and the plant over it (art/plants/, docs/ART-REQUESTS-NURSERY.md). A thirsty or sick plant is drawn with
// its drooped copy (art/plants/dry/, made by art-src/plants/droop.py) and a bubble; a sick one has fallen leaves
// round its pot.
const fileOf = p => (stageOf(p) === 1 ? 'sprout' : `${p.k}_${stageOf(p)}`);
function plantPic(p, cls = '') {
  const hp = health(p),
    f = fileOf(p),
    src = hp === 'ok' ? `art/plants/${f}.png` : `art/plants/dry/${f}_${hp === 'sick' ? 's' : 't'}.png`;
  return `<span class="plpic ${hp} ${cls}"><img class="pix plpot" src="art/plants/pot_${p.p}.png" alt="">${
    hp === 'sick' ? `<img class="pix plleaf" src="art/plants/dry/${p.k}_leaves.png" alt="">` : ''
  }<img class="pix plpl" src="${src}" alt="">${hp === 'ok' ? '' : `<img class="pix plbub" src="art/plants/${hp}.png" alt="">`}</span>`;
}
const seedPic = (k, sz = 40) =>
  `<img class="pix plseed" src="art/plants/${k}_4.png" alt="" width="${sz}" height="${sz}">`;
const potPic = (k, sz = 44) =>
  `<img class="pix plseed" src="art/plants/pot_${k}.png" alt="" width="${sz}" height="${sz}">`;
const ico = (n, sz = 44) => `<img class="pix" src="art/icons/${n}.png" alt="" width="${sz}" height="${sz}">`;

// ---------- the windowsill (My plants) ----------
// Each shelf is a window with its pots on the sill, in the cozy lo-fi set (art/lofi/, docs/ART-REQUESTS-LOFI-SILL.md):
// the sky by the device clock under a room picture whose glass is clear, the pots and plants on the sill, and the
// time of day laid over the room and plants (not the sky). Drawn on a canvas at 320x180 and scaled up whole.
const LOFI = 'art/lofi/';
const lofiFile = p => {
  const hp = health(p),
    f = fileOf(p);
  return hp === 'ok' ? `${LOFI}${f}.png` : `${LOFI}dry/${f}_${hp === 'sick' ? 's' : 't'}.png`;
};
const soilOf = pot => SILL_SOIL[pot] || SILL_SOIL.clay;
// a pot and its plant as plain pictures, 48 wide and 80 tall in art pixels: for the detail and anywhere outside the scene
function lofiPic(p) {
  const [, sy] = soilOf(p.p);
  return `<span class="pllo ${health(p)}"><img class="pix" src="${lofiFile(p)}" alt="" style="bottom:${((28 - sy) / 80) * 100}%">${
    health(p) === 'sick' ? `<img class="pix pllf" src="${LOFI}dry/${p.k}_leaves.png" alt="">` : ''
  }<img class="pix plpo" src="${LOFI}pot_${p.p}.png" alt=""></span>`;
}
const pct = (a, b) => `${((a / b) * 100).toFixed(3)}%`;
// the hour can be set for a look: ?sky=night
const skyNow = () => {
  const q = new URLSearchParams(location.search).get('sky');
  return SILL_LIGHT[q] ? q : skyAt(new Date().getHours());
};
function sillHtml(spot, mine, pl, today, sky) {
  const xs = sillPlaces(mine.length),
    draw = [];
  const spots = mine
    .map((s, i) => {
      const p = pl.at[s],
        x = xs[i],
        box = `left:${pct(x - 24, SILL.w)};width:${pct(48, SILL.w)};top:${pct(SILL.floor - 80, SILL.h)};height:${pct(80, SILL.h)}`;
      if (!p)
        return `<button type="button" class="plsp empty${s === planting ? ' on' : ''}" style="${box}" data-plslot="${s}" aria-label="Place ${i + 1}: empty. Plant a seed"><span class="plplus" aria-hidden="true">+</span><span class="plname">Plant a seed</span></button>`;
      draw.push({
        pl: lofiFile(p),
        pot: `${LOFI}pot_${p.p}.png`,
        x,
        soil: soilOf(p.p),
        lf: health(p) === 'sick' ? `${LOFI}dry/${p.k}_leaves.png` : '',
      });
      const hp = health(p);
      return `<button type="button" class="plsp${s === sel ? ' on' : ''}" style="${box}" data-plsel="${s}" aria-pressed="${s === sel}" aria-label="${esc(PLANTS[p.k].n)}: ${esc(statusLine(p, today))}">${
        hp === 'ok' ? '' : `<img class="pix plbub" src="art/plants/${hp}.png" alt="">`
      }${canPick(p) ? '<em>Pick!</em>' : ''}<span class="plname">${esc(PLANTS[p.k].n)}</span></button>`;
    })
    .join('');
  const motes = SILL_LIGHT[sky].shaft ? `<span class="plmotes" aria-hidden="true">${'<i></i>'.repeat(6)}</span>` : '';
  return `<div class="plsill ${sky}" data-plsill="${esc(JSON.stringify({ sky, draw }))}"><canvas width="${SILL.w}" height="${SILL.h}" aria-hidden="true"></canvas>${motes}<span class="plroom">${esc(roomOf(spot))}</span>${spots}</div>`;
}
const picCache = new Map();
const pic = src => {
  if (!picCache.has(src))
    picCache.set(
      src,
      new Promise(res => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = src;
      }),
    );
  return picCache.get(src);
};
async function paintSill(box) {
  let d;
  try {
    d = JSON.parse(box.dataset.plsill);
  } catch {
    return;
  }
  const cv = box.querySelector('canvas'),
    L = SILL_LIGHT[d.sky] || SILL_LIGHT.day;
  if (!cv) return;
  const [sky, room, ...rest] = await Promise.all([
    pic(`${LOFI}sky_${d.sky}.png`),
    pic(`${LOFI}sill_room.png`),
    ...d.draw.flatMap(o => [pic(o.pl), pic(o.pot), o.lf ? pic(o.lf) : null]),
  ]);
  if (!box.isConnected) return;
  // the room and its plants on a layer of their own, so the time of day tints them and not the sky
  const lay = document.createElement('canvas');
  lay.width = SILL.w;
  lay.height = SILL.h;
  const g = lay.getContext('2d');
  if (room) g.drawImage(room, 0, 0);
  d.draw.forEach((o, i) => {
    const [pl, pot, lf] = rest.slice(i * 3, i * 3 + 3),
      px = o.x - 20,
      py = SILL.floor - 28;
    if (pl) g.drawImage(pl, px + o.soil[0] - 24, py + o.soil[1] - 64);
    if (pot) g.drawImage(pot, px, py);
    if (lf) g.drawImage(lf, px, py + 15);
  });
  if (L.mul) {
    const keep = document.createElement('canvas');
    keep.width = SILL.w;
    keep.height = SILL.h;
    keep.getContext('2d').drawImage(lay, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = L.mul;
    g.fillRect(0, 0, SILL.w, SILL.h);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(keep, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, SILL.w, SILL.h);
  if (sky) c.drawImage(sky, 0, 0);
  c.drawImage(lay, 0, 0);
  if (L.shaft) {
    // the window's light: a soft glow falling from the glass over the sill and toward the room
    c.globalCompositeOperation = 'screen';
    const gr = c.createLinearGradient(0, 12, 0, SILL.h);
    gr.addColorStop(0, `rgba(255,244,214,0)`);
    gr.addColorStop(0.55, `rgba(255,244,214,${L.shaft})`);
    gr.addColorStop(1, 'rgba(255,244,214,0)');
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(73, 12);
    c.lineTo(246, 12);
    c.lineTo(290, SILL.h);
    c.lineTo(30, SILL.h);
    c.closePath();
    c.fill();
    c.globalCompositeOperation = 'source-over';
  }
}
const paintSills = () => document.querySelectorAll('#v-plants .plsill').forEach(paintSill);

// ---------- the days ----------
// everybody's played days: mine, and the other heroes' as the family list already has them
const played = () =>
  playedDays([
    state,
    ...Object.entries(chars)
      .filter(([id]) => id !== active)
      .map(([, c]) => c?.state),
  ]);
const names = (pl, slots) => [...new Set(slots.map(s => low(PLANTS[pl.at[s]?.k]?.n || 'plant')))].join(', ');
// Before each draw: count the dry days since she last looked. (Her first pot and seed come from the intro on
// My plants, whether she bought a shelf first or not.)
function look() {
  if (!loaded || !on_()) return;
  const h = H();
  if (!h.t) return;
  const pl = PL();
  let dirty = tidyPlants(pl, h.put) > 0;
  const was = pl.day,
    r = settle(pl, gameDay(), played(), cfg());
  if (pl.day !== was) dirty = true;
  if (r.shrunk.length)
    setTimeout(() => toast(`Your ${names(pl, r.shrunk)} went too long without water and shrank a size.`), 1200);
  else if (r.sick.length)
    setTimeout(() => toast(`Your ${names(pl, r.sick)} is sick. Water it ${num('plantMendDays')} days in a row.`), 1200);
  if (dirty) save();
}
const num = k => {
  const v = +settings[k];
  return Number.isFinite(v) ? v : PLANT_DEFAULTS[k];
};

// ---------- watering ----------
function waterNow() {
  if (!on_()) return;
  const pl = PL(),
    today = gameDay();
  const r = waterAll(pl, today, cfg());
  if (state.daily?.day === today) {
    for (const id of [DAILY_ID]) if (!state.daily.done.includes(id)) state.daily.done.push(id);
  }
  if (!r.n) return toast('Your plants are already watered today');
  const bits = [`Watered ${r.n} plant${r.n > 1 ? 's' : ''}`];
  if (r.best.length) bits.push(`your ${names(pl, r.best)} is at its best! It is in your plant book`);
  else if (r.grew.length) bits.push(`your ${names(pl, r.grew)} grew a size`);
  if (r.mended.length) bits.push(`your ${names(pl, r.mended)} is well again`);
  const ripe = Object.keys(pl.at).filter(s => canPick(pl.at[s]) && +pl.at[s].h === pickEvery(pl.at[s].k));
  if (ripe.length) bits.push(`your ${names(pl, ripe)} has something to pick`);
  save();
  render();
  toast(bits.join(' · '));
}
function payCatchUp(how) {
  const pl = PL(),
    c = catchUp(pl, cfg());
  if (!on_() || !c.days) return;
  if (how === 'ap' ? !(+state.map?.ap >= c.ap) : !(+state.gold >= c.gold))
    return toast(how === 'ap' ? 'Not enough AP' : 'Not enough gold');
  withUndo(() => {
    const p2 = PL();
    if (how === 'ap') state.map.ap = r1(Math.max(0, state.map.ap - c.ap));
    else state.gold -= c.gold;
    const r = doCatchUp(p2, gameDay(), cfg());
    state.log.unshift({
      t: `Watered ${r.n} plant${r.n > 1 ? 's' : ''} for the days missed`,
      xp: 0,
      prof: null,
      ts: Date.now(),
      ...(how === 'gold' ? { gold: -c.gold } : {}),
    });
    toast(
      `Made up the missed days${r.best.length ? ` · your ${r.best.map(k => low(PLANTS[k].n)).join(', ')} is at its best!` : ''}`,
    );
    save();
    render();
  });
}
const waterBtn = pl =>
  !Object.keys(pl.at).length
    ? ''
    : real()
      ? state.daily?.done?.includes(REAL_ID) && !anyToWater(pl, gameDay())
        ? '<span class="plok">✓ Watered today</span>'
        : state.daily?.done?.includes(REAL_ID)
          ? '<button class="go" data-plwater>💧 Water the new one</button>'
          : '<a class="ghost plgo" href="#board">Do “Water the real plants” on your quest board</a>'
      : anyToWater(pl, gameDay())
        ? '<button class="go" data-plwater>💧 Water your plants</button>'
        : '<span class="plok">✓ Watered today</span>';
function catchHtml(pl) {
  const c = catchUp(pl, cfg());
  if (!c.days) return '';
  const ap = +state.map?.ap || 0;
  return `<div class="plcatch"><span>${c.n} plant${c.n > 1 ? 's' : ''} missed ${c.days > c.n ? 'some days' : 'a day'}. Water for the days you missed:</span>
    <button class="ghost" data-plcatch="ap" ${ap >= c.ap ? '' : 'disabled'}>${apf(c.ap)} AP</button>
    <button class="ghost" data-plcatch="gold" ${state.gold >= c.gold ? '' : 'disabled'}>${coin(c.gold)}</button></div>`;
}

// ---------- on the home ----------
// the pots and plants drawn on a placed shelf in the room picture
function overlay(h, d, box) {
  if (!on_() || d.id !== SHELF) return '';
  const pl = plOf(h), // h may be another hero's home (a visit)
    ps = PIECES[SHELF].ps;
  return ps
    .map(([dx, dy], i) => {
      const p = pl.at[`${d.spot}.p${i + 1}`];
      if (!p) return '';
      const cx = d.x + d.w / 2 + (d.m ? -dx : dx);
      return `<div class="plin" style="${box(cx - 10, d.y + dy - 36.25, 20, 36.25)}">${plantPic(p)}</div>`;
    })
    .join('');
}
const statusLine = (p, today) => {
  const hp = health(p);
  if (hp === 'sick') {
    const left = Math.max(1, num('plantMendDays') - (+p.m || 0));
    return `Sick. Water it ${left} more day${left > 1 ? 's' : ''} in a row`;
  }
  if (hp === 'thirsty') return 'Thirsty! It needs water';
  const n = daysToNext(p);
  const dp = daysToPick(p);
  const next = n
    ? `Bigger in ${n} watered day${n > 1 ? 's' : ''}`
    : canPick(p)
      ? 'Something to pick!'
      : `Something to pick in ${dp} watered day${dp > 1 ? 's' : ''}`;
  return needsWater(p, today) ? next : `Watered today · ${low(next)}`;
};
let planting = ''; // the slot whose seed list is open
// the sheet on a shelf's spot: its three pots
function sheet(h, spotId, pieceId) {
  if (!on_() || pieceId !== SHELF) return '';
  const pl = PL(),
    today = gameDay(),
    slots = slotsOf(h.put).filter(s => shelfOf(s) === spotId);
  if (planting && shelfOf(planting) !== spotId) planting = '';
  const cards = slots
    .map((s, i) => {
      const p = pl.at[s];
      return p
        ? `<div class="plcard">${plantPic(p, 'big')}<b>${esc(PLANTS[p.k].n)}</b><span class="sub">${esc(stageName(p))} · ${esc(statusLine(p, today))}</span>${tend(pl, s, p, today)}<button type="button" class="ghost mini" data-plclear="${s}">Clear the pot</button></div>`
        : `<div class="plcard empty"><span class="plhole" aria-hidden="true"></span><b>Place ${i + 1}</b><span class="sub">Empty</span><button type="button" class="${planting === s ? 'ghost' : 'go'} mini" data-plslot="${s}">${planting === s ? 'Not now' : 'Plant a seed'}</button></div>`;
    })
    .join('');
  return `<div class="sect">Your plants</div><div class="plrow">${cards}</div>
    ${planting ? seedList(pl) : ''}
    <div class="plact">${waterBtn(pl)}</div>${catchHtml(pl)}${supLine(pl)}
    <p class="sub">Water them every day and they grow. Seeds and pots are sold at the Land office in Hearthstead.</p>`;
}
// what she can do for one plant right now: pick, feed, give tonic
function tend(pl, slot, p, today) {
  if (canPick(p)) return `<button type="button" class="go mini" data-plpick="${slot}">Pick</button>`;
  if (p.s)
    return +pl.sup.tonic > 0
      ? `<button type="button" class="go mini" data-plcure="${slot}">Give tonic</button>`
      : '<span class="sub plhint">Plant tonic from the Herbalist cures it at once</span>';
  const why = feedWhy(pl, slot, today);
  if (!why) return `<button type="button" class="go mini" data-plfeed="${slot}">Feed</button>`;
  if (why === 'dry' && +pl.sup.food > 0) return '<span class="sub plhint">Water it, then you can feed it</span>';
  if (why === 'fed') return '<span class="sub plhint">Fed today: it grew two days</span>';
  return '';
}
const supLine = pl =>
  +pl.sup.food || +pl.sup.tonic
    ? `<p class="plsup">${ico('plant_food', 24)} Plant food: <b>${+pl.sup.food || 0}</b> ${ico('plant_tonic', 24)} Tonic: <b>${+pl.sup.tonic || 0}</b></p>`
    : '<p class="sub plsup">The Herbalist makes plant food (a watered day counts double) and tonic for a sick plant, from herbs.</p>';
let potPick = 'clay',
  bookOpen = false; // the plant book stays open across redraws
function seedList(pl) {
  const seeds = Object.keys(pl.seeds).filter(k => PLANTS[k] && pl.seeds[k] > 0),
    pots = Object.keys(pl.pots).filter(k => POTS[k] && pl.pots[k] > 0);
  if (!pots.length) return '<p class="sub plneed">You need a pot first. The Land office in Hearthstead sells them.</p>';
  if (!seeds.length) return '<p class="sub plneed">You have no seeds. The Land office in Hearthstead sells them.</p>';
  if (!pots.includes(potPick)) potPick = pots[0];
  const potRow =
    pots.length > 1
      ? `<div class="segtabs plpots" role="tablist" aria-label="Which pot">${pots.map(k => `<button type="button" role="tab" class="${k === potPick ? 'on' : ''}" aria-selected="${k === potPick}" data-plpot="${k}">${esc(POTS[k].n)} (${pl.pots[k]})</button>`).join('')}</div>`
      : `<p class="sub">It goes in your ${esc(low(POTS[potPick].n))}.</p>`;
  return `<div class="sect">Which seed?</div>${potRow}<div class="hpick">${seeds.map(k => `<button type="button" data-plseed="${k}">${seedPic(k, 48)}<b>${esc(PLANTS[k].n)}</b><span class="sub">${pl.seeds[k]} seed${pl.seeds[k] > 1 ? 's' : ''} · ${PLANTS[k].days} days</span></button>`).join('')}</div>`;
}
// on the My home card: every plant at a glance and the way to the plants screen
function body(h) {
  if (!on_() || !placedCount(h, SHELF)) return '';
  const pl = PL(),
    today = gameDay(),
    list = Object.entries(pl.at);
  const row = list.length
    ? `<div class="plstrip">${list.map(([s, p]) => `<a class="plchip" href="#plants" title="${esc(PLANTS[p.k].n)}: ${esc(statusLine(p, today))}">${plantPic(p)}<span>${esc(PLANTS[p.k].n)}</span></a>`).join('')}</div>`
    : '<p class="sub">Your shelf is empty.</p>';
  return `<div class="plhome"><div class="sect">My plants</div>${row}
    <div class="plact">${waterBtn(pl)}<a class="ghost plgo" href="#plants">Open My plants ›</a></div></div>`;
}
const bookHtml = pl => {
  const book = bookOf(pl),
    got = book.filter(b => b.got).length;
  return `<details class="plbook"${bookOpen ? ' open' : ''}><summary>${ico('plant_book', 28)} Plant book: ${got} of ${book.length}</summary><div class="plbk">${book
    .map(
      b =>
        `<span class="${b.got ? 'got' : ''}">${seedPic(b.k, 40)}<b>${esc(b.n)}</b><small>${RARITY[PLANTS[b.k].r]}${b.times > 1 ? ` · ${b.times} grown` : ''}</small><small>${esc(b.got ? `First grown ${b.d}` : seedFrom(b.k, spotNames()))}</small></span>`,
    )
    .join('')}</div><p class="sub">A plant is written in when it first reaches its best size.</p></details>`;
};

// ---------- My plants: the screen of its own ----------
// Every shelf straight on, nothing but the plants. Tap one to look after it; tap an empty place to plant.
let sel = ''; // the slot she is looking at
const roomOf = spot => ROOMS[String(spot).split('.')[0]]?.n || 'Home';
// how far along this plant is to its best size, 0 to 100
const pctOf = p => Math.round((Math.min(+p.g || 0, PLANTS[p.k].days) / PLANTS[p.k].days) * 100);
function detail(pl, slot, today) {
  const p = pl.at[slot];
  if (!p) return '';
  const K = PLANTS[p.k],
    st = stageOf(p),
    marks = [2, 3].map(n => `<i style="left:${Math.round((stageStart(p.k, n) / K.days) * 100)}%"></i>`).join('');
  return `<div class="pldet"><div class="pldh">${lofiPic(p)}<div><b>${esc(K.n)}</b><span class="sub">${RARITY[K.r]} · ${esc(stageName(p))}${st < 4 ? ` · day ${+p.g || 0} of ${K.days}` : ''}</span>
      <div class="plbar" role="img" aria-label="${pctOf(p)}% grown"><span style="width:${pctOf(p)}%"></span>${marks}</div>
      <span class="plstat ${health(p)}">${esc(statusLine(p, today))}</span></div></div>
    <div class="plact">${tend(pl, slot, p, today)}<button type="button" class="ghost mini" data-plclear="${slot}">Clear the pot</button></div></div>`;
}
// ---------- the intro: three small cards, the last one her first seed ----------
let introStep = 0;
const INTRO = [
  [
    'Grow your own plants',
    'Every plant starts as a seed in a pot. Each day you water it, it grows a day. A small one is full grown in a week, a big one takes longer.',
    () =>
      `<div class="plgrow">${[0, 3, 5, 7].map(g => lofiPic({ k: 'daisy', p: 'clay', g, d: 0 })).join('<i aria-hidden="true">›</i>')}</div>`,
  ],
  [
    'Water them every day',
    '“Water your plants” is on your quest board each day. If you forget, a plant droops, and after a while it gets sick and shrinks. It never dies: water it and it comes back.',
    () =>
      `<div class="plgrow">${lofiPic({ k: 'daisy', p: 'clay', g: 7, d: 0 })}<i aria-hidden="true">›</i>${lofiPic({ k: 'daisy', p: 'clay', g: 7, d: 2 })}<i aria-hidden="true">›</i>${lofiPic({ k: 'daisy', p: 'clay', g: 7, d: 5, s: 1 })}</div>`,
  ],
  ['Pick your first seed', 'A plant shelf and a pot come with it. Which one will you grow first?', () => ''],
];
function introHtml() {
  introStep = Math.max(0, Math.min(INTRO.length - 1, introStep));
  const [title, text, picf] = INTRO[introStep],
    last = introStep === INTRO.length - 1;
  const picks = last
    ? `<div class="plstart">${STARTERS.map(k => `<button type="button" data-plstart="${k}">${lofiPic({ k, p: 'clay', g: PLANTS[k].days, d: 0 })}<b>${esc(PLANTS[k].n)}</b><span class="sub">Full grown in ${PLANTS[k].days} watered days</span></button>`).join('')}</div>`
    : '';
  return `<div class="plintro"><div class="pldots" aria-hidden="true">${INTRO.map((_, i) => `<i class="${i === introStep ? 'on' : ''}"></i>`).join('')}</div>
    ${picf()}<p><b>${esc(title)}</b></p><p class="sub">${esc(text)}</p>${picks}
    <div class="plact">${introStep ? '<button type="button" class="ghost" data-plintro="-1">Back</button>' : ''}${last ? '' : '<button type="button" class="go" data-plintro="1">Next</button>'}</div></div>`;
}
// her pick: the seed and a pot, and a first shelf put by a wall of her home, the seed planted in it
function startIt(kind) {
  const h = H(),
    pl = PL();
  if (!h.t || !startWith(pl, kind)) return;
  if (!ownCount(h, SHELF)) addPiece(h, SHELF);
  if (!placedCount(h, SHELF)) {
    const spot = spotsOf(h).find(s => !h.put[s.id] && fits(SHELF, s));
    if (spot) place(h, spot.id, SHELF);
  }
  const slot = slotsOf(h.put).find(s => !pl.at[s]);
  const planted = !!slot && plant(pl, h.put, slot, kind, 'clay', gameDay());
  introStep = 0;
  if (planted) sel = slot;
  state.log.unshift({ t: `Started growing plants with a ${low(PLANTS[kind].n)}`, xp: 0, prof: null, ts: Date.now() });
  save();
  render();
  toast(
    planted
      ? `Your ${low(PLANTS[kind].n)} is planted! Water it today to start it growing.`
      : 'The shelf, pot and seed are in your things. Put the shelf by a wall in My home.',
  );
}
function renderPlants() {
  const sec = $('v-plants');
  if (!sec || !loaded) return;
  const card = inner =>
    (sec.innerHTML = `<div class="card plpage"><header><h2>My plants</h2><a class="ghost mini" href="#home">My home</a></header><div class="body">${inner}</div></div>`);
  if (!on_()) return card('<p class="empty">Plants aren’t open yet. A grown-up can switch them on in Admin.</p>');
  const h = H(),
    pl = PL(),
    today = gameDay(),
    slots = slotsOf(h.put);
  if (h.t && introDue(pl)) return card(introHtml());
  if (!slots.length)
    return card(
      `<div class="plnone">${ico('watering_can', 64)}<p><b>Grow something!</b></p><p class="sub">${h.t ? (ownCount(h, SHELF) ? 'Put your plant shelf against a wall in My home, then come back here.' : 'The Land office in Hearthstead sells a plant shelf, pots and seeds.') : 'Plants live on a shelf in your home. First comes the cottage, from the Land office in Hearthstead.'}</p></div>`,
    );
  if (sel && !slots.includes(sel)) sel = '';
  if (planting && !slots.includes(planting)) planting = '';
  const shelves = [...new Set(slots.map(shelfOf))];
  const n = Object.keys(pl.at).length,
    dry = Object.values(pl.at).filter(p => needsWater(p, today)).length;
  const sky = skyNow();
  const rows = shelves
    .map(spot => {
      const mine = slots.filter(s => shelfOf(s) === spot);
      const open = mine.includes(sel) ? sel : mine.includes(planting) ? planting : '';
      return `<div class="plwin">${sillHtml(spot, mine, pl, today, sky)}${open && open === sel ? detail(pl, sel, today) : ''}${open && open === planting ? `<div class="pldet">${seedList(pl)}</div>` : ''}</div>`;
    })
    .join('');
  const seeds = Object.entries(pl.seeds).filter(([k, v]) => PLANTS[k] && v > 0),
    pots = Object.entries(pl.pots).filter(([k, v]) => POTS[k] && v > 0);
  const things =
    seeds.length || pots.length
      ? `<div class="sect">In your things</div><div class="plthings">${seeds.map(([k, v]) => `<span>${seedPic(k, 28)} ${esc(PLANTS[k].n)} seed × ${v}</span>`).join('')}${pots.map(([k, v]) => `<span>${potPic(k, 28)} ${esc(POTS[k].n)} × ${v}</span>`).join('')}</div>`
      : '';
  card(`<p class="sub plsum">${n ? `${n} plant${n > 1 ? 's' : ''} growing${dry ? ` · ${dry} to water today` : ' · all watered today'}` : 'Nothing is growing yet. Tap a place to plant a seed.'}</p>
    <div class="plact">${waterBtn(pl)}</div>${catchHtml(pl)}
    ${rows}
    ${supLine(pl)}${things}
    ${bookHtml(pl)}
    <p class="sub">Water them every day and they grow. Seeds and pots are sold at the Land office in Hearthstead; a new shelf fits in each room of your home.</p>`);
  paintSills();
}
// on the Me tab: the way in
function meCard() {
  const box = $('plantsCard');
  if (!box) return;
  const h = H();
  if (!on_() || !h.t) return void (box.hidden = true);
  const pl = PL(),
    today = gameDay(),
    list = Object.values(pl.at),
    dry = list.filter(p => needsWater(p, today)).length,
    pk = list.filter(canPick).length;
  box.hidden = false;
  if (introDue(pl))
    return void (box.innerHTML = `<a class="hcard go plme" href="#plants">${ico('seed_packet', 48)}<div><b>My plants</b><span class="sub">New! Pick your first seed</span></div><span class="hgo" aria-hidden="true">›</span></a>`);
  box.innerHTML = `<a class="hcard go plme" href="#plants">${ico('watering_can', 48)}<div><b>My plants</b><span class="sub">${list.length ? `${list.length} growing${dry ? ` · ${dry} to water` : ' · all watered'}${pk ? ` · ${pk} to pick` : ''}` : 'Nothing is growing yet'}</span></div><span class="hgo" aria-hidden="true">›</span></a>`;
}
const onPlants = () => location.hash === '#plants';
// redraw after a tap that only changes what is open
const redraw = () => (onPlants() ? render() : homeSpot(homePick()));
// where each material is gathered, for the plant book's hints: {herb: 'herbs at Bramble Crossing', ...}
const MAT_WORD = {
  herb: 'herbs',
  grain: 'grain',
  wood: 'wood',
  fish: 'fish',
  crystal: 'crystal',
  obsidian: 'obsidian',
  star: 'star crystal',
};
const spotNames = () => {
  const out = { ...MAT_WORD };
  for (const p of PLACES) {
    const mat = spotAt(p)?.mat;
    if (mat && out[mat] === MAT_WORD[mat]) out[mat] += ` at ${p.n}`;
  }
  return out;
};
// at the Land office: pots and seeds, once she has a shelf
function office(h) {
  if (!on_() || !ownCount(h, SHELF)) return '';
  const pl = PL(),
    g = state.gold;
  const potsHeld = k => (+pl.pots[k] || 0) + Object.values(pl.at).filter(p => p.p === k).length;
  const allPots = potCount(pl);
  let out = '<div class="sect">Pots and seeds</div><p class="sub">For your plant shelf. A seed needs a pot.</p>';
  out += Object.entries(POTS)
    .filter(([, p]) => p.gold)
    .map(([k, p]) => {
      const pr = price(p.gold);
      return `<div class="srow">${potPic(k)}<div class="si"><b>${esc(p.n)}</b><span>You have ${potsHeld(k)}</span></div>${
        allPots >= POT_MAX
          ? '<button disabled>Enough</button>'
          : `<button class="buy" data-plbuy="pot:${k}" ${g >= pr ? '' : 'disabled'}>${coin(pr)}</button>`
      }</div>`;
    })
    .join('');
  out += seedShop()
    .map(k => {
      const p = PLANTS[k],
        pr = price(p.gold),
        n = +pl.seeds[k] || 0;
      return `<div class="srow">${seedPic(k, 44)}<div class="si"><b>${esc(p.n)} seed</b><span>${RARITY[p.r]} · ${p.days} watered days to its best${pl.book[k] ? ' · in your plant book' : ''}${n ? ` · you have ${n}` : ''}</span></div>${
        n >= SEED_MAX
          ? `<button disabled>Have ${SEED_MAX}</button>`
          : `<button class="buy" data-plbuy="seed:${k}" ${g >= pr ? '' : 'disabled'}>${coin(pr)}</button>`
      }</div>`;
    })
    .join('');
  return out;
}
function buy(what) {
  const [kind, k] = String(what).split(':');
  const item = kind === 'pot' ? POTS[k] : PLANTS[k];
  const mkt = kind === 'mseed';
  if (!on_() || !item || item.later) return;
  if (mkt ? !(state.map?.at === MARKET_AT && !state.map?.to && item.mkt) : !(inHearth() && item.gold)) return;
  const pr = price(mkt ? item.mkt : item.gold);
  if (state.gold < pr) return toast('Not enough gold yet');
  const label = kind === 'pot' ? low(item.n) : `${low(item.n)} seed`;
  withUndo(() => {
    const pl = PL();
    state.gold -= pr;
    const bag = kind === 'pot' ? pl.pots : pl.seeds;
    bag[k] = (+bag[k] || 0) + 1;
    state.log.unshift({ t: `Bought a ${label} for your plant shelf`, xp: 0, prof: null, ts: Date.now(), gold: -pr });
    toast(`Bought a ${label}. Plant it from your shelf in My home.`);
    save();
    render();
  });
}
// ---------- the workshops and the market (N2) ----------
// On the Workshops sheet: what this town's workshops make for the plants. At Crossroads Keep: the market's seeds.
// ws: only that workshop's (its own sheet, plan 56), or 'market' for the market's seeds; without it, all of them.
function workshopRows({ town }, ws = '') {
  const h = H();
  if (!on_() || !ownCount(h, SHELF)) return '';
  const pl = PL(),
    here = benches(town),
    pct = settings.plantPricePct ?? 100;
  const makes = MAKES.filter(m => here[m.ws] && (!ws || m.ws === ws));
  let out = '';
  if (makes.length)
    out +=
      '<div class="sect">For your plants</div>' +
      makes
        .map(m => {
          const why = makeWhy(pl, m, state.mats, state.gold, pct);
          const needs = Object.entries(m.mats)
            .map(([k, n]) => `${n} ${esc(low(MATS[k] || k))} (${+state.mats?.[k] || 0})`)
            .join(', ');
          const does =
            m.id === 'food'
              ? 'Makes 3. A watered day counts double'
              : m.id === 'tonic'
                ? 'Cures a sick plant at once'
                : 'A pot for your plant shelf';
          const have = m.kind === 'sup' ? +pl.sup[m.id] || 0 : +pl.pots[m.id] || 0;
          return `<div class="srow">${m.kind === 'pot' ? potPic(m.id) : ico(m.id === 'food' ? 'plant_food' : 'plant_tonic')}<div class="si"><b>${esc(m.n)}</b><span>${does} · needs ${needs}${have ? ` · you have ${have}` : ''}</span></div><button class="buy" data-plmake="${m.kind}:${m.id}" ${why ? 'disabled' : ''}>${why === 'max' ? 'Enough' : coin(priceOf(m.gold, pct))}</button></div>`;
        })
        .join('');
  if (town === MARKET_AT && (!ws || ws === 'market'))
    out +=
      '<div class="sect">Seeds at the market</div><p class="sub">Three big house plants that are sold nowhere else. They take about six weeks of watering.</p>' +
      marketSeeds()
        .map(k => {
          const p = PLANTS[k],
            pr = price(p.mkt),
            n = +pl.seeds[k] || 0;
          return `<div class="srow">${seedPic(k, 44)}<div class="si"><b>${esc(p.n)} seed</b><span>${RARITY[p.r]} · ${p.days} watered days to its best${pl.book[k] ? ' · in your plant book' : ''}${n ? ` · you have ${n}` : ''}</span></div><button class="buy" data-plbuy="mseed:${k}" ${state.gold >= pr && n < SEED_MAX ? '' : 'disabled'}>${coin(pr)}</button></div>`;
        })
        .join('');
  return out;
}
// the same things as lines of "what does this material make?" (matuse.js, plan 58)
function plantUses() {
  if (!on_() || !ownCount(H(), SHELF)) return [];
  return MAKES.map(m => {
    const why = makeWhy(PL(), m, state.mats, state.gold, settings.plantPricePct ?? 100),
      k = why.startsWith('mat:') ? why.slice(4) : '';
    return {
      n: m.n,
      pic: m.kind === 'pot' ? potPic(m.id) : ico(m.id === 'food' ? 'plant_food' : 'plant_tonic'),
      mats: m.mats,
      makes: '',
      ws: m.ws,
      where: villagesOn()
        ? 'any town'
        : Object.keys(WORKSHOP_AT)
            .filter(t => WORKSHOP_AT[t].includes(m.ws) && PLACE[t])
            .map(t => PLACE[t].n)
            .join(' or '),
      shelf: !why ? 'ready' : why === 'max' ? 'have' : 'need',
      line: k
        ? `Needs ${m.mats[k] - (+state.mats?.[k] || 0)} more ${MATS[k] || k}`
        : why === 'gold'
          ? 'Not enough gold'
          : why
            ? 'You have plenty'
            : '',
    };
  });
}
// how many of a workshop's things for the plants could be made now, for its sign
const plantsReady = ws =>
  on_() && ownCount(H(), SHELF)
    ? MAKES.filter(m => m.ws === ws && !makeWhy(PL(), m, state.mats, state.gold, settings.plantPricePct ?? 100)).length
    : 0;
function makeIt(what) {
  const [kind, id] = String(what).split(':');
  const m = MAKES.find(x => x.kind === kind && x.id === id);
  const town = state.map?.at,
    pct = settings.plantPricePct ?? 100;
  if (!on_() || !m || state.map?.to || !benches(town)[m.ws]) return;
  const why = makeWhy(PL(), m, state.mats, state.gold, pct);
  if (why)
    return toast(
      why === 'gold'
        ? 'Not enough gold'
        : why === 'max'
          ? 'You have plenty already'
          : `Needs more ${low(MATS[why.slice(4)] || why.slice(4))}`,
    );
  withUndo(() => {
    const fee = make(PL(), m, state.mats, pct);
    state.gold -= fee;
    state.log.unshift({ t: `Made ${low(m.n)} for your plants`, xp: 0, prof: null, ts: Date.now(), gold: -fee });
    toast(
      m.kind === 'sup'
        ? `Made ${m.cnt > 1 ? m.cnt + ' ' : ''}${low(m.n)}. Use it from your shelf in My home.`
        : `Made a ${low(m.n)}.`,
    );
    save();
    render();
  });
}
// ---------- feeding, tonic, picking, wild seeds (N2) ----------
function feedIt(slot) {
  const pl = PL(),
    p = pl.at[slot];
  const r = feed(pl, slot, gameDay());
  if (r === false) return toast('It can’t be fed right now');
  save();
  render();
  toast(
    r === 'best'
      ? `Your ${low(PLANTS[p.k].n)} is at its best! It is in your plant book`
      : r === 'grew'
        ? `Fed! Your ${low(PLANTS[p.k].n)} grew a size`
        : `Fed! Your ${low(PLANTS[p.k].n)} grew an extra day`,
  );
}
function cureIt(slot) {
  const pl = PL(),
    p = pl.at[slot];
  if (!cure(pl, slot)) return;
  save();
  render();
  toast(`The tonic worked. Your ${low(PLANTS[p.k].n)} is well again.`);
}
function pickIt(slot) {
  const pl = PL(),
    p = pl.at[slot];
  if (!canPick(p)) return;
  if (packRoom() < 1) return toast('Your pack is full. It will wait for you.');
  const got = pick(pl, slot, Math.random(), cfg());
  if (!got) return;
  because(`Picked from your ${low(PLANTS[p.k].n)}`, 'gather');
  state.mats[got.mat] = (+state.mats[got.mat] || 0) + Math.min(got.n, packRoom());
  save();
  render();
  toast(
    `Picked ${got.n === 1 ? 'some' : got.n} ${low(MATS[got.mat] || got.mat)} from your ${low(PLANTS[p.k].n)}${got.seed ? ', and a seed!' : ''}`,
  );
}
// gathering can turn up a seed that grows where that material does
function onGather(ev) {
  if (!on_() || !ownCount(H(), SHELF)) return;
  const pl = PL(),
    found = seedRoll(pl, ev?.mat, ev?.n, Math.random, cfg());
  if (!found.length) return;
  const list = [...new Set(found)].map(k => low(PLANTS[k].n)).join(' and ');
  setTimeout(
    () =>
      toast(
        `You found ${found.length > 1 ? `${found.length} seeds (${list})` : `a ${list} seed`}! Plant ${found.length > 1 ? 'them' : 'it'} on your shelf.`,
      ),
    1500,
  );
}
function plantSeed(kind) {
  const h = H(),
    pl = PL();
  if (!planting || !plant(pl, h.put, planting, kind, potPick, gameDay())) return toast('That can’t be planted there');
  if (onPlants()) sel = planting;
  planting = '';
  save();
  render();
  toast(`Planted! Water your ${low(PLANTS[kind].n)} every day and watch it grow.`);
}
function clearPot(slot) {
  const pl = PL(),
    p = pl.at[slot];
  if (!p) return;
  withUndo(() => {
    clearSlot(PL(), slot);
    toast(`The ${low(PLANTS[p.k].n)} is gone and the pot is back in your things.`);
    save();
    render();
  });
}

// ---------- the daily ----------
// "Water your plants": on the board of a hero with something growing. It pays nothing but growth. With a
// grown-up's tick it is "Water the real plants, then yours", a real-life quest, and finishing it waters the shelf.
function dailies() {
  if (!loaded || !on_() || !H().t) return [];
  const pl = PL();
  if (!Object.keys(pl.at).length) return [];
  const pic = 'art/icons/watering_can.png';
  if (real())
    return [
      {
        id: REAL_ID,
        prof: 'hearth',
        n: 'Water the real plants, then yours',
        min: 5,
        diff: 1,
        emoji: '🪴',
        pic,
        onDone: () => {
          waterAll(PL(), gameDay(), cfg());
          save();
        },
      },
    ];
  return [
    {
      id: DAILY_ID,
      prof: 'hearth',
      n: 'Water your plants',
      min: 0,
      emoji: '🪴',
      pic,
      meta: 'One tap waters every plant, and each grows a day',
      open: waterNow,
    },
  ];
}

// ---------- Admin and Test lab ----------
const ADMIN_FIELDS = [
  ['plantSickDays', 'Dry days in a row before a plant is sick', 2, 30, 1],
  ['plantMendDays', 'Watered days in a row that cure a sick plant', 1, 30, 1],
  ['plantShrinkDays', 'Dry days in a row before a plant shrinks a size', 3, 90, 1],
  ['plantShrinkEvery', 'Then another size every this many dry days', 1, 90, 1],
  ['plantCatchDays', 'Missed days that can be made up', 0, 10, 1],
  ['plantCatchAP', 'Making up a day: AP a plant', 0, 10, 0.1],
  ['plantCatchGold', 'Making up a day: gold a plant', 0, 100, 1],
  ['plantPricePct', 'Seed and pot prices (% of the list price)', 10, 500, 1],
  ['plantSeedPctHerb', 'Chance of a seed from each unit of herbs gathered (%)', 0, 100, 1],
  ['plantSeedPct', 'Chance of a seed from each unit gathered elsewhere (%)', 0, 100, 1],
  ['plantPickSeedPct', 'Chance a picking gives a seed of its kind (%)', 0, 100, 1],
];
function renderAdmin(body) {
  if (body.contains(document.activeElement)) return;
  body.innerHTML = `<p class="sub">Turn on "Plant shelf" under Features (it needs My home). Plants never pay Stars or XP. A day only counts as dry if somebody in the family played that day.</p>
    ${ADMIN_FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-plset="${k}" value="${num(k)}"></label>`).join('')}
    <div class="sect">Waters real plants too</div><p class="sub">Tick a hero who waters real plants at home. Their daily becomes "Water the real plants, then yours": a real-life quest that pays like any daily (its Stars are under Stars, and a grown-up's check applies as for Hearthkeeping), and finishing it waters the shelf.</p>
    ${Object.entries(chars)
      .map(
        ([id, c]) =>
          `<label class="row"><input type="checkbox" data-plreal="${esc(id)}" ${c.plantsReal ? 'checked' : ''}> ${esc(c.name || id)}</label>`,
      )
      .join('')}`;
}
function setField(t) {
  const f = ADMIN_FIELDS.find(x => x[0] === t.dataset.plset);
  if (!f || !isOwner) return;
  const raw = Math.max(f[2], Math.min(f[3], +t.value || 0));
  const v = f[4] < 1 ? Math.round(raw * 10) / 10 : Math.round(raw);
  t.value = v;
  setSettings({ ...settings, [f[0]]: v });
  setDoc(doc(fs, 'meta', 'settings'), settings)
    .then(() => toast('Saved'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}
function setReal(t) {
  const id = t.dataset.plreal,
    c = chars[id];
  if (!c || !isOwner) return;
  c.plantsReal = !!t.checked; // drawn at once; the chars listener brings the saved copy back
  render();
  updateDoc(doc(fs, 'chars', id), { plantsReal: !!t.checked })
    .then(() => toast('Saved'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}
function labActs() {
  labAct('plKit', labDo =>
    labDo(() => {
      const h = H();
      if (!h.t) buyStep(h);
      if (!ownCount(h, SHELF)) addPiece(h, SHELF);
      if (!placedCount(h, SHELF)) {
        const free = spotsOf(h).find(s => s.k === 'floor' && s.max === 'side' && !h.put[s.id]);
        if (free) place(h, free.id, SHELF);
      }
      const pl = PL();
      gift(pl);
      pl.pots.clay = Math.max(3, +pl.pots.clay || 0);
      pl.pots.painted = Math.max(1, +pl.pots.painted || 0);
      for (const k in PLANTS) if (!PLANTS[k].later) pl.seeds[k] = Math.max(1, +pl.seeds[k] || 0);
      pl.sup.food = Math.max(6, +pl.sup.food || 0);
      pl.sup.tonic = Math.max(2, +pl.sup.tonic || 0);
    }, 'A plant shelf in the main room, pots, a seed of every kind, plant food and tonic'),
  );
  labAct('plWet', labDo =>
    labDo(
      () => {
        const pl = PL();
        for (const p of Object.values(pl.at)) p.w = '';
        waterAll(pl, gameDay(), cfg());
      },
      () => `A watered day went by (${Object.keys(PL().at).length} plants)`,
    ),
  );
  labAct('plDry', labDo =>
    labDo(
      () => {
        for (const p of Object.values(PL().at)) dryDay(p, cfg());
      },
      () =>
        `A dry day went by. Dry days: ${
          Object.values(PL().at)
            .map(p => p.d)
            .join(', ') || 'no plants'
        }`,
    ),
  );
  labAct('plClear', labDo =>
    labDo(() => {
      delete H().pl;
    }, 'Plants, seeds and pots cleared'),
  );
}
function helpCard() {
  const sec = $('v-help');
  if (!sec || !on_() || isKid() || sec.querySelector('.plhelp')) return;
  sec.insertAdjacentHTML(
    'beforeend',
    `<div class="card plhelp"><header><h2>The plant shelf</h2></header><div class="body"><p>A hero with a cottage can buy a plant shelf at the Land office, then pots and seeds. Each day the plants are watered they grow a day: about a week for a common plant. “Water your plants” shows on the quest board while something is growing; one tap waters everything.</p><p>A plant nobody waters droops after two days, is sick after ${num('plantSickDays')} and shrinks a size after ${num('plantShrinkDays')}. It never dies. A day only counts as dry if somebody in the family played that day, so a week away costs nothing.</p><p class="sub">Plants pay no Stars and no XP. In Admin, under The plant shelf, a grown-up can tick a hero who waters real plants at home, which turns the daily into a real-life quest.</p></div></div>`,
  );
}

export function init() {
  feature('nursery', 'Plant shelf: pots, seeds and plants that grow with each watered day (needs My home; no Stars)');
  settingDefaults({ ...PLANT_DEFAULTS });
  homeHook({ overlay, sheet, body, office });
  // a screen of its own, opened from the Me tab and from My home; no nav link, like My home
  addView('plants', 'My plants');
  document.querySelector('#nav a[href="#plants"]')?.setAttribute('hidden', '');
  ($('homeCard') || $('meTabs'))?.insertAdjacentHTML('afterend', '<div id="plantsCard" hidden></div>');
  onRender(renderPlants, { view: 'plants' });
  onRender(meCard, { view: 'character' });
  onLeave(() => {
    sel = '';
    planting = '';
  });
  dailySource(dailies);
  matUses(plantUses);
  shopExtra('workshop', ctx => workshopRows(ctx));
  shopExtra('market', ctx => workshopRows(ctx, 'market'));
  for (const ws of new Set(MAKES.map(m => m.ws))) {
    shopExtra('ws_' + ws, ctx => workshopRows(ctx, ws));
    shopReady('ws_' + ws, () => plantsReady(ws));
  }
  on('gather', onGather);
  onRender(look, 'before');
  onRender(helpCard, { view: 'help' });
  document.addEventListener(
    'toggle',
    e => {
      if (e.target.classList?.contains('plbook')) bookOpen = e.target.open;
    },
    true,
  );
  document.addEventListener('click', e => {
    if (!loaded || !on_()) return;
    let b;
    if (e.target.closest('[data-plwater]')) return waterNow();
    if ((b = e.target.closest('[data-plcatch]')) && !b.disabled) return payCatchUp(b.dataset.plcatch);
    if ((b = e.target.closest('[data-plslot]'))) {
      planting = planting === b.dataset.plslot ? '' : b.dataset.plslot;
      sel = '';
      return redraw();
    }
    if ((b = e.target.closest('[data-plpot]'))) {
      potPick = b.dataset.plpot;
      return redraw();
    }
    if ((b = e.target.closest('[data-plintro]'))) {
      introStep += +b.dataset.plintro;
      return render();
    }
    if ((b = e.target.closest('[data-plstart]'))) return startIt(b.dataset.plstart);
    if ((b = e.target.closest('[data-plsel]'))) {
      sel = sel === b.dataset.plsel ? '' : b.dataset.plsel;
      planting = '';
      return render();
    }
    if ((b = e.target.closest('[data-plseed]'))) return plantSeed(b.dataset.plseed);
    if ((b = e.target.closest('[data-plclear]'))) return clearPot(b.dataset.plclear);
    if ((b = e.target.closest('[data-plfeed]'))) return feedIt(b.dataset.plfeed);
    if ((b = e.target.closest('[data-plcure]'))) return cureIt(b.dataset.plcure);
    if ((b = e.target.closest('[data-plpick]'))) return pickIt(b.dataset.plpick);
    if ((b = e.target.closest('[data-plmake]')) && !b.disabled) return makeIt(b.dataset.plmake);
    if ((b = e.target.closest('[data-plbuy]')) && !b.disabled) return buy(b.dataset.plbuy);
  });
  adminCard('plantAdmin', 'The plant shelf', renderAdmin);
  document.addEventListener('change', e => {
    if (e.target.dataset?.plset) return setField(e.target);
    if (e.target.dataset?.plreal) return setReal(e.target);
  });
  labCard(
    'The plant shelf',
    `<p class="sub">Turn on "Plant shelf" and "My home" under Features first. The shelf, pots and seeds are sold at the Land office in Hearthstead.</p>
    <div class="row"><button class="ghost" data-labact="plKit">Give a shelf, pots and seeds</button><button class="ghost" data-labact="plWet">A watered day goes by</button><button class="ghost" data-labact="plDry">A dry day goes by</button><button class="ghost" data-labact="plClear">Clear the plants</button></div>`,
  );
  labActs();
}
