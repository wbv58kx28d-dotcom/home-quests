// Home Quests: Gathering spots, the pack and its limit (ECONOMY.md G1, stream D). Behind flag('gather').
// Spend AP at a spot for materials; "keep gathering" sends newly earned AP there the way AP flow down a road.
// The pack is state.mats (materials and refined goods); its limit comes from the worn bag (slot 'pack') and
// Strength. Keep-gathering lives in state.map: keep (the place id, '' when off) and gprog (AP toward the next unit).
// Gathering pays no XP and no Stars: the AP it spends already came from real life.
import { r1, apAtLeast } from './rules.js';
import { esc } from './util.js';
import {
  because,
  emit,
  feature,
  flag,
  fxSum,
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
import { AP, apf } from './travel.js';
import { ico } from './town.js';
import { statPts } from './combat.js';
import { needCheck, needHtml, needShort, needTxt } from './needs.js';
import { toolLine, toolNeedHtml, toolNeedShort, toolNeedTxt, withTool } from './tools.js';
import { keepStep, packAdd, packCap, packUsed, spotAt, unitsFor } from './gather-rules.js';

const on_ = () => flag('gather');
const costs = () => [+settings.gatherAP1 || 2, +settings.gatherAP2 || 3, +settings.gatherAP3 || 4];
const matN = k => (typeof MATS !== 'undefined' && MATS[k]) || k;
const spot = id => (on_() ? withTool(spotAt(PLACE[id], costs())) : null);
// the worn bag: a catalogue id, or the uid of a piece of its own (gear model G3a) whose base item says its size
const bag = () => {
  const k = state.equip?.pack;
  const id = ITEMS[k] ? k : (state.inv || []).find(e => e && typeof e === 'object' && e.uid === k)?.id;
  return ITEMS[id]?.pack || 0;
};
// fx 'pack': more room (a pet's Pack carrier)
const cap = () => packCap(bag(), statPts('STR'), +settings.packBase || 20) + Math.max(0, Math.round(fxSum('pack')));
const used = () => packUsed(state.mats);
const room = () => Math.max(0, cap() - used());
// room left in the pack for crafting and the market (economy G2); no limit while gathering is off
export const packRoom = () => (on_() ? room() : Infinity);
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
  n = Math.min(Math.floor(+n || 0), room(), unitsFor(m.ap, s.ap));
  if (n < 1) {
    toast(room() ? `You need ${apf(s.ap)} AP for one ${matN(s.mat)}` : 'Your pack is full');
    return;
  }
  withUndo(() => {
    m.ap = r1(Math.max(0, m.ap - n * s.ap));
    addMat(s.mat, n);
    because(`Gathered ${matN(s.mat)}`, 'gather');
    toast(`Gathered ${n} ${matN(s.mat)} for ${apf(n * s.ap)} AP · pack ${used()} / ${cap()}`);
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
    if (!room()) {
      toast('Your pack is full');
      return;
    }
    m.keep = m.at;
    m.gprog = 0;
    toast(`Keep gathering: new AP go into ${matN(spot(m.at).mat)} until your pack is full or you leave`);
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
  if (m.gprog) m.ap = r1(Math.min(AP.cap(), m.ap + m.gprog));
  m.keep = '';
  m.gprog = 0;
}

// Called by earnAP() for AP earned while standing still. Returns the toast text, or null when not keep-gathering
// (the AP then go to the pool as usual).
export function keepEarn(n) {
  if (!keeping()) return null;
  const m = state.map,
    s = spot(m.at);
  const k = keepStep(m.gprog || 0, n, s.ap, room());
  if (k.units) {
    addMat(s.mat, k.units);
    because(`Gathered ${matN(s.mat)}`, 'gather');
    emit('gather', { mat: s.mat, n: k.units, place: m.at });
  }
  let t = k.units ? ` · gathered ${k.units} ${matN(s.mat)}` : '';
  if (k.full) {
    m.keep = '';
    m.gprog = 0;
    const before = m.ap;
    m.ap = r1(Math.min(AP.cap(), m.ap + k.spill));
    t += ` · pack full (${used()} / ${cap()}), gathering stopped${m.ap > before ? `, ${apf(m.ap - before)} AP to your pool` : ''}`;
  } else {
    m.gprog = k.prog;
    t += ` · ${apf(s.ap - k.prog)} AP to the next ${matN(s.mat)}`;
  }
  return t;
}

// Loot from a battle: as much as fits. Without the flag there is no limit.
export function lootToPack(got) {
  if (!on_()) {
    for (const k in got) addMat(k, got[k]);
    return { kept: got, left: {} };
  }
  const r = packAdd(state.mats, got, cap());
  for (const k in r.kept) addMat(k, r.kept[k]);
  return r;
}

const packBar = () => {
  const u = used(),
    c = cap();
  return `<div class="gpack"><span>Pack ${u} / ${c}</span><div class="bar"><i style="width:${Math.min(100, (100 * u) / c)}%"></i></div></div>`;
};

// The card under "where you are" on the Map tab
export function gatherCard() {
  if (!loaded || !on_()) return '';
  const m = state.map,
    s = spot(m.at);
  if (!s || m.to) return '';
  const n = matN(s.mat),
    r = room(),
    can = unitsFor(m.ap, s.ap, r),
    k = keeping();
  let h = `<div class="card gcard"><header>${ico(s.mat, 24)}<h2>Gather ${esc(n)}</h2><span class="badge">${apf(s.ap)} AP each</span></header><div class="body">${packBar()}`;
  const shut = spotShut(s);
  if (!shut.ok && !k) h += `<p>You can't gather here yet.</p>${shut.html}`;
  else if (!r)
    h +=
      '<p class="sub">Your pack is full. Gathering stops until there is room. A bigger pack from the Outfitter holds more.</p>';
  else if (k) {
    const p = m.gprog || 0;
    h += `<p>Gathering ${esc(n)}. Every AP you earn goes here until your pack is full or you leave.</p>
    <div class="bar ap"><i style="width:${Math.min(100, (100 * p) / s.ap)}%"></i></div>
    <p class="sub" style="margin-top:6px">${apf(p)} of ${apf(s.ap)} AP toward the next one.</p>
    <button class="ghost" data-gkeep="0">Stop gathering</button>`;
  } else {
    h += `<p class="sub">You have ${apf(m.ap)} AP: enough for ${can} ${esc(n)}${can < unitsFor(m.ap, s.ap) ? ' (that fills your pack)' : ''}.</p>${toolLine(s)}`;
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
    ? `<p class="sub">${ico(s.mat, 18)} Gather <b>${esc(matN(s.mat))}</b> here, ${apf(s.ap)} AP each${spotShut(s).ok ? '' : ` (${esc(spotShut(s).short)})`}.</p>`
    : '';
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature('gather', 'Gathering and the pack limit');
  settingDefaults({ gatherAP1: 2, gatherAP2: 3, gatherAP3: 4, packBase: 20 });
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
  });
  labCard(
    'Gathering',
    `<p class="sub">Turn on "Gathering and the pack limit" under Features in this tab first. Move to a spot with Move to (the Old Mill, Bramble Crossing, Mossgate, Tidewatch, Moonwell Ruins, Dragon's Tooth, the Ember Rift, Sky Citadel).</p>
    <div class="row"><button class="ghost" data-labact="gFill">Fill the pack</button><button class="ghost" data-labact="gOne">Leave room for 1</button><button class="ghost" data-labact="gTrail">Give a Trail pack</button><button class="ghost" data-labact="gExplorer">Give an Explorer's pack</button></div>`,
  );
  const fill = left => labDo =>
    labDo(
      () => {
        const k = spotAt(PLACE[state.map.at])?.mat || 'herb';
        const r = cap() - used() - left;
        if (r > 0) addMat(k, r);
      },
      () => `Pack ${used()} / ${cap()}`,
    );
  labAct('gFill', fill(0));
  labAct('gOne', fill(1));
  const give = id => labDo =>
    labDo(
      () => {
        if (!state.inv.includes(id)) state.inv.push(id);
        state.equip.pack = id;
      },
      () => `Wearing ${ITEMS[id].n}: pack ${used()} / ${cap()}`,
    );
  labAct('gTrail', give('trailpack'));
  labAct('gExplorer', give('explorerpack'));
}
