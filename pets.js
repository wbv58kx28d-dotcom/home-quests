// Home Quests: Pets: find, raise and bond with companions (docs/PETS.md, stream I).
// P1 "first friend": the starter quest, warming up, the hatch and naming moment, both bond halves,
// the Pets view, a board line, a header chip, Admin numbers and Test lab controls. P2: growing up and colours.
// P3: finds from the world, the Stable in every town (swap, colours, letting go), treats.
// P4a: built-in traits, the three-offer ability pick, plain bonuses and the bonus Star. Behind flag('pets').
// The rules (hearts, limits, hatching) are in pets-rules.js; this file draws them and wires them in.
import { heroesIn } from './together-rules.js';
import { lvlFrom, showLv, stateDefaults } from './rules.js';
import {
  KINDS,
  KIND_IDS,
  PET_SETTINGS,
  addHeart,
  choosePalette,
  grow,
  palette,
  petPals,
  stageUp,
  awayLong,
  canGrow,
  cleanName,
  companion,
  freshPets,
  hatch,
  isRealLife,
  newPet,
  normPets,
  pickStarter,
  readyToHatch,
  rollDay,
  stageName,
  starterReady,
  starterStep,
  INTRO,
  introStep,
  STAGES,
  canLetGo,
  feedTreat,
  letGo,
  rollFind,
  settleRelease,
  settleWait,
  swapOut,
  takeFind,
  ABILITIES,
  TRAITS,
  battleExtras,
  bonusStar,
  findMul,
  hoardGold,
  learnAbility,
  liveAbilities,
  battleHelp,
  needsAbility,
  offerAbilities,
  petFx,
  abilityText,
  cancelSwap,
  finishSwap,
  forgeBack,
  gatherExtra,
  startSwap,
  canFind,
  canGive,
  clearGiven,
  cookTreat,
  giftsFor,
  giveFind,
  newTricks,
  nextTrick,
  owedPlaydate,
  playdate,
  pubPet,
  showTrick,
  takeBack,
  takeGift,
  tricksOf,
  TRICKS,
} from './pets-rules.js';
import { lootToPack } from './gather.js';
import {
  addDoc,
  collection,
  doc,
  query,
  setDoc,
  where,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { armAction, armBtn } from './board.js';
import { shopExtra } from './town.js';
import {
  active,
  lab,
  listen,
  mapActor,
  feed,
  chars,
  memberExtra,
  me,
  profile,
  withUndo,
  addView,
  fxSource,
  sceneActor,
  sceneBubble,
  adminCard,
  afterAward,
  beforeAward,
  feature,
  flag,
  fs,
  gameDay,
  headerChip,
  isKid,
  isOwner,
  labAct,
  labCard,
  now,
  on,
  onLoadChar,
  onLeave,
  onRender,
  render,
  save,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
  toastTxt,
} from './core.js';

// ---------- state and settings ----------
const P = () => {
  const p = state.pets;
  if (!p || !Array.isArray(p.list) || !p.day) state.pets = normPets(p);
  return state.pets;
};
const num = k => {
  const v = Math.round(+settings[k]);
  return Number.isFinite(v) && v >= 0 ? v : PET_SETTINGS[k];
};
const opts = () => ({ max: num('petHalf'), warm: Math.max(1, num('petWarm')) });
const starterNeed = () => INTRO.length;
const level = () => lvlFrom(state.xp).c; // content level: what a stage's level is compared with
const petName = pet =>
  pet.name || (pet.stage === 0 ? (pet.kind === 'dragon' ? 'Your dragon egg' : 'A shy ' + KINDS[pet.kind].baby) : '');
const on_ = () => flag('pets');

// ---------- the pet's picture ----------
// The Pixel Lab sprites live in art/pets.png (body + colour mask per kind and stage, made by
// art-src/pets/atlas.py) with their reference colours in art/pets.json. A palette recolours each mask
// zone the way heroes are recoloured (shift() in look.js keeps the shading). Until the atlas has loaded
// (or if it fails) a placeholder is drawn: the kind's first letter in a coloured circle, sized by stage.
// Keep every drawing going through petSprite() so there is one place to change.
const petArt = { ready: false, meta: null, px: null, ipx: null, hpx: null, tpx: null, cache: new Map() };
const sheetPixels = src =>
  new Promise((ok, bad) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      ok(x.getImageData(0, 0, c.width, c.height));
    };
    img.onerror = () => bad(new Error(src));
    img.src = src;
  });
function loadPetArt() {
  if (typeof document === 'undefined' || petArt.meta) return;
  fetch('art/pets.json')
    .then(r => (r.ok ? r.json() : Promise.reject(new Error('pets.json ' + r.status))))
    .then(meta =>
      sheetPixels('art/pets.png').then(px => {
        petArt.meta = meta;
        petArt.px = px;
        petArt.ready = true;
      }),
    )
    .then(() => render())
    .catch(e => console.warn('pet art not loaded, using placeholders', e));
}
// The idle loops (art/pets_idle.png, 228 KB) are fetched the first time a pet that has one is drawn moving,
// so a family that never switches pets on never downloads them. Until they arrive the still is shown.
let idleAsked = false;
function loadIdleArt() {
  if (idleAsked || !petArt.ready || !petArt.meta.idle) return;
  idleAsked = true;
  sheetPixels(petArt.meta.idle.src)
    .then(px => {
      petArt.ipx = px;
      render();
    })
    .catch(e => console.warn('pet idle loops not loaded, pets stand still', e));
}
// The hatch and peek strips (art/pets_hatch.png, 79 KB) are fetched when a pet that hasn't hatched yet is drawn on
// the Pets screen, so they are there when the button is pressed. Without them the hatch moment wobbles the still.
let hatchAsked = false;
function loadHatchArt() {
  if (hatchAsked || !petArt.ready || !petArt.meta.hatch) return;
  hatchAsked = true;
  sheetPixels(petArt.meta.hatch.src)
    .then(px => (petArt.hpx = px))
    .catch(e => console.warn('pet hatch strips not loaded, the still wobbles instead', e));
}
// The trick strips (art/pets_tricks.png, Grown stage only) are fetched the first time a Grown pet's tricks are
// shown, on the Pets screen or the Family list. Until they arrive (and for other stages) a trick is a CSS move.
let trickAsked = false;
function loadTrickArt() {
  if (trickAsked || !petArt.ready || !petArt.meta.tricks) return;
  trickAsked = true;
  sheetPixels(petArt.meta.tricks.src)
    .then(px => (petArt.tpx = px))
    .catch(e => console.warn('pet trick strips not loaded, tricks stay CSS moves', e));
}
const ZONE_I = { body: 0, second: 1, accent: 2 };
// A w x h block of a sheet at (sx, sy), recoloured through its mask block at (mx, my), as a data URL.
// ref = the block's reference colours per zone; pal = the palette to paint it in.
function paint(P, sx, sy, mx, my, w, h, ref, pal) {
  const d = P.data,
    zones = petArt.meta.zones;
  const tgt = pal.c && typeof shift === 'function' ? pal.c.map(c => hexHsl(c)) : null;
  const out = new ImageData(w, h),
    o = out.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = ((sy + y) * P.width + sx + x) * 4;
      if (!d[i + 3]) continue;
      const m = ((my + y) * P.width + mx + x) * 4;
      let c = [d[i], d[i + 1], d[i + 2]];
      if (tgt)
        for (const z of zones) {
          const zi = ZONE_I[z];
          if (d[m + zi] > 127) {
            if (ref[z]) c = shift(c[0], c[1], c[2], ref[z], tgt[zi]);
            break;
          }
        }
      const j = (y * w + x) * 4;
      o[j] = c[0];
      o[j + 1] = c[1];
      o[j + 2] = c[2];
      o[j + 3] = d[i + 3];
    }
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  cv.getContext('2d').putImageData(out, 0, 0);
  return cv.toDataURL();
}
// one stage sprite in one palette, as a data URL (cached)
function petUrl(kind, stage, palId) {
  const A = petArt.meta,
    row = A.kinds.indexOf(kind);
  if (row < 0 || stage < 0 || stage >= A.stages) return '';
  const pal = palette(kind, palId),
    key = kind + stage + '|' + pal.id;
  let url = petArt.cache.get(key);
  if (!url) {
    url = paint(
      petArt.px,
      stage * A.w,
      row * A.h,
      (A.stages + stage) * A.w,
      row * A.h,
      A.w,
      A.h,
      A.ref[kind][stage],
      pal,
    );
    petArt.cache.set(key, url);
  }
  return url;
}
// one idle loop (all its frames side by side) in one palette, as a data URL (cached); '' when that kind and
// stage has no loop (the egg and the foundlings) or the sheet hasn't arrived yet
function petLoopUrl(kind, stage, palId) {
  const A = petArt.ready && petArt.meta,
    I = A && A.idle;
  if (!I) return '';
  const k = A.kinds.indexOf(kind),
    si = I.stages.indexOf(stage);
  if (k < 0 || si < 0) return '';
  if (!petArt.ipx) {
    loadIdleArt();
    return '';
  }
  const pal = palette(kind, palId),
    key = 'idle|' + kind + stage + '|' + pal.id;
  let url = petArt.cache.get(key);
  if (!url) {
    const y = (k * I.stages.length + si) * A.h,
      w = I.frames * A.w;
    url = paint(petArt.ipx, 0, y, w, y, w, A.h, I.ref[kind][stage] || A.ref[kind][stage], pal);
    petArt.cache.set(key, url);
  }
  return url;
}
// one trick strip (all its frames side by side) in one palette, as a data URL (cached); '' when that kind, stage
// and trick has no strip or the sheet hasn't arrived
function petTrickUrl(kind, stage, trick, palId) {
  const A = petArt.ready && petArt.meta,
    T = A && A.tricks;
  if (!T || stage !== T.stage || !petArt.tpx) return '';
  const k = A.kinds.indexOf(kind),
    ti = T.ids.indexOf(trick);
  if (k < 0 || ti < 0) return '';
  const pal = palette(kind, palId),
    key = 'trick|' + kind + trick + '|' + pal.id;
  let url = petArt.cache.get(key);
  if (!url) {
    const y = (k * T.ids.length + ti) * A.h,
      w = T.frames * A.w;
    url = paint(petArt.tpx, 0, y, w, y, w, A.h, T.ref[kind][trick], pal);
    petArt.cache.set(key, url);
  }
  return url;
}
// one kind's hatch or peek strip in one palette: {url, n: its frames}, or null while the sheet isn't there
function petHatch(kind, palId) {
  const A = petArt.ready && petArt.meta,
    Hh = A && A.hatch,
    k = A ? A.kinds.indexOf(kind) : -1;
  if (!Hh || k < 0 || !Hh.ref[kind]) return null;
  if (!petArt.hpx) {
    loadHatchArt();
    return null;
  }
  const pal = palette(kind, palId),
    key = 'hatch|' + kind + '|' + pal.id,
    n = Hh.ref[kind].frames;
  let url = petArt.cache.get(key);
  if (!url) {
    url = paint(petArt.hpx, 0, k * A.h, Hh.cols * A.w, k * A.h, n * A.w, A.h, Hh.ref[kind], pal);
    petArt.cache.set(key, url);
  }
  return { url, n };
}
// Loops are drawn as a background strip stepped through by CSS (the way the battle hero is). The strip is a
// long data URL, so it goes into one stylesheet rule per kind, stage and palette and the sprite only names it.
const LOOP_MS = 1200;
let loopSheet = null;
const loopRules = new Map();
function loopClass(kind, stage, palId, url) {
  const key = kind + stage + '|' + palId;
  let c = loopRules.get(key);
  if (c) return c;
  if (!loopSheet) {
    loopSheet = document.createElement('style');
    loopSheet.id = 'petLoops';
    document.head.append(loopSheet);
  }
  c = 'pl' + loopRules.size;
  loopSheet.sheet.insertRule(`.petloop.${c}{background-image:url(${url})}`, loopSheet.sheet.cssRules.length);
  loopRules.set(key, c);
  return c;
}
// every loop on screen keeps time with the clock, so a redraw doesn't start it again from the first frame
const loopDelay = () =>
  `animation-delay:-${typeof performance === 'undefined' ? 0 : Math.round(performance.now() % LOOP_MS)}ms`;
