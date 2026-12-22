// Home Quests: Monsters and battles.
import { $, esc } from './util.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {
  active,
  adminCard,
  afterAward,
  onTick,
  award,
  beforeAward,
  castToday,
  chars,
  emit,
  feature,
  flag,
  fs,
  gameDay,
  isKid,
  isOwner,
  labAct,
  labCard,
  onLeave,
  onRender,
  profile,
  render,
  save,
  sceneActors,
  setSettings,
  settingDefaults,
  settings,
  state,
  statInfo,
  statTotal,
  toast,
  difEarn,
} from './core.js';
import { apAtLeast, r1, showLv, stateDefaults } from './rules.js';
import { classPath, gateLine } from './paths-rules.js';
import { wornPieces } from './gear-rules.js';
import {
  CLASSES,
  CLASS_DEFAULTS,
  CLASS_ORDER,
  CLASS_XP,
  CRIT,
  ELEMENTS,
  ELEMENT_ORDER,
  GLANCE,
  GRADE_TXT,
  MONSTER_ELEMENT,
  MONSTER_PART,
  PIP_MAX,
  TIERS,
  abilityName,
  canUse,
  classLv,
  classOf,
  classSet,
  classXpWin,
  damage,
  freshClasses,
  grade,
  bountyPick,
  baseHealth,
  fightSheet,
  heroMax,
  huntGold,
  landed,
  matchUp,
  monsterHit,
  nextOpen,
  opensAt,
  packAtk,
  packHp,
  packMax,
  partDrops,
  pipsAfter,
  power,
  strongAgainst,
  tierAt,
  tierOf,
  weaponClassLv,
  weaponType,
  weaponMul,
  armourMul,
} from './class-rules.js';
import { MONSTER_PARTS, REGION_MAT, monsterLoot } from './craft-rules.js';
import { chestBox, chestOn, showChest } from './chest.js';
import { kickDepth, mountDepth } from './scene-depth.js';
import {
  TOWER_DEFAULTS,
  TOWER_NAME,
  TOWER_TOP,
  afterWin,
  chestGold,
  chestLoot,
  chestParts,
  chestRecipeTier,
  chestTrophies,
  TROPHY,
  replayTrophyPct,
  floorLv,
  floorFoes,
  floorLock,
  freshTower,
  isGuardian,
  towerBackdrop,
  nextFloor,
  paidLeft,
  pickRecipe,
  replayGold,
  replayRecipeTier,
  towerBest,
  towerSet,
  towerXp,
  winKind,
} from './tower-rules.js';
import {
  BATTLE_DEFAULTS,
  battleMul,
  battleXP,
  dropPool,
  fightCost,
  regionTier,
  setting,
  windBoost,
} from './combat-rules.js';
import { AP, apf, canEnter, mapDragged, myLevel } from './travel.js';
import { closeTown, ico } from './town.js';
import { lootToPack } from './gather.js';
import { petBattleHelp } from './pets.js';
import { needCheck, needHtml, needTxt } from './needs.js';
import { monsterReq } from './req-rules.js';
import { todaySky } from './livemap.js';
import { WEATHER_NAME, weatherElement, weatherMul } from './sky-rules.js';
import { DISTRACT_MS, QUICK_MUL, canAssist, freeHit } from './pets-rules.js';
import { GAMES_NAME, RANK_NAME, RUNE_DEFAULTS, fightStyle, rankAtk, rollRank, runeSet } from './rune-rules.js';
import {
  ELITES,
  RANK_DEFAULTS,
  RANK_SAYS,
  eliteBack,
  eliteFoe,
  eliteLoot,
  elitePlace,
  eliteReq,
  guardMul,
  rankSet,
  rankWindsUp,
} from './rank-rules.js';
import { runeDraw, runePower, runeResult, runeStart, runeTurn } from './runes.js';

// ---------- monsters and battles ----------
// Monsters wander in near you each day. Finished quests and steps wear down your target;
// a battle finishes one now, one mini-game per round. Wounds stay on the monster if you flee or fall.
const statPts = k => statTotal(k); // real life plus the gear part (core.js); AP pool, Road AP, pack, battle health
const encAge = e => Math.round((new Date(gameDay()) - new Date(e.day)) / 864e5);
function spawnEncounters() {
  const day = gameDay();
  if (!state.map || state.encDay === day) return false;
  const first = !state.encDay;
  state.encDay = day;
  state.enc = (state.enc || []).filter(e => MONSTERS[e.m] && encAge(e) < ENC_DAYS);
  const near = [state.map.at, ...roadsFrom(state.map.at).map(r => r.to)].filter(id => PLACE[id] && canEnter(id));
  // with class battles on there is more to fight: more on the map at once and more new ones a day
  const cb = flag('classes'),
    cap = cb ? classSet(settings, 'encMax') : ENC_MAX,
    fresh = cb ? classSet(settings, 'encNew') : 1;
  let n = Math.min(cap - state.enc.length, first ? Math.max(2, fresh) : fresh + (Math.random() < 0.5 ? 1 : 0));
  // monster spots from the Map editor near you come back each day, before any wanderers
  (WORLD.spots || []).forEach(sp => {
    const M = MONSTERS[sp.m];
    if (n <= 0 || !M || !near.includes(sp.at) || state.enc.some(e => e.spot === sp.id)) return;
    n--;
    state.enc.push({
      id: Math.random().toString(36).slice(2, 9),
      m: M.id,
      at: sp.at,
      spot: sp.id,
      hp: M.hp,
      max: M.hp,
      day,
    });
  });
  while (n-- > 0 && near.length) {
    const at = near[mgRand(near.length)],
      pool = Object.values(MONSTERS).filter(x => x.r === PLACE[at].r);
    if (!pool.length) continue;
    const M = pool[mgRand(pool.length)];
    state.enc.push({ id: Math.random().toString(36).slice(2, 9), m: M.id, at, hp: M.hp, max: M.hp, day });
  }
  return true;
}
// what a monster asks for before a fight can start (economy G4): its spot's own, or its row in MONSTER_REQ. Quests
// and steps wear it down all the same.
const monNeed = (id, spot = '') => needCheck(monsterReq(id, spot && (WORLD.spots || []).find(s => s.id === spot)));
const encTarget = () => (state.enc || []).find(x => x.id === state.encTarget) || (state.enc || [])[0];
function encHit(n, kind) {
  spawnEncounters();
  const e = encTarget();
  if (!e || n <= 0) return '';
  const M = MONSTERS[e.m];
  if (M.weak === kind) n = Math.round(n * 1.5);
  n = Math.min(n, e.hp);
  e.hp -= n;
  if (e.hp <= 0) return victory(e.id, 'passive');
  return `${M.n} −${n} HP`;
}
// what a chest holds, best first: a found piece of gear, a recipe, materials that fitted in the pack, gold
const chestLootOf = ({ got = {}, left = {}, gold = 0, drop = null, recipe = '' }) => [
  ...(drop ? [{ ic: drop.ic, t: drop.n }] : []),
  ...(recipe ? [{ ic: 'scroll', t: `${recipe} recipe` }] : []),
  ...Object.entries(got)
    .map(([k, v]) => ({ ic: matIc(k), n: v - (left[k] || 0), t: MATS[k] }))
    .filter(l => l.n > 0),
  ...(gold ? [{ ic: 'coin', n: gold, t: 'gold' }] : []),
];
const lostLine = left =>
  Object.entries(left)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `${v} ${MATS[k]}`)
    .join(', ');
// A rare drop from a fight she played comes in a chest (switch `chest3d`): gear in a gilded one, the region's own
// material in a wooden one. True when there is a chest, so the victory line leaves the loot for her to find.
function rareChest(M, { drop = null, ...loot }) {
  const rm = REGION_MAT[M.r],
    rare = flag('craft') && (loot.got[rm] || 0) > (loot.left[rm] || 0);
  if (!chestOn() || !bt || (!drop && !rare)) return false;
  bt.chest = {
    gold: !!drop,
    head: 'A rare drop!',
    bg: M.r,
    loot: chestLootOf({ drop, ...loot }),
    lost: lostLine(loot.left),
  };
  return true;
}
function victory(id, how) {
  const i = state.enc.findIndex(x => x.id === id);
  if (i < 0) return '';
  const e = state.enc[i],
    M = MONSTERS[e.m];
  state.enc.splice(i, 1);
  if (state.encTarget === id) state.encTarget = '';
  // with crafting on (economy G2) monsters drop their own parts and sometimes their region's material, never the
  // gathered materials, so a battle tops up a trip and never replaces it
  const crafting = flag('craft'),
    parts = crafting ? MONSTER_PARTS : M.loot;
  const got = crafting ? monsterLoot(M.r, Math.random, +settings.craftRegionPct || 0) : {};
  if (!crafting)
    for (let k = 1 + (Math.random() < 0.5 ? 1 : 0); k > 0; k--) {
      const mt = M.loot[mgRand(M.loot.length)];
      got[mt] = (got[mt] || 0) + 1;
    }
  // balance pass: gear about 8% of wins, only up to the region's shop tier; when nothing fits, extra materials
  let drop = null;
  if (Math.random() * 100 < setting(settings, 'dropPct')) {
    const pool = dropPool(itemsOn(), {
      owned: state.inv,
      tier: regionTier(REGION[M.r], PLACES, TOWNS),
      regionLv: REGION[M.r].lv,
      slotOk: sl => !!SLOTS[sl] || flag('gearstats'),
    });
    if (pool.length) {
      drop = pool[mgRand(pool.length)];
      state.inv.push(drop.id);
    } else
      for (let k = 2; k > 0; k--) {
        const mt = parts[mgRand(parts.length)];
        got[mt] = (got[mt] || 0) + 1;
      }
  }
  // class battles: the monster's own part, sometimes (always for the day's bounty)
  if (how === 'battle' && flag('classes')) addParts(got, [M.id]);
  const { left } = lootToPack(got); // a full pack leaves the rest behind (economy G1)
  // battle rewards scale with the challenge picked (×0.75 / ×1 / ×1.25); a passive win pays as before
  const mul = how === 'battle' ? battleMul(state.prefs.math || 'medium', settings) : 1;
  const bonus = difEarn(Math.round((e.max / 10) * mul));
  state.gold += bonus;
  state.wins = (state.wins || 0) + 1;
  const msg = award({
    xp: battleXP(e.max, mul, settings, flag('levels')),
    prof: null,
    st: how === 'battle' ? 'STR' : 'END',
    txt: `Defeated ${M.n}${how === 'battle' ? ' in battle' : ''}`,
    nohit: true,
    quiet: true,
  });
  const loot = [
    ...Object.entries(got).map(
      ([k, v]) => `${v - (left[k] || 0)} ${MATS[k]}${left[k] ? ` (${left[k]} left behind: pack full)` : ''}`,
    ),
    ...(drop ? [`${drop.n} (${wearLock(drop.id) ? `${wearLock(drop.id)} to wear` : 'in your pack'})`] : []),
    `${bonus} bonus gold`,
  ];
  emit('battleWin', { monster: M.id, region: M.r, at: e.at, how, gold: bonus });
  if (how === 'battle' && rareChest(M, { got, left, gold: bonus, drop }))
    return `Defeated ${M.n}! ${msg} · It dropped a chest!`;
  return `Defeated ${M.n}! ${msg} · Loot: ${loot.join(', ')}`;
}
function monRows() {
  const t = encTarget();
  return (
    bountyLine() +
    `<p class="sub">Finished quests and steps wear down your target. Fight to finish one now.</p>` +
    ((state.enc || [])
      .map(e => {
        const M = MONSTERS[e.m],
          P = PLACE[e.at],
          left = ENC_DAYS - encAge(e),
          on = t && t.id === e.id,
          nd = monNeed(e.m, e.spot);
        return `<div class="q mon${on ? ' tgt' : ''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="48" height="48"><div><div class="nm">${esc(M.n)}${rankTag(encRank(e))}${on ? ' <span class="badge tg">Target</span>' : ''}</div><div class="hp"><i style="width:${(100 * e.hp) / e.max}%"></i></div><div class="mt">${e.hp}/${e.max} HP · near ${esc(P.n)} · weak to ${WEAK_TXT[M.weak]} · ${left > 1 ? `leaves in ${left} days` : 'leaves after today'}</div>${nd.ok ? '' : `<div class="mt">Your quests can beat it now. To fight it yourself:</div>${needHtml(nd)}`}</div><div class="mbtn">${on ? '' : `<button class="qb ghost" data-etarget="${e.id}">Target</button>`}${nd.ok ? `<button class="qb" data-fight="${e.id}">${fightLabel()}</button>` : ''}</div></div>`;
      })
      .join('') || '<p class="empty">No monsters nearby. New ones wander in each day.</p>')
  );
}
function renderMonsters() {
  $('monList').innerHTML = monRows();
  $('monBadge').textContent = state.wins ? `${state.wins} defeated` : 'New each day';
}
// A fight costs AP (balance pass: 1 AP, a setting), taken when it starts, so battles share the AP that travel and
// gathering use. No daily cap. Monsters worn down by quests and steps (a passive win) cost nothing.
const fightLabel = () => (fightCost(settings) ? `Fight · ${apf(fightCost(settings))} AP` : 'Fight');
function payFight() {
  const c = fightCost(settings),
    m = state.map;
  if (!c || !m) return 0;
  if (!apAtLeast(m.ap, c)) {
    toast(
      `A fight costs ${apf(c)} AP and you have ${apf(m.ap || 0)}. Steps and quests earn more, and your quests keep wearing monsters down.`,
    );
    return -1;
  }
  m.ap = r1(Math.max(0, m.ap - c));
  return c;
}
let bt = null;
// the monster a fight is about: the map encounter, or the lead of a hunt's pack (which is not on the map)
const btEnc = () =>
  bt ? (bt.hunt || bt.tower || bt.elite || bt.raid ? bt.foes[0] : (state.enc || []).find(x => x.id === bt.id)) : null;
