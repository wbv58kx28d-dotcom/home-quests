// Home Quests: Crafting (economy G2, stream E). Workshops in towns, recipes with materials and a gold fee (no AP),
// recipes earned from real-life boss steps, meals, the market at Crossroads Keep. Behind flag('craft').
// Data: CRAFT, WORKSHOPS, WORKSHOP_AT, MEALS, MARKET_AT in shop.js; maths in craft-rules.js.
import { r1, showLv, stateDefaults } from './rules.js';
import { itemStatHtml } from './gear.js';
import { esc } from './util.js';
import {
  afterAward,
  emit,
  feature,
  flag,
  fxSum,
  labAct,
  labCard,
  loaded,
  render,
  save,
  settingDefaults,
  settings,
  state,
  toast,
  withUndo,
  because,
} from './core.js';
import { craftApply, craftCheck, knows, marketPrice, nextRecipe, recipeShelf } from './craft-rules.js';
import { benches, villageAt, villagesOn } from './villages.js';
import { MAT_TIER } from './gather-rules.js';
import { RARITY, newPiece } from './gear-rules.js';
import { wearLock } from './combat.js';
import { needsOn } from './needs.js';
import { packRoom } from './gather.js';
import { AP, apf } from './travel.js';
import { toolWhat } from './tools.js';
import { gemWhat } from './gems.js';
import { coin, ico, shopExtra, shopFold, shopGate, shopReady } from './town.js';

const on_ = () => flag('craft');
const C = () => {
  if (!state.craft || typeof state.craft !== 'object') state.craft = { known: [] };
  if (!Array.isArray(state.craft.known)) state.craft.known = [];
  return state.craft;
};
const matN = k => MATS[k] || k;
const have = k => Math.max(0, Math.floor(+state.mats?.[k] || 0));
const owned = () => (state.inv || []).map(e => (typeof e === 'string' ? e : e?.id));
// a Fine recipe (`up`) makes a better copy, so only a copy at least that good counts as owned
const ownedFor = r =>
  r.up
    ? (state.inv || []).filter(e => e && typeof e === 'object' && +e.r >= ITEMS[r.item].r + r.up).map(e => e.id)
    : owned();
// recipes behind a switch that is off are not shown, taught or made. A Fine recipe (`up`) makes a piece with its
// own rarity, which only the Armoury can show and put on: without it the weapon would be made and never seen.
// Home recipes (kind 'home', plan 23) only while the home is on and she owns the cottage.
const homeOk = () => flag('home') && +state.home?.t > 0;
// recipeGate(r => bool): a module keeps some of its recipes off every list for now (tools and gems, plan 68)
const GATES = [];
export const recipeGate = fn => GATES.push(fn);
const recipes = () =>
  Object.values(CRAFT).filter(
    r =>
      (!r.sw || flag(r.sw)) &&
      (!r.up || flag('gearstats')) &&
      (r.kind !== 'home' || homeOk()) &&
      GATES.every(fn => fn(r)),
  );
// a home piece: how many she owns, and its picture (art/home/), half size like the shop's
const HOME_MAX = 4;
const homeHas = id => Math.max(0, Math.floor(+state.home?.own?.[id] || 0));
const homeIco = id => `<img class="pix chome" src="art/home/${id}.png" alt="" width="44" height="44">`;
const recipeBook = () => Object.fromEntries(recipes().map(r => [r.id, r]));
// an item recipe is shown only while its slot exists: head and hands with the Armoury, packs with gathering
const itemOk = id => {
  const x = ITEMS[id];
  if (!x) return false;
  if (x.sw && !flag(x.sw)) return false;
  if (x.slot === 'pack' || x.tool) return flag('gather');
  return !!SLOTS[x.slot] || flag('gearstats');
};
const specialityTown = ws =>
  Object.keys(WORKSHOP_AT).find(t => t !== 'hearth' && WORKSHOP_AT[t].includes(ws) && PLACE[t]) || '';