// o: {cls: extra classes, pal: draw in this palette instead of the pet's own, sil: black silhouette,
//     idle: play the idle loop where there is one (the companion beside the hero, the Pets screen)}
const STAGE_SCALE = [0.6, 0.55, 0.68, 0.84, 1];
function petSprite(pet, size = 80, o = {}) {
  if (!pet) return '';
  const K = KINDS[pet.kind];
  const label = esc(pet.name || stageName(pet));
  const cls = `petspr${o.cls ? ' ' + o.cls : ''}${o.sil ? ' sil' : ''}`;
  if (petArt.ready) {
    const st = pet.stage ?? 1,
      palId = o.pal ?? pet.pal ?? 'base';
    const loop = o.idle && !o.sil ? petLoopUrl(pet.kind, st, palId) : '';
    // what a trick needs to find its strip (doTrick)
    const who = `data-pk="${esc(pet.kind)}" data-ps="${st}" data-pp="${esc(palId)}"`;
    if (loop)
      return `<span class="${cls} art idle" style="width:${size}px;height:${size}px" role="img" aria-label="${label}" ${who}><b class="petloop ${loopClass(pet.kind, st, palette(pet.kind, palId).id, loop)}" style="${loopDelay()}"></b></span>`;
    const url = petUrl(pet.kind, st, palId);
    if (url)
      return `<span class="${cls} art" style="width:${size}px;height:${size}px" role="img" aria-label="${label}" ${who}><img class="pix" src="${url}" alt="" width="${size}" height="${size}" draggable="false"></span>`;
  }
  const s = Math.round(size * (STAGE_SCALE[pet.stage] ?? 1));
  const shape = pet.stage === 0 ? (pet.kind === 'dragon' ? 'egg' : 'peek') : 'body';
  return `<span class="${cls} ${shape}" style="--pc:${K.c};--ps:${s}px;width:${size}px;height:${size}px" role="img" aria-label="${label}"><i>${pet.stage === 0 && pet.kind === 'dragon' ? '' : K.n[0]}</i></span>`;
}

// The same sprite as SVG, for the world map: a w x w box at 0,0 (travel.js puts it beside the hero's figure).
// The loop is one wide <image> slid along inside a clipped box; '' until the art has loaded.
function petMapSprite(pet, w, still) {
  if (!petArt.ready) return '';
  const A = petArt.meta,
    palId = pet.pal ?? 'base';
  const box = `<svg class="petmap" width="${w}" height="${w}" viewBox="0 0 ${A.w} ${A.h}" overflow="hidden">`;
  const loop = still ? '' : petLoopUrl(pet.kind, pet.stage, palId);
  if (loop)
    return `${box}<title>${esc(pet.name || stageName(pet))}</title><image class="petwalk" href="${loop}" width="${A.idle.frames * A.w}" height="${A.h}" style="${loopDelay()}"/></svg>`;
  const url = petUrl(pet.kind, pet.stage, palId);
  return url
    ? `${box}<title>${esc(pet.name || stageName(pet))}</title><image href="${url}" width="${A.w}" height="${A.h}"/></svg>`
    : '';
}

