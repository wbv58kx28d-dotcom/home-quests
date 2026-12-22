// Home Quests: armour sets (economy G3c, docs/plans/16-armour-sets.md). Behind flag('sets'); of use with
// 'craft', 'gearstats' and 'story' on. A region's story teaches its set (the event storyDone), the pieces are
// crafted like any recipe, improved here, and a set bonus comes from wearing several of one region's pieces.
// The tables and maths are in sets-rules.js. Nothing new is saved: recipes and upgrades are ids in
// state.craft.known, pieces live in state.inv.
import { esc } from './util.js';
import {
  afterAward,
  feature,
  flag,
  fxSource,
  labAct,
  labCard,
  loaded,
  on,
  render,
  save,
  settings,
  state,
  toast,
  withUndo,
} from './core.js';
import { RARITY, ownedPieces, wornPieces } from './gear-rules.js';
import { workshopsIn } from './craft-rules.js';
import { matUses } from './matuse.js';
import { isRealQuest } from './story-rules.js';
import {
  IMPROVE_MAX,
  LEGENDARY,
  SET,
  SET_REGIONS,
  improveApply,
  improveCheck,
  improveCost as costOf,
  setBonus,
  setCount,
  setFx,
  setItems,
  setRecipes,
  storyTeaches,
  upgradeFor,
  upgradeId,
} from './sets-rules.js';
import { featShort } from './feats.js';
import { coin, ico, shopExtra, shopReady } from './town.js';

const on_ = () => flag('sets') && flag('craft');
const C = () => {
  if (!state.craft || typeof state.craft !== 'object') state.craft = { known: [] };
  if (!Array.isArray(state.craft.known)) state.craft.known = [];
  return state.craft;
};
// Legendary (plan 64, switch `legendary`): the top step, for set pieces and Epic weapons, opened by a real-life feat
const topR = () => (flag('legendary') ? LEGENDARY : IMPROVE_MAX);
const improveCost = (p, x) => costOf(p, x, topR());
const isFeat = up => up.endsWith('-' + LEGENDARY);
const have = k => Math.max(0, Math.floor(+state.mats?.[k] || 0));
const matN = k => MATS[k] || k;
const profN = id => PROF[id]?.n || id;
const told = () => state.map?.story?.done || [];
const upPrice = () => +settings.recipeGold3 || 750;
const speciality = ws => Object.keys(WORKSHOP_AT).find(t => t !== 'hearth' && WORKSHOP_AT[t].includes(ws) && PLACE[t]);

// ---------- the set bonus ----------
const counts = s => setCount(wornPieces(s, ITEMS), ITEMS);
const fxWords = (fx, region) =>
  Object.entries(fx)
    .map(([k, v]) =>
      k.startsWith('trip:') ? `trips into ${REGION[region]?.n || region} cost ${v} AP less` : `+${v}% ${profN(k)} XP`,
    )
    .join(', ');
// The Armoury's lines: one per set she wears a piece of, with what it gives and what the next step would
export function setLines() {
  if (!loaded || !on_()) return '';
  const c = counts(state);
  return SET_REGIONS.filter(s => c[s.id])
    .map(s => {
      const n = c[s.id],
        bonus = REGION[s.id]?.bonus,
        now = setBonus(s.id, n, bonus),
        next = n < 2 ? [2, setBonus(s.id, 2, bonus)] : n < 4 ? [4, setBonus(s.id, 4, bonus)] : null;
      return `<p class="setline" style="--rc:${s.c}"><b>${esc(s.n)} set</b> ${n} of 4${Object.keys(now).length ? `: ${esc(fxWords(now, s.id))}` : ''}${next ? ` <span class="sub">· ${next[0]} pieces: ${esc(fxWords(next[1], s.id))}</span>` : ''}</p>`;
    })
    .join('');
}

