// Home Quests: Test lab (owner only).
import { fresh, lvlFrom, showLv, xpForLevel } from './rules.js';
import { $, esc } from './util.js';
import { featureGroupsHtml, groupFlagNames, markHalfOn, trackOpen } from './feature-groups.js';
import {
  FEATURES,
  LAB_ACTS,
  active,
  applyGrants,
  chars,
  flag,
  flushSave,
  gameDay,
  isOwner,
  lab,
  labAct,
  labCard,
  labClock,
  labFlags,
  loadChar,
  loaded,
  merge,
  now,
  onRender,
  emit,
  on,
  ownCid,
  profile,
  quests,
  render,
  save,
  setActive,
  setLab,
  setLabClock,
  setLabFlags,
  setProfile,
  setState,
  state,
  toast,
} from './core.js';
import { draft, setDraft } from './creator.js';
import { AP, apf, arrive, cam, earnAP, logSteps, myLevel, setSelPlace } from './travel.js';
import { setLabAsks } from './treasure.js';
import { closeTown, openTown } from './town.js';
import { bt, closeBattle, encTarget, spawnEncounters } from './combat.js';

// ---------- Test lab (owner only) ----------
// Test mode swaps in a throwaway copy of a hero. The whole game works as usual, but saves go to this
// browser only, nothing posts to the family feed, and the clock can jump ahead to test daily resets.
const LAB_KEY = 'hq-lab';
const openLabGroups = new Set(); // feature groups folded open in the lab card
const MG_NAMES = {
  mgDuel: 'Number duel',
  mgRune: 'Rune lock',
  mgPairs: 'Memory pairs',
  mgWord: 'Word forge',
  mgPath: 'Path puzzle',
  mgRhythm: 'Rhythm strike',
  mgCalm: 'Calm focus',
  mgRiddle: 'Lore riddle',
};
function labStore() {
  if (!lab) return;
  $('sync').textContent = 'Test mode: not saved';
  try {
    localStorage.setItem(
      LAB_KEY,
      JSON.stringify({ cid: lab.cid, from: lab.from, start: lab.start, clock: labClock, state, profile }),
    );
  } catch (e) {}
}
function labStart(from) {
  if (lab || !isOwner) return;
  flushSave();
  const st = from === 'fresh' ? fresh() : merge(JSON.parse(JSON.stringify(state)));
  setLab({
    cid: active,
    from: from === 'fresh' ? 'a fresh level 1 hero' : 'a copy of ' + profile.name,
    start: JSON.stringify(st),
  });
  setLabClock(0);
  setState(st);
  setProfile({ ...profile, look: { ...profile.look } });
  setDraft(null);
  labStore();
  render();
  toast('Test mode on. Nothing you do now is saved for real.');
}
function labResume() {
  let d = null;
  try {
    d = JSON.parse(localStorage.getItem(LAB_KEY) || 'null');
  } catch (e) {}
  if (!d || !d.state || !chars[d.cid]) return;
  flushSave();
  setLab({ cid: d.cid, from: d.from || 'a test hero', start: d.start || JSON.stringify(fresh()) });
  setLabClock(+d.clock || 0);
  setActive(d.cid);
  setState(merge(d.state));
  setProfile({ name: d.profile?.name || profile.name, look: normLook(d.profile?.look), iron: !!d.profile?.iron });
  setDraft(null);
}
function labExit() {
  if (!lab) return;
  const cid = lab.cid;
  setLab(null);
  setLabAsks({});
  setLabFlags({});
  setLabClock(0);
  try {
    localStorage.removeItem(LAB_KEY);
  } catch (e) {}
  if (window.WORLD_TRY) {
    try {
      localStorage.removeItem('hq-worldtry');
    } catch (e) {}
    location.reload();
    return;
  }
  if (bt) closeBattle();
  closeTown();
  loadChar(chars[cid] ? cid : ownCid);
  setDraft(null);
  setSelPlace('');
  render();
  $('sync').textContent = '';
  toast('Back to your real hero. Test changes were thrown away.');
}
function labReset() {
  if (!lab) return;
  setState(merge(JSON.parse(lab.start)));
  setLabClock(0);
  if (bt) closeBattle();
  setSelPlace('');
  save();
  render();
  toast('Test hero reset to where you started');
}
function labDo(fn, msg) {
  if (!lab) {
    toast('Start test mode first');
    return;
  }
  fn();
  save();
  render();
  if (typeof msg === 'function') msg = msg();
  if (msg) toast(msg);
}