const placeN = id => PLACE[id]?.n || id;
const tierOf = k => (MAT_TIER[k] ? MAT_TIER[k] : REFINED.includes(k) ? 'r' : 0);
const prices = () => ({
  sell: [+settings.mktSellParts || 2, +settings.mktSell1 || 2, +settings.mktSell2 || 4, +settings.mktSell3 || 8],
  refined: +settings.mktSellRefined || 5,
  buy: [0, +settings.mktBuy1 || 10, +settings.mktBuy2 || 20],
});

// ---------- the Workshops sheet ----------
// the skill a recipe still to be learned will ask for, so nobody pays for one they can't make yet (economy G4)
const skillAhead = (miss, P) => {
  const m = needsOn() && miss.find(x => x.k === 'skill');
  return m ? `. Making it needs ${P} ${m.need} (you have ${m.have})` : '';
};
function why(r, miss, price = '') {
  const m = miss[0];
  if (!m) return '';
  const P = PROF[r.prof]?.n || r.prof;
  switch (m.k) {
    case 'recipe':
      return `Learn it: finish a boss step in a ${P} quest, or buy it${price}${skillAhead(miss, P)}`;
    case 'town':
      return `Made only at ${placeN(specialityTown(r.ws))}`;
    case 'skill':
      return `Needs ${P} ${m.need} (you have ${m.have}). Real-life ${P} quests raise it.`;
    case 'mat':
      return `Needs ${m.need - m.have} more ${matN(m.mat)}`;
    case 'gold':
      return 'Not enough gold';
    case 'owned':
      return r.kind === 'home' ? `You have ${HOME_MAX}, the most you can keep` : 'You have one';
    case 'room':
      return 'Your pack is full';
    default:
      return '';
  }
}
// fx 'forgefee': percent off the Forge's gold fee (a pet's Tinker's helper), never more than 20% off
const withFee = r =>
  r.ws === 'forge' && fxSum('forgefee') > 0
    ? { ...r, gold: Math.round(r.gold * (1 - Math.min(20, fxSum('forgefee')) / 100)) }
    : r;
const missFor = (r, tierHere) =>
  craftCheck(r, {
    known: C().known,
    mats: state.mats,
    gold: state.gold,
    skill: state.skill,
    tierHere,
    owned: ownedFor(r),
    itemOk,
    room: packRoom(),
    homeFull: r.kind === 'home' && homeHas(r.out) >= HOME_MAX,
  });