// ---------- improving, on the Workshops sheet ----------
function why(cost, miss, ws) {
  const m = miss[0],
    P = profN(WORKSHOPS[ws].prof);
  if (!m) return '';
  if (m.k === 'town') return `Improved only at ${PLACE[speciality(ws)]?.n || 'its own town'}`;
  if (m.k === 'skill') return `Needs ${P} ${m.need} (you have ${m.have}). Real-life ${P} quests raise it.`;
  if (m.k === 'mat') return `Needs ${m.need - m.have} more ${matN(m.mat)}`;
  if (m.k === 'gold') return 'Not enough gold';
  return '';
}
function ctxFor(ws, tierHere) {
  return { known: C().known, mats: state.mats, gold: state.gold, skill: state.skill?.[WORKSHOPS[ws].prof], tierHere };
}
function improveRow(p, ws, tierHere) {
  const x = ITEMS[p.id],
    cost = improveCost(p, x);
  if (!cost) return '';
  const s = SET[x.set], // none for a weapon
    R = RARITY[cost.to],
    known = C().known.includes(cost.up),
    miss = improveCheck(cost, ctxFor(ws, tierHere)),
    needs = Object.entries(cost.mats)
      .map(
        ([k, n]) =>
          `<span class="${have(k) >= n ? 'ok' : 'no'}">${ico(k, 18)}${Math.min(have(k), n)}/${n} ${esc(matN(k))}</span>`,
      )
      .join('');
  const skillOf = profN(REGION[s?.id]?.bonus);
  const btn = !known
    ? tierHere >= 3 && !isFeat(cost.up)
      ? `<button class="buy" data-setlearn="${cost.up}" ${state.gold < upPrice() ? 'disabled' : ''}>Learn · ${coin(upPrice())}</button>`
      : '<button disabled>Not yet</button>'
    : miss.length
      ? `<button disabled>${coin(cost.gold)}</button>`
      : `<button class="buy" data-setup="${esc(p.key)}">Improve · ${coin(cost.gold)}</button>`;
  const note = !known
    ? isFeat(cost.up)
      ? featShort()
      : `A boss step in a real-life ${skillOf} quest teaches the ${s.n} set’s ${R.n} step, or buy it${tierHere >= 3 ? '' : ` at ${PLACE[speciality(ws)]?.n || 'its own town'}`}`
    : why(cost, miss, ws);
  return `<div class="srow crow${known ? '' : ' locked'}">${ico(p.ic)}<div class="si"><b>${esc(p.n)} <i class="ctier" style="--rc:${RARITY[p.r].c}">${RARITY[p.r].n}</i> → <i class="ctier" style="--rc:${R.c}">${R.n}</i></b><span class="cneeds">${needs}</span>${note ? `<span class="cwhy">${esc(note)}</span>` : ''}</div>${btn}</div>`;
}
const improvable = () => ownedPieces(state, ITEMS).filter(p => improveCost(p, ITEMS[p.id]));
// one workshop's own sheet and sign (plan 56): the pieces it improves, and how many it could improve now
const mineAt = ws => improvable().filter(p => improveCost(p, ITEMS[p.id]).ws === ws);
function improveSheet(ws, town) {
  if (!on_()) return '';
  const tierHere = workshopsIn(town, WORKSHOP_AT)[ws] || 0;
  const rows = mineAt(ws)
    .map(p => improveRow(p, ws, tierHere))
    .join('');
  return rows
    ? `<div class="sect">${mineAt(ws).some(p => !ITEMS[p.id].set) ? 'Improve your gear' : 'Improve your set'}</div><div class="srows">${rows}</div>`
    : '';
}
// the next step of each set piece she owns, as lines of "what does this material make?" (matuse.js, plan 58)
function improveUses() {
  if (!on_()) return [];
  return improvable().flatMap(p => {
    const cost = improveCost(p, ITEMS[p.id]);
    if (!cost) return [];
    const miss = improveCheck(cost, ctxFor(cost.ws, 3)),
      learnIt = miss.some(m => m.k === 'recipe');
    return {
      n: `${p.n}, improved to ${RARITY[cost.to].n}`,
      pic: ico(p.ic),
      mats: cost.mats,
      makes: '',
      ws: cost.ws,
      where: PLACE[speciality(cost.ws)]?.n || '',
      shelf: !miss.length ? 'ready' : learnIt ? 'learn' : 'need',
      line: learnIt
        ? isFeat(cost.up)
          ? featShort()
          : `Learn it: finish a boss step in a ${profN(REGION[ITEMS[p.id].set]?.bonus)} quest, or buy it for ${upPrice()} gold`
        : why(cost, miss, cost.ws),
    };
  });
}
function improveReady(ws, town) {
  if (!on_()) return 0;
  const ctx = ctxFor(ws, workshopsIn(town, WORKSHOP_AT)[ws] || 0);
  return mineAt(ws).filter(p => {
    const cost = improveCost(p, ITEMS[p.id]);
    return cost && !improveCheck(cost, ctx).length;
  }).length;
}
function sheet({ town }) {
  if (!on_()) return '';
  const here = workshopsIn(town, WORKSHOP_AT);
  const mine = improvable();
  let h = '';
  for (const ws in here) {
    const rows = mine
      .filter(p => improveCost(p, ITEMS[p.id]).ws === ws)
      .map(p => improveRow(p, ws, here[ws]))
      .join('');
    if (rows) h += `<div class="sect">Improve at the ${esc(WORKSHOPS[ws].n)}</div>${rows}`;
  }
  if (!h && !C().known.some(id => id.startsWith('c-set_')))
    h = `<p class="sub">Armour sets: finish a region’s story on the map to learn how to make its set.</p>`;
  return h;
}
function improve(key) {
  const town = state.map?.at;
  if (!on_() || state.map?.to) return;
  const p = ownedPieces(state, ITEMS).find(x => x.key === key),
    x = p && ITEMS[p.id],
    cost = p && improveCost(p, x);
  if (!cost) return;
  const tierHere = workshopsIn(town, WORKSHOP_AT)[cost.ws] || 0;
  const miss = improveCheck(cost, ctxFor(cost.ws, tierHere));
  if (miss.length) return toast(why(cost, miss, cost.ws) || 'Not yet');
  withUndo(() => {
    const out = improveApply(key, p, cost, state);
    state.mats = out.mats;
    state.gold = out.gold;
    state.inv = out.inv;
    state.equip = out.equip;
    state.log.unshift({
      t: `Improved ${p.n} to ${RARITY[cost.to].n}`,
      xp: 0,
      prof: null,
      ts: Date.now(),
      gold: -cost.gold,
    });
    toast(`${p.n} is now ${RARITY[cost.to].n}`);
    save();
    render();
  });
}
function learn(id) {
  if (!on_() || C().known.includes(id) || !/^up-[a-z]+-\d$/.test(id) || isFeat(id)) return;
  const p = upPrice();
  if (state.gold < p) return toast('Not enough gold yet');
  const [, region, r] = id.split('-');
  withUndo(() => {
    state.gold -= p;
    C().known.push(id);
    state.log.unshift({
      t: `Learned to improve the ${SET[region]?.n} set to ${RARITY[+r]?.n}`,
      xp: 0,
      prof: null,
      ts: Date.now(),
      gold: -p,
    });
    toast(`Learned: ${SET[region]?.n} to ${RARITY[+r]?.n}`);
    save();
    render();
  });
}

