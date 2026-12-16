// Home Quests: Pets: find, raise and bond with companions (docs/PETS.md, stream I).
// P1 "first friend": the starter quest, warming up, the hatch and naming moment, both bond halves,
// the Pets view, a board line, a header chip, Admin numbers and Test lab controls. Behind flag('pets').
// The rules (hearts, limits, hatching) are in pets-rules.js; this file draws them and wires them in.
import { lvlFrom, stateDefaults } from './rules.js';
import {
  KINDS,
  KIND_IDS,
  PET_SETTINGS,
  addHeart,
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
  STAGES,
} from './pets-rules.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  addView,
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
const starterNeed = () => Math.max(1, num('petStarter'));
const level = () => lvlFrom(state.xp).l;
const petName = pet =>
  pet.name || (pet.stage === 0 ? (pet.kind === 'dragon' ? 'Your dragon egg' : 'A shy ' + KINDS[pet.kind].baby) : '');
const on_ = () => flag('pets');

// ---------- the pet's picture ----------
// Placeholder until the Pixel Lab atlas lands (art-src/pets/README.md): the kind's first letter in a
// coloured circle, bigger at each stage, an egg shape for an egg and a peeking circle for a shy foundling.
// Keep every drawing going through petSprite() so the atlas can replace it in one place.
const STAGE_SCALE = [0.6, 0.55, 0.68, 0.84, 1];
function petSprite(pet, size = 80, o = {}) {
  if (!pet) return '';
  const K = KINDS[pet.kind],
    s = Math.round(size * (STAGE_SCALE[pet.stage] ?? 1));
  const shape = pet.stage === 0 ? (pet.kind === 'dragon' ? 'egg' : 'peek') : 'body';
  const label = esc(pet.name || stageName(pet));
  return `<span class="petspr ${shape}${o.cls ? ' ' + o.cls : ''}" style="--pc:${K.c};--ps:${s}px;width:${size}px;height:${size}px" role="img" aria-label="${label}"><i>${pet.stage === 0 && pet.kind === 'dragon' ? '' : K.n[0]}</i></span>`;
}