// the parts of the lab that change with the game; forms and the arcade are static so typing isn't lost
let labInit = false;
function renderLab() {
  if (!isOwner || !loaded) return;
  if (!labInit) labSetup();
  document.body.classList.toggle('labon', !!lab);
  $('labBar').hidden = !lab;
  const days = Math.round(labClock / 864e5);
  $('labBarTxt').textContent = lab
    ? `Test mode · ${days ? `clock +${days} day${days > 1 ? 's' : ''} · ` : ''}nothing is saved or shared`
    : '';
  $('labBadge').textContent = lab ? 'On' : 'Off';
  $('labBadge').classList.toggle('on', !!lab);
  $('labModeBody').innerHTML = lab
    ? `<p>You are testing with <b>${esc(lab.from)}</b>. Play anything: quests, the map, shops, battles. Changes stay in this browser and nothing reaches the family feed. The Quest Creator is paused, and the Admin tab still changes real data.</p>
    ${window.WORLD_TRY ? `<p class="labtry"><b>Play-testing your map draft.</b> Places, trails, monster spots and quest markers come from the draft; the painted art is still the live map until you publish. <button class="ghost" data-labact="trystop">Stop testing the draft</button></p>` : ''}
    <p class="sub">Game day: <b>${esc(gameDay())}</b>${days ? ` (${days} ahead of today)` : ''} · Level ${lvlFrom(state.xp).l} · ${state.xp.toLocaleString()} XP · ${state.gold.toLocaleString()} gold</p>
    <div class="row"><button class="ghost" data-labact="reset">Reset to where I started</button><button class="go" data-labact="exit">Exit test mode</button></div>`
    : `<p>Test mode gives you a throwaway hero. Everything in the game works as usual, but nothing is saved to the family database, nothing posts to the family feed and your real progress isn't touched. Exiting throws the test hero away.</p>
    <div class="row"><button class="go" data-labact="start-copy">Test with a copy of ${esc(profile.name)}</button><button data-labact="start-fresh">Test with a fresh level 1 hero</button></div>
    <p class="sub">The mini-game arcade and hero preview below work without test mode.</p>`;
  document.querySelectorAll('.labfs').forEach(f => (f.disabled = !lab));
  // live lists
  const here = state.map.at;
  $('labWhere').textContent = state.map.to
    ? `On the road from ${PLACE[here].n} to ${PLACE[state.map.to].n} (${apf(state.map.prog)} of ${roadLen(here, state.map.to)} AP)`
    : `At ${PLACE[here].n} · ${state.map.visited.length} of ${PLACES.length} places visited`;
  {
    const d = AP.today();
    $('labAP').textContent =
      `Pool ${apf(state.map.ap)} / ${apf(AP.cap())} AP · today: steps ${apf(d.steps || 0)}, quests ${apf(d.quest || 0)} of ${AP.day()}, road ${apf(d.road || 0)}, lab ${apf(d.lab || 0)}`;
  }
  if (document.activeElement?.id !== 'labMonAt') $('labMonAt').value = here;
  const t = encTarget();
  $('labEnc').innerHTML = (state.enc || []).length
    ? state.enc
        .map(e => {
          const M = MONSTERS[e.m];
          return `<div class="q mon${t && t.id === e.id ? ' tgt' : ''}"><img class="pix" src="art/mon/${M.id}.png" alt="" width="40" height="40"><div><div class="nm">${esc(M.n)}</div><div class="mt">${e.hp}/${e.max} HP · near ${esc(PLACE[e.at]?.n || e.at)} · weak to ${WEAK_TXT[M.weak]} · since ${esc(e.day)}</div></div>
   <div class="labbtns"><button class="go mini" data-fight="${e.id}">Fight</button><button class="ghost mini" data-labenc="hp1:${e.id}">HP to 1</button><button class="ghost mini" data-labenc="full:${e.id}">Full HP</button><button class="ghost mini" data-labenc="rm:${e.id}">Remove</button></div></div>`;
        })
        .join('')
    : '<p class="empty">No monsters out. Spawn one above.</p>';
  $('labMonCount').textContent = `${(state.enc || []).length} out · ${state.wins || 0} defeated`;
  labPreview();
}
function labSetup() {
  labInit = true;
  const opt = (v, t, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(t)}</option>`;
  $('labProf').innerHTML = Object.entries(PROF)
    .filter(([k]) => k !== 'iron')
    .map(([k, P]) => opt(k, P.n))
    .join('');
  $('labItem').innerHTML = Object.values(SLOTS)
    .map((n, i) => {
      const sl = Object.keys(SLOTS)[i];
      return `<optgroup label="${esc(n)}">${Object.values(ITEMS)
        .filter(x => x.slot === sl)
        .map(x => opt(x.id, `${x.n} (Lv ${showLv(x.lv)})`))
        .join('')}</optgroup>`;
    })
    .join('');
  $('labPlace').innerHTML = $('labMonAt').innerHTML = REGIONS.map(
    r =>
      `<optgroup label="${esc(r.n)} · Lv ${showLv(r.lv)}">${PLACES.filter(p => p.r === r.id)
        .map(p => opt(p.id, p.n))
        .join('')}</optgroup>`,
  ).join('');
  $('labTown').innerHTML = Object.keys(TOWNS)
    .map(id => opt(id, PLACE[id].n))
    .join('');
  $('labMon').innerHTML = REGIONS.map(
    r =>
      `<optgroup label="${esc(r.n)}">${Object.values(MONSTERS)
        .filter(m => m.r === r.id)
        .map(m => opt(m.id, `${m.n} · ${m.hp} HP`))
        .join('')}</optgroup>`,
  ).join('');
  $('labIron').innerHTML = IRONCH.map((c, i) => opt(i, `${i + 1}. ${c.n}`)).join('');
  $('arcGame').innerHTML = opt('any', 'Random') + MINIGAMES.map((g, i) => opt(i, MG_NAMES[g.name] || g.name)).join('');
  $('pvWeapon').innerHTML =
    opt('', 'No weapon') + BATTLE_ART.weapons.map(w => opt(w, ITEMS[w]?.n || w, w === 'sword')).join('');
}
// hero preview: the current look on all six bodies, standing and in the battle idle
let pvKey = '';
function labPreview(force) {
  if (!$('pvGrid')) return;
  const w = $('pvWeapon').value,
    src = $('pvLook').value;
  const look = src === 'draft' && draft ? draft : profile.look;
  const key = JSON.stringify(look) + w + battleArt.ready;
  if (!force && key === pvKey) return;
  pvKey = key;
  $('pvGrid').innerHTML = BATTLE_ART.bases
    .map(b => {
      const [race, build] = b.split('_');
      const L = normLook({ ...look, race, build });
      const url = heroBattleStrip(L, w);
      return `<div class="pvcell"><div class="pvst">${heroSvg(L, 64, false)}</div><div class="pvbt">${url ? `<div class="bhero" style="--z:1.2;background-image:url(${url})"></div>` : '<span class="sub">Loading…</span>'}</div><span class="sub">${esc(lookOpt('race', race)[1])} · ${esc(lookOpt('build', build)[1])}</span></div>`;
    })
    .join('');
}

function labJson() {
  $('labJson').value = JSON.stringify(state, null, 1);
  $('labJsonInfo').textContent =
    `${(JSON.stringify(state).length / 1024).toFixed(1)} KB · the Firestore limit for one character is 1,024 KB`;
}

// mini-game arcade: any game at any difficulty, no rewards and no test mode needed
let arcTok = 0;
const arcTally = {};
function arcPlay() {
  const pick = $('arcGame').value,
    lv = $('arcDiff').value;
  const g = pick === 'any' ? MINIGAMES[mgRand(MINIGAMES.length)] : MINIGAMES[+pick];
  const nm = MG_NAMES[g.name] || g.name;
  const tok = ++arcTok,
    box = $('arcBox'),
    t0 = performance.now();
  box.hidden = false;
  $('arcRes').textContent = `Playing ${nm} on ${lv}…`;
  g(box, lv, (win, info) => {
    if (tok !== arcTok) return;
    const k = nm + ' · ' + lv,
      r = arcTally[k] || (arcTally[k] = { w: 0, l: 0 });
    win ? r.w++ : r.l++;
    $('arcRes').innerHTML =
      `<b>${win ? 'Won' : 'Lost'}</b> ${esc(nm)} on ${lv} in ${((performance.now() - t0) / 1000).toFixed(1)} s${info ? ' · ' + esc(JSON.stringify(info)) : ''}`;
    $('arcTally').innerHTML = Object.entries(arcTally)
      .map(([k, r]) => `<span>${esc(k)}: ${r.w} won, ${r.l} lost</span>`)
      .join('');
    $('arcAgain').hidden = false;
  });
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  // game events (on / emit): the last few that fired in this tab, and a button that sends a test one
  const EVENTS = ['battleWin', 'arrive', 'discover', 'levelUp'],
    seen = [];
  labCard(
    'Game events',
    `<p class="sub">The last events this tab heard: ${EVENTS.join(', ')}.</p><ul class="sub" id="labEvents"><li>None yet.</li></ul><div class="row"><button class="ghost" data-labact="emitArrive">Send a test arrive</button></div>`,
  );
  const showEvents = () => {
    const ul = $('labEvents');
    if (ul) ul.innerHTML = seen.map(x => `<li>${esc(x)}</li>`).join('') || '<li>None yet.</li>';
  };
  EVENTS.forEach(ev =>
    on(ev, d => {
      seen.unshift(`${new Date().toLocaleTimeString()} ${ev} ${JSON.stringify(d)}`);
      seen.length = Math.min(seen.length, 8);
      showEvents();
    }),
  );
  labAct('emitArrive', labDo =>
    labDo(() => emit('arrive', { place: state.map.at, first: false, test: true }), 'Sent a test arrive'),
  );
  // feature switches for this tab only, while test mode is on
  labCard('Features in this tab', '<div id="labFlags"></div>');
  onRender(() => {
    const box = $('labFlags');
    if (!box) return;
    box.innerHTML = FEATURES.length
      ? `<p class="sub">${lab ? "On or off in this tab only, whatever Admin says. A group's own box turns the whole group." : 'Start test mode to try a feature here.'}</p>` +
        featureGroupsHtml(FEATURES, { isOn: flag, open: openLabGroups, disabled: !lab, esc })
      : '<p class="sub">No feature switches yet.</p>';
    markHalfOn(box);
  });
  trackOpen('#labFlags', openLabGroups);
  document.addEventListener('change', e => {
    if (!lab || !e.target.closest('#v-lab')) return;
    const k = e.target.dataset?.flag;
    const g = e.target.dataset?.fgroup;
    if (k) setLabFlags({ ...labFlags, [k]: e.target.checked });
    else if (g)
      setLabFlags({ ...labFlags, ...Object.fromEntries(groupFlagNames(FEATURES, g).map(n => [n, e.target.checked])) });
    else return;
    render();
  });
  onRender(renderLab);
  document.addEventListener('hq-battleheroes', () => labPreview(true));
  document.addEventListener('change', e => {
    if (e.target.id === 'pvWeapon' || e.target.id === 'pvLook') labPreview(true);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-labact],[data-labenc]');
    if (!b || !loaded || !isOwner) return;
    if (b.dataset.labenc) {
      const [k, id] = b.dataset.labenc.split(':');
      const x = state.enc.find(y => y.id === id);
      if (!x) return;
      return labDo(() => {
        if (k === 'hp1') x.hp = 1;
        else if (k === 'full') x.hp = x.max;
        else {
          state.enc = state.enc.filter(y => y.id !== id);
          if (state.encTarget === id) state.encTarget = '';
        }
      });
    }
    const a = b.dataset.labact,
      m = state.map;
    if (LAB_ACTS[a]) return LAB_ACTS[a](labDo);
    if (a === 'start-copy') return labStart('copy');
    if (a === 'start-fresh') return labStart('fresh');
    if (a === 'exit') return labExit();
    if (a === 'reset') return labReset();
    if (a === 'grant') {
      applyGrants({ grants: [{ id: 'lab' + Date.now(), xp: 50, why: 'Test lab grant', ts: now() }] }, true);
      render();
      return;
    }
    if (a === 'breakq') {
      quests['labbroken'] = {
        id: 'labbroken',
        n: 'Broken test quest',
        prof: 'nope',
        steps: 'x',
        scope: 'house',
        bad: true,
      };
      render();
      toast('A broken quest was added to this tab only: the board skips it and Admin flags it');
      return;
    }
    if (a === 'rested')
      return labDo(() => {
        state.last = now() - 4 * 864e5;
      }, 'Rested: the next quest pays double XP');
    if (a === 'unrest')
      return labDo(() => {
        state.last = now();
      }, 'Rested bonus cleared');
    if (a === 'dailies')
      return labDo(() => {
        state.daily = { day: gameDay(), done: [] };
        state.cacheWk = '';
      }, 'Daily quests and the weekly cache are open again');
    if (a === 'allitems')
      return labDo(() => {
        Object.keys(ITEMS).forEach(id => {
          if (!state.inv.includes(id)) state.inv.push(id);
        });
      }, 'Every item is in your pack');
    if (a === 'allspells')
      return labDo(() => {
        state.spells = Object.keys(SPELLS);
      }, 'Every spell learned');
    if (a === 'allperks')
      return labDo(() => {
        state.perks = Object.keys(PERKS);
      }, 'Every perk learned');
    if (a === 'alllooks')
      return labDo(() => {
        state.looks = LOOK_SLOTS.flatMap(([sl]) => LOOK[sl].map(o => sl + ':' + o[0]));
      }, 'Every look unlocked for this hero');
    if (a === 'mats')
      return labDo(() => {
        for (const k in MATS) state.mats[k] = (state.mats[k] || 0) + 10;
      }, '+10 of every material');
    if (a === 'nospell')
      return labDo(() => {
        state.cast = { day: '', id: '' };
      }, 'Today’s spell cleared');
    if (a === 'strip')
      return labDo(() => {
        state.inv = [];
        state.equip = fresh().equip;
        state.spells = [];
        state.perks = [];
        state.cast = { day: '', id: '' };
        state.mats = {};
      }, 'Pack, gear, spells, perks and materials emptied');
    if (a === 'reveal')
      return labDo(() => {
        m.visited = PLACES.map(p => p.id);
      }, 'Every place marked as visited');
    if (a === 'unreveal')
      return labDo(() => {
        m.visited = [m.at];
      }, 'Only where you stand is visited now');
    if (a === 'apfill')
      return labDo(() => {
        m.ap = AP.cap();
      }, 'AP pool filled');
    if (a === 'apempty')
      return labDo(() => {
        m.ap = 0;
      }, 'AP pool emptied');
    if (a === 'apday')
      return labDo(() => {
        m.apd = { day: gameDay() };
      }, 'Today’s AP tally cleared, so quests can earn the full daily amount again');
    if (a === 'apquest' || a === 'aproad' || a === 'apboss') {
      if (!lab) return toast('Start test mode first');
      return earnAP(
        a === 'aproad' ? AP.road() : 20 / AP.min() + (a === 'apboss' ? AP.boss : 0),
        a === 'aproad' ? 'road' : 'quest',
      );
    }
    if (a === 'arrive')
      return labDo(() => {
        if (m.to) {
          m.prog = roadLen(m.at, m.to);
          arrive();
        }
      });
    if (a === 'town')
      return labDo(() => {
        const id = $('labTown').value;
        m.at = id;
        m.to = '';
        m.prog = 0;
        if (!m.visited.includes(id)) m.visited.push(id);
        setSelPlace(id);
        openTown(id);
      });
    if (a === 'qmreset')
      return labDo(() => {
        state.qm = [];
      }, 'Quest markers are open again');
    if (a === 'trystop') {
      try {
        localStorage.removeItem('hq-worldtry');
      } catch (_) {}
      location.reload();
      return;
    }
    if (a === 'wave')
      return labDo(() => {
        state.encDay = '';
        spawnEncounters();
      }, 'A new day’s monsters wandered in (up to 3 at once)');
    if (a === 'clearenc')
      return labDo(() => {
        state.enc = [];
        state.encTarget = '';
      }, 'All monsters cleared');
    if (a === 'day1' || a === 'day3' || a === 'week')
      return labDo(
        () => {
          setLabClock(labClock + { day1: 1, day3: 3, week: 7 }[a] * 864e5);
        },
        () => `Clock moved ahead. Game day is now ${gameDay()}.`,
      );
    if (a === 'today')
      return labDo(() => {
        setLabClock(0);
      }, 'Clock back to today');
    if (a === 'json') return labJson();
    if (a === 'jsoncopy') {
      const t = $('labJson');
      labJson();
      navigator.clipboard?.writeText(t.value).then(
        () => toast('Save copied'),
        () => {
          t.select();
          toast('Copy it from the box');
        },
      );
      return;
    }
    if (a === 'jsonapply') {
      let s;
      try {
        s = JSON.parse($('labJson').value);
      } catch (err) {
        toast('That isn’t valid JSON');
        return;
      }
      return labDo(() => {
        setState(merge(s));
      }, 'Applied to the test hero');
    }
  });
  document.addEventListener('submit', e => {
    const f = e.target,
      k = f.dataset?.lab;
    if (!k) return;
    e.preventDefault();
    if (!isOwner) return;
    const v = +(f.elements.v?.value || 0);
    if (k === 'level')
      return labDo(
        () => {
          const L = Math.max(1, Math.min(99, Math.round(v) || 1));
          state.xp = xpForLevel(L);
        },
        () => `Now level ${lvlFrom(state.xp).l}`,
      );
    if (k === 'xp')
      return labDo(
        () => {
          state.xp = Math.max(0, state.xp + Math.round(v));
        },
        `${v >= 0 ? '+' : ''}${Math.round(v)} XP`,
      );
    if (k === 'gold')
      return labDo(
        () => {
          state.gold = Math.max(0, state.gold + Math.round(v));
        },
        `${v >= 0 ? '+' : ''}${Math.round(v)} gold`,
      );
    if (k === 'stats')
      return labDo(() => {
        const p = Math.max(1, Math.min(99, Math.round(v) || 1));
        for (const s in state.statXP) state.statXP[s] = (p - 1) * 150;
      }, 'Every stat set');
    if (k === 'skill') {
      const pr = $('labProf').value;
      return labDo(() => {
        const sk = Math.max(1, Math.min(100, Math.round(v) || 1));
        state.skill[pr] = sk;
        state.cap[pr] = Math.min(100, Math.max(25, Math.ceil(sk / 25) * 25));
      }, `${PROF[pr].n} skill set`);
    }
    if (k === 'allskill')
      return labDo(() => {
        const sk = Math.max(1, Math.min(100, Math.round(v) || 1));
        for (const pr in state.skill) {
          state.skill[pr] = sk;
          state.cap[pr] = Math.min(100, Math.max(25, Math.ceil(sk / 25) * 25));
        }
      }, 'Every profession skill set');
    if (k === 'iron')
      return labDo(() => {
        state.iron = { tier: Math.max(1, state.iron.tier), ch: +$('labIron').value, done: [] };
        profile.iron = true;
      }, 'Iron Path chapter set');
    if (k === 'item') {
      const x = ITEMS[$('labItem').value];
      return labDo(() => {
        if (!state.inv.includes(x.id)) state.inv.push(x.id);
        state.equip[x.slot] = x.id;
      }, `${x.n} equipped`);
    }
    if (k === 'place') {
      const id = $('labPlace').value;
      return labDo(() => {
        const m = state.map;
        m.at = id;
        m.to = '';
        m.prog = 0;
        if (!m.visited.includes(id)) m.visited.push(id);
        setSelPlace('');
        cam.ready = false;
      }, `Moved to ${PLACE[id].n}`);
    }
    if (k === 'ap') {
      if (!lab) return toast('Start test mode first');
      return earnAP(Math.max(0.1, v), 'lab');
    }
    if (k === 'steps') {
      if (!lab) return toast('Start test mode first');
      return logSteps((state.map.steps[gameDay()] || 0) + Math.max(1, Math.round(v)));
    }
    if (k === 'spawn') {
      const M = MONSTERS[$('labMon').value],
        at = $('labMonAt').value;
      return labDo(() => {
        state.enc.push({
          id: Math.random().toString(36).slice(2, 9),
          m: M.id,
          at,
          hp: M.hp,
          max: M.hp,
          day: gameDay(),
        });
        if (!state.encDay) state.encDay = gameDay();
      }, `${M.n} appeared near ${PLACE[at].n}`);
    }
  });
  $('arcGo').onclick = arcPlay;
  $('arcAgain').onclick = arcPlay;
  $('arcStop').onclick = () => {
    arcTok++;
    $('arcBox').innerHTML = '';
    $('arcBox').hidden = true;
    $('arcRes').textContent = 'Stopped.';
    $('arcAgain').hidden = true;
  };
}

export { labResume, labStart, labStore };