// ---------- hearts and paw prints ----------
// Real life is hearts, adventure is paw prints (docs/UI-STYLE.md "Pets"), so a child can tell them apart.
// both are Pixel Lab pictures: the bond hearts and the paw prints (docs/ART-REQUESTS-UI.md)
const PAW = full => `<img class="pix" src="art/icons/${full ? 'paw' : 'paw_empty'}.png" alt="">`;
const HEART = full => `<img class="pix" src="art/icons/heart_${full ? 'full' : 'empty'}.png" alt="">`;
const halfIco = half => `<img class="pix" src="art/icons/half_${half}.png" alt="" width="20" height="20">`;
const heartRow = (n, max, cls) =>
  `<span class="phearts ${cls}" role="img" aria-label="${n} of ${max} ${cls === 'play' ? 'paw prints' : 'hearts'}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'full' : ''}">${cls === 'play' ? PAW(i < n) : HEART(i < n)}</i>`).join('')}</span>`;
function todayHalves() {
  const p = P();
  rollDay(p, gameDay());
  return p.day;
}
// one adventure heart: a battle won, a place reached or a game played together
function playHeart(why) {
  if (!on_()) return null;
  const p = P(),
    pet = companion(p);
  if (!pet) return null;
  const r = addHeart(p, 'play', gameDay(), opts());
  if (!r.got) return r;
  save();
  render();
  return r;
}
const readyNote = pet =>
  pet.kind === 'dragon'
    ? 'Your dragon egg is wobbling! Open Pets'
    : `The shy ${KINDS[pet.kind].baby} is peeking out! Open Pets`;

// What the pet says in its speech bubble (and on the kid board): reacts to the day, nudges the next thing.
// Never sad, hungry or ill (docs/PETS.md "Guardrails").
function petNudge() {
  if (!on_()) return '';
  const p = P(),
    pet = companion(p);
  if (!pet) return '';
  const d = todayHalves(),
    max = num('petHalf');
  if (pet.stage === 0)
    return readyToHatch(pet, opts().warm)
      ? pet.kind === 'dragon'
        ? 'Crack… crack… Open Pets!'
        : 'I’m ready to come out!'
      : pet.kind === 'dragon'
        ? 'It’s warm in here. Keep me cosy!'
        : 'Hello? Is it safe out there?';
  const g = canGrow(pet, level());
  if (needsAbility(pet)) return 'I can learn something new! Will you choose with me?';
  if (g.ok)
    return `I feel bigger! Can I grow into ${/^E/.test(g.next.n) ? 'an' : 'a'} ${g.next.n.toLowerCase()} ${KINDS[pet.kind].n.toLowerCase()}?`;
  if (pet.pick) return 'Which colours should I wear?';
  if (d.real < max && d.play < max) return 'What shall we do today? A quest or an adventure?';
  if (d.real < max) return 'That was fun! Can we do a real-life quest now?';
  if (d.play < max) return 'Great job today! Can we go exploring?';
  if (g.next && !g.bond && g.lv) return `When you reach level ${showLv(g.next.lv)}, I can grow!`;
  return 'What a day! I love being your friend.';
}

// ---------- the Pets view ----------
// docs/UI-STYLE.md "Pets", option D: a tall outdoor scene for where the hero is with only the pet in it and
// a speech bubble, the name and stage, hearts + paw prints, the growth tiles, then the Play button.
let view = null;
const placeNow = () => (typeof PLACE !== 'undefined' && state.map?.at && PLACE[state.map.at]) || null;
const sceneRegion = () => {
  const pl = placeNow();
  return pl && typeof REGION !== 'undefined' && REGION[pl.r] ? pl.r : 'vale';
};
const kindStage = pet => (pet.stage ? `${stageName(pet)} ${KINDS[pet.kind].n.toLowerCase()}` : stageName(pet));
let trickRedraw = 0;
function renderPets() {
  const link = document.querySelector('#nav a[href="#pets"]');
  if (link) link.hidden = !on_();
  if (!view) return;
  if (!on_()) {
    view.innerHTML = '<div class="card"><div class="body"><p class="sub">Pets aren\'t switched on yet.</p></div></div>';
    return;
  }
  // a trick that is playing finishes first (the save after a tap redraws the screen); the redraw follows it
  if (view.querySelector('.petspr.tricking, .petspr[class*="trick-"]')) {
    clearTimeout(trickRedraw);
    trickRedraw = setTimeout(renderPets, 1300);
    return;
  }
  const p = P(),
    pet = companion(p),
    kid = isKid();
  view.classList.toggle('kidpets', kid);
  // a trick learned since she last looked: say so once
  const learned = pet ? newTricks(pet) : [];
  if (learned.length) {
    save();
    const t = learned[learned.length - 1];
    setTimeout(() => {
      toast(`${pet.name} learned a new trick: ${t.n}!`);
      doTrick(view.querySelector('.ppet .petspr'), t.id);
    }, 500);
    feed(`taught ${pet.name} a new trick: ${t.n}`, 0);
  }
  let h = '';
  if (!pet) h += starterCard(p);
  else {
    const d = todayHalves(),
      max = num('petHalf');
    const g = canGrow(pet, level());
    const hatchable = readyToHatch(pet, opts().warm);
    if (pet.stage === 0) loadHatchArt();
    const pl = placeNow();
    const strip =
      pet.stage === 0
        ? (100 * Math.min(pet.warm || 0, opts().warm)) / opts().warm
        : g.next
          ? (100 * Math.min(pet.bond || 0, g.next.bond)) / g.next.bond
          : 100;
    h += `<div class="pbanner scene" style="background-image:url(art/battle/${sceneRegion()}.png)">
      <div class="ppills"><span class="pill">${esc(petName(pet))}</span>${pl ? `<span class="pill ptag">Near ${esc(pl.n)}</span>` : ''}</div>
      <div class="ppet">${petSprite(pet, kid ? 168 : 150, { cls: hatchable ? 'wobble' : '', idle: true })}</div>
      <div class="bubble left pbubble">${esc(petNudge())}</div>
      <div class="xpstrip"><i style="width:${strip.toFixed(1)}%"></i></div>
    </div>
    <div class="card petmain"><div class="body">
      <div class="ptitle"><h2>${esc(petName(pet))}</h2><span class="pstagepill">${esc(kindStage(pet))}</span></div>
      <div class="pstatus">
        <div class="phalf"><span class="phl">${halfIco('real')}Real life</span>${heartRow(Math.min(d.real, max), max, 'real')}</div>
        <div class="phalf"><span class="phl">${halfIco('adventure')}Adventure</span>${heartRow(Math.min(d.play, max), max, 'play')}</div>
        <p class="sub">${halfHint(pet, d, max)}</p>
      </div>
      ${pet.stage === 0 ? warmBlock(pet, hatchable) : growBlock(pet, g, kid) + abilBlock(pet) + trickBlock(pet)}
      ${pet.stage ? `<div class="row pacts"><button class="big" data-petplay>${esc('Play with ' + pet.name)}</button>${pet.pick && petPals(pet).length > 1 ? `<button class="ghost" data-petcolours="${esc(pet.id)}">Pick new colours</button>` : ''}</div>` : ''}
      ${treatRow(p, pet)}
    </div></div>`;
  }
  h += stableCard(p, pet);
  view.innerHTML = h;
}
// Treats: one extra heart each, outside the daily limits, a few a day. Shown once the hero has any.
function treatRow(p, pet) {
  const n = +p.treats || 0;
  if (!n) return '';
  const left = Math.max(0, num('petTreatDay') - (todayHalves().treats || 0));
  return `<div class="ptreats"><span><img class="pix" src="art/icons/treat.png" alt="" width="24" height="24" onerror="this.remove()"> ${n} treat${n > 1 ? 's' : ''}</span>${left ? `<button class="ghost" data-pettreat>Give ${esc(pet.name || 'it')} a treat</button>` : `<span class="sub">${esc(pet.name || 'Your pet')} has had enough treats today.</span>`}</div>`;
}
// The stable on the Pets screen: everyone at home, the find waiting for room. Swapping happens in town.
function stableCard(p, pet) {
  if (!p.list.length) return '';
  const slots = Math.max(1, num('petSlots'));
  const rest = p.list.filter(x => x !== pet);
  const kid = isKid();
  return `<div class="card pstablecard"><header><h2>Stable</h2><span class="sub">${p.list.length} / ${slots}</span></header><div class="body">
    ${rest.length ? `<div class="pstable">${rest.map(x => `<div class="pslot">${petSprite(x, 64)}<b>${esc(petName(x))}</b>${x.stage ? `<span class="sub">${esc(kindStage(x))}</span>` : ''}</div>`).join('')}</div>` : ''}
    ${p.wait ? `<p class="pwait">${findIco(p.wait.kind)}<span>${esc(waitText(p.wait))}</span>${giveBtn('wait')}</p>` : ''}
    ${giftRows(p)}
    <p class="sub">${rest.length ? (kid ? 'Visit a Stable in any town to swap who comes with you.' : 'Swap your companion, change colours or let a pet go at the Stable in any town.') : 'More friends are out there. Explore, open the weekly cache and finish big quests to find them.'}</p>
  </div></div>`;
}
const findName = kind => (kind === 'dragon' ? 'a dragon egg' : 'a shy ' + KINDS[kind].baby);
const FIND_ICON = { dragon: 'egg_dragon', wolf: 'find_wolf', cat: 'find_cat' };
const findIco = kind =>
  FIND_ICON[kind] ? `<img class="pix" src="art/icons/${FIND_ICON[kind]}.png" alt="" width="40" height="40">` : '';
const waitText = w =>
  `${findName(w.kind)[0].toUpperCase() + findName(w.kind).slice(1)} is waiting for room in your stable.`;
function halfHint(pet, d, max) {
  const nm = esc(pet.name || 'Your pet');
  if (d.real < max && d.play < max) return 'Hearts come from real-life quests. Paw prints come from adventures.';
  if (d.real < max) return `${nm} would love some real-life quests with you.`;
  if (d.play < max) return `${nm} wants to go adventuring.`;
  return `${nm} had a wonderful day with you.`;
}
function warmBlock(pet, hatchable) {
  const need = opts().warm,
    w = Math.min(pet.warm || 0, need);
  if (hatchable)
    return `<div class="row pacts"><button class="big" data-pethatch="${esc(pet.id)}">${pet.kind === 'dragon' ? 'It’s hatching!' : 'It’s coming out!'}</button></div>`;
  return `<p>${pet.kind === 'dragon' ? 'Keep the egg warm' : 'Help it feel safe'}: <b>${w} / ${need}</b> hearts</p><div class="bar pbar"><i style="width:${(100 * w) / need}%"></i></div>`;
}
// Growing up: one tile per stage from Baby on. Past stages show the sprite, the current one is outlined,
// later ones are silhouettes with the level they need.
function growBlock(pet, g, kid) {
  const tiles = STAGES.slice(1)
    .map((st, i) => {
      const n = i + 1,
        now_ = n === pet.stage,
        past = n < pet.stage;
      const spr = petSprite({ ...pet, stage: n }, 56, { sil: !past && !now_ });
      const lab = past || now_ ? st.n : n === pet.stage + 1 && g.ok ? 'Ready!' : `Lv ${showLv(st.lv)}`;
      return `<div class="ptile${now_ ? ' now' : past ? ' past' : ' later'}">${spr}<span>${esc(lab)}</span></div>`;
    })
    .join('');
  let line = '',
    act = '';
  if (!g.next) line = `${esc(pet.name)} is fully grown. Bond keeps growing: ${pet.bond || 0} hearts in all.`;
  else {
    const into = `${g.next.n.toLowerCase()} ${KINDS[pet.kind].n.toLowerCase()}`;
    const have = Math.min(pet.bond || 0, g.next.bond);
    if (g.ok) {
      line = `${esc(pet.name)} is ready to grow into ${/^[aeiou]/.test(into) ? 'an' : 'a'} ${esc(into)}!`;
      act = `<div class="row pacts"><button class="big pgrowbtn" data-petgrow>Grow up!</button></div>`;
    } else if (!g.bond) line = `Ready to grow at level ${showLv(g.next.lv)}`;
    else
      line =
        `${have} of ${g.next.bond} to grow into ${/^[aeiou]/.test(into) ? 'an' : 'a'} ${esc(into)}` +
        (g.lv && !kid ? ` <span class="sub">(and level ${showLv(g.next.lv)})</span>` : '');
  }
  return `<div class="pgrow"><h3>Growing up</h3><div class="ptiles">${tiles}</div><p class="pgline">${line}</p>${act}</div>`;
}
// Abilities: the kind's trait, what the pet has learned, and the pick when a slot is open.
const ABIL_ICON = {
  travel: 'abil_travel',
  prof: 'abil_prof',
  craft: 'abil_craft',
  loot: 'abil_loot',
  battle: 'abil_battle',
  star: 'abil_star',
};
const abilIcon = a =>
  `<img class="pix" src="art/icons/${ABIL_ICON[a.t] || 'abil_star'}.png" alt="" width="28" height="28">`;
function abilBlock(pet) {
  const tr = TRAITS[pet.kind];
  const learned = liveAbilities(pet);
  const open = needsAbility(pet);
  const next = pet.stage < 3 ? 'Grown' : pet.stage < 4 ? 'Elder' : (pet.abil || []).length < 3 ? '800 hearts' : '';
  return `<div class="pabil"><h3>Abilities</h3>
    <div class="parow trait"><span class="paic">✦</span><div><b>${esc(tr.n)}</b><span class="sub">${esc(tr.d)}</span></div></div>
    ${learned.map(a => `<div class="parow">${abilIcon(a)}<div><b>${esc(a.n)}</b><span class="sub">${esc(abilityText(a, fl()))}</span></div></div>`).join('')}
    ${open ? `<div class="row pacts"><button class="big" data-petabil>Choose a new ability!</button></div>` : next ? `<p class="sub">${learned.length ? 'Another ability' : 'A first ability'} at ${esc(next)}.</p>` : ''}
  </div>`;
}
const fl = () => ({ gather: flag('gather'), craft: flag('craft') });
const offerHtml = (pet, head) =>
  `${head}<div class="poffers">${pet.offer
    .map(id => {
      const a = ABILITIES[id];
      const src = a.from.startsWith('kind:')
        ? `${KINDS[pet.kind].n} only`
        : a.from.startsWith('stat:')
          ? 'From your stats'
          : 'From your profession';
      return `<button class="poffer" data-petlearn="${esc(id)}">${abilIcon(a)}<b>${esc(a.n)}</b><span>${esc(abilityText(a, fl()))}</span><span class="sub">${esc(src)}</span></button>`;
    })
    .join('')}</div>
    <div class="row"><button class="ghost" data-petclose>Later</button></div>`;
// the three offers, kept on the pet until one is picked so they don't change between visits
let abilPet = '';
function openAbilities() {
  const pet = companion(P());
  if (!pet || !needsAbility(pet)) return;
  abilPet = pet.id;
  if (pet.swap || !Array.isArray(pet.offer) || !pet.offer.length || pet.offer.some(id => !ABILITIES[id]?.live)) {
    cancelSwap(pet);
    pet.offer = offerAbilities(pet, state.statXP || {}, state.skill || {}, Math.random, fl());
    save();
  }
  overlay(
    offerHtml(
      pet,
      `<h2>${esc(pet.name)} can learn something new!</h2><p>Pick one. It shows how you play: your best stat, your best profession, and a ${esc(KINDS[pet.kind].n.toLowerCase())} special.</p>`,
    ),
  );
}
// At the Stable: forget one ability for a fresh pick, for gold (paid when the new one is picked)
function openSwap(id) {
  const pet = P().list.find(x => x.id === id);
  if (!pet || !liveAbilities(pet).length) return;
  abilPet = pet.id;
  overlay(`<h2>Teach ${esc(pet.name)} something new</h2><p>Pick the ability to swap. ${esc(pet.name)} then gets three fresh offers. It costs <b>${num('petAbilSwap')} gold</b> when you choose; you have ${(state.gold || 0).toLocaleString()}.</p>
    <div class="poffers">${liveAbilities(pet)
      .map(
        a =>
          `<button class="poffer" data-petforget="${esc(a.id)}">${abilIcon(a)}<b>${esc(a.n)}</b><span>${esc(abilityText(a, fl()))}</span><span class="sub">Swap this one</span></button>`,
      )
      .join('')}</div><div class="row"><button class="ghost" data-petclose>Keep them all</button></div>`);
}
function forgetPick(abilId) {
  const pet = P().list.find(x => x.id === abilPet);
  if (!pet) return closeOverlay();
  if ((state.gold || 0) < num('petAbilSwap')) return toast(`That costs ${num('petAbilSwap')} gold. Quests pay gold!`);
  startSwap(pet, abilId, state.statXP || {}, state.skill || {}, Math.random, fl());
  if (!pet.offer?.length) {
    cancelSwap(pet);
    return toast('There is nothing new to learn right now');
  }
  save();
  overlay(
    offerHtml(
      pet,
      `<h2>Instead of ${esc(ABILITIES[abilId].n)}…</h2><p>Pick one for ${num('petAbilSwap')} gold, or keep things as they are.</p>`,
    ),
  );
}
function pickAbility(id) {
  const pet = P().list.find(x => x.id === abilPet) || companion(P());
  if (!pet) return closeOverlay();
  if (pet.swap) {
    const cost = num('petAbilSwap');
    if ((state.gold || 0) < cost) return toast(`That costs ${cost} gold. Quests pay gold!`);
    const r = finishSwap(pet, id);
    if (!r) return closeOverlay();
    state.gold = Math.max(0, (state.gold || 0) - cost);
    save();
    closeOverlay();
    return toast(`${pet.name} learned ${r.to.n} instead of ${r.from.n} (−${cost} gold)`);
  }
  const a = learnAbility(pet, id);
  if (!a) return closeOverlay();
  save();
  closeOverlay();
  toast(`${pet.name} learned ${a.n}!`);
}
// The intro: three steps that teach the game (a real-life quest, a trip on the map, a game), then the pick.
const INTRO_TIP = {
  real: 'Do any real-life quest on your board: a chore, some reading, practice. Real-life quests give Stars ★ for real rewards, and Action Points (AP) for the map.',
  map: 'Open the Map and set out for a place next door. Roads cost AP; your first trip is on us. Steps and quests earn more AP later.',
  play: 'Something is peeking out of the hedge! Play a quick game to coax it out. The same games are how you fight monsters.',
};
// the starter quest's own picture (art/town/hedgerow.png); it goes away quietly if the file is missing
const HEDGEROW =
  '<div class="phedge"><img class="pix" src="art/town/hedgerow.png" alt="" onerror="this.parentNode.remove()"></div>';
function starterCard(p) {
  const need = starterNeed(),
    n = Math.min(+p.sq || 0, need);
  const ready = starterReady(p, need);
  const st = introStep(p);
  const steps = INTRO.map(
    (x, i) =>
      `<li class="${i < n ? 'done' : i === n ? 'now' : ''}"><i>${i < n ? '✓' : i + 1}</i><span>${esc(x.n)}</span></li>`,
  ).join('');
  let act = '';
  if (ready) act = '<div class="row"><button class="big" data-petlook>Look in the hedgerow</button></div>';
  else if (st?.id === 'play') act = '<div class="row"><button class="big" data-petcoax>Coax it out</button></div>';
  else if (st?.id === 'map') act = '<div class="row"><a class="btnlink" href="#map">Open the Map</a></div>';
  return `<div class="card pstart">${HEDGEROW}<header><img class="pix" src="art/icons/herb.png" alt="" width="24" height="24"><h2>A sound in the hedgerow</h2></header><div class="body">
    <p>${ready ? 'It came out! Go and see who it is.' : 'Something is rustling in the hedgerow by your home. Three things will help it feel brave enough to meet you.'}</p>
    <ol class="pintro">${steps}</ol>
    ${st ? `<p class="ptip">${esc(INTRO_TIP[st.id])}</p>` : ''}
    ${act}
  </div></div>`;
}

// ---------- the board line and header chip ----------
let boardCard = null;
function renderBoardLine() {
  if (!boardCard) {
    const col = document.querySelector('#v-board .grid > div:nth-child(2)');
    if (!col) return;
    boardCard = document.createElement('a');
    boardCard.className = 'card petline';
    boardCard.href = '#pets';
    col.prepend(boardCard);
  }
  const p = on_() ? P() : null;
  const line = p && boardLine(p);
  boardCard.hidden = !line;
  if (line) boardCard.innerHTML = `<div class="body">${line}</div>`;
}
function boardLine(p) {
  const t = boardText(p);
  if (!t) return '';
  const pet = companion(p);
  if (!pet) {
    const ready = starterReady(p, starterNeed());
    return ready
      ? `<b>${esc(t)}</b> <span class="sub">Tap to look.</span>`
      : `<b>A sound in the hedgerow</b> <span class="sub">${esc(t.replace('A sound in the hedgerow: ', ''))}</span>`;
  }
  return `${petSprite(pet, 40)}<span>${esc(t)}</span>`;
}
// the same line as plain text (kid mode's board escapes it itself)
function boardText(p) {
  const pet = companion(p);
  if (!pet) {
    if (p.starter === 2) return '';
    const need = starterNeed();
    const st = introStep(p);
    return starterReady(p, need) || !st
      ? 'Something is rustling in the hedgerow!'
      : `A sound in the hedgerow: ${st.n.toLowerCase()} (step ${Math.min(+p.sq || 0, need) + 1} of ${need})`;
  }
  const d = todayHalves(),
    max = num('petHalf');
  const nm = petName(pet);
  if (readyToHatch(pet, opts().warm)) return readyNote(pet).replace(' Open Pets', '');
  if (canGrow(pet, level()).ok) return `${nm} is ready to grow up!`;
  if (needsAbility(pet)) return `${nm} can learn a new ability!`;
  if (pet.pick) return `${nm} would like new colours`;
  if (pet.stage === 0) return `${nm} is warming up: ${Math.min(pet.warm || 0, opts().warm)} / ${opts().warm} hearts`;
  if (d.real < max) return `${nm} would love a real-life quest`;
  if (d.play < max) return `${nm} wants to go adventuring`;
  return `${nm} had a wonderful day`;
}

// ---------- full-screen moments: the starter choice, hatching, playing ----------
let ov = null,
  playTok = null;
function overlay(html) {
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'petOverlay';
    ov.hidden = true;
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    document.body.append(ov);
  }
  ov.innerHTML = `<div class="pw">${html}</div>`;
  ov.hidden = false;
  document.body.classList.add('townopen');
  ov.scrollTop = 0;
  const f = ov.querySelector('input,button');
  if (f) f.focus();
}
function closeOverlay() {
  playTok = null;
  // a swap left half-done costs nothing and changes nothing
  const sw = state.pets?.list?.find(x => x.swap);
  if (sw) {
    cancelSwap(sw);
    save();
  }
  if (!ov) return;
  ov.hidden = true;
  ov.innerHTML = '';
  // the Stable's colour picker opens over a town: keep the town's scroll lock
  if (!document.getElementById('town') || document.getElementById('town').hidden)
    document.body.classList.remove('townopen');
  render();
}
function openStarter() {
  const p = P();
  if (!starterReady(p, starterNeed())) return;
  overlay(`${HEDGEROW}<h2>A sound in the hedgerow</h2><p>You part the leaves. Three little faces look back at you. Who will come home with you?</p>
    <div class="pchoose">${KIND_IDS.map(k => {
      const K = KINDS[k];
      return `<button class="pkind" data-petpick="${k}">${petSprite({ kind: k, stage: 0 }, 96)}<b>${esc(K.n)}</b><span class="sub">${k === 'dragon' ? 'A warm, speckled egg' : 'A shy ' + esc(K.baby)}</span></button>`;
    }).join('')}</div>
    <div class="row"><button class="ghost" data-petclose>Not yet</button></div>`);
}
function openHatch(id) {
  const p = P(),
    pet = p.list.find(x => x.id === id);
  if (!pet || !readyToHatch(pet, opts().warm)) return;
  const K = KINDS[pet.kind],
    egg = pet.kind === 'dragon';
  const suggest = K.names[Math.floor(Math.random() * K.names.length)];
  // the drawn moment (the egg cracks, the pup or kitten comes out) where the strip is there; else the still wobbles
  const strip = petHatch(pet.kind, pet.pal ?? 'base');
  const before = strip
    ? `<span class="petspr art" style="width:160px;height:160px" role="img" aria-label="${esc(stageName(pet))}"><b class="pethatch" style="background-image:url(${strip.url});background-size:${strip.n * 100}% 100%;animation-timing-function:steps(${strip.n}, jump-none)"></b></span>`
    : petSprite(pet, 160, { cls: 'wobble' });
  overlay(`<div class="phatch">
      <div class="pmoment">${before}</div>
      <div class="pmoment after">${petSprite({ ...pet, stage: 1 }, 160, { cls: 'pop' })}</div>
    </div>
    <h2 class="pcap">${egg ? 'The egg cracks open… a baby dragon!' : `The ${esc(K.baby)} comes out to say hello!`}</h2>
    <form id="petNameForm" class="pname"><label>What will you call your ${esc(K.n.toLowerCase())}?<input id="petNameIn" maxlength="20" autocomplete="off" value="${esc(suggest)}"></label>
    <div class="row"><button class="big" type="submit">Welcome home!</button></div></form>`);
  $('petNameForm').dataset.pet = id;
  const inp = $('petNameIn');
  inp.select();
}
// Growing up: old sprite, a flash, the new one, then the free colour pick.
function openGrow() {
  const pet = companion(P());
  if (!pet) return;
  const r = grow(pet, level());
  if (!r) return;
  save();
  const into = `${STAGES[r.to].n.toLowerCase()} ${KINDS[pet.kind].n.toLowerCase()}`;
  feed(`watched ${pet.name} grow into ${/^[aeiou]/.test(into) ? 'an' : 'a'} ${into}`, 0);
  overlay(`<div class="phatch pgrowing">
      <div class="pmoment">${petSprite({ ...pet, stage: r.from }, 160, { cls: 'wobble' })}</div>
      <div class="pflash"></div>
      <div class="pmoment after">${petSprite(pet, 160, { cls: 'pop' })}</div>
    </div>
    <h2 class="pcap">${esc(pet.name)} grew into ${/^[aeiou]/.test(into) ? 'an' : 'a'} ${esc(into)}!</h2>
    <div class="pafter">${pet.pick ? palPicker(pet, true) : '<div class="row"><button class="big" data-petclose>Hooray!</button></div>'}</div>`);
}
// Colour picker: every unlocked palette shown on the pet itself. Free right after growing, gold otherwise.
let colourPet = '';
function palPicker(pet, free) {
  colourPet = pet.id;
  const cost = num('petRecolour');
  const pals = petPals(pet);
  const head = free
    ? `<p>${pet.stage >= 2 && pet.pick ? 'New colours unlocked! ' : ''}Pick ${esc(pet.name)}'s colours. This one's free.</p>`
    : `<p>Changing colours costs <b>${cost} gold</b>. You have ${(state.gold || 0).toLocaleString()}.</p>`;
  return `${head}<div class="ppals">${pals
    .map(
      x =>
        `<button class="ppal${x.id === pet.pal ? ' on' : ''}" data-petpal="${esc(x.id)}" aria-pressed="${x.id === pet.pal}">${petSprite(pet, 88, { pal: x.id })}<b>${esc(x.n)}</b>${x.c ? `<span class="pdots">${x.c.map(c => `<i style="background:${c}"></i>`).join('')}</span>` : '<span class="pdots sub">as found</span>'}</button>`,
    )
    .join('')}</div>
    <div class="row"><button class="ghost" data-petpal="${esc(pet.pal || 'base')}">${free ? 'Keep these colours' : 'Close'}</button></div>`;
}
function openColours(id) {
  const p = P(),
    pet = (id && p.list.find(x => x.id === id)) || companion(p);
  if (!pet || !pet.stage || petPals(pet).length < 2) return;
  overlay(`<h2>${esc(pet.name)}'s colours</h2>${palPicker(pet, !!pet.pick)}`);
}
function pickPal(id) {
  const p = P(),
    pet = p.list.find(x => x.id === colourPet) || companion(p);
  if (!pet) return closeOverlay();
  const keep = id === pet.pal;
  const r = choosePalette(pet, id, state.gold || 0, num('petRecolour'));
  if (!r.ok) {
    toast(r.why === 'gold' ? `That costs ${r.cost} gold. Quests pay gold!` : 'Those colours are not unlocked yet');
    return;
  }
  if (r.cost) state.gold = Math.max(0, (state.gold || 0) - r.cost);
  save();
  closeOverlay();
  if (!keep) toast(`${pet.name} looks wonderful in ${palette(pet.kind, id).n}!${r.cost ? ` (−${r.cost} gold)` : ''}`);
}
function openPlay() {
  const pet = companion(P());
  if (!pet || !pet.stage || typeof MINIGAMES === 'undefined') return;
  const games = MINIGAMES.filter(g => typeof g === 'function');
  if (!games.length) return;
  const tok = {};
  playTok = tok;
  overlay(
    `<div class="pplay"><div class="ptop">${petSprite(pet, 64)}<h2>${esc('Playing with ' + pet.name)}</h2><button class="ghost" data-petclose>Done</button></div><div class="mg" id="petMg"></div><p class="sub" id="petPlayMsg"></p></div>`,
  );
  const g = games[Math.floor(Math.random() * games.length)];
  try {
    g($('petMg'), state.prefs?.math || 'medium', win => {
      if (playTok !== tok) return;
      const r = playHeart('play');
      const m = $('petPlayMsg');
      if (!m) return;
      m.innerHTML = `${win ? `${esc(pet.name)} loved that!` : `${esc(pet.name)} had fun anyway!`} ${r && r.got ? '+1 ♥' : 'The adventure hearts are full for today.'} <button data-petplay>Play again</button>`;
    });
  } catch (e) {
    console.error('pet play game failed', e);
    closeOverlay();
  }
}