// ---------- hearts ----------
const heartRow = (n, max, cls) =>
  `<span class="phearts ${cls}" aria-label="${n} of ${max} hearts">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'full' : ''}">♥</i>`).join('')}</span>`;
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

// ---------- the Pets view ----------
let view = null;
function renderPets() {
  const link = document.querySelector('#nav a[href="#pets"]');
  if (link) link.hidden = !on_();
  if (!view) return;
  if (!on_()) {
    view.innerHTML = '<div class="card"><div class="body"><p class="sub">Pets aren\'t switched on yet.</p></div></div>';
    return;
  }
  const p = P(),
    pet = companion(p),
    kid = isKid();
  view.classList.toggle('kidpets', kid);
  let h = '';
  if (!pet) h += starterCard(p);
  else {
    const d = todayHalves(),
      max = num('petHalf');
    const g = canGrow(pet, level());
    const hatchable = readyToHatch(pet, opts().warm);
    h += `<div class="card petmain"><div class="body">
      <div class="petstage">${petSprite(pet, kid ? 200 : 160, { cls: hatchable ? 'wobble' : '' })}</div>
      <div class="petinfo">
        <h2>${esc(petName(pet))}</h2>
        <p class="sub">${esc(stageName(pet))}${pet.stage ? ' ' + esc(KINDS[pet.kind].n.toLowerCase()) : ''}${kid ? '' : ` · ${pet.bond || 0} hearts in all`}</p>
        <div class="phalf"><span class="phl"><img class="pix" src="art/icons/heart.png" alt="" width="20" height="20">Real life</span>${heartRow(Math.min(d.real, max), max, 'real')}</div>
        <div class="phalf"><span class="phl"><img class="pix" src="art/icons/compass.png" alt="" width="20" height="20">Adventure</span>${heartRow(Math.min(d.play, max), max, 'play')}</div>
        <p class="sub">${halfHint(pet, d, max)}</p>
        ${pet.stage === 0 ? warmBlock(pet, hatchable) : growBlock(pet, g, kid)}
        <div class="row">${pet.stage ? `<button data-petplay>${esc('Play with ' + pet.name)}</button>` : ''}</div>
      </div></div></div>`;
  }
  const rest = p.list.filter(x => x !== pet);
  if (rest.length)
    h += `<div class="card"><header><h2>Stable</h2></header><div class="body"><p class="sub">Swap your companion at a town's Stable (coming soon).</p><div class="pstable">${rest
      .map(x => `<div class="pslot">${petSprite(x, 64)}<b>${esc(petName(x))}</b></div>`)
      .join('')}</div></div></div>`;
  view.innerHTML = h;
}
function halfHint(pet, d, max) {
  const nm = esc(pet.name || 'Your pet');
  if (d.real < max && d.play < max)
    return 'Real-life quests fill the first row. Battles, new places and playing together fill the second.';
  if (d.real < max) return `${nm} would love some real-life quests with you.`;
  if (d.play < max) return `${nm} wants to go adventuring.`;
  return `${nm} had a wonderful day with you.`;
}
function warmBlock(pet, hatchable) {
  const need = opts().warm,
    w = Math.min(pet.warm || 0, need);
  if (hatchable)
    return `<div class="row"><button class="big" data-pethatch="${esc(pet.id)}">${pet.kind === 'dragon' ? 'It’s hatching!' : 'It’s coming out!'}</button></div>`;
  return `<p>${pet.kind === 'dragon' ? 'Keep the egg warm' : 'Help it feel safe'}: <b>${w} / ${need}</b> hearts</p><div class="bar pbar"><i style="width:${(100 * w) / need}%"></i></div>`;
}
function growBlock(pet, g, kid) {
  if (!g.next) return '';
  const lvNeed = g.next.lv,
    bondNeed = g.next.bond;
  const pct = Math.min(100, (100 * (pet.bond || 0)) / bondNeed);
  const miss = [g.lv ? `level ${lvNeed}` : '', g.bond ? `${g.bond} more hearts` : ''].filter(Boolean).join(' and ');
  return `<p class="sub">Next: <b>${esc(g.next.n)}</b>${kid ? '' : ` at level ${lvNeed} and ${bondNeed} hearts`}</p><div class="bar pbar"><i style="width:${pct}%"></i></div><p class="sub">${g.ok ? `Ready to grow! (Growing up arrives in a coming update.)` : `Needs ${miss}.`}</p>`;
}
function starterCard(p) {
  const need = starterNeed(),
    n = Math.min(+p.sq || 0, need);
  const ready = starterReady(p, need);
  return `<div class="card pstart"><header><img class="pix" src="art/icons/herb.png" alt="" width="24" height="24"><h2>A sound in the hedgerow</h2></header><div class="body">
    <p>${ready ? 'Something is rustling in the hedgerow by your home. Go and look!' : `Something is rustling in the hedgerow. Finish ${need} real-life quests and it may come out to meet you.`}</p>
    <div class="psteps">${Array.from({ length: need }, (_, i) => `<i class="${i < n ? 'done' : ''}">${i < n ? '✓' : i + 1}</i>`).join('')}</div>
    ${ready ? '<div class="row"><button class="big" data-petlook>Look in the hedgerow</button></div>' : ''}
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
  const pet = companion(p);
  if (!pet) {
    if (p.starter === 2) return '';
    const need = starterNeed();
    return starterReady(p, need)
      ? `<b>Something is rustling in the hedgerow!</b> <span class="sub">Tap to look.</span>`
      : `<b>A sound in the hedgerow</b> <span class="sub">${Math.min(+p.sq || 0, need)} / ${need} real-life quests</span>`;
  }
  const d = todayHalves(),
    max = num('petHalf');
  const nm = esc(petName(pet));
  let t;
  if (readyToHatch(pet, opts().warm)) t = esc(readyNote(pet).replace(' Open Pets', ''));
  else if (pet.stage === 0) t = `${nm} is warming up: ${Math.min(pet.warm || 0, opts().warm)} / ${opts().warm} hearts`;
  else if (d.real < max) t = `${nm} would love a real-life quest`;
  else if (d.play < max) t = `${nm} wants to go adventuring`;
  else t = `${nm} had a wonderful day`;
  return `${petSprite(pet, 40)}<span>${t}</span>`;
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
  if (!ov) return;
  ov.hidden = true;
  ov.innerHTML = '';
  document.body.classList.remove('townopen');
  render();
}
function openStarter() {
  const p = P();
  if (!starterReady(p, starterNeed())) return;
  overlay(`<h2>A sound in the hedgerow</h2><p>You part the leaves. Three little faces look back at you. Who will come home with you?</p>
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
  overlay(`<div class="phatch">
      <div class="pmoment">${petSprite(pet, 160, { cls: 'wobble' })}</div>
      <div class="pmoment after">${petSprite({ ...pet, stage: 1 }, 160, { cls: 'pop' })}</div>
    </div>
    <h2 class="pcap">${egg ? 'The egg cracks open… a baby dragon!' : `The ${esc(K.baby)} comes out to say hello!`}</h2>
    <form id="petNameForm" class="pname"><label>What will you call your ${esc(K.n.toLowerCase())}?<input id="petNameIn" maxlength="20" autocomplete="off" value="${esc(suggest)}"></label>
    <div class="row"><button class="big" type="submit">Welcome home!</button></div></form>`);
  $('petNameForm').dataset.pet = id;
  const inp = $('petNameIn');
  inp.select();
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

// ---------- Admin ----------
const ADMIN_FIELDS = [
  ['petHalf', 'Hearts a day from each half', 0, 20],
  ['petWarm', 'Hearts to hatch a find', 1, 60],
  ['petStarter', 'Real-life quests for the starter quest', 1, 10],
  ['petAwayDays', 'Days away before the welcome-back bonus', 1, 30],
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
    ${ADMIN_FIELDS.map(([k, t, lo, hi]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="1" data-petset="${k}" value="${num(k)}" style="width:70px"></label>`).join('')}`;
}

// ---------- Test lab ----------
const LAB_HTML = `<p class="sub">Turn on Pets for this tab under Features first.</p>
  <div class="row">${KIND_IDS.map(k => `<button class="ghost" data-labact="petFind-${k}">Find a ${k}</button>`).join('')}</div>
  <div class="row"><button class="ghost" data-labact="petStarter">Starter quest ready</button><button class="ghost" data-labact="petWarm">Ready to hatch</button></div>
  <div class="row"><button class="ghost" data-labact="petReal">+10 real-life hearts</button><button class="ghost" data-labact="petPlay">+10 adventure hearts</button><button class="ghost" data-labact="petStage">Jump a stage</button></div>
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
      } else if (pet.stage < STAGES.length - 1) pet.stage++;
    }, 'Jumped a stage'),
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
  stateDefaults({ pets: freshPets() });
  settingDefaults({ ...PET_SETTINGS });
  feature('pets', 'Pets: starter quest, hatching and bond hearts');
  view = addView('pets', 'Pets');
  onRender(renderPets);
  onRender(renderBoardLine);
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
  let away = false;
  beforeAward(() => {
    away = on_() && settings.rested !== false && awayLong(state.last, now(), Math.max(1, num('petAwayDays')));
  });
  afterAward(ctx => {
    const back = away;
    away = false;
    if (!on_() || !isRealLife(ctx)) return;
    const p = P();
    if (!p.list.length && p.starter !== 2) {
      if (starterStep(p, starterNeed())) ctx.notes.push('Something is rustling in the hedgerow! Open Pets');
      else ctx.notes.push(`Hedgerow ${p.sq} / ${starterNeed()}`);
      return;
    }
    const r = addHeart(p, 'real', gameDay(), { ...opts(), fill: back });
    if (!r.got) return;
    ctx.notes.push(`${petName(r.pet)} +${r.got} ♥${back && r.got > 1 ? ' (welcome back!)' : ''}`);
    if (r.ready) ctx.notes.push(readyNote(r.pet));
  });

  // the adventure half: battles won, places reached (a discovery is an arrival too)
  on('battleWin', () => playHeart('battle'));
  on('arrive', () => {
    const r = playHeart('arrive');
    if (r && r.got)
      toast(`${toastTxt ? toastTxt + ' · ' : ''}${petName(r.pet)} +1 ♥${r.ready ? ' · ' + readyNote(r.pet) : ''}`);
  });

  adminCard('aPets', 'Pets', renderAdmin);
  labCard('Pets', LAB_HTML);
  labActs();

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-petlook],[data-petpick],[data-pethatch],[data-petplay],[data-petclose]');
    if (!b || !on_()) return;
    const D = b.dataset;
    if ('petlook' in D) return openStarter();
    if ('petclose' in D) return closeOverlay();
    if ('pethatch' in D) return openHatch(D.pethatch);
    if ('petplay' in D) return openPlay();
    if (D.petpick) {
      const pet = pickStarter(P(), D.petpick, { at: now(), place: state.map?.at || '' }, starterNeed());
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
    closeOverlay();
    toast(`Welcome home, ${pet.name}!`);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ov && !ov.hidden && !ov.querySelector('#petNameForm')) closeOverlay();
  });
  document.addEventListener('change', e => {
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

export { petSprite };
