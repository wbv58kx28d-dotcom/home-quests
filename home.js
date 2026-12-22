// Home Quests: the home (docs/plans/23-home.md, stream J; H1 to H5). A cottage bought at the Land office in
// Hearthstead at level 10, rooms added over the year, furniture placed on fixed spots in isometric rooms.
// "Gold builds it, real life fills it" (Josh, 2026-12-17): gold and crafting pay for it, no Stars in or out.
// Behind flag('home'). Rules and data in home-rules.js; the save is state.home (STATE_V 17).
import { lvlFrom, stateDefaults } from './rules.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { CLASS_ORDER } from './class-rules.js';
import { SUBJECTS, lessonAt } from './lessons-rules.js';
import { SET_REGIONS } from './sets-rules.js';
import {
  active,
  addView,
  adminCard,
  afterAward,
  chars,
  gameDay,
  feature,
  flag,
  fs,
  isKid,
  isOwner,
  labAct,
  labCard,
  loaded,
  lookOf,
  mapActors,
  memberExtra,
  on,
  onLeave,
  onRender,
  profile,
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
import { bossOf, bossWins } from './raid-rules.js';
import { bossPic } from './raid.js';
import { coin, shopExtra, shopGate } from './town.js';
import {
  HOME_DEFAULTS,
  KEEP_DEFAULTS,
  OWN_MAX,
  PIECES,
  ROOMS,
  ROOM_ORDER,
  STEPS,
  TEASE_LV,
  levelKey,
  addPiece,
  artOf,
  buyPieceWhy,
  buyStep,
  canBuyStep,
  earn,
  extraOf,
  fits,
  freeCount,
  homeOf,
  homeRecipes,
  isHolder,
  isKeepsake,
  keepsakes,
  layout,
  maxOwn,
  ownCount,
  petPlace,
  pieceWhere,
  place,
  priceOf,
  roomsOf,
  shopPieces,
  spotShape,
  spotsOf,
  stepsWith,
  takeAway,
  tidy,
  visitHome,
} from './home-rules.js';

const on_ = () => flag('home');
const H = () => homeOf(state);
// for the menu's row (menu.js): is there a home, and how many things wait to be placed
export const homeOwned = () => on_() && !!H().t;
export const homeNews = () => (homeOwned() ? Object.keys(PIECES).filter(id => freeCount(H(), id) > 0).length : 0);
const level = () => lvlFrom(state.xp).l; // the hero level she sees: steps are written in those
const num = k => {
  const v = Math.round(+settings[k]);
  return Number.isFinite(v) ? v : 0;
};
const cfg = () => ({
  lv: STEPS.map((_, i) => settings[levelKey(i)]),
  gold: STEPS.map((_, i) => settings['homeGold' + (i + 1)]),
});
const steps = () => stepsWith(cfg());
const price = id => priceOf(id, settings.homePricePct ?? 100);
const inHearth = () => state.map?.at === 'hearth' && !state.map?.to;
const pic = (id, sz, cls = '') =>
  `<img class="pix ${cls}" src="art/home/${artOf(id)}.png" alt="" width="${sz}" height="${sz}" loading="lazy">`;
// Other modules add to the home (the plant shelf, plan 39): overlay(h, d, box) draws over a placed piece in the
// room picture, sheet(h, spotId, pieceId) adds to the sheet that opens on a spot, body(h) adds to the My home card,
// office(h) adds rows to the Land office.
const hooks = [];
export const homeHook = o => hooks.push(o);
const hook = (k, ...a) => hooks.map(o => (o[k] ? o[k](...a) || '' : '')).join('');
// open or close the sheet on a spot from another module
export const homeSpot = (id = '') => {
  pick = id;
  renderHome();
};
export const homePick = () => pick;
const STEP_NAMES = [
  'A cottage of your own',
  'Add the kitchen',
  'Build the bedroom upstairs',
  'Plant the garden',
  'Add the study',
  'Raise the tower room',
];
const outside = h => steps()[Math.max(0, h.t - 1)].pic;
const PET_W = 36; // the companion's box in the room picture, px of 384
const HERO_AT = { room: [5.2, 2.6], garden: [4, 4] };

let room = 'm',
  pick = '', // the spot whose picker is open
  visit = '', // the hero whose home she is looking at ('' = her own), read-only (H5)
  toVisit = ''; // set by the Visit button; becomes `visit` once the Family screen has been left

// ---------- the room picture ----------
const pc = (v, of) => `${((100 * v) / of).toFixed(3)}%`;
const box = (x, y, w, h) => `left:${pc(x, 384)};top:${pc(y, 216)};width:${pc(w, 384)};height:${pc(h, 216)}`;
// who: the hero whose home it is. Another hero's (a visit) has no spots to tap.
function roomPicture(h, r, who = active) {
  const R = ROOMS[r],
    mine = who === active,
    st = mine ? state : chars[who]?.state,
    pet = mapActors(PET_W, who), // the hatched companion, as it is drawn on the map
    L = layout(h, r, R.garden ? HERO_AT.garden : HERO_AT.room, pet ? petPlace(h) : null);
  let flat = '',
    rest = '';
  const shadows = L.list
    .filter(d => d.shadow)
    .map(d => `<polygon points="${d.shadow.map(([x, y]) => `${x},${y}`).join(' ')}"/>`)
    .join('');
  for (const d of L.list) {
    if (d.spot === 'hero') {
      rest += `<div class="hhero" style="${box(d.x - 24, d.y - 74, 48, 76)}">${heroSvg(lookOf(who, profile.look), 48, false)}</div>`;
      continue;
    }
    if (d.spot === 'pet') {
      rest += `<div class="hhpet" style="${box(d.x - PET_W / 2, d.y - PET_W, PET_W, PET_W)}">${pet}</div>`;
      continue;
    }
    const img = `<img class="pix hpc${d.m ? ' hm' : ''}" src="art/home/${artOf(d.id)}.png" alt="" style="${box(d.x, d.y, d.w, d.h)}">`;
    if (PIECES[d.id].k === 'rug' || PIECES[d.id].k === 'pond') flat += img;
    else rest += img + overlay(h, d, st) + hook('overlay', h, d, box);
  }
  const spots = spotsOf(h)
    .filter(s => s.room === r)
    .map(s => {
      const p = spotShape(s, L.topAt);
      if (!p) return '';
      const full = h.put[s.id] !== undefined;
      return `<polygon class="hsp${full ? '' : ' empty'}${pick === s.id ? ' on' : ''}" data-homespot="${s.id}" points="${p}"><title>${esc(spotLabel(h, s))}</title></polygon>`;
    })
    .join('');
  return `<div class="hroom"><img class="pix hbg" src="art/home/${R.bg}.png" alt="${esc(R.n)}">${flat}
    <svg class="hshade" viewBox="0 0 384 216" aria-hidden="true">${shadows}</svg>${rest}
    ${mine ? `<svg class="hspots" viewBox="0 0 384 216" aria-hidden="true">${spots}</svg>` : ''}</div>`;
}
// what a placed plaque, armour stand or reward frame shows on it (H4)
// s: the save of the hero whose home it is
function overlay(h, d, s) {
  const x = extraOf(h.put[d.spot]);
  if (!x) return '';
  if (d.id === 'plaque' && MONSTERS?.[x])
    return `<img class="pix hov" src="art/mon/${x}.png" alt="" style="${box(d.x + 13, d.y + 10, 22, 22)}">`;
  if (d.id === 'boss_plaque')
    return `<span class="hov hboss" style="${box(d.x + 8, d.y + 5, 32, 32)}">${bossPic(bossOf(x), 0)}</span>`;
  if (d.id === 'armour_stand') {
    const ic = ITEMS[chestOf(x, s)]?.ic;
    return ic
      ? `<img class="pix hov" src="art/icons/${ic}.png" alt="" style="${box(d.x + 11, d.y + 20, 26, 26)}">`
      : '';
  }
  if (d.id === 'reward_frame') {
    const r = h.fr[+x];
    if (!r) return '';
    const inner = r.p
      ? `<img class="pix" src="art/reward/${esc(r.p)}.png" alt="">`
      : `<span>${esc(r.i || '🎁')}</span>`;
    return `<div class="hov hframe${d.m ? ' hm' : ''}" style="${box(d.x + 16, d.y + 14, 16, 18)}">${inner}</div>`;
  }
  return '';
}
// the chest piece of a region's armour set she owns (any type), for the armour stand
const chestOf = (region, s = state) =>
  (s?.inv || [])
    .map(e => (typeof e === 'string' ? e : e?.id))
    .find(id => ITEMS[id]?.set === region && ITEMS[id]?.slot === 'chest') || '';
const spotLabel = (h, s) => {
  const [id, x] = String(h.put[s.id] || '').split(':');
  return `${s.say}: ${id === 'boss_plaque' && x ? `${bossOf(x).n} trophy` : PIECES[id]?.n || 'empty'}`;
};

// ---------- My home ----------
function renderHome() {
  const sec = $('v-home');
  if (!sec || !loaded) return;
  if (!on_()) {
    sec.innerHTML =
      '<div class="card"><header><h2>My home</h2></header><div class="body"><p class="empty">Homes aren’t open yet. A grown-up can switch them on in Admin.</p></div></div>';
    return;
  }
  if (visit) return renderVisit(sec);
  const h = H();
  if (tidy(h)) save();
  if (!h.t) {
    const s = steps()[0];
    sec.innerHTML = `<div class="card hhome"><header><h2>My home</h2></header><div class="body">
      <div class="hout">${pic('home_1', 256, 'hbig')}<div><b>A cottage is for sale in Hearthstead</b><p class="sub">Level ${s.lv}, ${s.gold} gold. You are level ${level()}.${level() >= s.lv ? ' Go to the Land office in Hearthstead to buy it.' : ''}</p><button class="ghost" data-town="hearth">Hearthstead</button></div></div></div></div>`;
    return;
  }
  const mine = roomsOf(h);
  if (!mine.includes(room)) room = mine[0];
  const st = steps();
  const tabs = ROOM_ORDER.map((r, i) =>
    mine.includes(r)
      ? `<button type="button" role="tab" class="${r === room ? 'on' : ''}" aria-selected="${r === room}" data-homeroom="${r}">${esc(ROOMS[r].n)}</button>`
      : `<button type="button" class="hlock" disabled><span aria-hidden="true">🔒</span> ${esc(ROOMS[r].n)}<small>Level ${st[i].lv}</small></button>`,
  ).join('');
  const news = Object.keys(PIECES).filter(id => freeCount(h, id) > 0);
  const spots = spotsOf(h).filter(s => s.room === room);
  sec.innerHTML = `<div class="card hhome${isKid() ? ' kid' : ''}"><header><h2>${esc(profile.name || 'My')}${profile.name ? '’s' : ''} home</h2></header><div class="body">
    <div class="hout">${pic(outside(h), 256, 'hbig')}<div><b>${mine.length} of ${ROOM_ORDER.length} rooms</b><p class="sub">${h.t < st.length ? `Next: ${esc(ROOMS[ROOM_ORDER[h.t]].n.toLowerCase())} at level ${st[h.t].lv} from the Land office in Hearthstead.` : 'Every room is built.'} Tap a spot to put something there.</p></div></div>
    <div class="segtabs hrooms" role="tablist" aria-label="Rooms">${tabs}</div>
    ${roomPicture(h, room)}
    ${hook('body', h)}
    <div class="hnew"><div class="sect">New for your home</div>${
      news.length
        ? `<div class="hnewl">${news.map(id => `<span class="${isKeepsake(id) ? 'hks' : ''}" title="${esc(PIECES[id].n)}">${pic(id, 40)}<b>${freeCount(h, id)}</b>${esc(PIECES[id].n)}${isKeepsake(id) ? '<i>keepsake</i>' : ''}</span>`).join('')}</div><p class="sub">Tap an empty spot to place one.</p>`
        : '<p class="sub">Everything you own is in its place. The Land office sells more, and the workshops make nicer pieces.</p>'
    }</div>
    <details class="hlist"><summary>Every spot in this room, as a list</summary>${spots
      .map(s => `<button type="button" class="ghost" data-homespot="${s.id}">${esc(spotLabel(h, s))}</button>`)
      .join('')}</details>
  </div></div>${pick ? picker(h, pick) : ''}`;
}
// ---------- visiting (H5) ----------
// Another hero's home, read from their save (chars) and never written to: their rooms, what stands in them, their
// hero and their pet. Nothing to tap but the rooms and the way back.
const homeName = id => `${chars[id]?.name || 'Their'}${chars[id]?.name ? '’s' : ''} home`;
const theirHome = id => (id && id !== active && chars[id] ? visitHome(chars[id].state?.home) : null);
function renderVisit(sec) {
  const h = theirHome(visit);
  const back = '<a class="ghost mini" href="#family">Back to Family</a>';
  if (!h) {
    sec.innerHTML = `<div class="card hhome"><header><h2>${esc(homeName(visit))}</h2>${back}</header><div class="body"><p class="empty">There is no home to visit here yet.</p></div></div>`;
    return;
  }
  const rooms = roomsOf(h);
  if (!rooms.includes(room)) room = rooms[0];
  const tabs = rooms
    .map(
      r =>
        `<button type="button" role="tab" class="${r === room ? 'on' : ''}" aria-selected="${r === room}" data-homeroom="${r}">${esc(ROOMS[r].n)}</button>`,
    )
    .join('');
  const things = spotsOf(h).filter(s => s.room === room && h.put[s.id] !== undefined);
  sec.innerHTML = `<div class="card hhome${isKid() ? ' kid' : ''}"><header><h2>${esc(homeName(visit))}</h2>${back}</header><div class="body">
    <div class="hout">${pic(outside(h), 256, 'hbig')}<div><b>You are visiting</b><p class="sub">${rooms.length} of ${ROOM_ORDER.length} rooms built.</p></div></div>
    <div class="segtabs hrooms" role="tablist" aria-label="Rooms">${tabs}</div>
    ${roomPicture(h, room, visit)}
    ${things.length ? `<details class="hlist"><summary>What is in this room</summary><ul>${things.map(s => `<li>${esc(spotLabel(h, s))}</li>`).join('')}</ul></details>` : '<p class="sub">Nothing stands here yet.</p>'}
  </div></div>`;
}
// under each hero on the Family list who has a home
function visitRow(id) {
  const h = on_() ? theirHome(id) : null;
  if (!h) return '';
  const n = roomsOf(h).length;
  return `<button type="button" class="fpet hvisit" data-homevisit="${esc(id)}">${pic(outside(h), 64)}<span><b>Visit ${esc(homeName(id))}</b><span class="sub">${n} room${n > 1 ? 's' : ''}</span></span></button>`;
}
function goVisit(id) {
  if (!theirHome(id)) return;
  toVisit = id;
  location.hash = 'home';
}
// every change of screen or hero: a visit starts or ends, and the home is drawn again when it does
function leaving() {
  pick = '';
  const was = visit;
  visit = toVisit;
  toVisit = '';
  if (visit === was) return;
  room = 'm';
  renderHome();
}

// the sheet that opens on a spot: what she owns that fits, and Take it away
function picker(h, id) {
  const s = spotsOf(h).find(x => x.id === id);
  if (!s) return '';
  const now = String(h.put[id] || '').split(':')[0];
  const opts = Object.keys(PIECES).filter(p => p !== now && fits(p, s) && freeCount(h, p) > 0);
  const onTop = isHolder(now) && h.put[id + '.t'] ? PIECES[String(h.put[id + '.t']).split(':')[0]] : null;
  return `<div class="hdim" data-homeclose></div><div class="hsheet" role="dialog" aria-label="${esc(s.say)}"><div class="grab"></div>
    <div class="hshead"><b>${esc(s.say)}</b><button class="sclose" data-homeclose aria-label="Close">✕</button></div>
    ${
      now && PIECES[now]
        ? `<div class="srow on">${pic(now, 44)}<div class="si"><b>${esc(PIECES[now].n)}</b><span>Here now${onTop ? ` · the ${esc(onTop.n.toLowerCase())} on it comes off too` : ''}</span></div><button class="ghost" data-hometake="${id}">Take it away</button></div>`
        : ''
    }
    ${pickExtra(h, id, now)}
    ${hook('sheet', h, id, now)}
    ${
      opts.length
        ? `<div class="hpick">${opts.map(p => `<button type="button" data-homeput="${p}">${pic(p, 48)}<b>${esc(PIECES[p].n)}</b><span class="sub">${freeCount(h, p)} to place</span></button>`).join('')}</div>`
        : `<p class="sub">${now ? 'Nothing else you own fits here.' : 'Nothing you own fits here yet.'} ${pieceHint(s)}</p>`
    }</div>`;
}
// one more question for a plaque (which monster's part) or an armour stand (which set)
function pickExtra(h, id, now) {
  if (now === 'plaque') {
    const parts = Object.keys(state.mats || {}).filter(
      k => /^p_/.test(k) && state.mats[k] > 0 && MONSTERS?.[k.slice(2)],
    );
    return `<div class="sect">A trophy for the plaque</div>${
      parts.length
        ? `<p class="sub">It uses one monster part from your pack. Taking the plaque away gives the part back.</p><div class="hpick">${parts.map(k => `<button type="button" data-hometrophy="${k.slice(2)}"><img class="pix" src="art/mon/${k.slice(2)}.png" alt="" width="48" height="48"><b>${esc(MONSTERS[k.slice(2)].n)}</b><span class="sub">${state.mats[k]} in your pack</span></button>`).join('')}</div>`
        : '<p class="sub">Win battles to collect monster parts, then come back to hang a trophy.</p>'
    }`;
  }
  if (now === 'boss_plaque') {
    const up = extraOf(h.put[id]);
    return `<div class="sect">The boss on this trophy</div><div class="hpick">${beatenBosses()
      .map(
        b =>
          `<button type="button" data-homeboss="${b}"${b === up ? ' aria-pressed="true"' : ''}>${bossPic(bossOf(b), 48)}<b>${esc(bossOf(b).n)}</b><span class="sub">${b === up ? 'On it now' : `Beaten ${bossWins(state)[b]}×`}</span></button>`,
      )
      .join('')}</div><p class="sub">Every new raid boss you beat brings one more trophy.</p>`;
  }
  if (now === 'armour_stand') {
    const sets = SET_REGIONS.filter(r => chestOf(r.id));
    return `<div class="sect">Armour for the stand</div>${
      sets.length
        ? `<div class="hpick">${sets.map(r => `<button type="button" data-homearmour="${r.id}"><img class="pix" src="art/icons/${ITEMS[chestOf(r.id)].ic}.png" alt="" width="48" height="48"><b>${esc(r.n)}</b><span class="sub">Your chest piece</span></button>`).join('')}</div><p class="sub">Nothing is used up.</p>`
        : '<p class="sub">Make the chest piece of a region’s armour set to show it here.</p>'
    }`;
  }
  return '';
}
const beatenBosses = () => Object.keys(bossWins(state));
function setExtra(kind, x) {
  const h = H(),
    v = String(h.put[pick] || '').split(':')[0];
  if (v !== kind) return;
  if (kind === 'plaque') {
    const k = 'p_' + x;
    if (!(state.mats?.[k] > 0)) return;
    const was = extraOf(h.put[pick]);
    if (was) state.mats['p_' + was] = (+state.mats['p_' + was] || 0) + 1;
    state.mats[k]--;
    because('Changed a plaque at home');
    if (!state.mats[k]) delete state.mats[k];
  } else if (kind === 'boss_plaque' ? !beatenBosses().includes(x) : !chestOf(x)) return;
  h.put[pick] = `${kind}:${x}`;
  pick = '';
  save();
  render();
}
const pieceHint = s =>
  s.k === 'garden' || s.k === 'pond'
    ? 'The Land office in Hearthstead sells garden things.'
    : 'The Land office in Hearthstead sells furniture, and the workshops make nicer pieces.';

function putPiece(id) {
  const h = H();
  if (!pick || !place(h, pick, id, beatenBosses()))
    return toast(
      PIECES[id]?.per === 'room' && freeCount(h, id) > 0
        ? `One ${PIECES[id].n.toLowerCase()} for each room`
        : 'That doesn’t fit there',
    );
  pick = '';
  save();
  render();
}
function takeOff(spot) {
  const h = H();
  const v = String(h.put[spot] || '');
  if (v.startsWith('plaque:')) {
    const k = 'p_' + extraOf(v);
    state.mats[k] = (+state.mats[k] || 0) + 1;
    because('Took a plaque down at home');
  }
  const gone = takeAway(h, spot);
  if (!gone.length) return toast('Move the plants first: tap each pot and clear it, then take the shelf away.');
  pick = '';
  save();
  render();
  toast(gone.length > 1 ? 'Taken away, with what was on it. Both are back in your things.' : 'Back in your things');
}

// ---------- the Me tab: the teaser, then My home ----------
function meCard() {
  const box = $('homeCard');
  if (!box) return;
  const h = H(),
    s = steps()[0],
    lv = level();
  if (!on_() || (!h.t && lv < num('cottageTeaseLv'))) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  if (!h.t) {
    box.innerHTML = `<div class="hcard">${pic('home_1', 96)}<div><b>A cottage is for sale in Hearthstead</b><span class="sub">Level ${s.lv}, ${s.gold} gold.${lv >= s.lv ? ' The Land office in Hearthstead has the key.' : ' Something to save for!'}</span></div></div>`;
    return;
  }
  const n = Object.keys(PIECES).filter(id => freeCount(h, id) > 0).length;
  box.innerHTML = `<a class="hcard go" href="#home">${pic(outside(h), 96)}<div><b>My home</b><span class="sub">${roomsOf(h).length} ${roomsOf(h).length > 1 ? 'rooms' : 'room'}${n ? ` · ${n} new ${n > 1 ? 'things' : 'thing'} to place` : ''}</span></div><span class="hgo" aria-hidden="true">›</span></a>`;
}

// ---------- the Land office (Hearthstead, shop.js SHOPS.landoffice) ----------
function officeSheet() {
  if (!on_()) return '';
  const h = H(),
    st = steps(),
    lv = level(),
    g = state.gold;
  let out = '<div class="sect">Your home</div>';
  if (h.t < st.length) {
    const s = st[h.t],
      c = canBuyStep(h, lv, g, cfg());
    const btn =
      c.why === 'level'
        ? `<button disabled>Lv ${s.lv}</button>`
        : `<button class="buy" data-homestep ${c.ok ? '' : 'disabled'}>${coin(s.gold)}</button>`;
    out += `<div class="srow hstep"><img class="pix" src="art/home/${h.t ? ROOMS[s.room].bg : 'home_1'}.png" alt="" width="77" height="${h.t ? 43 : 43}"><div class="si"><b>${esc(STEP_NAMES[h.t])}</b><span>${h.t ? `The ${esc(ROOMS[s.room].n.toLowerCase())} · ` : 'One room with a plain bed and a candle · '}level ${s.lv}${lv < s.lv ? ` (you are ${lv})` : ''}</span></div>${btn}</div>`;
    if (!h.t)
      out +=
        '<p class="sub">A home of your own to fill with furniture. Gold builds it; what you do in real life fills it.</p>';
  } else out += '<p class="sub">Your home has every room there is. A yearly update may add a wing.</p>';
  if (!h.t) return out;
  out += `<div class="sect">Furniture</div><p class="sub">You can keep up to ${OWN_MAX} of each. Nicer pieces are made at the workshops.</p>`;
  out += shopPieces(h, { pets: flag('pets'), nursery: flag('nursery') })
    .map(id => {
      const p = PIECES[id],
        pr = price(id),
        why = buyPieceWhy(h, id, g, pr),
        n = ownCount(h, id);
      return `<div class="srow">${pic(id, 44)}<div class="si"><b>${esc(p.n)}</b><span>${esc(pieceWhere(id))}${n ? ` · you have ${n}` : ''}</span></div>${
        why === 'max'
          ? `<button disabled>Have ${maxOwn(h, id)}</button>`
          : `<button class="buy" data-homebuy="${id}" ${why ? 'disabled' : ''}>${coin(pr)}</button>`
      }</div>`;
    })
    .join('');
  return out + hook('office', h);
}
function buyNextStep() {
  const h = H(),
    c = canBuyStep(h, level(), state.gold, cfg());
  if (!on_() || !inHearth()) return;
  if (!c.ok)
    return toast(c.why === 'gold' ? 'Not enough gold yet' : c.why === 'level' ? `Needs level ${c.step.lv}` : '');
  withUndo(() => {
    const hh = H();
    state.gold -= c.step.gold;
    const r = buyStep(hh);
    room = r;
    state.log.unshift({
      t: hh.t === 1 ? 'Bought a cottage in Hearthstead' : `Added the ${ROOMS[r].n.toLowerCase()} to your home`,
      xp: 0,
      prof: null,
      ts: Date.now(),
      gold: -c.step.gold,
    });
    toast(
      hh.t === 1
        ? 'The cottage is yours! Open My home from the Me tab.'
        : `The ${ROOMS[r].n.toLowerCase()} is built! Open My home to fill it.`,
    );
    save();
    render();
  });
}
function buyPiece(id) {
  const h = H(),
    pr = price(id),
    why = buyPieceWhy(h, id, state.gold, pr);
  if (!on_() || !inHearth() || !PIECES[id]) return;
  if (why)
    return toast(
      why === 'gold' ? 'Not enough gold yet' : why === 'max' ? `You have ${maxOwn(h, id)} already` : 'Not yet',
    );
  withUndo(() => {
    state.gold -= pr;
    addPiece(H(), id);
    state.log.unshift({
      t: `Bought a ${PIECES[id].n.toLowerCase()} for your home`,
      xp: 0,
      prof: null,
      ts: Date.now(),
      gold: -pr,
    });
    toast(`Bought a ${PIECES[id].n.toLowerCase()}. Place it from My home.`);
    save();
    render();
  });
}

// ---------- keepsakes (H4) ----------
// Worked out from the save each time the game draws; what is new arrives with a toast and waits in her things.
// Tallies (wins, Stars, routine days) count only once the cottage is bought.
const keepOn = f => (f === 'reward' || f === 'stars' || f === 'battle' ? true : flag(f));
const lessonRungs = () =>
  Object.fromEntries(
    Object.keys(SUBJECTS).map(k => [k, lessonAt(k, state.lessons?.[k], chars[active]?.lessons?.[k]).i]),
  );
const keepCfg = () => Object.fromEntries(Object.keys(KEEP_DEFAULTS).map(k => [k, settings[k]]));
function checkKeepsakes() {
  if (!loaded || !on_()) return;
  const h = H();
  if (!h.t) return;
  const fresh = earn(h, keepsakes(state, h, keepOn, keepCfg(), { rungs: lessonRungs() }));
  if (!fresh.length) return;
  save();
  const one = PIECES[fresh[0]].n;
  setTimeout(
    () =>
      toast(
        fresh.length > 1
          ? `${fresh.length} keepsakes for your home! Place them from My home.`
          : `A keepsake for your home: ${one}! Place it from My home.`,
      ),
    1200,
  );
}
const tally = (k, n = 1) => {
  const h = H();
  if (!on_() || !h.t) return;
  h.n[k] = (+h.n[k] || 0) + n;
};
// a finished morning or evening routine counts once a day toward the routine chart
function routineDay() {
  const h = H();
  if (!on_() || !h.t || !flag('routines')) return;
  const day = gameDay();
  if (h.n.rtd === day || !['d-morning', 'd-evening'].some(id => state.daily?.done?.includes(id))) return;
  h.n.rtd = day;
  h.n.rt = (+h.n.rt || 0) + 1;
}

// ---------- Admin and Test lab ----------
const ADMIN_FIELDS = [
  ['cottageTeaseLv', 'Level the “cottage for sale” card appears', 1, 60],
  ...STEPS.flatMap((s, i) => [
    [levelKey(i), `${STEP_NAMES[i]}: level`, 1, 60],
    [`homeGold${i + 1}`, `${STEP_NAMES[i]}: gold`, 0, 5000],
  ]),
  ['homePricePct', 'Furniture prices at the Land office (% of the list price)', 10, 500],
  ['homeMedalRungs', 'Lessons: rungs up a ladder for a medal', 1, 30],
  ['homeStarShelf', 'Star shelf: Stars from real life after buying the cottage', 1, 500],
  ['homeCupWins', 'Trophy cup: battles won after buying the cottage', 1, 500],
  ['homeRoutineDays', 'Routine chart: days with a finished routine', 1, 365],
  ['homeReadMin', 'Reading lamp: reading minutes in all', 15, 10000],
];
function renderAdmin(body) {
  if (body.dataset.drawn) {
    ADMIN_FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-homeset="${k}"]`);
      if (i && document.activeElement !== i) i.value = num(k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">Starting values for the home. Turn it on in Features. Nothing in the home costs or pays Stars.</p>
    ${ADMIN_FIELDS.map(([k, t, lo, hi]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="1" data-homeset="${k}" value="${num(k)}"></label>`).join('')}`;
}
function labActs() {
  labAct('homeCottage', labDo =>
    labDo(() => {
      const h = H();
      if (!h.t) buyStep(h);
    }, 'The cottage is yours'),
  );
  labAct('homeStep', labDo =>
    labDo(
      () => {
        const r = buyStep(H());
        if (r) room = r;
      },
      () => `${roomsOf(H()).length} of ${ROOM_ORDER.length} rooms`,
    ),
  );
  labAct('homeAll', labDo =>
    labDo(() => {
      const h = H();
      for (const id in PIECES) if (ownCount(h, id) < maxOwn(h, id)) addPiece(h, id);
    }, 'One more of every piece'),
  );
  labAct('homeKeep', labDo =>
    labDo(() => {
      const h = H();
      if (!h.t) buyStep(h);
      if (!h.fr.length) h.fr.push({ p: 'bake', i: '🧁', n: 'Baking together' });
      const all = {};
      for (const id in PIECES) if (isKeepsake(id)) all[id] = 1;
      all.boss_plaque = 2;
      state.raid = { ...state.raid, won: { vale: 1, coast: 1, ...bossWins(state) } };
      all.books_3 = all.sill_plant_4 = all.lesson_medals_3 = 1;
      earn(h, all);
      state.mats.p_wolf = (+state.mats.p_wolf || 0) + 1;
    }, 'Every keepsake and earned piece, and a wolf part for the plaque'),
  );
  labAct('homeClear', labDo =>
    labDo(() => {
      state.home = HOME_DEFAULTS();
      room = 'm';
      pick = '';
    }, 'Home cleared'),
  );
}

export function init() {
  feature('home', 'My home: buy a cottage at level 10, add rooms, place furniture (gold and crafting, no Stars)');
  stateDefaults({ home: HOME_DEFAULTS() });
  settingDefaults({
    cottageTeaseLv: TEASE_LV,
    ...Object.fromEntries(
      STEPS.flatMap((s, i) => [
        [levelKey(i), s.lv],
        [`homeGold${i + 1}`, s.gold],
      ]),
    ),
    homePricePct: 100,
    ...KEEP_DEFAULTS,
  });
  // the crafted pieces join the recipe list before anything draws; craft.js shows them only while the home is on
  Object.assign(CRAFT, homeRecipes(WORKSHOPS, CRAFT_SKILL));
  const sec = addView('home', 'My home');
  sec.classList.add('homev');
  // no nav link of its own: it opens from the Me tab, like the Armoury
  document.querySelector('#nav a[href="#home"]')?.setAttribute('hidden', '');
  $('meTabs')?.insertAdjacentHTML('afterend', '<div id="homeCard" hidden></div>');
  onRender(renderHome, { view: 'home' });
  onRender(meCard, { view: 'character' });
  onRender(helpCard, { view: 'help' });
  memberExtra(visitRow);
  onLeave(leaving);
  shopExtra('landoffice', officeSheet);
  shopGate('landoffice', () => on_() && (H().t > 0 || level() >= num('cottageTeaseLv')));
  onRender(checkKeepsakes, 'before');
  on('battleWin', () => tally('win'));
  on('starsIn', ev => tally('star', Math.max(0, +ev?.n || 0)));
  afterAward(ctx => {
    if (ctx.stars > 0) tally('star', ctx.stars);
    routineDay();
  });
  // a real reward handed over: a reward frame with its picture (at most homeRewardFrames)
  on('claim', ev => {
    const h = H();
    if (!on_() || !h.t || h.fr.length >= (+settings.homeRewardFrames || 6)) return;
    h.fr.push({ p: ev?.pic || '', i: ev?.icon || '', n: String(ev?.item || '').slice(0, 60) });
  });
  on('craft', ev => {
    if (!ev?.home || !PIECES[ev.home]) return;
    addPiece(H(), ev.home);
  });
  document.addEventListener('click', e => {
    if (!loaded) return;
    let b;
    if ((b = e.target.closest('[data-homevisit]'))) return goVisit(b.dataset.homevisit);
    if ((b = e.target.closest('[data-homespot]'))) {
      pick = b.dataset.homespot;
      return renderHome();
    }
    if (e.target.closest('[data-homeclose]')) {
      pick = '';
      return renderHome();
    }
    if ((b = e.target.closest('[data-homeput]'))) return putPiece(b.dataset.homeput);
    if ((b = e.target.closest('[data-hometake]'))) return takeOff(b.dataset.hometake);
    if ((b = e.target.closest('[data-homeboss]'))) return setExtra('boss_plaque', b.dataset.homeboss);
    if ((b = e.target.closest('[data-hometrophy]'))) return setExtra('plaque', b.dataset.hometrophy);
    if ((b = e.target.closest('[data-homearmour]'))) return setExtra('armour_stand', b.dataset.homearmour);
    if ((b = e.target.closest('[data-homeroom]'))) {
      room = b.dataset.homeroom;
      pick = '';
      return renderHome();
    }
    if ((b = e.target.closest('[data-homestep]')) && !b.disabled) return buyNextStep();
    if ((b = e.target.closest('[data-homebuy]')) && !b.disabled) return buyPiece(b.dataset.homebuy);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && pick) {
      pick = '';
      renderHome();
    }
  });
  adminCard('homeAdmin', 'My home', renderAdmin);
  document.addEventListener('change', e => {
    const k = e.target.dataset?.homeset;
    if (!k || !isOwner) return;
    const f = ADMIN_FIELDS.find(x => x[0] === k);
    const v = Math.max(f[2], Math.min(f[3], Math.round(+e.target.value) || f[2]));
    e.target.value = v;
    setSettings({ ...settings, [k]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings)
      .then(() => toast('Saved'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  });
  labCard(
    'My home',
    `<p class="sub">Turn on "My home" under Features first (and Crafting for the workshop pieces). The Land office is in Hearthstead; its sign shows from level ${num('cottageTeaseLv') || TEASE_LV}.</p>
    <div class="row"><button class="ghost" data-labact="homeCottage">Give the cottage</button><button class="ghost" data-labact="homeStep">Add the next room</button><button class="ghost" data-labact="homeAll">One of every piece</button><button class="ghost" data-labact="homeKeep">Every keepsake</button><button class="ghost" data-labact="homeClear">Clear the home</button></div>`,
  );
  labActs();
}
// a short "My home" part on the How it works page, for grown-ups
function helpCard() {
  const sec = $('v-help');
  if (!sec || !on_() || isKid() || sec.querySelector('.hhelp')) return;
  sec.insertAdjacentHTML(
    'beforeend',
    `<div class="card hhelp"><header><h2>My home</h2></header><div class="body"><p>At level ${steps()[0].lv} a hero can buy a cottage at the Land office in Hearthstead, then add a room every few weeks: kitchen, bedroom, garden, study and tower. Rooms and plain furniture cost gold; nicer furniture is made at the workshops, and the best recipes come from real-life boss steps. A hatched pet lives there too, on its basket if it has one, and the family can visit each other’s homes from the Family list, to look only.</p><p class="sub">Nothing in the home costs or pays Stars, and nothing in it gates a real-life quest. Prices and levels are in Admin, under My home.</p></div></div>`,
  );
}