// ---------- the intro ----------
// After the first step: enough AP in the pool for the cheapest road from here (the first trip is a gift).
function introAP() {
  const m = state.map;
  if (!m || m.to || typeof ROADS === 'undefined') return 0;
  const lens = ROADS.filter(r => r[0] === m.at || r[1] === m.at).map(r => +r[2] || 0);
  if (!lens.length) return 0;
  const need = Math.min(...lens) - (+m.ap || 0);
  if (need <= 0) return 0;
  m.ap = Math.round(((+m.ap || 0) + need) * 10) / 10;
  return Math.round(need * 10) / 10;
}
// The third step: one mini-game, win or lose, coaxes the find out.
function openCoax() {
  const p = P();
  if (introStep(p)?.id !== 'play' || typeof MINIGAMES === 'undefined') return;
  const games = MINIGAMES.filter(g => typeof g === 'function');
  if (!games.length) return;
  const tok = {};
  playTok = tok;
  overlay(
    `<div class="pplay"><div class="ptop"><h2>Coax it out</h2><button class="ghost" data-petclose>Later</button></div><p class="sub">Win or lose, a friendly game shows it you're kind. This is how battles work too.</p><div class="mg" id="petMg"></div><p class="sub" id="petPlayMsg"></p></div>`,
  );
  const g = games[Math.floor(Math.random() * games.length)];
  try {
    g($('petMg'), state.prefs?.math || 'medium', win => {
      if (playTok !== tok) return;
      if (starterStep(P(), 'play')) save();
      const m = $('petPlayMsg');
      if (m)
        m.innerHTML = `${win ? 'Well played!' : 'Good try!'} The leaves part… <button class="big" data-petlook>Look in the hedgerow</button>`;
    });
  } catch (e) {
    console.error('coax game failed', e);
    closeOverlay();
  }
}

