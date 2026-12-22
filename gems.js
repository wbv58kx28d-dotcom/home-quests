// Home Quests: stat gems (economy G5, docs/plans/68-tools-ferry-gems.md). Behind flag('gems'); of use with 'craft' and
// 'gearstats' on. Made at the Glassworks in Cinder Keep, kept in the pack, and set into a Rare or better piece she is
// wearing from the Armoury. The maths is in gems-rules.js and piecePoints() (gear-rules.js).
import { esc } from './util.js';
import { feature, flag, labAct, labCard, loaded, render, save, statIco, state, toast, withUndo } from './core.js';
import { GEM_PTS, RARITY, gemOf, ownedPieces } from './gear-rules.js';
import { STAT_N } from './req-rules.js';
import { GEM_IDS, GEM_MIN_R, canHold, gemName, gemRecipes, setGem } from './gems-rules.js';
import { recipeGate } from './craft.js';
import { ico } from './town.js';

const on_ = () => flag('gems') && flag('gearstats');
const have = k => Math.max(0, Math.floor(+state.mats?.[k] || 0));
const maker = () => Object.keys(WORKSHOP_AT).find(t => t !== 'hearth' && WORKSHOP_AT[t].includes('glassworks'));
const makerN = () => PLACE[maker()]?.n || 'Cinder Keep';
// "+2 Strength", with the stat's picture
export const gemGives = id => {
  const g = gemOf(id);
  return g ? `<span class="stpt">${statIco(g.stat)}+${GEM_PTS[g.tier]} ${esc(STAT_N[g.stat])}</span>` : '';
};
// what a gem's recipe says it makes
export const gemWhat = id => `${gemGives(id)} on Rare or better gear`;

// The worn piece's gem, under the picked slot in the Armoury. '' when this kind of piece never holds one.
export function gemPanel(p) {
  if (!on_() || !p || !canHold({ ...p, r: GEM_MIN_R })) return '';
  // a piece too plain for a gem says so only once she has one to set
  if (!canHold(p))
    return GEM_IDS.some(have) ? `<p class="sub">Only ${RARITY[GEM_MIN_R].n} or better gear can hold a gem.</p>` : '';
  const mine = GEM_IDS.filter(id => have(id) && id !== p.gem);
  const now = p.gem
    ? `<div class="row gemnow">${ico(p.gem, 32)}<span><b>${esc(gemName(p.gem))}</b> ${gemGives(p.gem)}</span><button class="ghost mini" data-gemset="" data-gemkey="${esc(p.key)}">Take it out</button></div>`
    : '';
  const pick = mine.length
    ? `<p class="sub">${p.gem ? 'Swap it for another. The old one goes back in your pack.' : 'Pick a gem to set in it.'}</p><div class="gempick">${mine
        .map(
          id =>
            `<button type="button" data-gemset="${id}" data-gemkey="${esc(p.key)}">${ico(id, 32)}<b>${esc(gemName(id))}</b>${gemGives(id)}</button>`,
        )
        .join('')}</div>`
    : p.gem
      ? ''
      : `<p class="sub">This can hold a stat gem. The Glassworks in ${esc(makerN())} makes them.</p>`;
  return `<div class="gempanel">${now}${pick}</div>`;
}
// a set gem on a slot's picture
export const gemDot = p => (on_() && p?.gem ? `<span class="agem">${ico(p.gem, 24)}</span>` : '');

function put(key, gem) {
  if (!loaded || !on_()) return;
  const p = ownedPieces(state, ITEMS).find(x => x.key === key),
    out = setGem(key, gem, state, ITEMS);
  if (!p || !out) return;
  withUndo(() => {
    Object.assign(state, out);
    toast(gem ? `${gemName(gem)} set in your ${p.n}` : `${gemName(p.gem)} is back in your pack`);
    save();
    render();
  });
}

export function init() {
  Object.assign(CRAFT, gemRecipes(WORKSHOPS));
  for (const id of GEM_IDS) {
    MATS[id] = gemName(id);
    REFINED.push(id);
  }
  feature(
    'gems',
    'Stat gems: made at Cinder Keep, set into Rare or better gear (plan 68, needs Crafting and the Armoury)',
  );
  // twelve more recipes only once she has found the town that makes them
  recipeGate(r => !r.gem || (flag('gearstats') && !!state.map?.visited?.includes(maker())));
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gemset]');
    if (b) put(b.dataset.gemkey, b.dataset.gemset);
  });
  labCard(
    'Stat gems',
    `<p class="sub">Turn on "Stat gems" and the Armoury under Features in this tab first. Then open the Armoury and tap a worn piece that is Rare or better.</p>
    <div class="row"><button class="ghost" data-labact="gemsAll">Give one of each gem</button></div>`,
  );
  labAct('gemsAll', labDo =>
    labDo(() => GEM_IDS.forEach(id => (state.mats[id] = have(id) + 1)), 'One of each gem is in the pack'),
  );
}