export function init() {
  // the catalogue and the recipe list grow before anything draws; the switch decides whether they can be reached
  Object.assign(ITEMS, setItems());
  Object.assign(CRAFT, setRecipes(WORKSHOPS));
  feature('sets', 'Armour sets: a set for every region (needs Crafting, the Armoury and Story quests)');
  fxSource(s => (on_() ? setFx(counts(s), REGIONS) : {}));
  matUses(improveUses);
  shopExtra('workshop', sheet);
  for (const ws in WORKSHOPS) {
    shopExtra('ws_' + ws, ({ town }) => improveSheet(ws, town));
    shopReady('ws_' + ws, ({ town }) => improveReady(ws, town));
  }
  // a region's story teaches its set, in all three types (Josh, 2026-12-17)
  on('storyDone', ev => {
    if (!on_() || !SET[ev?.region]) return;
    const known = C().known;
    const fresh = storyTeaches(ev.region).filter(id => !known.includes(id));
    if (!fresh.length) return;
    known.push(...fresh);
    ev.notes?.push(`New armour recipes: the ${SET[ev.region].n} set, in cloth, leather and metal`);
    save();
  });
  // a real-life boss step in a region's own skill teaches the next step for that region's set
  afterAward(ctx => {
    if (!on_() || !ctx.boss || !isRealQuest(ctx)) return;
    const up = upgradeFor(ctx.prof, REGIONS, told(), C().known);
    if (!up) return;
    C().known.push(up.id);
    ctx.notes.push(`New: improve the ${SET[up.region].n} set to ${RARITY[up.r].n}`);
  });
  document.addEventListener('click', e => {
    if (!loaded) return;
    let b;
    if ((b = e.target.closest('[data-setup]')) && !b.disabled) return improve(b.dataset.setup);
    if ((b = e.target.closest('[data-setlearn]')) && !b.disabled) return learn(b.dataset.setlearn);
  });
  labCard(
    'Armour sets',
    `<p class="sub">Turn on "Armour sets", "Crafting" and the Armoury under Features first. A story's ending teaches its region's set; these skip the wait.</p>
    <div class="row"><button class="ghost" data-labact="setVale">Learn the Hearthguard set</button><button class="ghost" data-labact="setAll">Learn every set and Rare step</button><button class="ghost" data-labact="setWear">Give two Hearthguard pieces</button></div>`,
  );
  const teach = (labDo, regions, ups, msg) =>
    labDo(() => {
      const k = new Set(C().known);
      for (const r of regions) storyTeaches(r).forEach(id => k.add(id));
      for (const r of ups) for (let to = 2; to <= IMPROVE_MAX; to++) k.add(upgradeId(r, to));
      C().known = [...k];
    }, msg);
  labAct('setVale', labDo => teach(labDo, ['vale'], [], 'Hearthguard recipes learned'));
  labAct('setAll', labDo =>
    teach(
      labDo,
      SET_REGIONS.map(s => s.id),
      SET_REGIONS.map(s => s.id),
      'Every set and Rare step learned',
    ),
  );
  labAct('setWear', labDo =>
    labDo(() => {
      for (const id of ['set_vale_cloth_head', 'set_vale_metal_chest']) if (!state.inv.includes(id)) state.inv.push(id);
    }, 'Two Hearthguard pieces are in the Armoury'),
  );
}
