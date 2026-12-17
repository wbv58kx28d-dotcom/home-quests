// Home Quests: Monsters and battles.
import { $, esc } from './util.js';
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  adminCard,
  afterAward,
  onTick,
  award,
  beforeAward,
  castToday,
  emit,
  flag,
  fs,
  gameDay,
  isOwner,
  labAct,
  labCard,
  onRender,
  profile,
  render,
  save,
  sceneActors,
  setSettings,
  settingDefaults,
  settings,
  state,
  statTotal,
  toast,
} from './core.js';
import { apAtLeast, r1, showLv } from './rules.js';
import { MONSTER_PARTS, monsterLoot } from './craft-rules.js';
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
import { closeTown } from './town.js';
import { lootToPack } from './gather.js';
import { petBattleHelp } from './pets.js';
import { DISTRACT_MS, QUICK_MUL, canAssist, freeHit } from './pets-rules.js';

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
  let n = Math.min(ENC_MAX - state.enc.length, first ? 2 : 1 + (Math.random() < 0.5 ? 1 : 0));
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
    const pool = dropPool(ITEMS, {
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
  const { left } = lootToPack(got); // a full pack leaves the rest behind (economy G1)
  // battle rewards scale with the challenge picked (×0.75 / ×1 / ×1.25); a passive win pays as before
  const mul = how === 'battle' ? battleMul(state.prefs.math || 'medium', settings) : 1;
  const bonus = Math.round((e.max / 10) * mul);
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
    ...(drop ? [`${drop.n} (${drop.lv > myLevel() ? `needs level ${showLv(drop.lv)} to wear` : 'in your pack'})`] : []),
    `${bonus} bonus gold`,
  ];
  emit('battleWin', { monster: M.id, region: M.r, at: e.at, how, gold: bonus });
  return `Defeated ${M.n}! ${msg} · Loot: ${loot.join(', ')}`;
}
function monRows() {
  const t = encTarget();
  return (
    `<p class="sub">Finished quests and steps wear down your target. Fight to finish one now.</p>` +
    ((state.enc || [])
      .map(e => {
        const M = MONSTERS[e.m],
          P = PLACE[e.at],
          left = ENC_DAYS - encAge(e),
          on = t && t.id === e.id;
        return `<div class="q mon${on ? ' tgt' : ''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="48" height="48"><div><div class="nm">${esc(M.n)}${on ? ' <span class="badge tg">Target</span>' : ''}</div><div class="hp"><i style="width:${(100 * e.hp) / e.max}%"></i></div><div class="mt">${e.hp}/${e.max} HP · near ${esc(P.n)} · weak to ${WEAK_TXT[M.weak]} · ${left > 1 ? `leaves in ${left} days` : 'leaves after today'}</div></div><div class="mbtn">${on ? '' : `<button class="qb ghost" data-etarget="${e.id}">Target</button>`}<button class="qb" data-fight="${e.id}">${fightLabel()}</button></div></div>`;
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
function openBattle(id) {
  const e = (state.enc || []).find(x => x.id === id);
  if (!e) return;
  if (bt && !bt.over && bt.id === id) return;
  const paid = payFight();
  if (paid < 0) return;
  save();
  closeTown();
  const hmax = 60 + 3 * myLevel() + 2 * statPts('END');
  // the companion's battle abilities (pets P5): help = what it brings, used = what's spent this fight
  bt = { id, hp: hmax, max: hmax, streak: 0, round: 0, over: false, paid, help: petBattleHelp(), used: {} };
  mgBoost.mul = bt.help?.quick ? QUICK_MUL : 1;
  mgBoost.add = 0;
  mgBoost.hint = null;
  renderBattle();
  const b = $('battle');
  b.hidden = false;
  b.scrollTop = 0;
  document.body.classList.add('townopen');
  setTimeout(nextRound, 350);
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
  const e = state.enc.find(x => x.id === bt.id),
    M = MONSTERS[e.m],
    R = REGION[M.r];
  const pet = sceneActors(matchMedia('(min-width: 700px)').matches ? 120 : 88); // 80 px art: the hero's is twice that
  const diff = state.prefs.math || 'medium';
  $('battle').innerHTML = `<div class="bw"><div class="bscene" style="background-image:url(art/battle/${M.r}.png)">
  <div class="tbar"><button class="tback" data-bflee>‹ Run away</button><div class="bdiff segtabs" role="radiogroup" aria-label="Challenge">${['easy', 'medium', 'hard'].map(k => `<button type="button" role="radio" data-bdiff="${k}" class="${diff === k ? 'on' : ''}" aria-checked="${diff === k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
  ${pet ? `<div class="ftr bpet">${pet}</div>` : ''}<p class="bubble bcheer" id="bCheer">${pet ? "Let's do this!" : ''}</p><span class="pill num bstreak" id="bStreak" hidden></span>
  <div class="ftr hero"><div class="fsp" id="bHero">${battleHero()}</div></div>
  <div class="ftr foe"><div class="fsp" id="bFoe"><img class="pix" src="art/mon/${M.id}.png" alt="${esc(M.n)}" width="112" height="112"></div></div></div>
  <div class="bvs"><div class="fhp hero"><b>${esc(profile.name || 'You')}</b><div class="hp"><i id="bHeroHp"></i></div><span id="bHeroTxt"></span></div><span class="vs">VS</span><div class="fhp foe"><b>${esc(M.n)}</b><div class="hp"><i id="bFoeHp"></i></div><span id="bFoeTxt"></span></div></div>
  <div class="bchips"><span class="bweak">Weak to ${WEAK_TXT[M.weak]}</span>${stewBtn()}<span class="brounds">Rounds <span id="bDots"></span></span></div>
  <div class="bassist" id="bAssist" ${bt.help ? '' : 'hidden'}></div>
  <div class="bbody"><div class="mg" id="mgBox"></div><p class="sub bhint">${esc(R.n)}. Win a round to strike. Lose one and it strikes you.</p></div></div>`;
  bars();
}
// the hero turned toward the monster with an idle loop; falls back to the standing sprite while the art loads
function battleHero() {
  const w = ITEMS[state.equip.weapon] && BATTLE_ART.weapons.includes(state.equip.weapon) ? state.equip.weapon : 'sword';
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
function useAssist(kind) {
  if (!bt || bt.over || !canAssist(bt.help, bt.used, kind, assistNow())) return;
  const e = state.enc.find(x => x.id === bt.id);
  if (!e) return;
  bt.used[kind] = true;
  if (kind === 'time') {
    mgBoost.add += DISTRACT_MS;
    petFx('time');
    pop('foe', 'Distracted!', 'crit');
  } else if (kind === 'hint') {
    mgBoost.hint();
    pop('hero', 'Hint!', 'heal');
  } else if (kind === 'hit') {
    const d = freeHit(e.max, myLevel(), e.hp);
    e.hp -= d;
    petFx('hit');
    pop('foe', `−${d}`, 'crit');
    bars();
    if (e.hp <= 0) {
      // the pet lands the last blow: the game on screen stops and the fight is won
      const t = victory(e.id, 'battle');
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
  const e = bt && state.enc.find(x => x.id === bt.id);
  if (!e) return;
  $('bHeroHp').style.width = (100 * bt.hp) / bt.max + '%';
  $('bHeroTxt').textContent = `${bt.hp}/${bt.max}`;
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
  const el = $(who === 'foe' ? 'bFoe' : 'bHero');
  if (!el) return;
  const p = document.createElement('span');
  p.className = 'bpop ' + (cls || '');
  p.textContent = t;
  el.append(p);
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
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
function roundEnd(win, info) {
  const e = state.enc.find(x => x.id === bt.id);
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
      const t = victory(e.id, 'battle');
      return battleEnd(true, t);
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
    bt.streak = 0;
    bt.hp = Math.max(0, bt.hp - M.atk);
    pop('hero', `−${M.atk}`);
    bars();
    if (bt.hp <= 0) return battleEnd(false, '');
  }
  setTimeout(nextRound, 750);
}
function battleEnd(win, t) {
  bt.over = true;
  const id = bt.id,
    e = state.enc.find(x => x.id === id),
    M = e && MONSTERS[e.m];
  $('mgBox').innerHTML = win
    ? `<div class="bres win"><h3>Victory!</h3><p>${esc(t)}</p><button class="go" data-bclose>Back</button></div>`
    : `<div class="bres"><h3>You fall back to rest</h3><p class="sub">The ${esc(M.n)} keeps its wounds (${e.hp}/${e.max} HP). Your quests and steps keep wearing it down.</p><div class="row"><button class="go" data-fight="${id}">${fightCost(settings) ? `Fight again · ${apf(fightCost(settings))} AP` : 'Fight again'}</button><button data-bclose>Back</button></div></div>`;
  if (win) $('bFoe').classList.add('gone');
  save();
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  settingDefaults({ ...BATTLE_DEFAULTS });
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
  // finished quests also wear down the monster you're targeting
  afterAward(ctx => {
    const hit = !ctx.nohit && ctx.xp > 0 ? encHit(Math.round(ctx.xp / 2), 'quests') : '';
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
      const x = bt && state.enc.find(y => y.id === bt.id);
      if (x && !bt.over) toast(`You slip away. The ${MONSTERS[x.m].n} keeps its wounds.`);
      return closeBattle();
    }
    if (e.target.closest('[data-bclose]')) return closeBattle();
    const ab = e.target.closest('[data-bassist]');
    if (ab) return useAssist(ab.dataset.bassist);
    if (e.target.closest('[data-bstew]')) return eatStew();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pequip]');
    if (!b) return;
    const x = ITEMS[b.dataset.pequip];
    if (!x) return;
    // found gear needs its level, like gear from a shop (roadmap B17, balance pass)
    if (x.lv > myLevel()) return toast(`${x.n} needs level ${showLv(x.lv)}`);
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
];
function renderAdmin(body) {
  const val = k => setting(settings, k);
  if (body.dataset.drawn) {
    ADMIN_FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-batset="${k}"]`);
      if (i && document.activeElement !== i) i.value = val(k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">Starting values from the balance pass. Battles take AP from the same pool as travel and gathering; quests and steps that wear a monster down cost nothing.</p>
    ${ADMIN_FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-batset="${k}" value="${val(k)}" style="width:70px"></label>`).join('')}`;
}

export { bt, closeBattle, encHit, encTarget, monRows, openBattle, spawnEncounters, statPts };
