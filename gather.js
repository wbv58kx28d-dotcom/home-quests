// Home Quests: Gathering spots and the pack (ECONOMY.md G1, stream D). Behind flag('gather').
// Spend AP at a spot for materials; "keep gathering" sends newly earned AP there the way AP flow down a road.
// The pack is state.mats (materials and refined goods) and holds any amount. Keep-gathering lives in
// state.map: keep (the place id, '' when off) and gprog (AP toward the next unit).
// Gathering pays no XP and no Stars: the AP it spends already came from real life.
import { r1, apAtLeast } from './rules.js';
import { esc } from './util.js';
import {
  because,
  emit,
  feature,
  flag,
  labAct,
  labCard,
  loaded,
  on,
  render,
  save,
  settingDefaults,
  settings,
  state,
  toast,
  withUndo,
} from './core.js';
import { AP, apf, canEnter, showPlace } from './travel.js';
import { ico } from './town.js';
import { needCheck, needHtml, needShort, needTxt } from './needs.js';
import { toolLine, toolNeedHtml, toolNeedShort, toolNeedTxt, withTool } from './tools.js';
import { MAT_TIER, keepStep, nearestSpot, spotAt, spotsFor, unitsFor } from './gather-rules.js';

const on_ = () => flag('gather');
const costs = () => [+settings.gatherAP1 || 2, +settings.gatherAP2 || 3, +settings.gatherAP3 || 4];
const matN = k => (typeof MATS !== 'undefined' && MATS[k]) || k;
const spot = id => (on_() ? withTool(spotAt(PLACE[id], costs())) : null);
// what the spot asks for (economy G4). Someone already gathering when it starts to ask may carry on.
// A tool in it (`req: {tool: 2}`, plan 68) is counted by withTool() and not here.
const spotNeed = s => {
  const { tool: _tool, ...req } = s?.req || {};
  return needCheck(req);
};
// Is the spot open to her: a stat first, then the tool. {ok, txt, short, html}
function spotShut(s) {
  const nd = spotNeed(s);
  if (!nd.ok) return { ok: false, txt: needTxt(nd), short: needShort(nd), html: needHtml(nd) };
  const t = s?.tool;
  return t && !t.ok
    ? { ok: false, txt: toolNeedTxt(t), short: toolNeedShort(t), html: toolNeedHtml(t) }
    : { ok: true, txt: '', short: '', html: '' };
}
const keeping = () => {
  const m = state.map;
  return !!(m.keep && m.keep === m.at && !m.to && spot(m.at));
};

function addMat(k, n) {
  state.mats[k] = (state.mats[k] || 0) + n;
}

// Gather now: spend AP from the pool for n units
function gatherNow(n) {
  const m = state.map,
    s = spot(m.at);
  if (!s || m.to) return;
  const shut = spotShut(s);
  if (!shut.ok) return toast(shut.txt);
  n = Math.min(Math.floor(+n || 0), unitsFor(m.ap, s.ap));
  if (n < 1) {
    toast(`You need ${apf(s.ap)} AP for one ${matN(s.mat)}`);
    return;
  }
  withUndo(() => {
    m.ap = r1(Math.max(0, m.ap - n * s.ap));
    addMat(s.mat, n);
    because(`Gathered ${matN(s.mat)}`, 'gather');
    toast(`Gathered ${n} ${matN(s.mat)} for ${apf(n * s.ap)} AP`);
    emit('gather', { mat: s.mat, n, place: m.at });
    save();
    render();
  });
}

function setKeep(onOff) {
  const m = state.map;
  if (onOff) {
    if (!spot(m.at) || m.to) return;
    const shut = spotShut(spot(m.at));
    if (!shut.ok) return toast(shut.txt);
    m.keep = m.at;
    m.gprog = 0;
    toast(`Keep gathering: new AP go into ${matN(spot(m.at).mat)} until you leave`);
  } else {
    stopKeep();
    toast('Stopped gathering. New AP go to your pool again.');
  }
  save();
  render();
}

// Leaving or switching off: the AP put toward the next unit go back to the pool (nothing is lost)
export function stopKeep() {
  const m = state.map;
  if (!m.keep && !m.gprog) return;
  if (m.gprog) AP.add(m.gprog);
  m.keep = '';
  m.gprog = 0;
}

// Called by earnAP() for AP earned while standing still. Returns the toast text, or null when not keep-gathering
// (the AP then go to the pool as usual).
export function keepEarn(n) {
  if (!keeping()) return null;
  const m = state.map,
    s = spot(m.at);
  const k = keepStep(m.gprog || 0, n, s.ap);
  if (k.units) {
    addMat(s.mat, k.units);
    because(`Gathered ${matN(s.mat)}`, 'gather');
    emit('gather', { mat: s.mat, n: k.units, place: m.at });
  }
  m.gprog = k.prog;
  return `${k.units ? ` · gathered ${k.units} ${matN(s.mat)}` : ''} · ${apf(s.ap - k.prog)} AP to the next ${matN(s.mat)}`;
}

// Materials found, won or given. The pack has no limit.
export function lootToPack(got) {
  for (const k in got) addMat(k, got[k]);
}