function recipeRow(r, tierHere, own = false) {
  r = withFee(r);
  const miss = missFor(r, tierHere);
  const known = knows(r, C().known);
  // on a workshop's own sheet, a recipe to learn says where it can be made when that isn't here
  const away = own && !known && miss.some(m => m.k === 'town') ? `. Made at ${placeN(specialityTown(r.ws))}` : '';
  const x = r.item ? ITEMS[r.item] : null;
  const icon = x ? x.ic : matIc(r.out),
    home = r.kind === 'home';
  const needs = Object.entries(r.mats)
    .map(
      ([k, n]) =>
        `<span class="${have(k) >= n ? 'ok' : 'no'}">${ico(matIc(k), 18)}${Math.min(have(k), n)}/${n} ${esc(matN(k))}</span>`,
    )
    .join('');
  const what = home
    ? `For your home${homeHas(r.out) ? ` · you have ${homeHas(r.out)}` : ''}`
    : x
      ? [
          itemStatHtml(x.id),
          esc(x.tool ? toolWhat(x) : fxText(x.fx) || (x.pack ? `Holds ${x.pack} units` : '')),
          x.lv > 1 ? `level ${showLv(x.lv)}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
      : MEALS[r.out]
        ? MEALS[r.out].ap
          ? `Eat for +${MEALS[r.out].ap} AP`
          : `+${MEALS[r.out].hp}% HP in your next battle`
        : r.gem
          ? gemWhat(r.gem)
          : `Makes ${r.cnt} ${esc(matN(r.out))}`;
  const lp = learnPrice(r);
  const btn = !known
    ? `<button class="buy" data-learn="${r.id}" ${state.gold < lp ? 'disabled' : ''}>Learn · ${coin(lp)}</button>`
    : miss.length
      ? `<button disabled>${coin(r.gold)}</button>`
      : `<button class="buy" data-craft="${r.id}">Make · ${coin(r.gold)}</button>`;
  return `<div class="srow crow${known ? '' : ' locked'}">${home ? homeIco(r.out) : ico(icon)}<div class="si"><b>${esc(r.n)}${r.tier > 1 ? ` <i class="ctier" style="--rc:${RARITY[r.tier - 1 + (r.up || 0)].c}">${RARITY[r.tier - 1 + (r.up || 0)].n}</i>` : ''}</b><span>${what}</span><span class="cneeds">${needs}</span>${miss.length ? `<span class="cwhy">${esc(why(r, miss) + away)}</span>` : ''}</div>${btn}</div>`;
}
function sheet({ town }) {
  if (!on_()) return '';
  const here = benches(town);
  let h = `<p class="sub">Crafting costs materials and a little gold, never AP. Better recipes come from real-life quests: finish a boss step to learn one, or buy it here.</p>`;
  const ids = Object.keys(here);
  const banner = SHOPS.workshop.scene(town, villageAt(town));
  if (!ids.length) h += `<p class="empty">No workshops in this town. Hearthstead has a small one of each.</p>`;
  for (const ws of ids) {
    const W = WORKSHOPS[ws];
    // a story's recipes (armour sets) show once they are known; they are never sold
    const list = recipes().filter(
      r =>
        r.ws === ws && r.kind !== 'home' && (!r.item || itemOk(r.item)) && (r.how !== 'story' || knows(r, C().known)),
    );
    // each workshop's scene over its list, unless it is already the sheet's banner
    const scene = WORKSHOP_SCENE[ws] !== banner && WORKSHOP_SCENE[ws];
    h +=
      (scene ? `<img class="pix wsscene" src="art/town/${scene}.png" alt="" width="256" height="144">` : '') +
      `<div class="sect">${esc(W.n)} · ${esc(PROF[W.prof]?.n || '')}${here[ws] < 3 ? ' · basics only' : ''}</div>` +
      list.map(r => recipeRow(r, here[ws])).join('');
  }
  // furniture for her home (plan 23), from the workshops in this town, under its own heading
  const homeList = recipes().filter(r => r.kind === 'home' && here[r.ws]);
  if (homeList.length)
    h +=
      `<div class="sect">For your home</div><p class="sub">Furniture goes straight to your home. Place it from My home on the Me tab.</p>` +
      homeList.map(r => recipeRow(r, here[r.ws])).join('');
  if (town === MARKET_AT) h += market();
  return h;
}
// ---------- one sheet per workshop (plan 56, switch `shopsigns`) ----------
// this workshop's recipes in its town, by what can be done about them (recipeShelf). Furniture for the home that
// can't be made yet has a fold of its own, so it doesn't bury the gear.
function shelves(ws, town) {
  const tierHere = benches(town)[ws] || 0;
  const out = { ready: [], need: [], learn: [], away: [], have: [], home: [] };
  for (const r of recipes())
    if (r.ws === ws && (r.kind === 'home' || !r.item || itemOk(r.item)) && (r.how !== 'story' || knows(r, C().known))) {
      const shelf = recipeShelf(missFor(withFee(r), tierHere));
      out[r.kind === 'home' && shelf !== 'ready' ? 'home' : shelf].push(r);
    }
  return { tierHere, out };
}
function workshopSheet(ws, town) {
  if (!on_()) return '';
  const { tierHere, out } = shelves(ws, town);
  const best = specialityTown(ws);
  const rows = list => `<div class="srows">${list.map(r => recipeRow(r, tierHere, true)).join('')}</div>`;
  const fold = (id, title) => (out[id].length ? shopFold(`${ws}:${id}`, title, out[id].length, rows(out[id])) : '');
  return (
    (tierHere < 3 && best
      ? `<p class="sub">${esc(placeN(town))} makes the basics. ${esc(placeN(best))} makes everything.</p>`
      : '') +
    (out.ready.length ? `<div class="sect">Ready to make</div>${rows(out.ready)}` : '') +
    (out.need.length ? `<div class="sect">Not ready yet</div>${rows(out.need)}` : '') +
    fold('learn', 'Recipes to learn') +
    fold('away', `Made only at ${placeN(best)}`) +
    fold('have', 'You already have these') +
    fold('home', 'Furniture for your home')
  );
}
function market() {
  const pr = prices();
  // not gems: one is worth far more than the market pays
  const sellable = Object.keys(state.mats || {}).filter(k => have(k) > 0 && MATS[k] && !/^gem_/.test(k));
  const buyable = Object.keys(MAT_TIER).filter(k => marketPrice(MAT_TIER[k], pr).buy > 0);
  const room = packRoom();
  return `<div class="sect">Market</div><p class="sub">Sell anything from your pack. Tier 1 and 2 materials are for sale too, but gathering them is the better deal.</p>
  ${
    sellable
      .map(k => {
        const p = marketPrice(tierOf(k), pr).sell;
        return `<div class="srow">${ico(matIc(k))}<div class="si"><b>${esc(matN(k))}</b><span>You have ${have(k)} · ${p} gold each</span></div><button data-msell="${k}" ${p ? '' : 'disabled'}>Sell 1</button></div>`;
      })
      .join('') || '<p class="sub">Your pack is empty.</p>'
  }
  ${buyable
    .map(k => {
      const p = marketPrice(MAT_TIER[k], pr).buy;
      return `<div class="srow">${ico(k)}<div class="si"><b>${esc(matN(k))}</b><span>Buy one · you have ${have(k)}</span></div><button class="buy" data-mbuy="${k}" ${state.gold < p || room < 1 ? 'disabled' : ''}>${coin(p)}</button></div>`;
    })
    .join('')}`;
}

// ---------- the Crafting Recipes book (Me tab, Gear and gold, under Materials) ----------
// Every crafting recipe she can see, from anywhere: what she knows, what she could buy, what each needs and where
// it is made. Read-only: making and buying stay at a town's Workshops sign. Named "Crafting Recipes" so it is
// never mixed up with the real-life cooking recipes (recipes.js). Workshop groups fold; which are open survives
// a redraw.
const bookOpen = new Set();
// where a recipe is made: tier 1 at Hearthstead or the speciality town, higher tiers only at the speciality town
function madeAt(r) {
  const t = specialityTown(r.ws);
  if ((r.at ?? r.tier) > 1) return t ? placeN(t) : '';
  if (villagesOn()) return 'any town';
  return [WORKSHOP_AT.hearth?.includes(r.ws) && PLACE.hearth ? placeN('hearth') : '', t ? placeN(t) : '']
    .filter(Boolean)
    .join(' or ');
}
function bookRow(r, gap = 0) {
  r = withFee(r);
  // checked as if she stood at the speciality workshop, so only her own gaps show (materials, gold, skill)
  const miss = craftCheck(r, {
    known: C().known,
    mats: state.mats,
    gold: state.gold,
    skill: state.skill,
    tierHere: 3,
    owned: ownedFor(r),
    itemOk,
    room: packRoom(),
    homeFull: r.kind === 'home' && homeHas(r.out) >= HOME_MAX,
  });
  const known = knows(r, C().known),
    home = r.kind === 'home';
  const x = r.item ? ITEMS[r.item] : null;
  const needs = Object.entries(r.mats)
    .map(
      ([k, n]) =>
        `<span class="${have(k) >= n ? 'ok' : 'no'}">${ico(matIc(k), 18)}${Math.min(have(k), n)}/${n} ${esc(matN(k))}</span>`,
    )
    .join('');
  const where = madeAt(r);
  const P = PROF[r.prof]?.n || r.prof;
  const line = !known
    ? `Not learned yet. Finish a boss step in a ${P} quest, or buy it at any ${WORKSHOPS[r.ws].n} for ${learnPrice(r)} gold${skillAhead(miss, P)}.`
    : !miss.length
      ? `Ready to make${where ? ` at ${where}` : ''}.`
      : `${why(r, miss)}${where && miss[0].k !== 'owned' ? `. Made at ${where}.` : '.'}`;
  const tier =
    r.tier > 1
      ? ` <i class="ctier" style="--rc:${RARITY[r.tier - 1 + (r.up || 0)].c}">${RARITY[r.tier - 1 + (r.up || 0)].n}</i>`
      : '';
  const ready = known && !miss.length;
  return `<div class="srow crow${known ? '' : ' locked'}${ready ? ' cready' : ''}">${home ? homeIco(r.out) : ico(x ? x.ic : matIc(r.out))}<div class="si"><b>${esc(r.n)}${tier}</b>${x ? `<span>${[itemStatHtml(x.id), esc(x.tool ? toolWhat(x) : fxText(x.fx) || '')].filter(Boolean).join(' · ')}</span>` : r.gem ? `<span>${gemWhat(r.gem)}</span>` : ''}<span class="cneeds">${needs}<span class="cgold">${coin(r.gold)}</span>${gap ? `<span class="cgap">${gap} to gather</span>` : ''}</span><span class="${ready ? 'cok' : 'cwhy'}">${esc(line)}</span></div></div>`;
}
// Every recipe as a line of "what does this material make?" (matuse.js, plan 58), checked as if she stood in the
// workshop's own town, so only her own gaps show
export function craftUses() {
  if (!on_()) return [];
  return recipes()
    .filter(r => (r.kind === 'home' || !r.item || itemOk(r.item)) && (r.how !== 'story' || knows(r, C().known)))
    .map(r => {
      const f = withFee(r),
        miss = missFor(f, 3),
        shelf = recipeShelf(miss),
        x = r.item ? ITEMS[r.item] : null;
      return {
        n: r.n,
        pic: r.kind === 'home' ? homeIco(r.out) : ico(x ? x.ic : matIc(r.out)),
        mats: r.mats,
        makes: x || r.kind === 'home' ? '' : r.out,
        ws: r.ws,
        where: madeAt(r),
        shelf,
        home: r.kind === 'home',
        line: shelf === 'learn' ? why(f, miss, ` for ${learnPrice(r)} gold`) : why(f, miss),
      };
    });
}
// how the book is sorted (Josh, 2026-12-19): by what's left to gather (ready ones on top), type, rarity or workshop
let bookSort = 'gather';
const BOOK_SORTS = [
  ['gather', 'To gather'],
  ['type', 'Type'],
  ['rarity', 'Rarity'],
  ['ws', 'Workshop'],
];
// what a recipe makes, for the Type sort
const TYPES = [
  ['weapon', 'Weapons'],
  ['offhand', 'Shields'],
  ['armour', 'Armour'],
  ['trinket', 'Trinkets'],
  ['pack', 'Packs'],
  ['tool', 'Tools'],
  ['gear', 'Other gear'],
  ['gem', 'Gems'],
  ['meal', 'Meals'],
  ['mat', 'Materials'],
  ['home', 'For your home'],
];
const typeOf = r => {
  if (r.kind === 'home') return 'home';
  if (r.gem) return 'gem';
  if (MEALS[r.out]) return 'meal';
  const x = r.item && ITEMS[r.item];
  if (!x) return 'mat';
  if (['head', 'chest', 'hands', 'feet', 'armor'].includes(x.slot)) return 'armour';
  return TYPES.some(t => t[0] === x.slot) ? x.slot : 'gear';
};
const rarityOf = r => Math.max(0, Math.min(RARITY.length - 1, r.tier - 1 + (r.up || 0)));
export function craftBook() {
  if (!on_()) return '';
  const all = recipes().filter(
    r => (r.kind === 'home' || !r.item || itemOk(r.item)) && (r.how !== 'story' || knows(r, C().known)),
  );
  // each recipe: s 0 ready, 1 learned but not ready, 2 not learned; gap = material units still to gather
  const rows = all.map(r => {
    const gap = Object.entries(r.mats).reduce((t, [k, n]) => t + Math.max(0, n - have(k)), 0);
    if (!knows(r, C().known)) return { r, s: 2, gap };
    const miss = craftCheck(withFee(r), {
      known: C().known,
      mats: state.mats,
      gold: state.gold,
      skill: state.skill,
      tierHere: 3,
      owned: ownedFor(r),
      itemOk,
      room: packRoom(),
      homeFull: r.kind === 'home' && homeHas(r.out) >= HOME_MAX,
    });
    return { r, s: miss.length ? 1 : 0, gap };
  });
  // ready first, then fewest materials left to gather, then the lower rarity
  const order = (a, b) => a.s - b.s || a.gap - b.gap || a.r.tier - b.r.tier || a.r.n.localeCompare(b.r.n);
  const groups =
    bookSort === 'type'
      ? TYPES.map(([id, n]) => [id, n, rows.filter(e => typeOf(e.r) === id)])
      : bookSort === 'rarity'
        ? RARITY.map((R, i) => [String(i), R.n, rows.filter(e => rarityOf(e.r) === i)])
        : bookSort === 'ws'
          ? [
              ...Object.keys(WORKSHOPS).map(ws => [
                ws,
                WORKSHOPS[ws].n,
                rows.filter(e => e.r.ws === ws && e.r.kind !== 'home'),
              ]),
              ['home', 'For your home', rows.filter(e => e.r.kind === 'home')],
            ]
          : [
              ['ready', 'Ready to make', rows.filter(e => e.s === 0)],
              ['known', 'Learned, still gathering', rows.filter(e => e.s === 1)],
              ['new', 'Not learned yet', rows.filter(e => e.s === 2)],
            ];
  const nKnown = rows.filter(e => e.s < 2).length,
    nReady = rows.filter(e => e.s === 0).length;
  const body = groups
    .filter(g => g[2].length)
    .map(([id, n, list]) => {
      const key = `${bookSort}:${id}`;
      const k = list.filter(e => e.s < 2).length,
        rd = list.filter(e => e.s === 0).length;
      const info =
        bookSort === 'gather'
          ? `${list.length}`
          : `${k} of ${list.length} known${rd ? ` · <span class="cok">${rd} ready</span>` : ''}`;
      return `<details class="shelf cbook" data-cbook="${key}"${bookOpen.has(key) ? ' open' : ''}><summary><b>${esc(n)}</b> <span class="sub">${info}</span></summary>${list
        .sort(order)
        .map(e => bookRow(e.r, e.gap))
        .join('')}</details>`;
    })
    .join('');
  const chips = `<div class="segtabs csort" role="group" aria-label="Sort Crafting Recipes">${BOOK_SORTS.map(([id, n]) => `<button type="button" data-csort="${id}" class="${bookSort === id ? 'on' : ''}" aria-pressed="${bookSort === id}">${n}</button>`).join('')}</div>`;
  return `<div class="sect">Crafting Recipes</div><p class="sub">You know ${nKnown} Crafting Recipe${nKnown === 1 ? '' : 's'}${nReady ? `, and can make ${nReady} now` : ''}. ${flag('shopsigns') ? "Make them at a town's workshops" : "Make them at a town's Workshops sign"}.</p>${chips}${body}`;
}

// Recipes can also be bought (Josh, 2026-12-16: boss steps teach them, gold buys them, so a family that can't
// line up a big real-life quest isn't held up). Gold itself comes from real-life quests.
const learnPrice = r => (r.tier >= 3 ? +settings.recipeGold3 || 750 : +settings.recipeGold2 || 250);
function learn(id) {
  const r = CRAFT[id];
  if (!r || !on_() || r.how === 'story' || knows(r, C().known)) return;
  const p = learnPrice(r);
  if (state.gold < p) return toast('Not enough gold yet');
  withUndo(() => {
    state.gold -= p;
    C().known.push(r.id);
    state.log.unshift({ t: `Learned the ${r.n} recipe`, xp: 0, prof: null, ts: Date.now(), gold: -p });
    toast(`Learned ${r.n}`);
    save();
    render();
  });
}

// ---------- doing it ----------
function make(id) {
  const r = CRAFT[id] && withFee(CRAFT[id]),
    town = state.map?.at;
  if (!r || !on_() || state.map?.to) return;
  const tierHere = benches(town)[r.ws] || 0;
  const miss = craftCheck(r, {
    known: C().known,
    mats: state.mats,
    gold: state.gold,
    skill: state.skill,
    tierHere,
    owned: ownedFor(r),
    itemOk,
    room: packRoom(),
    homeFull: r.kind === 'home' && homeHas(r.out) >= HOME_MAX,
  });
  if (miss.length) return toast(why(r, miss) || 'Not yet');
  withUndo(() => {
    const out = craftApply(r, state.mats, state.gold);
    state.mats = out.mats;
    state.gold = out.gold;
    if (out.item) state.inv.push(r.up ? newPiece(out.item, ITEMS[out.item].r + r.up, ITEMS[out.item].lv) : out.item);
    // a home piece (out.home) is added to the home by home.js, which listens for this
    emit('craft', { id: r.id, ws: r.ws, mats: { ...r.mats }, item: out.item, home: out.home });
    state.log.unshift({ t: `Crafted ${r.n}`, xp: 0, prof: null, ts: Date.now(), gold: -r.gold });
    const x = out.item && ITEMS[out.item];
    toast(
      out.home
        ? `Made a ${r.n.toLowerCase()}. Place it from My home on the Me tab.`
        : x?.tool
          ? `Made a ${x.n}. Gathering uses it by itself.`
          : x
            ? `Made ${r.up ? r.n : x.n}. ${wearLock(x.id) ? `It ${wearLock(x.id)} to wear. ` : ''}Wear it from ${flag('gearstats') ? 'the Armoury' : 'the Character tab'}.`
            : `Made ${r.cnt} ${matN(r.out)}`,
    );
    save();
    render();
  });
}
function sell(k) {
  const p = marketPrice(tierOf(k), prices()).sell;
  if (!on_() || state.map?.at !== MARKET_AT || state.map?.to || have(k) < 1 || !p) return;
  state.mats[k] = have(k) - 1;
  if (!state.mats[k]) delete state.mats[k];
  state.gold += p;
  because(`Sold ${matN(k)}`);
  toast(`Sold 1 ${matN(k)} for ${p} gold`);
  save();
  render();
}
function buyMat(k) {
  const p = marketPrice(MAT_TIER[k], prices()).buy;
  if (!on_() || state.map?.at !== MARKET_AT || state.map?.to || !p) return;
  if (state.gold < p) return toast('Not enough gold yet');
  if (packRoom() < 1) return toast('Your pack is full');
  state.gold -= p;
  because(`Bought ${matN(k)}`);
  state.mats[k] = have(k) + 1;
  toast(`Bought 1 ${matN(k)}`);
  save();
  render();
}
// a meal that gives AP, eaten from the Character tab
function eat(k) {
  const M = MEALS[k],
    m = state.map;
  if (!M?.ap || !m || have(k) < 1) return;
  const cap = AP.cap();
  if ((+m.ap || 0) >= cap) return toast('Your AP pool is full. Save it for later.');
  state.mats[k] = have(k) - 1;
  if (!state.mats[k]) delete state.mats[k];
  because(`Ate a ${matN(k)}`);
  const before = m.ap;
  m.ap = r1(Math.min(cap, (+m.ap || 0) + M.ap));
  toast(`Ate a ${matN(k)}: +${apf(m.ap - before)} AP`);
  save();
  render();
}
// the Character tab's Materials list asks for an Eat button here
export const eatBtn = k =>
  on_() && MEALS[k]?.ap && have(k) > 0 ? `<button class="ghost mini" data-eat="${k}">Eat</button>` : '';

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature('craft', 'Crafting: workshops, recipes and the market');
  stateDefaults({ craft: { known: [] } });
  settingDefaults({
    craftRegionPct: 15, // chance a monster also drops its region's material (crafting on)
    mktSellParts: 2,
    mktSell1: 2,
    mktSell2: 4,
    mktSell3: 8,
    mktSellRefined: 5,
    mktBuy1: 10,
    mktBuy2: 20,
    recipeGold2: 250, // buying an Uncommon recipe at a workshop
    recipeGold3: 750, // buying a Rare one
  });
  shopExtra('workshop', sheet);
  // with `shopsigns` on, each workshop has its own sign and sheet, and so has the market
  shopGate('workshop', () => !flag('shopsigns'));
  shopGate('market', () => flag('shopsigns'));
  shopExtra('market', () => (on_() ? market() : ''));
  for (const ws in WORKSHOPS) {
    shopGate('ws_' + ws, () => flag('shopsigns'));
    shopExtra('ws_' + ws, ({ town }) => workshopSheet(ws, town));
    shopReady('ws_' + ws, ({ town }) => shelves(ws, town).out.ready.length);
  }
  // a boss step in a real-life quest teaches the next recipe of that profession's craft (Josh, 2026-12-16)
  afterAward(ctx => {
    if (!on_() || !ctx.boss || !ctx.prof) return;
    const r = nextRecipe(ctx.prof, recipeBook(), C().known);
    if (!r) return;
    C().known.push(r.id);
    const t = specialityTown(r.ws);
    ctx.notes.push(`New recipe: ${r.n} (${WORKSHOPS[r.ws].n}${t && r.tier > 1 ? `, ${placeN(t)}` : ''})`);
  });
  document.addEventListener('click', e => {
    if (!loaded) return;
    let b;
    if ((b = e.target.closest('[data-craft]')) && !b.disabled) return make(b.dataset.craft);
    if ((b = e.target.closest('[data-learn]')) && !b.disabled) return learn(b.dataset.learn);
    if ((b = e.target.closest('[data-msell]')) && !b.disabled) return sell(b.dataset.msell);
    if ((b = e.target.closest('[data-mbuy]')) && !b.disabled) return buyMat(b.dataset.mbuy);
    if ((b = e.target.closest('[data-eat]'))) return eat(b.dataset.eat);
    if ((b = e.target.closest('[data-csort]'))) {
      bookSort = b.dataset.csort;
      return render();
    }
  });
  // remember which Crafting Recipes groups are open, so a redraw keeps them that way
  document.addEventListener(
    'toggle',
    e => {
      const d = e.target;
      if (!d?.dataset?.cbook) return;
      if (d.open) bookOpen.add(d.dataset.cbook);
      else bookOpen.delete(d.dataset.cbook);
    },
    true,
  );
  labCard(
    'Crafting',
    `<p class="sub">Turn on "Crafting" under Features in this tab first, then open a town's Workshops sign. Hearthstead has every workshop at tier 1; Anvilhold, Mossgate, Port Brine, Crossroads Keep (with the market) and Cinder Keep have their own at every tier.</p>
    <div class="row"><button class="ghost" data-labact="cKit">Give a crafting kit</button><button class="ghost" data-labact="cLearn">Learn every recipe</button><button class="ghost" data-labact="cForget">Forget earned recipes</button><button class="ghost" data-labact="cSkill">Skills to 50</button></div>`,
  );
  labAct('cKit', labDo =>
    labDo(() => {
      for (const k of ['wood', 'ore', 'hide', 'fish', 'grain', 'herb', 'crystal', 'fang', 'obsidian', 'star'])
        state.mats[k] = have(k) + 8;
      for (const k of ['plank', 'ingot', 'leather']) state.mats[k] = have(k) + 6;
      state.gold += 1000;
    }, 'Crafting kit: materials and 1,000 gold'),
  );
  labAct('cLearn', labDo =>
    labDo(() => {
      C().known = Object.values(CRAFT)
        .filter(r => r.how !== 'start')
        .map(r => r.id);
    }, 'Every recipe learned'),
  );
  labAct('cForget', labDo =>
    labDo(() => {
      C().known = [];
    }, 'Earned recipes forgotten'),
  );
  labAct('cSkill', labDo =>
    labDo(() => {
      for (const k in state.skill) {
        state.cap[k] = Math.max(state.cap[k] || 25, 50);
        state.skill[k] = 50;
      }
    }, 'Every profession skill at 50'),
  );
}
