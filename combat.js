// Home Quests: Monsters and battles.
import { $, esc } from './util.js';
import {
  afterAward,
  award,
  emit,
  flag,
  gameDay,
  onRender,
  profile,
  render,
  save,
  sceneActors,
  state,
  toast,
} from './core.js';
import { canEnter, mapDragged, myLevel } from './travel.js';
import { closeTown } from './town.js';
import { lootToPack } from './gather.js';

// ---------- monsters and battles ----------
// Monsters wander in near you each day. Finished quests and steps wear down your target;
// a battle finishes one now, one mini-game per round. Wounds stay on the monster if you flee or fall.
const statPts = k => 1 + Math.floor((state.statXP[k] || 0) / 150);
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
  const got = {};
  for (let k = 1 + (Math.random() < 0.5 ? 1 : 0); k > 0; k--) {
    const mt = M.loot[mgRand(M.loot.length)];
    got[mt] = (got[mt] || 0) + 1;
  }
  const { left } = lootToPack(got); // a full pack leaves the rest behind (economy G1)
  let drop = null;
  if (Math.random() < 0.2) {
    const rl = REGION[M.r].lv,
      pool = Object.values(ITEMS).filter(
        x => !state.inv.includes(x.id) && x.lv <= rl + 4 && x.slot !== 'pack' && (SLOTS[x.slot] || flag('gearstats')),
      );
    if (pool.length) {
      drop = pool[mgRand(pool.length)];
      state.inv.push(drop.id);
    }
  }
  const bonus = Math.round(e.max / 10);
  state.gold += bonus;
  state.wins = (state.wins || 0) + 1;
  const msg = award({
    xp: 20 + Math.round(e.max / 3),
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
    ...(drop ? [drop.n + ' (in your pack)'] : []),
    `${bonus} bonus gold`,
  ];
  emit('battleWin', { monster: M.id, region: M.r, at: e.at, how });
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
        return `<div class="q mon${on ? ' tgt' : ''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="48" height="48"><div><div class="nm">${esc(M.n)}${on ? ' <span class="badge tg">Target</span>' : ''}</div><div class="hp"><i style="width:${(100 * e.hp) / e.max}%"></i></div><div class="mt">${e.hp}/${e.max} HP · near ${esc(P.n)} · weak to ${WEAK_TXT[M.weak]} · ${left > 1 ? `leaves in ${left} days` : 'leaves after today'}</div></div><div class="mbtn">${on ? '' : `<button class="qb ghost" data-etarget="${e.id}">Target</button>`}<button class="qb" data-fight="${e.id}">Fight</button></div></div>`;
      })
      .join('') || '<p class="empty">No monsters nearby. New ones wander in each day.</p>')
  );
}
function renderMonsters() {
  $('monList').innerHTML = monRows();
  $('monBadge').textContent = state.wins ? `${state.wins} defeated` : 'New each day';
}
let bt = null;
function openBattle(id) {
  const e = (state.enc || []).find(x => x.id === id);
  if (!e) return;
  if (bt && !bt.over && bt.id === id) return;
  closeTown();
  const hmax = 60 + 3 * myLevel() + 2 * statPts('END');
  bt = { id, hp: hmax, max: hmax, streak: 0, round: 0, over: false };
  renderBattle();
  const b = $('battle');
  b.hidden = false;
  b.scrollTop = 0;
  document.body.classList.add('townopen');
  setTimeout(nextRound, 350);
}
function closeBattle() {
  if (bt) bt.over = true;
  bt = null;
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
  const pet = sceneActors(46);
  const diff = state.prefs.math || 'medium';
  $('battle').innerHTML = `<div class="bw"><div class="bscene" style="background-image:url(art/battle/${M.r}.png)">
  <div class="tbar"><button class="tback" data-bflee>‹ Run away</button><div class="bdiff segtabs" role="radiogroup" aria-label="Challenge">${['easy', 'medium', 'hard'].map(k => `<button type="button" role="radio" data-bdiff="${k}" class="${diff === k ? 'on' : ''}" aria-checked="${diff === k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
  ${pet ? `<div class="ftr bpet">${pet}</div>` : ''}<p class="bubble bcheer" id="bCheer">${pet ? "Let's do this!" : ''}</p><span class="pill num bstreak" id="bStreak" hidden></span>
  <div class="ftr hero"><div class="fsp" id="bHero">${battleHero()}</div></div>
  <div class="ftr foe"><div class="fsp" id="bFoe"><img class="pix" src="art/mon/${M.id}.png" alt="${esc(M.n)}" width="112" height="112"></div></div></div>
  <div class="bvs"><div class="fhp hero"><b>${esc(profile.name || 'You')}</b><div class="hp"><i id="bHeroHp"></i></div><span id="bHeroTxt"></span></div><span class="vs">VS</span><div class="fhp foe"><b>${esc(M.n)}</b><div class="hp"><i id="bFoeHp"></i></div><span id="bFoeTxt"></span></div></div>
  <div class="bchips"><span class="bweak">Weak to ${WEAK_TXT[M.weak]}</span><span class="brounds">Rounds <span id="bDots"></span></span></div>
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
  // a game that throws while starting is skipped (no damage either way) instead of stalling the battle
  try {
    g($('mgBox'), state.prefs.math || 'medium', (win, info) => {
      if (bt === tok && !bt.over) roundEnd(win, info);
    });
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
    : `<div class="bres"><h3>You fall back to rest</h3><p class="sub">The ${esc(M.n)} keeps its wounds (${e.hp}/${e.max} HP). Your quests and steps keep wearing it down.</p><div class="row"><button class="go" data-fight="${id}">Fight again</button><button data-bclose>Back</button></div></div>`;
  if (win) $('bFoe').classList.add('gone');
  save();
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  // a new day's monsters wander in before anything is drawn
  onRender(() => {
    if (spawnEncounters()) save();
  }, 'before');
  // finished quests also wear down the monster you're targeting
  afterAward(ctx => {
    const hit = !ctx.nohit && ctx.xp > 0 ? encHit(Math.round(ctx.xp / 2), 'quests') : '';
    if (hit) ctx.notes.push(hit);
  });
  onRender(renderMonsters);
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
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pequip]');
    if (!b) return;
    const x = ITEMS[b.dataset.pequip];
    if (!x) return;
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
}

export { bt, closeBattle, encHit, encTarget, monRows, openBattle, spawnEncounters, statPts };