// The card under "where you are" on the Map tab
export function gatherCard() {
  if (!loaded || !on_()) return '';
  const m = state.map,
    s = spot(m.at);
  if (!s || m.to) return '';
  const n = matN(s.mat),
    can = unitsFor(m.ap, s.ap),
    k = keeping();
  let h = `<div class="card gcard"><header>${ico(s.mat, 24)}<h2>Gather ${esc(n)}</h2><span class="badge">${apf(s.ap)} AP each</span></header><div class="body">`;
  const shut = spotShut(s);
  if (!shut.ok && !k) h += `<p>You can't gather here yet.</p>${shut.html}`;
  else if (k) {
    const p = m.gprog || 0;
    h += `<p>Gathering ${esc(n)}. Every AP you earn goes here until you leave.</p>
    <div class="bar ap"><i style="width:${Math.min(100, (100 * p) / s.ap)}%"></i></div>
    <p class="sub" style="margin-top:6px">${apf(p)} of ${apf(s.ap)} AP toward the next one.</p>
    <button class="ghost" data-gkeep="0">Stop gathering</button>`;
  } else {
    h += `<p class="sub">You have ${apf(m.ap)} AP: enough for ${can} ${esc(n)}.</p>${toolLine(s)}`;
    h += can
      ? `<form class="row gform" data-gform><label>How many<input type="number" name="n" min="1" max="${can}" value="${can}" inputmode="numeric"></label><button class="go">Gather</button></form>`
      : '';
    h += `<button class="ghost" data-gkeep="1">Keep gathering as I earn AP</button>`;
  }
  return h + `<p class="sub">Gathering pays no XP. The AP you spend came from real life.</p></div></div>`;
}

// One line for the card of a place you are looking at (planning a trip)
export function spotLine(id) {
  const s = spot(id);
  return s
    ? `<p class="sub">${ico(s.mat, 18)} Gather <b>${esc(matN(s.mat))}</b> here, ${apf(s.ap)} AP each${spotShut(s).ok ? '' : ` (${esc(spotShut(s).short)})`}.</p>${alsoLine(s.mat, id)}`
    : '';
}
// the other places with the same material, each a tap away
function alsoLine(mat, id) {
  const more = spotsFor(mat, PLACES).filter(x => x !== id);
  return more.length
    ? `<p class="sub">${esc(matN(mat))} is also at ${more.map(x => `<button type="button" class="ghost mini" data-findplace="${x}">${esc(PLACE[x].n)}</button>`).join(' ')}</p>`
    : '';
}

// The resources in the board's "I need" filter: a chip each, for every material that has a spot on the map. No
// real-life quest pays a resource, so a tap opens the map at the nearest place to gather it.
export function matChips() {
  const mats = on_() ? Object.keys(MAT_TIER).filter(k => spotsFor(k, PLACES).length) : [];
  return mats.length
    ? `<div class="qtneedbar" role="group" aria-label="Find a resource on the map"><span class="sub">On the map</span>${mats
        .map(
          k =>
            `<button type="button" class="qtchip" data-findmat="${k}" aria-label="Find ${esc(matN(k))} on the map">${ico(matIc(k), 18)}${esc(matN(k))}</button>`,
        )
        .join('')}</div>`
    : '';
}
function findMat(mat) {
  const m = state.map,
    id = nearestSpot(spotsFor(mat, PLACES), m.to || m.at, ROADS, canEnter);
  if (!id) return;
  showPlace(id);
  if (id === m.at && !m.to) toast(`${matN(mat)} is right here at ${PLACE[id].n}`);
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature('gather', 'Gathering');
  settingDefaults({ gatherAP1: 2, gatherAP2: 3, gatherAP3: 4 });
  // arriving somewhere new: say if there is something to gather (the card shows it on the Map tab)
  on('arrive', ({ place }) => {
    const s = spot(place);
    if (s && state.map.at === place && !state.map.to)
      setTimeout(
        () =>
          toast(
            spotShut(s).ok
              ? `You can gather ${matN(s.mat)} here (${apf(s.ap)} AP each)`
              : `There is ${matN(s.mat)} here. ${spotShut(s).txt}`,
          ),
        2600,
      );
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches?.('[data-gform]')) return;
    e.preventDefault();
    document.activeElement?.blur();
    gatherNow(+e.target.elements.n.value || 0);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gkeep]');
    if (b && loaded) setKeep(b.dataset.gkeep === '1');
    const f = e.target.closest('[data-findmat]');
    if (f && loaded) findMat(f.dataset.findmat);
    const p = e.target.closest('[data-findplace]');
    if (p && loaded) showPlace(p.dataset.findplace);
  });
  labCard(
    'Gathering',
    `<p class="sub">Turn on "Gathering" under Features in this tab first. Move to a spot with Move to (the Old Mill, Bramble Crossing, Mossgate, Tidewatch, Moonwell Ruins, Dragon's Tooth, the Ember Rift, Sky Citadel).</p>
    <div class="row"><button class="ghost" data-labact="gTrail">Give a Trail pack</button><button class="ghost" data-labact="gExplorer">Give an Explorer's pack</button></div>`,
  );
  const give = id => labDo =>
    labDo(
      () => {
        if (!state.inv.includes(id)) state.inv.push(id);
        state.equip.pack = id;
      },
      () => `Wearing ${ITEMS[id].n}`,
    );
  labAct('gTrail', give('trailpack'));
  labAct('gExplorer', give('explorerpack'));
}