// ---------- finds from the world (P3) ----------
const later_ = fn => setTimeout(fn, 2500); // after the battle's own result toast
const hereRegion = () => (typeof PLACE !== 'undefined' && PLACE[state.map?.at]?.r) || '';
const findOpts = () => {
  const o = {};
  for (const k of ['petFindDiscover', 'petFindCache', 'petFindBoss', 'petFindBattle', 'petGuard']) o[k] = num(k);
  o.mul = findMul(P());
  return o;
};
// One eligible event: maybe a find. Returns the words for the toast, or ''.
function tryFind(source, place = state.map?.at || '') {
  if (!on_()) return '';
  const p = P();
  const kind = rollFind(p, source, Math.random, findOpts());
  if (!kind) {
    save();
    return '';
  }
  const r = (typeof PLACE !== 'undefined' && PLACE[place]?.r) || hereRegion();
  const got = takeFind(p, kind, { at: now(), place, how: source, r }, Math.max(1, num('petSlots')));
  save();
  render();
  if (!got) return '';
  feed(`found ${findName(kind)}`, 0);
  if (got.wait) return `You found ${findName(kind)}! Your stable is full, so it will wait until there's room.`;
  return got.pet.id === p.out
    ? `You found ${findName(kind)}! Do quests and adventure together so it comes out.`
    : `You found ${findName(kind)}! It's waiting in your stable. Swap at a town's Stable.`;
}

// Traits and abilities on a battle win: the dragon's Hoard gold, the wolf's Tracker, the cat's Lucky, Pack hunter.
function battleBonus(e) {
  if (!on_()) return;
  const p = P(),
    pet = companion(p);
  if (!pet || !pet.stage) return;
  const M = typeof MONSTERS !== 'undefined' ? MONSTERS[e?.monster] : null;
  const gold = hoardGold(p, +e?.gold || 0);
  const extra = battleExtras(p, M?.loot || [], gameDay());
  if (!gold && !extra.length) return;
  if (gold) state.gold = (state.gold || 0) + gold;
  const got = {};
  extra.forEach(k => (got[k] = (got[k] || 0) + 1));
  const { left } = extra.length ? lootToPack(got) : { left: {} };
  const kept = Object.entries(got)
    .map(([k, n]) => [k, n - (left?.[k] || 0)])
    .filter(([, n]) => n > 0);
  save();
  const bits = [
    ...(gold ? [`+${gold} gold`] : []),
    ...kept.map(([k, n]) => `+${n} ${typeof MATS !== 'undefined' ? MATS[k] || k : k}`),
  ];
  if (bits.length) later_(() => toast(`${petName(pet)} helped: ${bits.join(', ')}`));
}

// ---------- family (P6) ----------
// Other heroes' pets come from their saves (chars), read only. A playdate and a gift are written in the doer's
// own save; the other hero's game picks them up in famSync() the next time it draws.
const others = () =>
  Object.entries(chars || {})
    .filter(([id]) => id !== active)
    .map(([id, c]) => ({ id, name: c.name || '', pets: c.state?.pets, at: c.state?.map?.at }));