function openBattle(id) {
  const e = (state.enc || []).find(x => x.id === id);
  if (!e) return;
  if (bt && !bt.over && bt.id === id) return;
  const nd = monNeed(e.m, e.spot);
  if (!nd.ok) return toast(`${MONSTERS[e.m].n}: ${needTxt(nd)} Your quests still wear it down.`);
  const paid = payFight();
  if (paid < 0) return;
  startFight({ id, paid, foes: [e] });
}
// the map encounter, or a hunt's pack ({m, at, n} in `hunt`): the fight starts here
function startFight({ id, paid, foes, hunt = null, tower = null, elite = null, raid = null }) {
  save();
  closeTown();
  // with the classes switch on, the weapon in hand is the class and the fight is turn by turn (class battles below)
  const cls = flag('classes') ? myClass() : '';
  const hmax = heroHealth(cls);
  // the companion's battle abilities (pets P5): help = what it brings, used = what's spent this fight
  bt = {
    id,
    hunt,
    tower,
    elite, // {r, n, at}: a region's Elite (plan 64)
    raid, // {n, wk, pic, win}: the family raid's finishing battle (plan 52)
    hp: hmax,
    max: hmax,
    streak: 0,
    round: 0,
    over: false,
    paid,
    help: petBattleHelp(),
    used: {},
  };
  if (raid) bt.foes = foes; // not on the map, so the fight without classes needs it too
  if (cls) {
    const lv = myClassLv(cls);
    bt.cls = { c: cls, lv, pow: classPower(cls), pips: 0, turn: 0, tgt: 0, el: '', tier: 1, phase: '' };
    bt.foes = foes;
    bt.rank = foes.map(foeRank);
    // the rune board (plan 50): Admin picks each hero's games; a hero with both picks at the start of the fight
    const style = fightStyle(chars[active], flag('runes'));
    if (style === 'runes') runeStart(bt, runeApi());
    else if (style === 'ask') bt.ask = true;
  }
  mgBoost.mul = bt.help?.quick ? QUICK_MUL : 1;
  mgBoost.add = 0;
  mgBoost.hint = null;
  renderBattle();
  rankTags();
  const b = $('battle');
  b.hidden = false;
  b.scrollTop = 0;
  document.body.classList.add('townopen');
  setTimeout(bt.cls ? clsTurn : nextRound, 350);
}
function closeBattle() {
  // leaving before the first round is decided (a stray tap on the map) gives the fight's AP back
  if (bt && !bt.over && bt.paid > 0 && !(bt.res || []).length && state.map) {
    state.map.ap = r1(Math.min(Math.max(AP.cap(), state.map.ap), state.map.ap + bt.paid));
    save();
  }
  if (bt) bt.over = true;
  bt = null;
  mgBoost.mul = 1;
  mgBoost.add = 0;
  mgBoost.hint = null;
  const b = $('battle');
  b.hidden = true;
  b.innerHTML = '';
  document.body.classList.remove('townopen');
  render();
}
function renderBattle() {
  const e = btEnc(),
    M = MONSTERS[e.m],
    R = REGION[M.r];
  const pet = sceneActors(matchMedia('(min-width: 700px)').matches ? 120 : 88); // 80 px art: the hero's is twice that
  const diff = state.prefs.math || 'medium',
    scene = bt.tower ? towerBackdrop(bt.tower.n) : M.r;
  $('battle').innerHTML =
    `<div class="bw${bt.rune ? ` runes rc-${bt.cls.c}` : ''}"><div class="bscene" style="background-image:url(art/battle/${scene}.png)">
  <div class="tbar"><button class="tback" data-bflee>‹ Run away</button><div class="bdiff segtabs" role="radiogroup" aria-label="Challenge">${['easy', 'medium', 'hard'].map(k => `<button type="button" role="radio" data-bdiff="${k}" class="${diff === k ? 'on' : ''}" aria-checked="${diff === k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
  ${pet ? `<div class="ftr bpet">${pet}</div>` : ''}<p class="bubble bcheer" id="bCheer">${pet ? "Let's do this!" : ''}</p><span class="pill num bstreak" id="bStreak" hidden></span>
  <div class="ftr hero"><div class="fsp" id="bHero">${battleHero()}</div></div>
  ${bt.cls ? clsFoesHtml() : `<div class="ftr foe"><div class="fsp" id="bFoe">${bt.raid ? bt.raid.pic : `<img class="pix" src="art/mon/${M.id}.png" alt="${esc(M.n)}" width="112" height="112">`}</div></div>`}</div>
  <div class="bvs"><div class="fhp hero"><b>${esc(profile.name || 'You')}</b><div class="hp"><i id="bHeroHp"></i></div><span id="bHeroTxt"></span></div><span class="vs">VS</span><div class="fhp foe"><b id="bFoeName">${esc(e.n || M.n)}</b><div class="hp"><i id="bFoeHp"></i></div><span id="bFoeTxt"></span></div></div>
  <div class="bchips">${bt.cls ? `<span id="bElem"></span>` : `<span class="bweak">Weak to ${WEAK_TXT[M.weak]}</span>`}${stewBtn()}${bt.cls ? `<span class="brounds">Focus <span class="bpips" id="bPips"></span></span>` : `<span class="brounds">Rounds <span id="bDots"></span></span>`}</div>
  <div class="bassist" id="bAssist" ${bt.help ? '' : 'hidden'}></div>
  <div class="bbody"><div class="mg" id="mgBox"></div><p class="sub bhint">${esc(R.n)}. ${bt.cls ? clsHintTxt() : 'Win a round to strike. Lose one and it strikes you.'}</p></div></div>`;
  mountDepth(document.querySelector('#battle .bscene'), scene);
  bars();
}
// the hero turned toward the monster with an idle loop; falls back to the standing sprite while the art loads
function battleHero() {
  // the worn weapon's catalogue id: a piece of its own (Fine, Legendary, one with a gem) is worn under another key
  const id = heroWeapon()?.id,
    w = BATTLE_ART.weapons.includes(id) ? id : 'sword';
  const url = heroBattleStrip(profile.look, w);
  return url
    ? `<div class="bhero" style="background-image:url(${url})" role="img" aria-label="${esc(profile.name || 'You')}"></div>`
    : heroSvg(profile.look, 64, false);
}

// ---------- the companion's battle abilities (pets P5) ----------
// One button per ability it knows, each good for one use a fight. Ember's hit works any time; Distract needs a
// timer running and Sharp eyes a game that can give a hint, so those two light up only then. Guard and Quick
// paws need no tap: they show as a note.
const ASSIST = {
  hit: ['Ember', 'free hit', 'ember'],
  time: ['Distract', 'more time', 'distract'],
  hint: ['Sharp eyes', 'hint', 'eyes'],
};
// the Pixel Lab ability pictures (art-src/pets/README.md Step 9); a used one sleeps under a grey "zzz" puff
const abilPic = (id, used) =>
  `<span class="bapic${used ? ' used' : ''}"><img class="pix" src="art/icons/pabil_${id}.png" alt="" width="28" height="28">${used ? '<img class="pix zz" src="art/icons/pabil_used.png" alt="" width="28" height="28">' : ''}</span>`;
const assistNow = () => ({ timed: mgBoost.timed, hint: !!mgBoost.hint });
function assistBar() {
  const box = $('bAssist');
  if (!box || !bt || !bt.help) return;
  const h = bt.help,
    now = assistNow();
  const btns = Object.keys(ASSIST)
    .filter(k => h[k])
    .map(k =>
      bt.used[k]
        ? `<span class="bused">${abilPic(ASSIST[k][2], true)}${ASSIST[k][0]}: used</span>`
        : `<button class="qb" data-bassist="${k}" ${canAssist(h, bt.used, k, now) && !bt.over ? '' : 'disabled'}>${abilPic(ASSIST[k][2])}${ASSIST[k][0]}: ${ASSIST[k][1]}</button>`,
    );
  const notes = [
    h.guard ? abilPic('guard', bt.used.guard) + (bt.used.guard ? 'Guard: used' : 'Guard: blocks the first hit') : '',
    h.quick ? abilPic('paws') + 'Quick paws: more time' : '',
  ].filter(Boolean);
  box.innerHTML = `<b>${esc(h.name)}</b>${btns.join('')}${notes.map(n => `<span class="bused">${n}</span>`).join('')}`;
}
// The pet's move, drawn over the scene (art/pets/fx_*.png, strips of 80x80 frames): Ember's fire flies from the
// pet to the monster, Distract's ball of yarn bounces across, Guard's shield pops up over the hero. The pet
// hops as it acts. Each plays once and is gone; with reduced motion only the pet's words show.
const FX = { hit: 'ember', time: 'distract', guard: 'guard' };
function petFx(kind) {
  const sc = document.querySelector('#battle .bscene'),
    pet = sc && sc.querySelector('.bpet');
  if (!pet || !FX[kind]) return;
  pet.classList.remove('act');
  void pet.offsetWidth;
  pet.classList.add('act');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const f = document.createElement('i');
  f.className = 'bfx ' + FX[kind];
  f.addEventListener('animationend', e => e.animationName.startsWith('bfxplay') && f.remove());
  setTimeout(() => f.remove(), 1500);
  sc.append(f);
}
// Class battle effects (art/battle/*.png, strips of 80x80 frames, docs/ART-REQUESTS-COMBAT.md section 4): the
// class's move in plain white tinted with the element's colour (the slash plays at the monster, the arrow and the
// bolt fly from the hero to it), then the element's hit on each monster struck. fx_block flashes over the hero.
const MOVE = { knight: 'slash', ranger: 'arrow', mage: 'bolt' };
function clsFx(file, at, { from = null, tint = '', delay = 0, n = 6 } = {}) {
  if (delay) return void setTimeout(() => clsFx(file, at, { from, tint, n }), delay);
  const sc = document.querySelector('#battle .bscene');
  const to = at && $(at);
  if (!sc || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = sc.getBoundingClientRect(),
    mid = el => {
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    };
  const [x1, y1] = mid(to),
    [x0, y0] = from && $(from) ? mid($(from)) : [x1, y1];
  const f = document.createElement('i');
  f.className = 'cfx' + (tint ? ' tint' : '') + (from ? ' fly' : '');
  const url = `url(art/battle/${file}.png)`;
  f.style.cssText = `--x0:${x0}px;--y0:${y0}px;--dx:${x1 - x0}px;--dy:${y1 - y0}px;--n:${n}`;
  if (tint) f.style.cssText += `;background-color:${tint};-webkit-mask-image:${url};mask-image:${url}`;
  else f.style.backgroundImage = url;
  f.addEventListener('animationend', e => e.animationName === 'cfxplay' && f.remove());
  setTimeout(() => f.remove(), 2000);
  sc.append(f);
}
function useAssist(kind) {
  if (!bt || bt.over || !canAssist(bt.help, bt.used, kind, assistNow())) return;
  const e = btEnc();
  if (!e) return;
  bt.used[kind] = true;
  if (kind === 'time') {
    mgBoost.add += DISTRACT_MS;
    petFx('time');
    pop('foe', 'Distracted!', 'crit');
  } else if (kind === 'hint') {
    mgBoost.hint();
    pop('hero', 'Hint!', 'heal');
  } else if (kind === 'hit' && bt.cls) {
    return clsFreeHit();
  } else if (kind === 'hit') {
    const d = freeHit(e.max, myLevel(), e.hp);
    e.hp -= d;
    petFx('hit');
    pop('foe', `−${d}`, 'crit');
    bars();
    if (e.hp <= 0) {
      // the pet lands the last blow: the game on screen stops and the fight is won
      const t = roundWon(e);
      assistBar();
      return battleEnd(true, t);
    }
    save();
  }
  assistBar();
}

// a Hearty stew (crafting) eaten before the first round is decided: more HP for this fight
const stewBtn = () =>
  flag('craft') && (state.mats?.stew || 0) > 0 && !bt.stew && !(bt.res || []).length
    ? `<button class="ghost mini" data-bstew>Eat ${esc(MATS.stew)} (+${MEALS.stew.hp}% HP)</button>`
    : '';
function eatStew() {
  if (!bt || bt.over || bt.stew || (bt.res || []).length || !(state.mats?.stew > 0)) return;
  state.mats.stew--;
  if (!state.mats.stew) delete state.mats.stew;
  bt.stew = true;
  const add = Math.round((bt.max * MEALS.stew.hp) / 100);
  bt.max += add;
  bt.hp += add;
  document.querySelector('[data-bstew]')?.remove();
  pop('hero', `+${add}`, 'heal');
  bars();
  save();
}
function bars() {
  const e = btEnc();
  if (!e) return;
  $('bHeroHp').style.width = (100 * bt.hp) / bt.max + '%';
  $('bHeroTxt').textContent = `${bt.hp}/${bt.max}`;
  if (bt.cls) return clsBars();
  $('bFoeHp').style.width = (100 * e.hp) / e.max + '%';
  $('bFoeTxt').textContent = `${e.hp}/${e.max}`;
  // round dots: green won, red lost, orange now, dark to come
  const res = bt.res || [];
  $('bDots').innerHTML = [...res.map(w => (w ? 'won' : 'lost')), 'now', 'next', 'next']
    .slice(-8)
    .map(c => `<i class="${c}"></i>`)
    .join('');
  $('bStreak').hidden = bt.streak < 2;
  $('bStreak').textContent = `🔥 x${bt.streak} streak`;
}
const CHEER = {
  win: ['Great hit!', 'Nice one!', 'Keep going!'],
  lose: ['Shake it off!', 'You can do it!', 'Next one!'],
};
function cheer(win) {
  const c = $('bCheer');
  if (!c || !c.textContent) return;
  const l = CHEER[win ? 'win' : 'lose'];
  c.textContent = l[Math.floor(Math.random() * l.length)];
}
function pop(who, t, cls) {
  const el = $(who === 'foe' ? 'bFoe' : who === 'hero' ? 'bHero' : who);
  if (!el) return;
  const p = document.createElement('span');
  p.className = 'bpop ' + (cls || '');
  p.textContent = t;
  el.append(p);
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
  if (t.startsWith('−')) kickDepth(who);
  setTimeout(() => p.remove(), 1100);
}
// Rounds draw from a shuffled bag of every mini-game, so each one comes up before any repeats.
// Calm focus never opens a battle and comes up at most once per fight.
function nextGame() {
  if (!bt.bag || !bt.bag.length) {
    bt.bag = mgShuffle(MINIGAMES.filter(g => g !== mgCalm || !bt.calmed));
    if (bt.round === 0 && bt.bag[0] === mgCalm) bt.bag.push(bt.bag.shift());
  }
  const g = bt.bag.shift();
  if (g === mgCalm) bt.calmed = true;
  return g;
}
function nextRound() {
  if (!bt || bt.over) return;
  const tok = bt,
    g = nextGame();
  bt.round++;
  mgBoost.hint = null;
  // a game that throws while starting is skipped (no damage either way) instead of stalling the battle
  try {
    g($('mgBox'), state.prefs.math || 'medium', (win, info) => {
      if (bt === tok && !bt.over) roundEnd(win, info);
    });
    assistBar();
  } catch (e) {
    console.error(e);
    bt.round--;
    bt.snags = (bt.snags || 0) + 1;
    if (bt.snags < 4) {
      toast('That game hit a snag, so here is another.');
      setTimeout(() => {
        if (bt === tok) nextRound();
      }, 0);
    }
  }
}
// the last round of a fight without classes is won
const roundWon = e => (bt.raid ? raidWin() : victory(e.id, 'battle'));
function roundEnd(win, info) {
  const e = btEnc();
  if (!e) return closeBattle();
  mgBoost.hint = null;
  assistBar();
  const M = MONSTERS[e.m];
  if (info && info.calm) {
    // Calm focus heals and steadies the next strike instead of dealing damage; losing it costs nothing
    if (win) {
      const h = Math.min(bt.max - bt.hp, Math.ceil(bt.max * 0.3));
      bt.hp += h;
      bt.focus = true;
      pop('hero', h ? `+${h}` : 'Calm', 'heal');
      bars();
    }
    return setTimeout(nextRound, 750);
  }
  bt.res = [...(bt.res || []), !!win];
  cheer(win);
  if (win) {
    bt.streak++;
    let d = Math.ceil(e.max * 0.25) + myLevel() + (bt.streak - 1) * Math.ceil(e.max * 0.03);
    const weak = M.weak === 'battle';
    if (weak) d = Math.round(d * 1.5);
    const steady = bt.focus;
    if (steady) {
      d = Math.round(d * 1.5);
      bt.focus = false;
    }
    d = Math.min(d, e.hp);
    e.hp -= d;
    pop('foe', `−${d}`, weak || steady ? 'crit' : '');
    bars();
    if (e.hp <= 0) {
      return battleEnd(true, roundWon(e));
    }
    save();
  } else if (canAssist(bt.help, bt.used, 'guard')) {
    // Guard (a wolf's ability): the first hit of the fight is blocked. The streak still ends.
    bt.used.guard = true;
    bt.streak = 0;
    petFx('guard');
    pop('hero', `${bt.help.name} blocked it!`, 'heal');
    bars();
    assistBar();
  } else {
    const atk = e.atk || M.atk;
    bt.streak = 0;
    bt.hp = Math.max(0, bt.hp - atk);
    pop('hero', `−${atk}`);
    bars();
    if (bt.hp <= 0) return battleEnd(false, '');
  }
  setTimeout(nextRound, 750);
}
function battleEnd(win, t, more = '') {
  bt.over = true;
  const id = bt.id,
    e = btEnc(),
    M = e && MONSTERS[e.m];
  $('mgBox').innerHTML = win
    ? `<div class="bres win"><h3>Victory!</h3><p>${esc(t)}</p>${bt.chest && !bt.tower ? chestBox(bt.chest) : ''}${more}<button class="go" data-bclose>Back</button></div>`
    : bt.tower
      ? `<div class="bres"><h3>You fall back to rest</h3><p class="sub">Floor ${bt.tower.n} holds this time. A strong element, better gear or a higher ${esc(CLASSES[bt.cls.c].n)} level can turn it. Trying again is free.</p><div class="row"><button class="go" data-tower="${bt.tower.n}">Try floor ${bt.tower.n} again</button><button data-bclose>Back</button></div></div>`
      : bt.raid
        ? `<div class="bres"><h3>You fall back to rest</h3><p class="sub">${esc(bt.raid.n)} is still staggered. Trying again is free, as often as you like.</p><div class="row"><button class="go" data-raidfight="${bt.raid.wk}">Try again</button><button data-bclose>Back</button></div></div>`
        : bt.elite
          ? `<div class="bres"><h3>You fall back to rest</h3><p class="sub">${esc(bt.elite.n)} holds its ground and heals. Better gear, a higher ${esc(CLASSES[bt.cls.c].n)} level or a second strong element can turn it.</p><div class="row"><button class="go" data-elite="${bt.elite.r}">${fightCost(settings) ? `Try again · ${apf(fightCost(settings))} AP` : 'Try again'}</button><button data-bclose>Back</button></div></div>`
          : bt.hunt
            ? `<div class="bres"><h3>You fall back to rest</h3><p class="sub">The hunt got away this time. A smaller pack or a stronger element can turn it.</p><div class="row"><button class="go" data-hunt="${bt.hunt.m}" data-hn="${bt.hunt.n}">${fightCost(settings) ? `Hunt again · ${apf(fightCost(settings))} AP` : 'Hunt again'}</button><button data-bclose>Back</button></div></div>`
            : `<div class="bres"><h3>You fall back to rest</h3><p class="sub">The ${esc(M.n)} keeps its wounds (${e.hp}/${e.max} HP). Your quests and steps keep wearing it down.</p><div class="row"><button class="go" data-fight="${id}">${fightCost(settings) ? `Fight again · ${apf(fightCost(settings))} AP` : 'Fight again'}</button><button data-bclose>Back</button></div></div>`;
  if (win) $('bFoe')?.classList.add('gone');
  save();
}

// ---------- class battles (switch `classes`, docs/plans/C1-battle-classes.md) ----------
// The weapon in hand is the class. On her turn she picks an element (and a tier, once she has more than one),
// the element's mini-game plays, and its grade decides the hit: glancing, solid or critical. Then every monster
// still standing hits back; on every third monsters' turn the lead one winds up a big hit she can block with
// a quick game. bt.cls holds the turn state and bt.foes the monsters (the first is the map encounter itself,
// so its wounds are kept; pack mates are plain {m, hp, max} objects). The maths is in class-rules.js.
const CLS_GAMES = () => ({ mgDuel, mgWord, mgPairs, mgPath, mgRhythm, mgRiddle, mgRune, mgCalm });
// (s: a save to read the gear from; her own unless the Armoury asks what another piece would do)
const heroWeapon = (s = state) => ITEMS[wornPieces(s, ITEMS).weapon?.id] || null;
const myClass = (s = state) => classOf(weaponType(heroWeapon(s)?.id));
// a class's level as shown: with Paths on it holds under 10, 20 and 30 until that path chapter is done (plan 28)
const clsPath = c =>
  classPath(c, state.cls?.[c], { paths: state.paths, iron: profile.iron ? state.iron : null, kid: isKid() });
const clsLvOf = c => (flag('paths') ? clsPath(c).lv : classLv(state.cls?.[c]));
const myClassLv = (c = myClass()) => clsLvOf(c).l;
// the weapon's rarity scales every hit (class-rules.js weaponMul)
const classPower = (c, s = state) =>
  Math.round(
    power(myClassLv(c), heroWeapon(s)?.tier || 1, statInfo(CLASSES[c].stat, s).total) *
      weaponMul(wornPieces(s, ITEMS).weapon?.r),
  );
// Health at the start of a fight. In a class battle armour adds some by its rarity (class-rules.js armourMul).
const plainHealth = (cls, s) => heroMax(baseHealth(myLevel(), statInfo('END', s).total), cls);
const heroHealth = (cls, s = state) =>
  Math.round(plainHealth(cls, s) * (cls ? armourMul(wornPieces(s, ITEMS), myLevel()) : 1));
// The stat sheet on the Gear pane: her numbers in the gear `equip`. With class battles off only health (and no cls).
function heroSheet(equip = state.equip) {
  const s = { ...state, equip };
  if (!flag('classes')) return { cls: '', hp: heroHealth('', s) };
  const cls = myClass(s),
    pow = classPower(cls, s);
  return { cls, lv: myClassLv(cls), ...fightSheet({ cls, pow, hp: heroHealth(cls, s), plainHp: plainHealth(cls, s) }) };
}
const clsLive = () => bt.foes.filter(f => f.hp > 0);
const foeId = i => (i ? 'bFoe' + i : 'bFoe');
const foeEl = f => MONSTER_ELEMENT[f.m] || '';
// a tower floor's monsters carry their own level and attack (tower-rules.js); the map's take their region's
const foeLv = f => f.lv || REGION[MONSTERS[f.m].r]?.lv || 1;
const foeAtk = f => packAtk(f.atk || MONSTERS[f.m].atk, bt.foes.length);
// the line under the battle box; it says so when the class is under the monsters' level (its hits land softer)
function clsHintTxt() {
  const c = bt.cls,
    top = Math.max(...bt.foes.map(foeLv));
  return top > c.lv
    ? `These monsters are level ${top} and your ${CLASSES[c.c].n} is level ${c.lv}, so your hits land softer. Hunting in an earlier region levels a class up fast.`
    : bt.rune
      ? 'Three runes or more land a solid hit, six or more a critical. Runes with a gold gem are strong against the monster you are aiming at.'
      : 'Pick an element. A right answer lands the hit, and a fast one is a critical.';
}
function clsFoesHtml() {
  const sz = [112, 112, 88, 72][bt.foes.length] || 72;
  return `<div class="ftr foe pack n${bt.foes.length}">${bt.foes
    .map((f, i) => {
      const M = MONSTERS[f.m];
      return `<button type="button" class="fsp foeb" id="${foeId(i)}" data-btgt="${i}" aria-label="${esc(f.n || M.n)}">${bt.raid ? bt.raid.pic : `<img class="pix" src="art/mon/${M.id}.png" alt="" width="${sz}" height="${sz}">`}<span class="hp fmini"><i></i></span></button>`;
    })
    .join('')}</div>`;
}
function clsBars() {
  const c = bt.cls,
    t = bt.foes[c.tgt] || bt.foes[0],
    M = MONSTERS[t.m],
    el = foeEl(t);
  $('bFoeName').textContent = t.n || M.n;
  $('bFoeHp').style.width = (100 * Math.max(0, t.hp)) / t.max + '%';
  $('bFoeTxt').textContent = `${Math.max(0, t.hp)}/${t.max}`;
  bt.foes.forEach((f, i) => {
    const b = $(foeId(i));
    if (!b) return;
    b.querySelector('.fmini i').style.width = (100 * Math.max(0, f.hp)) / f.max + '%';
    b.classList.toggle('tgt', i === c.tgt && f.hp > 0 && bt.foes.length > 1);
    if (f.hp <= 0) b.classList.add('gone');
    b.disabled = f.hp <= 0;
  });
  if (el && $('bElem').dataset.el !== el) {
    $('bElem').dataset.el = el;
    $('bElem').innerHTML = weakChips(el);
  }
  const spent = c.phase === 'game' ? TIERS[c.tier].cost : 0;
  $('bPips').innerHTML = Array.from(
    { length: PIP_MAX },
    (_, i) =>
      `<img class="pix" src="art/icons/focus_${i < c.pips - spent ? 'on' : 'off'}.png" alt="" width="18" height="18">`,
  ).join('');
  $('bPips').setAttribute('aria-label', `${c.pips - spent} of ${PIP_MAX}`);
}
// her turn: the element tiles, or the tiers of the element she tapped
function clsTurn() {
  if (!bt || bt.over || !bt.cls) return;
  const c = bt.cls;
  if (bt.ask) return styleAsk();
  c.phase = 'pick';
  c.el = '';
  if (!(bt.foes[c.tgt]?.hp > 0)) c.tgt = bt.foes.findIndex(f => f.hp > 0);
  mgBoost.hint = null;
  if (bt.rune) runeTurn(bt, runeApi());
  else clsDraw();
  bars();
  assistBar();
}
// ---------- the rune board (switch `runes`, docs/plans/50-rune-board.md) ----------
// A hero with both kinds of game picks how this fight is played. The last pick is first and remembered.
function styleAsk() {
  const last = state.prefs.fight === 'mini' ? 'mini' : 'runes';
  const btn = k =>
    `<button type="button" class="clstier${k === last ? ' on' : ''}" data-bstyle="${k}"><b>${k === 'runes' ? 'Rune board' : 'Mini-games'}</b><span>${k === 'runes' ? 'Chain runes of one element. Longer chains hit harder.' : 'Pick an element and play its game.'}</span></button>`;
  $('mgBox').innerHTML =
    `<div class="mghead"><b>${clsIc(bt.cls.c)}How will you fight?</b><span>Pick one</span></div><div class="clstiers">${btn(last)}${btn(last === 'runes' ? 'mini' : 'runes')}</div>`;
}
function pickStyle(k) {
  if (!bt || bt.over || !bt.ask || !(k in GAMES_NAME)) return;
  bt.ask = false;
  state.prefs.fight = k;
  if (k === 'runes') {
    runeStart(bt, runeApi());
    document.querySelector('#battle .bw')?.classList.add('runes', `rc-${bt.cls.c}`);
    const h = document.querySelector('#battle .bhint');
    if (h) h.textContent = `${REGION[MONSTERS[btEnc().m].r].n}. ${clsHintTxt()}`;
  }
  clsTurn();
}
// ---------- monster ranks (switch `ranks`, docs/plans/64-ranks-legendary.md) ----------
// A tower Guardian and a region's Elite are Elites, and any other monster rolls for Tough. The roll sticks to the
// monster (the map encounter, the day's hunt, the tower floor), so running away changes nothing. Rune fights have had
// ranks since plan 50; with the switch on mini-game fights have them too, except in the tower, whose floors are
// tuned on their own numbers (tower-rules.js).
const ranksOn = () => flag('ranks') && flag('classes');
const roll = seed => rollRank(seed, runeSet(settings, 'runeToughPct'));
const huntSeed = (m, i) => `${gameDay()}:${m}:${i}`;
function foeRank(f, i) {
  if (f.rank) return f.rank;
  if (bt.tower) return isGuardian(bt.tower.n) && i === 0 ? 'elite' : roll(`t${bt.tower.n}:${i}`);
  return roll(bt.hunt ? huntSeed(f.m, i) : f.id);
}
// the ranks that count in the fight on screen: the rune board's own, or a mini-game fight's with the switch on
const rankOf = i => (bt.rune ? bt.rune.rank[i] : ranksOn() && !bt.tower ? bt.rank?.[i] : '') || '';
const rankOfFoe = f => rankOf(bt.foes.indexOf(f));
// the rank a monster on a list will have, for its row
const encRank = e => (ranksOn() ? roll(e.id) : '');
const rankTag = r =>
  r
    ? ` <span class="badge rkb ${r}"><img class="pix" src="art/icons/rank_${r}.png" alt="" width="16" height="16">${RANK_NAME[r]}</span>`
    : '';
// a Tough or Elite tag over its monster in the scene (a rune fight draws its own, in runes.js)
function rankTags() {
  if (!bt?.cls || bt.rune) return;
  bt.foes.forEach((f, i) => {
    const b = $(foeId(i)),
      r = rankOf(i);
    if (b && r && !b.querySelector('.rntag'))
      b.insertAdjacentHTML(
        'beforeend',
        `<span class="rntag ${r}"><img class="pix" src="art/icons/rank_${r}.png" alt="">${RANK_NAME[r]}</span>`,
      );
  });
}
// what runes.js may use of the battle screen
const runeApi = () => ({
  challenge: () => state.prefs.math || 'medium',
  rankOf: foeRank,
  live: () => bt,
  foeEl,
  foeLv,
  foeAtk,
  foeId,
  monName: f => f.n || MONSTERS[f.m].n,
  wxMul,
  pop,
  fx: clsFx,
  bars,
  take: clsTake,
  win: clsWin,
  lose: () => battleEnd(false, ''),
  save,
  assist: assistBar,
  tone: (f, dur, vol, type) => mgTone(f, dur, vol, type),
});
// class battle pictures (docs/ART-REQUESTS-COMBAT.md): an element's icon (el_<id>.png, el_mend.png), a class badge
const elIc = (k, px = 36) => `<img class="pix elic" src="art/icons/el_${k}.png" alt="" width="${px}" height="${px}">`;
// What a monster is weak to and what it resists, as two small chips: a green up arrow by the element that hits it
// harder, a red down arrow by its own, which it shrugs off. The fight, the hunting ground and the tower all use it.
const matchArrow = (up, px = 14) =>
  `<svg class="marr ${up ? 'up' : 'down'}" width="${px}" height="${px}" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path d="${up ? 'M3 0h1v1h1v1h1v1h1v1H5v3H2V4H0V3h1V2h1V1h1z' : 'M2 0h3v3h2v1H6v1H5v1H4v1H3V6H2V5H1V4H0V3h2z'}"/></svg>`;
export function weakChips(el) {
  const strong = strongAgainst(el);
  const chip = (k, up, word, label) =>
    `<span class="mchip ${up ? 'up' : 'down'}" role="img" aria-label="${label} ${ELEMENTS[k].n}">${matchArrow(up)}${elIc(k, 24)}${word}</span>`;
  return `<span class="mchips">${chip(strong, true, 'Weak', 'Weak to')}${chip(el, false, 'Resists', 'Resists')}</span>`;
}
const clsIc = (k, px = 24) =>
  `<img class="pix elic" src="art/icons/class_${k}.png" alt="" width="${px}" height="${px}">`;
// today's weather helps one element by 15% (plan 31, switch `seasons`)
const wxEl = () => {
  if (!flag('seasons')) return '';
  const s = todaySky();
  return weatherElement(s.weather, s.night);
};
const wxMul = el => {
  if (!flag('seasons')) return 1;
  const s = todaySky();
  return weatherMul(el, s.weather, s.night);
};
function wxLine() {
  const el = wxEl();
  if (!el) return '';
  const s = todaySky();
  return `<p class="sub wxline">${WEATHER_NAME[s.weather]}${s.weather === 'clear' ? (s.night ? ' night' : ' sky') : ''}: ${ELEMENTS[el].n} hits a little harder today.</p>`;
}
// "The Gray Wolf", or an Elite's own name
const theFoe = f => f.n || `The ${MONSTERS[f.m].n}`;
// the same inside a sentence: "hits the Bramble King"
const midFoe = f => theFoe(f).replace(/^The /, 'the ');
const TIER_TXT = { 1: 'One monster. Earns Focus.', 2: 'One monster, twice as hard.', 3: 'Every monster.' };
const rankLine = r => (r ? `<p class="sub">${RANK_NAME[r]}: ${RANK_SAYS[r]}</p>` : '');
function clsDraw() {
  const c = bt.cls,
    t = bt.foes[c.tgt],
    C = CLASSES[c.c],
    box = $('mgBox');
  if (!box || !t) return;
  const lead = clsLive()[0];
  const warn = rankWindsUp(rankOfFoe(lead), c.turn + 1)
    ? `<p class="clswarn"><img class="pix" src="art/icons/windup.png" alt="" width="32" height="32">${esc(theFoe(lead))} is winding up a big hit! Get ready to block.</p>`
    : '';
  if (c.el) {
    const top = tierOf(c.el, c.lv);
    box.innerHTML = `${warn}<div class="mghead"><b>${elIc(c.el, 24)}${ELEMENTS[c.el].n}</b><span>Pick how hard to hit</span></div><div class="clstiers">${[
      1, 2, 3,
    ]
      .filter(n => n <= top)
      .map(
        n =>
          `<button type="button" class="clstier" data-btier="${n}" ${canUse(c.pips, n) ? '' : 'disabled'}><b>${esc(abilityName(c.c, c.el, n))}</b><span>${TIER_TXT[n]}${TIERS[n].cost ? ` ${TIERS[n].cost} Focus.` : ''}</span></button>`,
      )
      .join('')}</div><div class="row"><button type="button" class="ghost" data-bel="">Back</button></div>`;
    return;
  }
  const mel = foeEl(t);
  box.innerHTML = `${warn}<div class="mghead"><b>${clsIc(c.c)}${esc(C.n)}, level ${c.lv}</b><span>Pick an element</span></div><div class="clsels">${ELEMENT_ORDER.map(
    k => {
      const E = ELEMENTS[k],
        has = tierOf(k, c.lv) > 0,
        mu = matchUp(k, mel),
        ready = guardMul(rankOf(c.tgt), k, c.last) < 1; // an Elite is on guard against the element used last
      return `<button type="button" class="clsel${mu > 0 ? ' up' : mu < 0 ? ' down' : ''}" style="--ec:${E.c}" data-bel="${k}" ${has ? '' : 'disabled'}>${elIc(k)}<b>${E.n}${wxEl() === k ? ' ✦' : ''}</b><span>${has ? E.does : `Level ${tierAt(k, 1)}`}</span>${has && mu ? `<em>${matchArrow(mu > 0, 12)}${mu > 0 ? 'Strong' : 'Resisted'}</em>` : ''}${has && ready ? '<em class="onguard">On guard</em>' : ''}</button>`;
    },
  ).join(
    '',
  )}</div>${rankLine(rankOf(c.tgt))}${wxLine()}<div class="row">${c.mended ? '' : `<button type="button" class="ghost" data-bmend ${bt.hp < bt.max ? '' : 'disabled'}>${elIc('mend', 24)}Mend: heal instead</button>`}</div>`;
}
function clsPick(el) {
  const c = bt?.cls;
  if (!c || bt.over || c.phase !== 'pick') return;
  if (el && !tierOf(el, c.lv)) return;
  c.el = el;
  // with only tier 1 of it there is nothing to choose
  if (el && tierOf(el, c.lv) === 1) return clsCast(el, 1);
  clsDraw();
}
function clsTarget(i) {
  const c = bt?.cls;
  if (!c || bt.over || !(bt.foes[i]?.hp > 0)) return;
  c.tgt = i;
  if (bt.rune) runeDraw(bt, runeApi());
  else if (c.phase === 'pick') clsDraw();
  bars();
}
// play one mini-game in the battle box under a title; a game that throws while starting counts as a plain pass
function clsPlay(name, lv, title, cb) {
  const tok = bt;
  mgBoost.left = 0;
  mgBoost.flawless = false;
  mgBoost.hint = null;
  const box = $('mgBox');
  try {
    CLS_GAMES()[name](box, lv, (win, info) => {
      if (bt === tok && !bt.over) cb(win, info);
    });
    box.insertAdjacentHTML('afterbegin', `<p class="clscast">${esc(title)}</p>`);
  } catch (e) {
    console.error(e);
    toast('That game hit a snag, so this one counts.');
    setTimeout(() => {
      if (bt === tok && !bt.over) cb(true);
    }, 0);
  }
  assistBar();
}
const clsGrade = win => grade(win, mgBoost.left, mgBoost.flawless, classSet(settings, 'critTime') / 100);
const clsNote = (g, title, text) =>
  ($('mgBox').innerHTML = `<div class="clsres g${g}"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`);
function clsCast(el, tier) {
  const c = bt?.cls;
  if (!c || bt.over || c.phase !== 'pick' || !el) return;
  if (tierOf(el, c.lv) < tier || !canUse(c.pips, tier)) return;
  c.phase = 'game';
  c.el = el;
  c.tier = tier;
  bars();
  clsPlay(ELEMENTS[el].game, state.prefs.math || 'medium', abilityName(c.c, el, tier), win => clsHit(clsGrade(win)));
}
function clsHit(g) {
  const c = bt.cls,
    name = abilityName(c.c, c.el, c.tier);
  c.phase = 'hit';
  c.pips = pipsAfter(c.pips, c.tier, g);
  bt.res = [...(bt.res || []), g > GLANCE];
  mgBoost.hint = null;
  const hits = TIERS[c.tier].all ? bt.foes.map((f, i) => i).filter(i => bt.foes[i].hp > 0) : [c.tgt];
  let total = 0,
    mu = 0;
  for (const i of hits) {
    const f = bt.foes[i];
    const d = landed(
      Math.round(
        damage({ pow: c.pow, tier: c.tier, g, cls: c.c, att: c.el, monEl: foeEl(f), lv: c.lv, monLv: foeLv(f) }) *
          wxMul(c.el) *
          guardMul(rankOf(i), c.el, c.last),
      ),
      f.hp,
      g,
      clsLive().length === 1,
    );
    f.hp -= d;
    total += d;
    mu = mu || matchUp(c.el, foeEl(f));
    pop(foeId(i), `−${d}`, g === CRIT || matchUp(c.el, foeEl(f)) > 0 ? 'crit' : '');
  }
  const guarded = hits.some(i => guardMul(rankOf(i), c.el, c.last) < 1);
  c.last = c.el;
  const mv = MOVE[c.c];
  if (mv) clsFx('mv_' + mv, foeId(hits[0]), { from: mv === 'slash' ? null : 'bHero', tint: ELEMENTS[c.el].c });
  hits.forEach((i, k) => clsFx('fx_' + c.el, foeId(i), { delay: (mv === 'slash' ? 250 : 450) + k * 80 }));
  const f0 = bt.foes[hits[0]],
    who = hits.length > 1 ? 'every monster' : midFoe(f0);
  clsNote(
    g,
    GRADE_TXT[g],
    `${name} hits ${who} for ${hits.length > 1 ? `${total} in all` : total}.${mu > 0 ? ' Strong!' : mu < 0 ? ' It shrugs it off.' : ''}${guarded ? ' It was ready for that. Try another element.' : ''}${g === GLANCE ? ' A right answer hits much harder.' : ''}`,
  );
  cheer(g > GLANCE);
  bars();
  assistBar();
  if (!clsLive().length) return clsWin();
  save();
  const tok = bt;
  setTimeout(() => bt === tok && !bt.over && clsFoes(), 1100);
}
// Mend: Calm focus instead of an attack, once a fight. A pass heals 30% of her health.
function clsMend() {
  const c = bt?.cls;
  if (!c || bt.over || c.phase !== 'pick' || c.mended || bt.hp >= bt.max) return;
  c.phase = 'game';
  c.tier = 1;
  c.mended = true;
  clsPlay('mgCalm', state.prefs.math || 'medium', 'Mend', win => {
    c.phase = 'hit';
    bt.res = [...(bt.res || []), !!win];
    const h = win ? Math.min(bt.max - bt.hp, Math.ceil(bt.max * 0.3)) : 0;
    bt.hp += h;
    if (h) pop('hero', `+${h}`, 'heal');
    clsNote(
      win ? 1 : 0,
      win ? 'Mended' : 'Not this time',
      win ? `You breathe and heal ${h}.` : 'The calm slipped away.',
    );
    bars();
    const tok = bt;
    setTimeout(() => bt === tok && !bt.over && clsFoes(), 1000);
  });
}
// one hit on the hero; a pet's Guard blocks the first of the fight, whatever its size
function clsTake(d, f) {
  if (d <= 0) {
    clsFx('fx_block', 'bHero');
    return pop('hero', 'Blocked!', 'heal');
  }
  if (canAssist(bt.help, bt.used, 'guard')) {
    bt.used.guard = true;
    petFx('guard');
    pop('hero', `${bt.help.name} blocked it!`, 'heal');
    return assistBar();
  }
  bt.hp = Math.max(0, bt.hp - d);
  pop('hero', `−${d}`);
  const b = $(foeId(bt.foes.indexOf(f)));
  if (b) {
    b.classList.remove('act');
    void b.offsetWidth;
    b.classList.add('act');
  }
}
// the monsters' turn: a big hit from the lead on every third turn (with a block game), a normal hit from the rest
function clsFoes() {
  const c = bt.cls,
    tok = bt,
    live = clsLive(),
    big = rankWindsUp(rankOfFoe(live[0]), ++c.turn),
    atkOf = f => rankAtk(foeAtk(f), rankOfFoe(f));
  c.phase = 'foes';
  const rest = list => {
    if (bt !== tok || bt.over) return;
    const f = list[0];
    if (!f) {
      bars();
      if (bt.hp <= 0) return battleEnd(false, '');
      save();
      return setTimeout(() => bt === tok && !bt.over && clsTurn(), 700);
    }
    clsTake(monsterHit(atkOf(f), c.c, false), f);
    bars();
    if (bt.hp <= 0) return battleEnd(false, '');
    setTimeout(() => rest(list.slice(1)), 450);
  };
  if (!big) {
    clsNote(1, 'Their turn', live.length > 1 ? 'The monsters strike back.' : `${theFoe(live[0])} strikes back.`);
    return setTimeout(() => rest(live), 350);
  }
  const lead = live[0],
    mul = mgBoost.mul;
  mgBoost.mul = mul * 0.6; // a block is quick
  clsPlay(ELEMENTS[foeEl(lead)]?.game || 'mgDuel', 'easy', `Block ${midFoe(lead)}'s big hit!`, win => {
    mgBoost.mul = mul;
    const g = clsGrade(win);
    if (g === CRIT) c.pips = Math.min(PIP_MAX, c.pips + 1);
    clsNote(
      g,
      ['It lands!', 'Half blocked', 'Blocked!'][g],
      [`${theFoe(lead)}'s big hit gets through.`, 'You turn half of it aside.', 'Not a scratch, and you gain 1 Focus.'][
        g
      ],
    );
    clsTake(monsterHit(atkOf(lead), c.c, true, g), lead);
    bars();
    if (bt.hp <= 0) return battleEnd(false, '');
    setTimeout(() => rest(live.slice(1)), 700);
  });
}
// a pet's Ember in a class battle: one free solid tier 1 hit with no element. It can land the last blow.
function clsFreeHit() {
  const c = bt.cls,
    f = bt.foes[c.tgt]?.hp > 0 ? bt.foes[c.tgt] : clsLive()[0];
  if (!f) return;
  const d = Math.min(f.hp, damage({ pow: c.pow, lv: c.lv, monLv: foeLv(f) }));
  f.hp -= d;
  petFx('hit');
  pop(foeId(bt.foes.indexOf(f)), `−${d}`, 'crit');
  bars();
  assistBar();
  if (!clsLive().length) return clsWin();
  if (!(bt.foes[c.tgt]?.hp > 0)) clsTarget(bt.foes.findIndex(x => x.hp > 0));
  save();
}
// a fight's extras on the class XP: half as much again for each Tough or Elite monster, and on the rune board a
// quarter more for a win in par turns or fewer (Admin numbers)
function rankBonus(xp) {
  const r = runeResult(bt);
  if (!xp) return { xp, more: '' };
  const ranked = bt.foes.filter((f, i) => rankOf(i)).length,
    tough = ranked ? Math.round((xp * runeSet(settings, 'runeToughXp') * ranked) / 100 / bt.foes.length) : 0,
    quick = r?.quick ? Math.round((xp * runeSet(settings, 'runeParXp')) / 100) : 0;
  return {
    xp: xp + tough + quick,
    more:
      (!r
        ? ''
        : r.quick
          ? `<p class="clsup"><b>Quick win!</b> ${r.turns} turn${r.turns === 1 ? '' : 's'} against a par of ${r.par}${quick ? `: +${quick} ${esc(CLASSES[bt.cls.c].n)} XP` : ''}.</p>`
          : `<p class="sub">${r.turns} turns. Win in ${r.par} or fewer for a quick win bonus.</p>`) +
      (tough ? `<p class="clsup"><b>Tougher than most.</b> +${tough} ${esc(CLASSES[bt.cls.c].n)} XP.</p>` : ''),
  };
}
// the fight is won: class XP for every monster beaten, then the usual rewards for the map encounter
function clsWin() {
  const c = bt.cls,
    C = CLASSES[c.c],
    mul = battleMul(state.prefs.math || 'medium', settings);
  let xp = bt.foes.reduce((n, f) => n + classXpWin(foeLv(f), c.lv, mul, classSet(settings, 'classXpPct')), 0);
  // the day's bounty: the first win against that monster pays double class XP
  // a tower win pays class XP only while the day's tower rewards last, and the bounty is not claimed there
  const tw = bt.tower ? winKind(bt.tower.n, state.tower, gameDay(), towerSet(settings, 'towerDaily')) : null;
  if (tw) xp = towerXp(xp, tw.paid, tw.first ? 100 : towerSet(settings, 'towerXpPct'));
  const rb = rankBonus(xp);
  xp = rb.xp;
  const b = tw || bt.raid ? null : bounty(),
    claimed = !!b && !b.done && bt.foes.some(f => f.m === b.m);
  if (claimed) {
    xp *= 2;
    b.done = true;
    bt.sure = b.m; // its part is a sure drop (addParts)
  }
  state.cls = { ...freshClasses(), ...state.cls };
  const was = clsLvOf(c.c).l;
  state.cls[c.c] = Math.max(0, +state.cls[c.c] || 0) + xp;
  const now = clsLvOf(c.c).l,
    held = !!clsLvOf(c.c).held;
  const opened = [];
  for (let l = was + 1; l <= now; l++) opened.push(...opensAt(c.c, l));
  const more =
    rb.more +
    (claimed
      ? `<p class="clsup"><b>Bounty claimed!</b> Double ${esc(C.n)} XP and a sure ${esc(MATS[MONSTER_PART[b.m]])}.</p>`
      : '') +
    (xp ? `<p class="clsxp">+${xp} ${esc(C.n)} XP</p>` : '') +
    (now > was
      ? `<p class="clsup"><b>${esc(C.n)} level ${now}!</b>${opened.length ? ` New: ${opened.map(esc).join(', ')}.` : ''}</p>`
      : '') +
    (held
      ? `<p class="clsup">${esc(gateLine(c.c, isKid(), clsPath(c.c).useIron))}. Your ${esc(C.n)} XP is saved.</p>`
      : '');
  if (xp) emit('classXp', { cls: c.c, xp, from: was, to: now });
  if (tw) {
    const r = towerWin(mul, tw);
    return battleEnd(true, r.t, more + r.more);
  }
  const t = bt.raid ? raidWin() : bt.elite ? eliteWin(mul) : bt.hunt ? huntWin(mul) : victory(bt.id, 'battle');
  battleEnd(true, t, more);
}
// Gear the switches allow: an item with `sw` is sold, found and crafted only while that switch is on.
const itemsOn = () => Object.fromEntries(Object.entries(ITEMS).filter(([, x]) => !x.sw || flag(x.sw)));
// monster parts from a won class battle, added to its loot
function addParts(got, monsters) {
  const p = partDrops(monsters, classSet(settings, 'partPct'), Math.random, bt?.sure || '');
  for (const k in p) got[k] = (got[k] || 0) + p[k];
}
// Why a piece can't be worn yet, or ''. With class battles on a weapon needs its class's level (1, 10 or 20
// by tier) and not the hero's; everything else needs the hero's level as before. need: the piece's own level.
function wearLock(id, need = ITEMS[id]?.lv) {
  const x = ITEMS[id];
  if (x?.slot === 'weapon' && flag('classes')) {
    const c = classOf(weaponType(id)),
      lv = weaponClassLv(x.tier);
    return myClassLv(c) >= lv ? '' : `needs ${CLASSES[c].n} level ${lv}`;
  }
  return need > myLevel() ? `needs level ${showLv(need)}` : '';
}
// the Classes card on the hero's page: each class, its level and what the next level opens
function renderClasses() {
  const host = $('v-character');
  let card = $('clsCard');
  if (!flag('classes')) return card?.remove();
  if (!host) return;
  if (!card) {
    card = document.createElement('div');
    card.className = 'card';
    card.id = 'clsCard';
    card.innerHTML =
      '<header><h2>Classes</h2><span class="badge" id="clsNow"></span></header><div class="body" id="clsBody"></div>';
    // the weapon is the class, so the card belongs to the Gear pane (hero.js setMeTab shows and hides it)
    card.dataset.mepane = 'gear';
    card.hidden = !document.querySelector('[data-metab="gear"].on');
    ($('meSide') || host).append(card);
  }
  const mine = myClass();
  $('clsNow').textContent = CLASSES[mine].n;
  $('clsBody').innerHTML =
    `<p class="sub">The weapon you hold is your class. Each class levels up by winning fights with its weapon.</p>` +
    CLASS_ORDER.map(k => {
      const C = CLASSES[k],
        L = clsLvOf(k),
        nx = nextOpen(k, L.l);
      return `<div class="clsrow${k === mine ? ' on' : ''}"><div class="nm">${clsIc(k, 28)}<b>${C.n}</b> <span class="pill num">Level ${L.l}</span>${k === mine ? ' <span class="badge tg">In hand</span>' : ''}</div><div class="hp"><i style="width:${(100 * L.into) / L.need}%"></i></div><div class="mt">${L.cap ? 'Master' : L.held ? esc(gateLine(k, isKid(), clsPath(k).useIron)) : `${L.into}/${L.need} XP`} · ${C.wt[0].toUpperCase() + C.wt.slice(1)} · ${esc(C.bonus)}${nx ? ` · Level ${nx}: ${opensAt(k, nx).map(esc).join(', ')}` : ''}</div></div>`;
    }).join('');
}