const theirPet = id => (id && chars?.[id] ? pubPet(chars[id].state?.pets) : null);
const mateName = pet => pet.name || 'their ' + KINDS[pet.kind].n.toLowerCase();
// One playdate heart: with a hero who did a real-life quest with you, or who is at the same place on the map.
function tryPlaydate(o, how) {
  if (!on_() || !o) return '';
  const mate = pubPet(o.pets);
  if (!mate || mate.stage < 1) return '';
  const pet = playdate(P(), gameDay(), { id: o.id, name: mate.name }, num('petPlaydate'));
  if (!pet) return '';
  // after a quest the award saves (and Undo takes the whole thing back), so only the other ways save here
  if (how !== 'quest') save();
  if (how !== 'back') feed(`set up a playdate: ${petName(pet)} and ${mateName(mate)}`, 0);
  return `${petName(pet)} had a playdate with ${mateName(mate)}! +1 ♥`;
}
const mateHere = () => {
  const at = state.map?.at;
  return (!state.map?.to && at && others().find(o => o.at === at && (pubPet(o.pets)?.stage || 0) > 0)) || null;
};
// Before every draw: the other half of a playdate someone had with me, gifts for me, and my gifts that were taken.
function famSync() {
  if (!on_() || !active || !chars?.[active]) return;
  const p = P(),
    os = others();
  let dirty = clearGiven(p, active, os) > 0;
  const notes = [];
  const owed = companion(p) ? owedPlaydate(p, active, os, gameDay()) : null;
  if (owed) {
    const t = tryPlaydate(
      os.find(o => o.id === owed.id),
      'back',
    );
    if (t) notes.push(t);
  }
  for (const gift of giftsFor(p, active, os)) {
    const r = takeGift(p, gift, Math.max(1, num('petSlots')));
    if (!r) continue;
    dirty = true;
    notes.push(
      `${gift.name || 'Someone'} gave you ${findName(gift.g.kind)}!${r.wait ? " It will wait until there's room in your stable." : ''}`,
    );
  }
  if (dirty) save();
  if (notes.length) setTimeout(() => toast(notes.join(' · ')), 600);
}
// Who a find can go to: family heroes who have met their first pet (the introduction comes first for everyone)
const giveTargets = () => others().filter(o => o.pets && canFind({ ...o.pets, wait: null, list: o.pets.list || [] }));
function openGive(src) {
  const p = P();
  if (!canGive(p, src)) return;
  const kind = src === 'wait' ? p.wait.kind : p.list.find(x => x.id === src).kind;
  const to = giveTargets();
  overlay(`<div class="ptop">${findIco(kind)}<h2>Give ${esc(findName(kind))} to…</h2><button class="ghost" data-petclose>Not now</button></div>
    ${
      to.length
        ? `<div class="pgive">${to.map(o => `<button class="pkind" data-petgiveto="${esc(o.id)}" data-src="${esc(src)}">${heroSvg(chars[o.id].look, 56, false)}<b>${esc(o.name)}</b><span class="sub">${(o.pets.list || []).length} in their stable</span></button>`).join('')}</div>
    <p class="sub">It moves to their stable the next time they play. Until then you can take it back.</p>`
        : '<p class="sub">Nobody else in the family has met their first pet yet. They need to finish the hedgerow quest first.</p>'
    }`);
}
function doGive(src, to) {
  const p = P(),
    o = others().find(x => x.id === to);
  const g = o && giveFind(p, src, to, now(), Math.max(1, num('petSlots')));
  if (!g) return closeOverlay();
  save();
  feed(`gave ${o.name} ${findName(g.kind)}`, 0);
  closeOverlay();
  toast(`${findName(g.kind)[0].toUpperCase() + findName(g.kind).slice(1)} is on its way to ${o.name}!`);
}
function doTakeBack(id) {
  const r = takeBack(P(), id, Math.max(1, num('petSlots')));
  if (!r) return toast('No room to take it back yet. Let a pet go first.');
  save();
  render();
  toast('You took it back.');
}
// gifts on their way, with a way to change your mind
function giftRows(p) {
  return (p.gifts || [])
    .map(
      g =>
        `<p class="pwait pgift">${findIco(g.kind)}<span>${esc(findName(g.kind)[0].toUpperCase() + findName(g.kind).slice(1))} for ${esc(chars?.[g.to]?.name || 'a family member')}, waiting to be picked up.</span><button class="ghost mini" data-petback="${esc(g.id)}">Take it back</button></p>`,
    )
    .join('');
}
const giveBtn = src => `<button class="ghost mini" data-petgive="${esc(src)}">Give to family</button>`;

// Tricks: little moves of the sprite (pets.css .trick-<id>). Tapping one plays it and makes it the pet's
// show-off trick, the one the family sees on the party list.
// A Grown pet plays its drawn strip once (art/pets_tricks.png) over the still; other stages, and any pet before
// the strips arrive, do the CSS move.
function doTrick(el, id) {
  if (!el || !TRICKS.some(t => t.id === id)) return;
  const url =
    el.dataset.pk && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? petTrickUrl(el.dataset.pk, +el.dataset.ps, id, el.dataset.pp)
      : '';
  if (url) {
    el.querySelector('.pettrick')?.remove();
    const s = document.createElement('b');
    s.className = 'pettrick';
    s.style.backgroundImage = `url(${url})`;
    el.classList.add('tricking');
    el.append(s);
    s.addEventListener('animationend', () => {
      s.remove();
      if (!el.querySelector('.pettrick')) el.classList.remove('tricking');
    });
    return;
  }
  TRICKS.forEach(t => el.classList.remove('trick-' + t.id));
  void el.offsetWidth;
  el.classList.add('trick-' + id);
  setTimeout(() => el.classList.remove('trick-' + id), 1300);
}
function trickBlock(pet) {
  if (!pet.stage) return '';
  if (pet.stage === petArt.meta?.tricks?.stage) loadTrickArt();
  const k = tricksOf(pet),
    nx = nextTrick(pet),
    fav = showTrick(pet);
  return `<div class="sect">Tricks</div>
    ${k.length ? `<div class="ptricks">${k.map(t => `<button class="ptrick${fav && fav.id === t.id ? ' on' : ''}" data-pettrick="${t.id}" aria-pressed="${!!fav && fav.id === t.id}">${esc(t.n)}</button>`).join('')}</div>` : ''}
    <p class="sub">${k.length ? `Tap a trick to see it. The last one you tap is the one ${esc(pet.name)} shows the family.` : ''} ${nx ? `Next trick, ${esc(nx.n)}, at ${nx.bond} hearts (${pet.bond || 0} so far).` : `${esc(pet.name)} knows every trick!`}</p>`;
}
// a hero's pet on the Family party list: tap it to see its trick
function memberPet(id) {
  if (!on_()) return '';
  const mine = id === active,
    pet = mine ? companion(P()) : theirPet(id);
  if (!pet) return '';
  const t = showTrick(pet),
    n = tricksOf(pet).length;
  if (t && pet.stage === petArt.meta?.tricks?.stage) loadTrickArt();
  const nm =
    pet.name || (pet.stage === 0 ? (pet.kind === 'dragon' ? 'A dragon egg' : 'A shy ' + KINDS[pet.kind].baby) : '');
  return `<button class="fpet" data-petshow="${t ? t.id : ''}" ${t ? '' : 'disabled'}>${petSprite(pet, 40)}<span><b>${esc(nm)}</b><span class="sub">${pet.stage ? esc(kindStage(pet)) + ' · ' : ''}${pet.bond || 0} hearts${n ? ` · ${n} trick${n > 1 ? 's' : ''}` : ''}${t ? ` · tap for ${esc(t.n)}` : ''}</span></span></button>`;
}

// ---------- the Stable: a building in every town (shop.js SHOPS.stable, drawn here) ----------
function stableSheet() {
  if (!on_()) return '<p class="sub">Pets aren\'t switched on yet.</p>';
  const p = P(),
    kid = isKid(),
    slots = Math.max(1, num('petSlots'));
  if (!p.list.length)
    return `<p class="sub">Your stable is empty. ${p.starter === 2 ? '' : 'Something is rustling in the hedgerow at home: finish real-life quests to meet it.'}</p>`;
  const cost = num('petRecolour');
  const rows = p.list
    .map(x => {
      const out = x.id === p.out;
      let btns = out
        ? '<button disabled>With you</button>'
        : `<button data-petout="${esc(x.id)}" ${x.rel ? 'disabled' : ''}>Take out</button>`;
      if (x.stage && petPals(x).length > 1)
        btns += `<button class="ghost" data-petcolours="${esc(x.id)}">Colours</button>`;
      if (liveAbilities(x).length) btns += `<button class="ghost" data-petswap="${esc(x.id)}">Swap an ability</button>`;
      if (canGive(p, x.id)) btns += giveBtn(x.id);
      if (x.rel) btns += '<span class="sub">Waiting for a grown-up</span>';
      else if (canLetGo(p, x.id))
        btns += armBtn(
          'petgo:' + x.id,
          kid ? 'Ask to let go' : 'Let go',
          kid ? 'Tap again to ask' : 'Tap again to let go',
        );
      return `<div class="srow pstrow${out ? ' on' : ''}">${petSprite(x, 44)}<div class="si"><b>${esc(petName(x))}</b><span>${x.stage ? esc(kindStage(x)) + ' · ' : ''}${x.bond || 0} hearts${x.found?.r && REGION?.[x.found.r] ? ` · found in ${esc(REGION[x.found.r].n)}` : ''}</span></div><div class="pstbtns">${btns}</div></div>`;
    })
    .join('');
  return `<div class="sect">Your pets (${p.list.length} / ${slots})</div>${rows}
    ${p.wait ? `<p class="pwait">${findIco(p.wait.kind)}<span>${esc(waitText(p.wait))} Let a pet go to make room, or give this one to someone in the family.</span>${giveBtn('wait')}</p>` : ''}
    ${giftRows(p)}
    <p class="sub">The pet that's with you bonds, grows and helps on adventures. Changing colours costs ${cost} gold; swapping an ability costs ${num('petAbilSwap')}. ${kid ? 'Letting a pet go needs a grown-up to say yes.' : `Letting a pet go gives ${num('petLetGo')} treats.`}</p>`;
}
function takeOut(id) {
  const p = P();
  const pet = swapOut(p, id);
  if (!pet) return;
  save();
  render();
  toast(`${petName(pet)} comes with you now`);
}
function giveTreat() {
  const p = P();
  const pet = feedTreat(p, gameDay(), num('petTreatDay'));
  if (!pet) return toast('No more treats today');
  save();
  render();
  toast(`${petName(pet)} loved the treat! +1 ♥`);
}
// Letting go: a grown-up's hero uses the two-tap button and gets Undo; a kid's hero asks a grown-up first.
function doLetGo(id) {
  const p = P(),
    pet = p.list.find(x => x.id === id);
  if (!pet || !canLetGo(p, id)) return;
  if (isKid()) return askRelease(pet);
  withUndo(() => {
    const r = letGo(p, id, num('petLetGo'), Math.max(1, num('petSlots')));
    if (!r) return;
    toast(
      `${petName(r.pet)} went off to a happy new home. +${r.treats} treats.${r.moved ? ` ${findName(r.moved.kind)[0].toUpperCase() + findName(r.moved.kind).slice(1)} moved in!` : ''}`,
    );
    save();
    render();
  });
}
// asks/{id} with kind 'release' (firestore.rules); a grown-up answers it in the Treasure inbox
function askRelease(pet) {
  pet.rel = 1;
  save();
  render();
  const a = {
    uid: me.uid,
    cid: active,
    by: profile.name,
    kind: 'release',
    ref: pet.id,
    name: `to let ${pet.name || findName(pet.kind)} go`,
    icon: '🐾',
    stars: 0,
    status: 'asked',
    at: lab ? now() : Date.now(),
  };
  if (lab) {
    // test mode has no grown-up: answer at once as if one said yes
    const r = settleRelease(P(), { ...a, id: 'lab' + Date.now(), status: 'given' }, num('petLetGo'), num('petSlots'));
    save();
    render();
    toast(
      r?.gone ? `${petName(r.gone.pet)} went off to a happy new home (test mode: a grown-up would say yes first).` : '',
    );
    return;
  }
  toast(`Asked a grown-up about letting ${petName(pet)} go`);
  addDoc(collection(fs, 'asks'), a).catch(err => {
    delete pet.rel;
    save();
    render();
    toast('Could not ask: ' + (err.code || 'error'));
  });
}
// answered let-go requests for the hero being played, settled once each
let releases = [];
function settleReleases() {
  if (!on_() || lab) return;
  const p = P();
  let changed = false;
  for (const a of releases) {
    if (a.cid !== active) continue;
    const r = settleRelease(p, a, num('petLetGo'), Math.max(1, num('petSlots')));
    if (!r) continue;
    changed = true;
    if (r.gone)
      toast(`A grown-up said yes: ${petName(r.gone.pet)} went off to a happy new home. +${r.gone.treats} treats.`);
    else if (r.kept) toast(`${petName(r.kept)} is staying with you.`);
  }
  if (changed) {
    save();
    render();
  }
}

// For kid mode's board: one line about the companion, or null (kid.js reads it).
// the same line as the board's pet card, for the Pet quest type card (plan 35)
export const petBoardHtml = () => (on_() ? boardLine(P()) : '');
export function petBoardLine() {
  if (!on_()) return null;
  const p = P();
  const html = boardLine(p);
  if (!html) return null;
  const pet = companion(p);
  return { sprite: pet ? petSprite(pet, 40) : '', text: boardText(p) };
}

// ---------- Admin ----------
const ADMIN_FIELDS = [
  ['petHalf', 'Hearts a day from each half', 0, 20],
  ['petWarm', 'Hearts to hatch a find', 1, 60],
  ['petAwayDays', 'Days away before the welcome-back bonus', 1, 30],
  ['petRecolour', 'Gold to change colours later', 0, 1000],
  ['petFindDiscover', 'Find chance on discovering a place (%)', 0, 100],
  ['petFindCache', 'Find chance on the weekly cache (%)', 0, 100],
  ['petFindBoss', 'Find chance on a boss step or finished book (%)', 0, 100],
  ['petFindBattle', 'Find chance on a battle won (%)', 0, 100],
  ['petGuard', 'A find is certain by this many tries', 1, 100],
  ['petSlots', 'Pets the stable holds', 1, 12],
  ['petLetGo', 'Treats for letting a pet go', 0, 20],
  ['petTreatDay', 'Treats a pet can eat a day', 0, 10],
  ['petStarCap', 'Bonus Stars from pets a day (all pets together)', 0, 3],
  ['petAbilSwap', 'Gold to swap an ability at the Stable', 0, 2000],
  ['petPlaydate', 'Playdate hearts a day (0 turns playdates off)', 0, 3],
  ['petCookTreat', 'Treats a day from cooking a real recipe', 0, 5],
];
function renderAdmin(body) {
  if (body.dataset.drawn) {
    ADMIN_FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-petset="${k}"]`);
      if (i && document.activeElement !== i) i.value = num(k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">Starting values for pets. Turn pets on in Features. Bond never goes down; these only change how fast it grows.</p>
    <label class="check"><input type="checkbox" data-petstars ${settings.petStars === false ? '' : 'checked'}> Pets can give bonus Stars (a few abilities give +1 Star on a real-life quest)</label>
    ${ADMIN_FIELDS.map(([k, t, lo, hi]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="1" data-petset="${k}" value="${num(k)}"></label>`).join('')}`;
}

// ---------- Test lab ----------
const LAB_HTML = `<p class="sub">Turn on Pets for this tab under Features first.</p>
  <div class="row">${KIND_IDS.map(k => `<button class="ghost" data-labact="petFind-${k}">Find a ${k}</button>`).join('')}</div>
  <div class="row"><button class="ghost" data-labact="petStarter">Starter quest ready</button><button class="ghost" data-labact="petWarm">Ready to hatch</button></div>
  <div class="row"><button class="ghost" data-labact="petReal">+10 real-life hearts</button><button class="ghost" data-labact="petPlay">+10 adventure hearts</button><button class="ghost" data-labact="petStage">Jump a stage</button></div>
  <div class="row"><button class="ghost" data-labact="petGrowReady">Ready to grow</button><button class="ghost" data-labact="petPal">Free colour pick</button></div>
  <div class="row"><button class="ghost" data-labact="petFindNext">Next chance finds a pet</button><button class="ghost" data-labact="petFill">Fill the stable</button><button class="ghost" data-labact="petTreats">+3 treats</button></div>
  <div class="row"><button class="ghost" data-labact="petAbil">Open an ability slot</button><button class="ghost" data-labact="petAbilClear">Forget abilities</button></div>
  <div class="row"><button class="ghost" data-labact="petDay">Clear today's hearts</button><button class="ghost" data-labact="petSwap">Next companion</button><button class="ghost" data-labact="petClear">Clear pets</button></div>`;