// ---------- hunting grounds and the daily bounty (class battles) ----------
// Any place outside a town is a hunting ground: she picks one of the region's monsters and a fight starts for
// the usual AP, as often as she has AP. A hunt pays class XP, half gold and loot, and no hero XP, so hero
// levels keep coming from real life. From class level 10 she may take on a pack of two, from 20 a pack of
// three: the one she picked leads, the others are from the same region.
const huntHere = () => {
  const m = state.map,
    here = m && !m.to ? PLACE[m.at] : null;
  return flag('classes') && here && here.k !== 'town' ? here : null;
};
function rollBounty() {
  if (!flag('classes') || !state.map) return false;
  const day = gameDay();
  if (state.hunt?.day === day && MONSTERS[state.hunt.m]) return false;
  const ids = Object.values(MONSTERS)
    .filter(M => (REGION[M.r]?.lv || 1) <= myLevel() && monNeed(M.id).ok) // never one she may not fight yet
    .map(M => M.id);
  state.hunt = { day, m: bountyPick(day, ids), done: false };
  return true;
}
// today's bounty, or null. Posted on the day's tick; also here, for a switch turned on in the middle of a day.
function bounty() {
  if (!flag('classes') || !state.map) return null;
  if (state.hunt?.day !== gameDay()) rollBounty();
  return MONSTERS[state.hunt?.m] ? state.hunt : null;
}
// the bounty as the kid board shows it: {img, text, sub}, or null when there is none or it is claimed
export function bountyBoardLine() {
  const b = bounty();
  if (!b || b.done) return null;
  const M = MONSTERS[b.m];
  return {
    img: `art/mon/${M.id}.png`,
    text: `Today's bounty: ${M.n}`,
    sub: `Find one in ${REGION[M.r].n} for double class XP`,
  };
}
function bountyLine() {
  const b = bounty();
  if (!b) return '';
  const M = MONSTERS[b.m];
  return `<p class="bounty${b.done ? ' done' : ''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="32" height="32"><span>${
    b.done
      ? `<b>Today's bounty is claimed.</b> A new one is posted tomorrow.`
      : `<b>Today's bounty: ${esc(M.n)}</b> (${esc(REGION[M.r].n)}). Your first win against one pays double class XP.`
  }</span></p>`;
}
function huntCard() {
  const here = huntHere();
  if (!here) return '';
  const cls = myClass(),
    lv = myClassLv(cls),
    max = packMax(lv),
    cost = fightCost(settings),
    b = bounty();
  const rows = Object.values(MONSTERS)
    .filter(M => M.r === here.r)
    .map(M => {
      const bn = b && !b.done && b.m === M.id,
        nd = monNeed(M.id);
      const btns = Array.from({ length: max }, (_, i) => i + 1)
        .map(
          n =>
            `<button class="qb${n > 1 ? ' ghost' : ''}" data-hunt="${M.id}" data-hn="${n}">${n === 1 ? `Hunt${cost ? ` · ${apf(cost)} AP` : ''}` : `Pack of ${n}`}</button>`,
        )
        .join('');
      return `<div class="q mon"><img class="pix" src="art/mon/${M.id}.png" alt="" width="48" height="48"><div><div class="nm">${esc(M.n)}${ranksOn() ? rankTag(roll(huntSeed(M.id, 0))) : ''}${bn ? ' <span class="badge tg"><img class="pix" src="art/icons/bounty.png" alt="" width="16" height="16">Bounty</span>' : ''}</div><div class="mt">${weakChips(MONSTER_ELEMENT[M.id])}</div>${needHtml(nd)}</div><div class="mbtn">${nd.ok ? btns : ''}</div></div>`;
    })
    .join('');
  if (!rows) return '';
  const R = REGION[here.r],
    low = (R.lv || 1) - lv;
  return `<div class="card huntcard"><header>${ico('hunt', 22)}<h2>Hunting ground</h2><span class="badge">${clsIc(cls, 16)}${esc(CLASSES[cls].n)} ${lv}</span></header><div class="body"><p class="sub">Pick a monster to hunt. A hunt pays ${esc(CLASSES[cls].n)} XP, gold and loot.${low > 0 ? ` These monsters are level ${R.lv}, so your level ${lv} ${esc(CLASSES[cls].n)} hits softer here.` : ''}</p>${rows}</div></div>`;
}
function openHunt(mid, n) {
  const here = huntHere(),
    M = MONSTERS[mid];
  if (!here || !M || M.r !== here.r || (bt && !bt.over)) return;
  const nd = monNeed(mid);
  if (!nd.ok) return toast(`${M.n}: ${needTxt(nd)}`);
  n = Math.max(1, Math.min(packMax(myClassLv()), Math.round(n) || 1));
  const paid = payFight();
  if (paid < 0) return;
  const pool = Object.values(MONSTERS).filter(x => x.r === M.r && monNeed(x.id).ok);
  const foes = [M, ...Array.from({ length: n - 1 }, () => pool[mgRand(pool.length)])].map((X, i) => {
    const hp = packHp(X.hp, n);
    return { id: 'hunt' + i, m: X.id, at: here.id, hp, max: hp };
  });
  startFight({ id: 'hunt0', paid, foes, hunt: { m: mid, at: here.id, n } });
}
// a hunt's rewards: loot and half gold for every monster in the pack; no hero XP and no gear
function huntWin(mul) {
  const crafting = flag('craft'),
    got = {};
  let gold = 0;
  for (const f of bt.foes) {
    const M = MONSTERS[f.m];
    gold += huntGold(M.hp, mul);
    const g = crafting
      ? monsterLoot(M.r, Math.random, +settings.craftRegionPct || 0)
      : { [M.loot[mgRand(M.loot.length)]]: 1 };
    for (const k in g) got[k] = (got[k] || 0) + g[k];
  }
  addParts(
    got,
    bt.foes.map(f => f.m),
  );
  const { left } = lootToPack(got);
  gold = difEarn(gold); // difficulty (docs/plans/43-difficulty.md)
  state.gold += gold;
  state.wins = (state.wins || 0) + bt.foes.length;
  const lead = MONSTERS[bt.foes[0].m];
  emit('battleWin', {
    monster: lead.id,
    region: lead.r,
    at: bt.hunt.at,
    how: 'battle',
    gold,
    hunt: bt.foes.length,
    pack: bt.foes.map(f => f.m),
  });
  const loot = [
    ...Object.entries(got).map(
      ([k, v]) => `${v - (left[k] || 0)} ${MATS[k]}${left[k] ? ` (${left[k]} left behind: pack full)` : ''}`,
    ),
    `${gold} gold`,
  ];
  const beaten = bt.foes.length > 1 ? `The pack of ${bt.foes.length} is beaten` : `Defeated ${lead.n}`;
  if (rareChest(lead, { got, left, gold })) return `${beaten}! It dropped a chest!`;
  return `${beaten}! Loot: ${loot.join(', ')}`;
}

// ---------- the regions' Elites (switch `ranks`, docs/plans/64-ranks-legendary.md) ----------
// One stands at a place in every region. She travels there and fights it for the usual AP, at full health every time.
// A win pays class XP, gold, its part and a Guardian trophy (the Epic step of improving armour), and it comes back a
// week later. The day of each win is state.map.elite {region: day}, inside the map, so older code keeps it.
const eliteDay = r => eliteBack(r, state.map?.elite, gameDay(), rankSet(settings, 'eliteDays'));
// the Elites of the regions she may enter: [{r, n, m, at, back, here, nd}]
export function eliteList() {
  if (!ranksOn() || !state.map) return [];
  const m = state.map;
  return REGIONS.filter(R => ELITES[R.id] && R.lv <= myLevel())
    .map(R => {
      const at = elitePlace(R.id, PLACES),
        E = ELITES[R.id];
      return {
        r: R.id,
        n: E.n,
        m: E.m,
        at,
        back: eliteDay(R.id),
        here: !m.to && m.at === at,
        nd: needCheck(eliteReq(R.id)),
      };
    })
    .filter(e => PLACE[e.at] && MONSTERS[e.m]);
}
const backTxt = n => (n === 1 ? 'Beaten. It is back tomorrow.' : `Beaten. It is back in ${n} days.`);
const trophyTxt = () => {
  const n = rankSet(settings, 'eliteTrophies');
  return n ? `${n > 1 ? n + ' × ' : ''}${MATS[TROPHY]}` : '';
};
function eliteRow(e) {
  const cost = fightCost(settings),
    P = PLACE[e.at],
    carries = [trophyTxt(), MATS[MONSTER_PART[e.m]], 'gold'].filter(Boolean).join(', ');
  const where = e.here ? '' : `At ${P.n}, ${REGION[e.r].n}. `;
  const btn = e.back
    ? ''
    : !e.here
      ? `<a class="qb ghost qtlink" href="#map" data-elitemap="${P.id}">Show on the map</a>`
      : e.nd.ok
        ? `<button class="qb" data-elite="${e.r}">Fight${cost ? ` · ${apf(cost)} AP` : ''}</button>`
        : '';
  return `<div class="q mon elrow${e.back ? ' done' : ''}"><img class="pix" src="art/mon/${e.m}.png" alt="" width="56" height="56"><div><div class="nm">${esc(e.n)}${rankTag('elite')}</div><div class="mt">${esc(where)}${e.back ? backTxt(e.back) : `Carries ${esc(carries)}.`}</div>${e.back ? '' : `<div class="mt">${weakChips(MONSTER_ELEMENT[e.m])}</div>${needHtml(e.nd)}`}</div><div class="mbtn">${btn}</div></div>`;
}
// The Elites card. all: every one she can reach (the Battle screen); otherwise only the one where she stands.
function eliteCard(all = false) {
  const list = eliteList().filter(e => all || e.here);
  if (!list.length) return '';
  // the one she stands beside, then the ones that are there now, the nearest to her level first
  const order = [...list].reverse().sort((a, b) => b.here - a.here || !!a.back - !!b.back);
  return `<div class="card elitecard"><header><img class="pix" src="art/icons/rank_elite.png" alt="" width="24" height="24"><h2>${all ? 'Elites' : 'An Elite is here'}</h2></header><div class="body"><p class="sub">One Elite guards each region. Its trophy makes Rare armour Epic.</p>${order.map(eliteRow).join('')}</div></div>`;
}
// the line on a place's card on the map
export function eliteLine(place) {
  const e = eliteList().find(x => x.at === place);
  return e
    ? `<p class="sub elline"><img class="pix" src="art/icons/rank_elite.png" alt="" width="24" height="24"><span><b>${esc(e.n)}</b>, an Elite. ${e.back ? backTxt(e.back) : 'It guards this place.'}</span></p>`
    : '';
}
function openElite(r) {
  if (bt && !bt.over) return;
  const e = eliteList().find(x => x.r === r);
  if (!e) return;
  if (!e.here) return toast(`${e.n} stands at ${PLACE[e.at].n}. Travel there to fight it.`);
  if (e.back) return toast(backTxt(e.back));
  if (!e.nd.ok) return toast(`${e.n}: ${needTxt(e.nd)}`);
  const paid = payFight();
  if (paid < 0) return;
  startFight({ id: 'elite0', paid, foes: [eliteFoe(r, MONSTERS, e.at)], elite: { r, n: e.n, at: e.at } });
}
// an Elite's rewards: no hero XP (like a hunt), gold for its bigger health, its part and the trophy
function eliteWin(mul) {
  const { r, n, at } = bt.elite,
    f = bt.foes[0],
    got = eliteLoot(MONSTER_PART[f.m], TROPHY, rankSet(settings, 'eliteTrophies'));
  const { left } = lootToPack(got);
  // it is a week until the next one, so a full pack never costs her the trophy
  if (left[TROPHY]) {
    state.mats[TROPHY] = (state.mats[TROPHY] || 0) + left[TROPHY];
    delete left[TROPHY];
  }
  const gold = difEarn(2 * huntGold(f.max, mul));
  state.gold += gold;
  state.wins = (state.wins || 0) + 1;
  state.map.elite = { ...state.map.elite, [r]: gameDay() };
  state.log.unshift({ t: `Beat ${n}, the Elite of ${REGION[r].n}`, xp: 0, prof: null, ts: Date.now(), gold });
  emit('battleWin', { monster: f.m, region: r, at, how: 'battle', gold, elite: r });
  // always a gilded chest (switch `chest3d`, docs/plans/65-chest-3d.md)
  if (chestOn()) {
    bt.chest = {
      gold: true,
      head: `${n} dropped a chest!`,
      bg: r,
      loot: chestLootOf({ got, left, gold }),
      lost: lostLine(left),
    };
    return `${n} is beaten!`;
  }
  const loot = [
    ...Object.entries(got).map(
      ([k, v]) => `${v - (left[k] || 0)} ${MATS[k]}${left[k] ? ` (${left[k]} left behind: pack full)` : ''}`,
    ),
    `${gold} gold`,
  ];
  return `${n} is beaten! Loot: ${loot.join(', ')}`;
}

// ---------- the family raid's finishing battle (switch `raid`, docs/plans/52-family-raids.md) ----------
// raid.js says when a hero has one, builds the boss and pays the win; here it is one more fight: free, at full
// health every time, in the hero's own game. pic is the boss's picture as HTML, win() pays and returns {got, gold,
// pot: Stars it added to the family pot}.
export function openRaid({ foe, wk, pic, win }) {
  if (bt && !bt.over) return;
  startFight({ id: foe.id, paid: 0, foes: [foe], raid: { n: foe.n, wk, pic, win } });
}
function raidWin() {
  const { n, win } = bt.raid,
    { got, gold, pot } = win();
  const loot = [
    ...chestLootOf({ got, gold }),
    ...(pot ? [{ ic: 'rw_star', n: pot, t: 'Stars for the family pot' }] : []),
  ];
  if (chestOn() && loot.length) {
    bt.chest = { gold: true, head: 'Your share of the loot!', bg: MONSTERS[bt.foes[0].m].r, loot, lost: '' };
    return `${n} is beaten! Your share is in this chest.`;
  }
  return `${n} is beaten!${loot.length ? ` Loot: ${loot.map(l => `${l.n} ${l.t}`).join(', ')}` : ''}`;
}

// side effects (event listeners, first draw), run by app.js in the original order
// ---------- Cloudclimb Tower (switch `tower`, needs `classes`; docs/plans/40-tower.md) ----------
// A free practice arena on the Battle screen: no AP, no travel. Floors 1 to 60 are hero levels (their monsters
// are that level's, a little tougher than the map's), floors 61 to 100 only get tougher, so the climb asks for
// a higher class, better gear and sharper play. Her highest floor is kept. A new floor opens a chest once; a cleared floor can be fought again.
// Only the first towerDaily wins of a day pay (class XP, gold, loot, the chest); after that the stairs up stay
// shut until tomorrow and cleared floors are practice for fun. No hero XP, no Stars, no gear. Rules: tower-rules.js.
const towerOn = () => flag('tower') && flag('classes') && !!state.map;
const towerDay = () => towerSet(settings, 'towerDaily');
// stand-ins until the tower's own pictures arrive (docs/ART-REQUESTS-TOWER.md): the Stormwatch tower icon and
// the loot ability's bag
const TOWER_PIC = 'art/icons/cloudclimb.png';
// a floor's chest; a Guardian's is bigger and gilded
const chestPic = n => (isGuardian(n) ? 'art/icons/tower_chest_guard.png' : 'art/icons/tower_chest.png');
const STAIRS_PIC = 'art/icons/tower_stairs.png';
const towerImg = (src, px) => `<img class="pix twic" src="${src}" alt="" width="${px}" height="${px}">`;
// "The stairs up open again tomorrow" gets the roped-off stair; other locks stay text
const lockPic = lock => (/tomorrow/.test(lock) ? towerImg(STAIRS_PIC, 24) : '');
function floorRow(n) {
  const foes = floorFoes(n),
    lead = MONSTERS[foes[0].m],
    lv = myClassLv(),
    flv = floorLv(n),
    lock = floorLock(n, state.tower, gameDay(), towerDay());
  const who =
    foes.length > 1
      ? `${esc(lead.n)} and ${foes.length - 1} more`
      : `${isGuardian(n) ? 'Guardian ' : ''}${esc(lead.n)}`;
  const chest = [
    `${chestGold(n, towerSet(settings, 'towerGoldPct'))} gold`,
    'loot',
    chestParts(n) ? esc(MATS[MONSTER_PART[lead.id]]) : '',
    chestTrophies(n) ? esc(MATS[TROPHY]) : '',
    chestRecipeTier(n) && flag('craft') ? 'a crafting recipe' : '',
  ].filter(Boolean);
  return `<div class="q mon twnext${isGuardian(n) ? ' guard' : ''}"><img class="pix" src="art/mon/${lead.id}.png" alt="" width="56" height="56"><div><div class="nm">Floor ${n}: ${who}${isGuardian(n) ? ' <span class="badge tg"><img class="pix" src="art/icons/tower_guard.png" alt="" width="16" height="16">Guardian</span>' : ''}</div><div class="mt">Monsters of level ${flv}</div><div class="mt">${weakChips(MONSTER_ELEMENT[lead.id])}</div><div class="mt twchest">${towerImg(chestPic(n), 18)}Chest: ${chest.join(', ')}</div>${flv > lv ? `<div class="mt">Your ${esc(CLASSES[myClass()].n)} is level ${lv}, so hits land softer up here.</div>` : ''}${lock ? `<div class="mt twlock">${lockPic(lock)}${esc(lock)}.</div>` : ''}</div>${lock ? '' : `<div class="mbtn"><button class="qb" data-tower="${n}">Climb</button></div>`}</div>`;
}
function towerCard() {
  if (!towerOn()) return '';
  const t = state.tower,
    best = towerBest(t),
    next = nextFloor(t),
    left = paidLeft(t, gameDay(), towerDay()),
    cap = towerDay();
  const today = !cap
    ? 'The tower is for practice today.'
    : left
      ? `${left} of ${cap} tower reward${cap === 1 ? '' : 's'} left today.`
      : 'Today’s tower rewards are all won. Cleared floors are free practice, and the stairs up open again tomorrow.';
  const worn = wornPieces(state, ITEMS),
    gd = Math.round((weaponMul(worn.weapon?.r) - 1) * 100),
    gh = Math.round((armourMul(worn, myLevel()) - 1) * 100);
  const gearLine = `<p class="sub twgear">Your gear: hits ${gd ? `+${gd}%` : 'as normal'}, health ${gh ? `+${gh}%` : 'as normal'}. A rarer weapon hits harder and rarer armour adds health.</p>`;
  const floors = best
    ? `<p class="sub twre">Fight a cleared floor again${left ? ' for a small reward' : ' for practice'}:</p><div class="twfloors">${Array.from(
        { length: Math.min(best, 12) },
        (_, i) => best - i,
      )
        .map(
          n =>
            `<button type="button" class="twf${isGuardian(n) ? ' guard' : ''}" data-tower="${n}" aria-label="Floor ${n}">${n}</button>`,
        )
        .join('')}</div>`
    : '';
  return `<div class="card towercard"><header>${towerImg(TOWER_PIC, 24)}<h2><a class="twtitle" href="#tower">${TOWER_NAME}</a></h2><span class="badge">${best ? `Floor ${best} of ${TOWER_TOP}` : 'Unclimbed'}</span></header><div class="body"><p class="sub">Free fights, no AP. Every floor is harder than the last and has a chest the first time. The top floors take the best gear and sharp play. ${today}</p>${
    next
      ? floorRow(next)
      : `<p class="bounty done">${towerImg(TOWER_PIC, 32)}<span><b>You stand at the top of ${TOWER_NAME}.</b> Every floor is yours to fight again.</span></p>`
  }${gearLine}${floors}<div class="row twopenpage"><a class="qb ghost qtlink" href="#tower">See the whole tower</a></div></div></div>`;
}
function openTower(n) {
  if (!towerOn() || (bt && !bt.over)) return;
  n = Math.round(n) || 0;
  const lock = floorLock(n, state.tower, gameDay(), towerDay());
  if (lock) return toast(lock);
  const foes = floorFoes(n).map((f, i) => ({ ...f, id: 'tower' + i, at: state.map.at }));
  startFight({ id: 'tower0', paid: 0, foes, tower: { n } });
}
// the crafting recipes the tower may teach: the ones the switches allow, as tower-rules.js reads them
const towerRecipes = () =>
  flag('craft')
    ? Object.values(CRAFT)
        .filter(r => (!r.sw || flag(r.sw)) && (!r.item || !ITEMS[r.item]?.sw || flag(ITEMS[r.item].sw)))
        .map(r => ({ id: r.id, tier: r.tier, how: r.how }))
    : [];
function teachRecipe(maxTier) {
  if (!maxTier || !flag('craft')) return '';
  if (!state.craft || typeof state.craft !== 'object') state.craft = { known: [] };
  if (!Array.isArray(state.craft.known)) state.craft.known = [];
  const id = pickRecipe(towerRecipes(), state.craft.known, maxTier, Math.random);
  if (!id) return '';
  state.craft.known.push(id);
  state.log.unshift({ t: `${TOWER_NAME} taught the ${CRAFT[id].n} recipe`, xp: 0, prof: null, ts: Date.now() });
  return CRAFT[id].n;
}
// A tower win. kind: {paid, first} from winKind, read before the save changes. Returns {t, more}: the victory
// line and the extra lines and buttons under it.
function towerWin(mul, kind) {
  const n = bt.tower.n,
    lead = MONSTERS[bt.foes[0].m],
    gpct = towerSet(settings, 'towerGoldPct'),
    got = {};
  let gold = 0,
    recipe = '';
  const add = (k, v) => v > 0 && (got[k] = (got[k] || 0) + v);
  if (kind.paid) {
    if (kind.first) {
      gold = chestGold(n, gpct);
      for (let i = 0; i < chestLoot(n); i++) add(lead.loot[mgRand(lead.loot.length)], 1);
      add(MONSTER_PART[lead.id], chestParts(n));
      add(TROPHY, chestTrophies(n));
      recipe = teachRecipe(chestRecipeTier(n));
      // a chest with no recipe left to teach pays its gold again
      if (chestRecipeTier(n) && !recipe && flag('craft')) gold *= 2;
    } else {
      gold = replayGold(n, mul, gpct);
      if (Math.random() * 100 < replayTrophyPct(n)) add(TROPHY, 1);
      add(lead.loot[mgRand(lead.loot.length)], 1);
      addParts(
        got,
        bt.foes.map(f => f.m),
      );
      if (Math.random() * 100 < towerSet(settings, 'towerRecipePct')) recipe = teachRecipe(replayRecipeTier(n));
    }
  }
  const { left } = lootToPack(got);
  gold = difEarn(gold); // difficulty (docs/plans/43-difficulty.md)
  state.gold += gold;
  state.tower = afterWin(n, state.tower, gameDay(), kind.paid);
  if (kind.paid) {
    state.wins = (state.wins || 0) + bt.foes.length;
    emit('battleWin', {
      monster: lead.id,
      region: lead.r,
      at: state.map.at,
      how: 'battle',
      gold,
      tower: n,
      pack: bt.foes.map(f => f.m),
    });
  }
  if (kind.first)
    state.log.unshift({ t: `Cleared floor ${n} of ${TOWER_NAME}`, xp: 0, prof: null, ts: Date.now(), gold });
  const loot = [
    ...Object.entries(got).map(
      ([k, v]) => `${v - (left[k] || 0)} ${MATS[k]}${left[k] ? ` (${left[k]} left behind: pack full)` : ''}`,
    ),
    gold ? `${gold} gold` : '',
  ].filter(Boolean);
  const cap = towerDay(),
    rest = paidLeft(state.tower, gameDay(), cap),
    next = nextFloor(state.tower),
    lock = next ? floorLock(next, state.tower, gameDay(), cap) : '';
  const inside = { gold: isGuardian(n), bg: towerBackdrop(n), lost: lostLine(left) };
  if (kind.first)
    bt.chest = {
      ...inside,
      head: isGuardian(n) ? 'The Guardian’s chest opens!' : 'The chest opens!',
      loot: chestLootOf({ got, left, gold, recipe }),
    };
  // on a cleared floor only a rare find comes in a chest
  else if (chestOn() && (recipe || got[TROPHY] > (left[TROPHY] || 0)))
    bt.chest = { ...inside, head: 'A rare drop!', loot: chestLootOf({ got, left, gold, recipe }) };
  const t = !kind.paid
    ? `Floor ${n} cleared again. Good practice!`
    : kind.first
      ? `Floor ${n} cleared! ${isGuardian(n) ? 'The Guardian left a chest.' : 'There is a chest here.'}`
      : `Floor ${n} cleared again. ${bt.chest ? 'You find a chest!' : `You find ${loot.join(', ')}`}`;
  // A new floor's chest: everything in it is already saved above, so the tap only shows it. She taps the chest,
  // it springs open and lists what was inside, with the way to her pack.
  const chest = bt.chest ? chestBox(bt.chest) : '';
  const more =
    chest +
    (recipe && !bt.chest ? `<p class="clsup"><b>New crafting recipe:</b> ${esc(recipe)}.</p>` : '') +
    `<p class="sub twleft">${
      !kind.paid
        ? 'Today’s tower rewards are all won, so this one was for fun. They come back tomorrow.'
        : rest
          ? `${rest} tower reward${rest === 1 ? '' : 's'} left today.`
          : 'That was today’s last tower reward. Cleared floors stay open for practice.'
    }</p>` +
    (n >= TOWER_TOP && kind.first ? `<p class="clsup"><b>You reached the top of ${TOWER_NAME}!</b></p>` : '') +
    (next && !lock
      ? `<div class="row"><button class="go" data-tower="${next}">Climb to floor ${next}</button></div>`
      : next
        ? `<p class="sub">${esc(lock)}.</p>`
        : '');
  return { t, more };
}

export function init() {
  onLeave(() => bt && closeBattle());
  settingDefaults({ ...BATTLE_DEFAULTS, ...CLASS_DEFAULTS, ...TOWER_DEFAULTS, ...RUNE_DEFAULTS, ...RANK_DEFAULTS });
  feature('classes', 'Battles: classes, elements and abilities (docs/plans/C1-battle-classes.md)');
  feature(
    'tower',
    `${TOWER_NAME}: 100 floors of free practice fights that get harder each floor (needs classes; plan 40)`,
  );
  feature(
    'runes',
    'Rune board: fights on a board of element runes, chains for hits, tougher monsters spoil it (needs classes; plan 50)',
  );
  feature(
    'ranks',
    'Monster ranks: Tough monsters in every fight and an Elite in every region that carries a Guardian trophy (needs classes; plan 64)',
  );
  // the tower: the highest floor cleared and the day's paid wins (STATE_V 21)
  stateDefaults({ tower: freshTower() });
  // class XP by class, and the day's bounty (STATE_V 9)
  stateDefaults({ cls: freshClasses(), hunt: { day: '', m: '', done: false } });
  onRender(renderClasses, { view: 'character' });
  // Second Wind (balance pass): 2× XP on the next few real-life quests on the day it is cast
  beforeAward(ctx => {
    if (!ctx.prof || ctx.quiet || !(ctx.xp > 0)) return;
    const max = setting(settings, 'windQuests');
    if (!windBoost(state.cast, gameDay(), !!castToday()?.fx?.wind, max)) return;
    state.cast.wind = (+state.cast.wind || 0) + 1;
    ctx.xp *= 2;
    const n = max - state.cast.wind;
    ctx.notes.push(`Second Wind 2×${n > 0 ? ` (${n} more today)` : ''}`);
  });
  adminCard('aBattle', 'Battles and balance', renderAdmin);
  labCard(
    'Battles',
    `<p class="sub">A fight costs AP (Admin > Battles and balance). Fill or empty the AP pool with the travel buttons above, and bring targets with the monster buttons.</p>
    <div class="row"><button class="ghost" data-labact="bWind">Cast Second Wind</button><button class="ghost" data-labact="bDrop">Find gear now</button></div>`,
  );
  labCard(
    'Class battles',
    `<p class="sub">Needs the classes switch. The class is the weapon in hand: buy a bow or a staff at a blacksmith to change it. Hunt from any place outside a town on the Map tab.</p>
    <div class="row"><button class="ghost" data-labact="cLv1">Class level 1</button><button class="ghost" data-labact="cLv10">Class level 10</button><button class="ghost" data-labact="cLv20">Class level 20</button><button class="ghost" data-labact="cLv30">Class level 30</button></div>
    <div class="row"><button class="ghost" data-labact="cParts">3 of every monster part</button><button class="ghost" data-labact="cBounty">Post the bounty again</button></div>`,
  );
  for (const lv of [1, 10, 20, 30])
    labAct('cLv' + lv, labDo =>
      labDo(
        () => {
          state.cls = { ...freshClasses(), ...state.cls, [myClass()]: CLASS_XP[lv - 1] };
        },
        () => `${CLASSES[myClass()].n} level ${myClassLv()}`,
      ),
    );
  labAct('cParts', labDo =>
    labDo(() => {
      state.mats = state.mats || {};
      for (const k of Object.values(MONSTER_PART)) state.mats[k] = (state.mats[k] || 0) + 3;
    }, '3 of every monster part (the pack may be over full)'),
  );
  labCard(
    'Elites',
    `<p class="sub">Needs the classes and ranks switches. Each Elite stands at a place on the map; move there with the travel buttons above.</p>
    <div class="row"><button class="ghost" data-labact="elBack">Bring every Elite back</button><button class="ghost" data-labact="elGo">Go to the hardest Elite I can reach</button></div>`,
  );
  labAct('elBack', labDo =>
    labDo(() => {
      state.map.elite = {};
    }, 'Every Elite is at its place'),
  );
  labAct('elGo', labDo =>
    labDo(
      () => {
        const e = eliteList().pop();
        if (e)
          Object.assign(state.map, { at: e.at, to: '', prog: 0, visited: [...new Set([...state.map.visited, e.at])] });
      },
      () => (eliteList().length ? `You are at ${PLACE[state.map.at].n}` : 'No Elite: turn the ranks switch on'),
    ),
  );
  labCard(
    TOWER_NAME,
    `<p class="sub">Needs the classes and tower switches. The tower is on the Battle screen.</p>
    <div class="row"><button class="ghost" data-labact="tReset">Back to the ground floor</button><button class="ghost" data-labact="tDay">Today's rewards again</button><button class="ghost" data-labact="tUp5">5 floors cleared</button></div>`,
  );
  labAct('tReset', labDo =>
    labDo(() => {
      state.tower = freshTower();
    }, 'The tower is unclimbed'),
  );
  labAct('tDay', labDo =>
    labDo(() => {
      state.tower = { ...freshTower(), ...state.tower, day: '', paid: 0 };
    }, 'The tower pays again today'),
  );
  labAct('tUp5', labDo =>
    labDo(
      () => {
        state.tower = { ...freshTower(), ...state.tower, best: Math.min(TOWER_TOP, towerBest(state.tower) + 5) };
      },
      () => `Floor ${towerBest(state.tower)} cleared`,
    ),
  );
  labAct('cBounty', labDo =>
    labDo(
      () => {
        if (state.hunt) state.hunt.done = false;
      },
      () => (bounty() ? `Bounty: ${MONSTERS[bounty().m].n}` : 'No bounty: turn the classes switch on'),
    ),
  );
  labAct('bWind', labDo =>
    labDo(() => {
      state.cast = { day: gameDay(), id: 'wind' };
    }, 'Second Wind: 2× XP on the next quests today'),
  );
  labAct('bDrop', labDo =>
    labDo(
      () => {
        const M = MONSTERS[(state.enc || [])[0]?.m] || MONSTERS.wolf;
        const pool = dropPool(ITEMS, {
          owned: state.inv,
          tier: regionTier(REGION[M.r], PLACES, TOWNS),
          regionLv: REGION[M.r].lv,
          slotOk: sl => !!SLOTS[sl] || flag('gearstats'),
        });
        if (pool.length) state.inv.push(pool[mgRand(pool.length)].id);
      },
      () => `Pack: ${state.inv.length} pieces`,
    ),
  );
  // a new day's monsters wander in: once-a-day work, out of the drawing path (1.7)
  onTick(spawnEncounters);
  onTick(rollBounty);
  // finished quests also wear down the monster you're targeting (on the XP before difficulty, so Easy earns more
  // per fight but doesn't fight faster)
  afterAward(ctx => {
    const x = ctx.baseXp ?? ctx.xp;
    const hit = !ctx.nohit && x > 0 ? encHit(Math.round(x / 2), 'quests') : '';
    if (hit) ctx.notes.push(hit);
  });
  onRender(renderMonsters, { view: 'board' });
  document.addEventListener('hq-battleheroes', () => {
    const h = $('bHero');
    if (h && bt) h.innerHTML = battleHero();
  });
  document.addEventListener('click', e => {
    let b;
    if ((b = e.target.closest('[data-fight]'))) {
      e.preventDefault();
      return openBattle(b.dataset.fight);
    }
    if ((b = e.target.closest('[data-enc]')) && !mapDragged) return openBattle(b.dataset.enc);
    if ((b = e.target.closest('[data-etarget]'))) {
      state.encTarget = b.dataset.etarget;
      save();
      render();
      return;
    }
    if (e.target.closest('[data-bflee]')) {
      const x = btEnc();
      if (x && !bt.over)
        toast(
          bt.tower
            ? 'You step back out of the tower.'
            : bt.elite
              ? `You step back. ${bt.elite.n} stays where it is.`
              : bt.raid
                ? `You step back. ${bt.raid.n} is still staggered, so finish the fight any time.`
                : bt.hunt
                  ? 'You slip away from the hunt.'
                  : `You slip away. The ${MONSTERS[x.m].n} keeps its wounds.`,
        );
      return closeBattle();
    }
    if (e.target.closest('[data-bclose]')) return closeBattle();
    const ab = e.target.closest('[data-bassist]');
    if (ab) return useAssist(ab.dataset.bassist);
    if (e.target.closest('[data-bstew]')) return eatStew();
    if ((b = e.target.closest('[data-elite]'))) return openElite(b.dataset.elite);
    if ((b = e.target.closest('[data-hunt]'))) return openHunt(b.dataset.hunt, +b.dataset.hn || 1);
    if ((b = e.target.closest('[data-twchest]'))) {
      if (bt?.chest) showChest(bt.chest); // opens over this screen, which then has the list ready under it
      const box = b.closest('.twchest2');
      box.classList.add('open');
      b.setAttribute('aria-expanded', 'true');
      b.disabled = true;
      b.querySelector('b').textContent = 'Opened!';
      box.querySelector('.twloot').hidden = false;
      return;
    }
    if (e.target.closest('[data-twpack]')) {
      // her pack is the Gear pane on the Me tab
      closeBattle();
      setTimeout(() => {
        document.querySelector('[data-metab="gear"]')?.click();
        document.querySelector('#gearBox .mats')?.scrollIntoView({ block: 'center' });
      }, 60);
      return;
    }
    if ((b = e.target.closest('[data-tower]'))) return openTower(+b.dataset.tower);
    if ((b = e.target.closest('[data-bel]'))) return clsPick(b.dataset.bel);
    if ((b = e.target.closest('[data-btier]'))) return clsCast(bt?.cls?.el, +b.dataset.btier);
    if ((b = e.target.closest('[data-btgt]'))) return clsTarget(+b.dataset.btgt);
    if (e.target.closest('[data-bmend]')) return clsMend();
    if ((b = e.target.closest('[data-bstyle]'))) return pickStyle(b.dataset.bstyle);
    if (e.target.closest('[data-rnpow]')) return bt?.rune && runePower(bt, runeApi());
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pequip]');
    if (!b) return;
    const x = ITEMS[b.dataset.pequip];
    if (!x) return;
    // found gear needs its level, like gear from a shop (roadmap B17, balance pass)
    if (wearLock(x.id)) return toast(`${x.n} ${wearLock(x.id)}`);
    state.equip[x.slot] = x.id;
    toast(`Equipped ${x.n}`);
    save();
    render();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bdiff]');
    if (!b) return;
    state.prefs.math = b.dataset.bdiff;
    save();
    document.querySelectorAll('[data-bdiff]').forEach(x => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-checked', String(x === b));
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && bt) closeBattle();
  });
  document.addEventListener('change', e => {
    const k = e.target.dataset?.batset;
    if (!k || !isOwner) return;
    const f = ADMIN_FIELDS.find(x => x[0] === k);
    const v = Math.max(f[2], Math.min(f[3], +(Math.round((+e.target.value || 0) / f[4]) * f[4]).toFixed(2)));
    e.target.value = v;
    setSettings({ ...settings, [k]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings)
      .then(() => toast('Saved'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  });
}

// ---------- Admin: the balance numbers ----------
// [key, label, min, max, step]
const ADMIN_FIELDS = [
  ['fightAP', 'AP a fight costs (0 = free)', 0, 10, 0.1],
  ['battleEasy', 'Battle reward on Easy (×)', 0, 3, 0.05],
  ['battleMedium', 'Battle reward on Medium (×)', 0, 3, 0.05],
  ['battleHard', 'Battle reward on Hard (×)', 0, 3, 0.05],
  ['dropPct', 'Chance a win finds gear (%)', 0, 100, 1],
  ['gearStatDiv', 'Item levels per gear stat point (0 = no stat points)', 0, 30, 1],
  ['battleXpPct', 'Battle XP on the one-year level curve (%)', 0, 200, 5],
  ['bossXP', 'Boss XP at least', 0, 1000, 10],
  ['bossXPMin', 'Boss XP per minute', 0, 10, 0.5],
  ['windQuests', 'Second Wind: quests doubled', 0, 10, 1],
  // class battles (switch `classes`)
  ['classXpPct', 'Class battles: class XP from a win (%)', 0, 400, 5],
  ['critTime', 'Class battles: timer left for a critical (%)', 0, 100, 5],
  ['partPct', 'Class battles: chance a win drops the monster’s part (%)', 0, 100, 5],
  ['encMax', 'Class battles: wandering monsters on the map at once', 1, 10, 1],
  ['encNew', 'Class battles: new wandering monsters a day', 0, 6, 1],
  // Cloudclimb Tower (switch `tower`)
  ['towerDaily', 'Tower: wins a day that pay rewards', 0, 30, 1],
  ['towerXpPct', 'Tower: class XP from a cleared floor (% of a hunt’s)', 0, 200, 5],
  ['towerGoldPct', 'Tower: gold from chests and wins (%)', 0, 300, 5],
  ['towerRecipePct', 'Tower: chance a cleared floor teaches a crafting recipe (%)', 0, 100, 1],
  // the rune board (switch `runes`)
  ['runeToughPct', 'Chance a monster is Tough (%)', 0, 100, 5],
  ['needPct', 'Places, spots and monsters: how much of a stat they ask for (%, 0 asks for nothing)', 0, 300, 10],
  ['runeToughXp', 'Extra class XP for a Tough or Elite monster (%)', 0, 200, 5],
  ['eliteDays', 'Elites on the map: days until a beaten one is back', 1, 60, 1],
  ['eliteTrophies', 'Elites on the map: Guardian trophies from a win', 0, 10, 1],
  ['runeParXp', 'Rune board: extra class XP for a quick win, in par turns or fewer (%)', 0, 200, 5],
];
function renderAdmin(body) {
  const val = k =>
    k in RANK_DEFAULTS
      ? rankSet(settings, k)
      : k in RUNE_DEFAULTS
        ? runeSet(settings, k)
        : k in TOWER_DEFAULTS
          ? towerSet(settings, k)
          : k in CLASS_DEFAULTS
            ? classSet(settings, k)
            : setting(settings, k);
  if (body.dataset.drawn) {
    ADMIN_FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-batset="${k}"]`);
      if (i && document.activeElement !== i) i.value = val(k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">Starting values from the balance pass. Battles take AP from the same pool as travel and gathering; quests and steps that wear a monster down cost nothing.</p>
    ${ADMIN_FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-batset="${k}" value="${val(k)}"></label>`).join('')}`;
}

export {
  bt,
  closeBattle,
  wearLock,
  huntCard,
  eliteCard,
  towerCard,
  myClass,
  myClassLv,
  encHit,
  encTarget,
  monRows,
  openBattle,
  spawnEncounters,
  statPts,
  heroSheet,
};