function labActs() {
  KIND_IDS.forEach(k =>
    labAct('petFind-' + k, labDo =>
      labDo(() => {
        const p = P();
        newPet(p, k, { at: now(), place: state.map?.at, how: 'lab' });
        p.starter = 2;
      }, `Found a ${k}`),
    ),
  );
  labAct('petStarter', labDo =>
    labDo(() => {
      const p = P();
      p.list = [];
      p.out = null;
      p.starter = 1;
      p.sq = starterNeed();
    }, 'The hedgerow is rustling'),
  );
  labAct('petWarm', labDo =>
    labDo(() => {
      const pet = companion(P());
      if (pet && pet.stage === 0) pet.warm = Math.max(pet.warm || 0, opts().warm);
    }, 'Ready to hatch (if the companion is a find)'),
  );
  const hearts = half => labDo =>
    labDo(() => addHeart(P(), half, gameDay(), { ...opts(), n: 10, free: true }), '+10 hearts');
  labAct('petReal', hearts('real'));
  labAct('petPlay', hearts('play'));
  labAct('petStage', labDo =>
    labDo(() => {
      const pet = companion(P());
      if (!pet) return;
      if (pet.stage === 0) {
        pet.warm = Math.max(pet.warm || 0, opts().warm);
        hatch(P(), pet.id, pet.name || KINDS[pet.kind].names[0], opts().warm);
      } else stageUp(pet);
    }, 'Jumped a stage'),
  );
  labAct('petGrowReady', labDo =>
    labDo(() => {
      const pet = companion(P());
      const g = pet && canGrow(pet, 0);
      if (g && g.next) pet.bond = Math.max(pet.bond || 0, g.next.bond);
    }, 'Bond is at the next mark (the level still counts)'),
  );
  labAct('petPal', labDo =>
    labDo(() => {
      const pet = companion(P());
      if (pet && pet.stage >= 2) pet.pick = 1;
    }, 'The next colour change is free'),
  );
  labAct('petFindNext', labDo =>
    labDo(() => {
      const p = P();
      if (p.starter !== 2 && !p.list.length) p.starter = 2;
      p.miss = Math.max(0, num('petGuard') - 1);
    }, 'The next discovery, cache, boss step or battle win finds a pet'),
  );
  labAct('petFill', labDo =>
    labDo(() => {
      const p = P();
      p.starter = 2;
      const slots = Math.max(1, num('petSlots'));
      let i = 0;
      while (p.list.length < slots)
        newPet(p, KIND_IDS[i++ % KIND_IDS.length], { at: now(), how: 'lab', r: hereRegion() });
    }, 'The stable is full'),
  );
  labAct('petTreats', labDo =>
    labDo(() => {
      const p = P();
      p.treats = (+p.treats || 0) + 3;
    }, '+3 treats'),
  );
  labAct('petAbil', labDo =>
    labDo(() => {
      const pet = companion(P());
      if (!pet || !pet.stage) return;
      if (pet.stage < 3) while (pet.stage < 3) stageUp(pet);
      else if (pet.stage < 4) stageUp(pet);
      else pet.bond = Math.max(pet.bond || 0, 800);
    }, 'An ability slot is open (if the companion has hatched)'),
  );
  labAct('petAbilClear', labDo =>
    labDo(() => {
      const pet = companion(P());
      if (pet) {
        pet.abil = [];
        delete pet.offer;
      }
    }, 'Abilities forgotten'),
  );
  labAct('petDay', labDo =>
    labDo(() => {
      P().day = { ...freshPets().day, d: gameDay() };
    }, "Cleared today's hearts"),
  );
  labAct('petSwap', labDo =>
    labDo(() => {
      const p = P();
      if (!p.list.length) return;
      const i = p.list.findIndex(x => x.id === p.out);
      p.out = p.list[(i + 1) % p.list.length].id;
    }, 'Swapped companion'),
  );
  labAct('petClear', labDo =>
    labDo(() => {
      state.pets = freshPets();
    }, 'Cleared pets'),
  );
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  onLeave(() => ov && !ov.hidden && closeOverlay());
  stateDefaults({ pets: freshPets() });
  settingDefaults({ ...PET_SETTINGS, petStars: true });
  feature('pets', 'Pets: starter quest, hatching, bond hearts, growing up and the Stable');
  loadPetArt();
  view = addView('pets', 'Pets');
  // the pet stands beside the hero in the scene strip and talks on the kid board's banner (core.js plug-ins)
  sceneActor((size, id) => {
    if (!on_()) return '';
    if (id && id !== active) {
      // another family hero's companion, read from their save (the party scene)
      const theirs = theirPet(id);
      return theirs ? petSprite(theirs, size) : '';
    }
    const pet = companion(P());
    return pet ? petSprite(pet, size, { idle: true }) : '';
  });
  memberExtra(id => memberPet(id));
  onRender(famSync, 'before');
  // and beside the hero's figure on the world map, a little smaller, once it has hatched
  mapActor((w, id) => {
    if (!on_()) return '';
    const pet = id && id !== active ? theirPet(id) : companion(P());
    return pet && pet.stage > 0 ? petMapSprite(pet, w, !!id && id !== active) : '';
  });
  sceneBubble(() => petNudge());
  // the companion's plain bonuses (Crowd-pleaser, the profession abilities) go into fxSum()
  fxSource(() => (on_() ? petFx(P()) : {}));
  onRender(renderPets);
  onRender(renderBoardLine, { view: 'board' });
  headerChip(
    () => {
      const pet = on_() && companion(P());
      if (!pet) return '';
      const d = todayHalves();
      return `<span class="petchip" title="${esc(petName(pet))}">${petSprite(pet, 20)}♥ ${d.real + d.play}</span>`;
    },
    () => {
      const pet = on_() && companion(P());
      if (!pet) return '';
      const d = todayHalves();
      return `${petName(pet)} ${d.real + d.play} hearts today`;
    },
  );

  // real-life quests: one heart each (the welcome-back bonus fills the half), or a step of the starter quest
  let away = false,
    wasReady = false;
  const growReady = () => on_() && canGrow(companion(P()), level()).ok;
  beforeAward(ctx => {
    away = on_() && settings.rested !== false && awayLong(state.last, now(), Math.max(1, num('petAwayDays')));
    wasReady = growReady();
    // the bonus Star (Bookworm's friend, Muse, Good company): real-life quests only, capped a day, Admin switch.
    // A kid's quest that waits for a grown-up's check (treasure.js set ctx.check): the bonus Star waits in it too.
    if (!on_() || settings.petStars === false) return;
    const a = bonusStar(P(), ctx.check ? { ...ctx, stars: ctx.check.stars } : ctx, gameDay(), num('petStarCap'));
    if (a) {
      if (ctx.check) ctx.check.stars += 1;
      else ctx.stars = (+ctx.stars || 0) + 1;
      ctx.notes.push(`${petName(companion(P()))}'s ${a.n} +1 ★${ctx.check ? ' (after the check)' : ''}`);
    }
  });
  afterAward(ctx => {
    const back = away;
    away = false;
    if (!on_()) return;
    const p = P();
    // finds: a boss step (the end of a chain, a finished book) or the weekly cache (board.js names it so)
    const src = ctx.boss ? 'boss' : ctx.txt === 'Weekly cache opened' ? 'cache' : '';
    if (src) {
      const f = tryFind(src);
      if (f) ctx.notes.push(f);
    }
    if (isRealLife(ctx)) {
      if (!p.list.length && p.starter !== 2) {
        if (starterStep(p, 'real')) {
          const ap = introAP();
          ctx.notes.push(`Hedgerow step 1 done!${ap ? ` +${ap} AP for your first trip.` : ''} Next: travel on the map`);
        }
        return;
      }
      const r = addHeart(p, 'real', gameDay(), { ...opts(), fill: back });
      if (r.got) {
        ctx.notes.push(`${petName(r.pet)} +${r.got} ♥${back && r.got > 1 ? ' (welcome back!)' : ''}`);
        if (r.ready) ctx.notes.push(readyNote(r.pet));
      }
    }
    // a real-life quest done with a family hero is a playdate for the two pets (one a day)
    if (isRealLife(ctx) && ctx.party && p.list.length) {
      const t = tryPlaydate(
        others().find(o => heroesIn(ctx.party, chars, active).includes(o.id)),
        'quest',
      );
      if (t) ctx.notes.push(t);
    }
    // a heart or a level-up can make the companion ready to grow
    if (!wasReady && growReady()) ctx.notes.push(`${petName(companion(p))} is ready to grow up! Open Pets`);
  });

  // the adventure half: battles won, places reached (a discovery is an arrival too)
  // and finds: a battle won, a place discovered
  on('battleWin', e => {
    playHeart('battle');
    battleBonus(e);
    const f = tryFind('battle');
    if (f) later_(() => toast(f));
  });
  on('arrive', () => {
    // the intro's second step: any trip on the map
    if (on_() && starterStep(P(), 'map')) {
      save();
      render();
      toast(`${toastTxt ? toastTxt + ' · ' : ''}Hedgerow step 2 done! Something is peeking out. Open Pets`);
      return;
    }
    const r = playHeart('arrive');
    // meeting a family hero's pet at the place you reach is a playdate (one a day)
    const pd = on_() ? tryPlaydate(mateHere(), 'map') : '';
    const bits = [r && r.got ? `${petName(r.pet)} +1 ♥${r.ready ? ' · ' + readyNote(r.pet) : ''}` : '', pd].filter(
      Boolean,
    );
    if (bits.length) toast(`${toastTxt ? toastTxt + ' · ' : ''}${bits.join(' · ')}`);
  });
  // cooking a real recipe bakes a treat (a day's limit in Admin)
  on('cook', () => {
    if (!on_()) return;
    const p = P();
    if (!cookTreat(p, gameDay(), num('petCookTreat'))) return;
    save();
    const pet = companion(p);
    later_(() => toast(`You saved a bite for ${pet ? petName(pet) : 'your pet'}: +1 treat`));
  });
  on('discover', e => {
    const f = tryFind('discover', e?.place);
    if (f) toast(`${toastTxt ? toastTxt + ' · ' : ''}${f}`);
  });

  // gathering and forging with abilities out: an extra material now and then
  on('gather', e => {
    if (!on_()) return;
    const p = P(),
      pet = companion(p);
    const r = gatherExtra(p, e?.mat, gameDay());
    if (!r) return;
    let t;
    if (r.mat === 'treat') {
      p.treats = (+p.treats || 0) + 1;
      t = `${petName(pet)} found a treat!`;
    } else {
      const { left } = lootToPack({ [r.mat]: 1 });
      if (left?.[r.mat]) return;
      t = `${petName(pet)} found 1 more ${typeof MATS !== 'undefined' ? MATS[r.mat] || r.mat : r.mat}!`;
    }
    save();
    later_(() => toast(t));
  });
  on('craft', e => {
    if (!on_()) return;
    const p = P();
    const k = forgeBack(p, e, gameDay());
    if (!k) return;
    const { left } = lootToPack({ [k]: 1 });
    if (left?.[k]) return;
    save();
    render();
    later_(() =>
      toast(`${petName(companion(p))} saved you 1 ${typeof MATS !== 'undefined' ? MATS[k] || k : k} at the forge!`),
    );
  });

  // the Stable in every town (shop.js SHOPS.stable): its sheet is drawn here
  shopExtra('stable', () => stableSheet());
  armAction('petgo', id => doLetGo(id));
  // a kid's let-go requests: settled when a grown-up answers (the Treasure inbox shows them)
  listen(
    'pet requests',
    () => query(collection(fs, 'asks'), where('kind', '==', 'release')),
    snap => {
      releases = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      settleReleases();
    },
  );
  onLoadChar(() => settleReleases());
  // room in the stable (a bigger stable in Admin): the waiting find moves in
  onRender(() => {
    if (!on_() || !state.pets?.wait) return;
    const p = P();
    const pet = settleWait(p, Math.max(1, num('petSlots')));
    if (pet) {
      save();
      toast(`${findName(pet.kind)[0].toUpperCase() + findName(pet.kind).slice(1)} moved into your stable!`);
    }
  }, 'before');

  adminCard('aPets', 'Pets', renderAdmin);
  labCard('Pets', LAB_HTML);
  labActs();

  document.addEventListener('click', e => {
    const b = e.target.closest(
      '[data-petgive],[data-petgiveto],[data-petback],[data-pettrick],[data-petshow],[data-petlook],[data-petpick],[data-pethatch],[data-petplay],[data-petclose],[data-petgrow],[data-petcolours],[data-petpal],[data-petout],[data-pettreat],[data-petabil],[data-petlearn],[data-petcoax],[data-petswap],[data-petforget]',
    );
    if (!b || !on_()) return;
    const D = b.dataset;
    if (D.petout) return takeOut(D.petout);
    if (D.petgive) return openGive(D.petgive);
    if (D.petgiveto) return doGive(D.src, D.petgiveto);
    if (D.petback) return doTakeBack(D.petback);
    if (D.petshow) return doTrick(b.querySelector('.petspr'), D.petshow);
    if (D.pettrick) {
      const pet = companion(P());
      if (!pet) return;
      if (pet.trick !== D.pettrick) {
        pet.trick = D.pettrick;
        save();
        document.querySelectorAll('[data-pettrick]').forEach(x => {
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-pressed', String(x === b));
        });
      }
      return doTrick(view.querySelector('.ppet .petspr'), D.pettrick);
    }
    if ('pettreat' in D) return giveTreat();
    if ('petabil' in D) return openAbilities();
    if ('petcoax' in D) return openCoax();
    if (D.petswap) return openSwap(D.petswap);
    if (D.petforget) return forgetPick(D.petforget);
    if (D.petlearn) return pickAbility(D.petlearn);
    if ('petlook' in D) return openStarter();
    if ('petclose' in D) return closeOverlay();
    if ('pethatch' in D) return openHatch(D.pethatch);
    if ('petplay' in D) return openPlay();
    if ('petgrow' in D) return openGrow();
    if ('petcolours' in D) return openColours(D.petcolours);
    if (D.petpal) return pickPal(D.petpal);
    if (D.petpick) {
      const pet = pickStarter(
        P(),
        D.petpick,
        { at: now(), place: state.map?.at || '', r: hereRegion() },
        starterNeed(),
      );
      if (!pet) return closeOverlay();
      save();
      closeOverlay();
      toast(
        pet.kind === 'dragon'
          ? `You found a dragon egg! Do quests and adventure together to keep it warm.`
          : `A shy ${KINDS[pet.kind].baby} follows you home! Do quests and adventure together so it feels safe.`,
      );
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'petNameForm') return;
    e.preventDefault();
    const name = cleanName($('petNameIn').value);
    if (!name) {
      toast('Give your new friend a name');
      return;
    }
    const pet = hatch(P(), e.target.dataset.pet, name, opts().warm);
    if (!pet) return closeOverlay();
    save();
    feed(`welcomed ${pet.name}, a baby ${KINDS[pet.kind].n.toLowerCase()}`, 0);
    closeOverlay();
    toast(`Welcome home, ${pet.name}!`);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ov && !ov.hidden && !ov.querySelector('#petNameForm')) closeOverlay();
  });
  document.addEventListener('change', e => {
    if (e.target.dataset && 'petstars' in e.target.dataset && isOwner) {
      setSettings({ ...settings, petStars: !!e.target.checked });
      setDoc(doc(fs, 'meta', 'settings'), settings)
        .then(() => toast('Saved'))
        .catch(err => toast('Could not save: ' + (err.code || 'error')));
      return;
    }
    const k = e.target.dataset?.petset;
    if (!k || !isOwner) return;
    const f = ADMIN_FIELDS.find(x => x[0] === k);
    const v = Math.max(f[2], Math.min(f[3], Math.round(+e.target.value) || f[2]));
    e.target.value = v;
    setSettings({ ...settings, [k]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings)
      .then(() => toast('Saved'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  });
}

// what the companion brings to a fight (combat.js asks at the start of a battle), or null
export const petBattleHelp = () => (on_() ? battleHelp(companion(P())) : null);
export { petSprite, petNudge };
