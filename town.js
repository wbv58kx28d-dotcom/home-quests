// Home Quests: Towns and their shops.
import { lvlFrom, showLv } from './rules.js';
import { itemStatHtml } from './gear.js';
import { $, esc } from './util.js';
import {
  active,
  castToday,
  chars,
  feature,
  flag,
  fxSum,
  gameDay,
  loaded,
  onLeave,
  onRender,
  render,
  save,
  settings,
  state,
  toast,
  withUndo,
} from './core.js';
import { needHtml } from './needs.js';
import { canEnter, myLevel, placeNeed, routeBtn, setOutBtn } from './travel.js';
import { CLASSES, CLASS_ORDER, weaponType } from './class-rules.js';
import { wearLock } from './combat.js';
import { toolHave, toolWhat } from './tools.js';
import { benches, villageAt } from './villages.js';

// ---------- towns and shops ----------
const WEAPON_HEAD = { sword: 'Swords', bow: 'Bows', staff: 'Staffs' };
// fx 'shop': percent off shop prices (a pet's Town cat), never more than 20% off
const priceOf = p => Math.max(1, Math.round(p * (1 - Math.min(20, Math.max(0, fxSum('shop'))) / 100)));
let townId = '',
  shopKey = '',
  shopTab = ''; // the open tab of a shop that has them (the Outfitter, plan 56)
const signs_ = () => flag('shopsigns');
const ico = (ic, sz = 44) => `<img class="pix" src="art/icons/${ic}.png" alt="" width="${sz}" height="${sz}">`;
const coin = n => `<span class="gold">${ico('coin', 18)}${Number(n).toLocaleString()}</span>`;
// a town's shop tier, picture and keepers. A village (plan 69) has a page too: its workshop's picture, no main shops
const townData = id =>
  TOWNS[id] || (villageAt(id) ? { tier: 1, keep: {}, scene: WORKSHOP_SCENE[villageAt(id)[0]], village: true } : null);
function openTown(id) {
  if (!townData(id)) return;
  townId = id;
  shopKey = '';
  renderTown();
  const t = $('town');
  t.hidden = false;
  t.scrollTop = 0;
  document.body.classList.add('townopen');
}
function closeTown() {
  townId = '';
  shopKey = '';
  $('town').hidden = true;
  document.body.classList.remove('townopen');
}
function stock(kind, tier) {
  const src = kind === 'spells' ? SPELLS : kind === 'perks' ? PERKS : ITEMS;
  return Object.values(src).filter(x => x.tier <= tier && (!x.sw || flag(x.sw)));
}
function renderTown() {
  if (!townId || !loaded) return;
  const P = PLACE[townId],
    T = townData(townId),
    R = REGION[P.r],
    m = state.map,
    here = m.at === townId && !m.to;
  const fam = Object.entries(chars)
    .filter(([id, c]) => id !== active && c.state?.map?.at === townId && !c.state?.map?.to)
    .map(([, c]) => c.name);
  const len = roadLen(m.at, townId);
  let h = `<div class="tw"><div class="tscene"><img class="pix" src="art/town/${T.scene || townId}.png" alt="${esc(P.n)}">
  <div class="tbar"><button class="tback" data-town-close>‹ Map</button>${coin(state.gold)}</div>
  <div class="tname"><h2>${esc(P.n)}</h2><div>${T.village ? 'Village' : 'Town'} · ${esc(R.n)} · level ${showLv(R.lv)}+</div></div></div>
  <div class="tbody"><div class="chips"><span>${esc(PROF[R.bonus].n)} +10% XP here</span>${here ? '<span>You are here</span>' : ''}${fam.length ? `<span>${esc(fam.join(', '))} ${fam.length > 1 ? 'are' : 'is'} here</span>` : ''}</div>
  <p class="sub">${esc(P.d)}</p>${TOWN_TOP.map(fn => fn({ town: townId, here }) || '').join('')}`;
  if (!here)
    h += `<p class="tnote">${m.to === townId ? 'You are on the road here.' : 'You are not in ' + esc(P.n) + '.'} Shops open when you arrive.${!m.to && len && canEnter(townId) ? ' ' + setOutBtn(townId, len) : !m.to && !len && canEnter(townId) ? ' ' + routeBtn(townId) : ''}</p>${needHtml(placeNeed(townId))}`;
  h += `${signs_() ? signGroups(here) : signGrid(here)}${(T.village ? [] : TOWN_EXTRA).map(fn => fn({ town: townId, here }) || '').join('')}</div></div>`;
  if (shopKey && here) h += shopSheet();
  const sl = $('town').querySelector('.slist'),
    st = sl ? sl.scrollTop : 0;
  $('town').innerHTML = h;
  const s2 = $('town').querySelector('.slist');
  if (s2 && shopKey) s2.scrollTop = st;
}
const shopOpen = k => {
  const S = SHOPS[k];
  if (villageAt(townId) && S.kind !== 'craft') return false; // a village has its workshop and nothing else
  const here = S.ws ? S.ws in benches(townId) : !S.at || S.at.includes(townId);
  return (!S.flag || flag(S.flag)) && here && shopShown(k);
};
const signGrid = here =>
  `<h3>Shops</h3><div class="signs">${Object.entries(SHOPS)
    .filter(([k]) => shopOpen(k))
    .map(
      ([k, S]) =>
        `<button class="sign" data-shop="${k}" ${here ? '' : 'disabled'}>${ico(S.ic, 48)}<b>${esc(S.n)}</b><span>${esc(S.sub)}</span></button>`,
    )
    .join('')}</div>`;
// the signs in groups (plan 56, switch `shopsigns`): Buy, Make, Learn, Pets and home. A workshop's sign says how
// many things can be made there right now.
const signGroups = here =>
  SIGN_GROUPS.map(([n, words, keys]) => {
    const list = keys.filter(shopOpen);
    if (!list.length) return '';
    return `<section class="sgroup"><h3>${esc(n)}${words ? ` <span>${esc(words)}</span>` : ''}</h3><div class="signs compact">${list
      .map(k => {
        const S = SHOPS[k],
          n = here ? readyCount(k) : 0;
        return `<button class="sign" data-shop="${k}" ${here ? '' : 'disabled'}>${ico(S.ic, 40)}<div><b>${esc(S.n)}</b><span>${esc(S.sub)}</span></div>${n ? `<i class="sready">${n} ready</i>` : ''}</button>`;
      })
      .join('')}</div></section>`;
  }).join('');
// shopReady('ws_forge', ({ town, tier }) => 3): how many things a hero can make at one shop now, for its sign
const SHOP_READY = {};
export const shopReady = (key, fn) => (SHOP_READY[key] ??= []).push(fn);
const readyCount = k =>
  (SHOP_READY[k] || []).reduce((t, fn) => t + (fn({ town: townId, tier: townData(townId).tier }) || 0), 0);
// A folded part of a shop's sheet; which ones are open survives a redraw
const foldOpen = new Set();
export const shopFold = (key, title, n, body) =>
  `<details class="shelf sfold" data-sfold="${esc(key)}"${foldOpen.has(key) ? ' open' : ''}><summary><b>${esc(title)}</b> <span class="sub">${n}</span></summary>${body}</details>`;
// A section of its own under a town's shops: townExtra(({ town, here }) => html) (the card table, plan 51)
const TOWN_EXTRA = [],
  TOWN_TOP = [];
export const townExtra = fn => TOWN_EXTRA.push(fn);
// and one above the shops: townTop(({ town, here }) => html) (who is here to quest with, plan 70)
export const townTop = fn => TOWN_TOP.push(fn);
// The sign over a shop's building on the 3D map: { ic }, or null while that town's shop is hidden. A workshop is
// under the one Workshops sign while `shopsigns` is off.
export function shopSign(town, key) {
  const k = key.startsWith('ws_') && !signs_() ? 'workshop' : key,
    was = townId;
  townId = town;
  const S = shopOpen(k) ? SHOPS[k] : null;
  townId = was;
  return S && { ic: SHOPS[key].ic };
}
// shopGate('landoffice', () => bool): a module hides one shop's sign until it is ready (the home's teaser level)
const SHOP_GATE = {};
export const shopGate = (key, fn) => (SHOP_GATE[key] ??= []).push(fn);
const shopShown = k => (SHOP_GATE[k] || []).every(fn => fn());
// Extra HTML at the end of one shop's sheet: shopExtra('smith', ({ town, tier }) => html). Shop keys are SHOPS's.
const SHOP_EXTRA = {};
export const shopExtra = (key, fn) => (SHOP_EXTRA[key] ??= []).push(fn);
function shopSheet() {
  const S = SHOPS[shopKey],
    T = townData(townId),
    lv = myLevel(),
    g = state.gold;
  // a weapon needs its class's level once class battles are on; everything else the hero's level
  const lock = x => (x.slot ? wearLock(x.id) : x.lv > lv ? `needs level ${showLv(x.lv)}` : '');
  const row = (x, state2, btn) =>
    `<div class="srow ${state2}">${ico(x.ic)}<div class="si"><b>${esc(x.n)}</b><span>${itemStatHtml(x.id) ? itemStatHtml(x.id) + ' · ' : ''}${esc(x.pack ? `Holds ${x.pack} units of materials` : x.tool ? toolWhat(x) : fxText(x.fx))}${lock(x) ? ` · ${lock(x)}` : ''}${x.slot ? ` · ${SLOTS[x.slot] || MORE_SLOTS[x.slot] || GATHER_SLOTS[x.slot]}` : ''}</span></div>${btn}</div>`;
  const buyBtn = (x, act) =>
    lock(x)
      ? `<button disabled>${x.slot === 'weapon' && flag('classes') ? 'Locked' : `Lv ${showLv(x.lv)}`}</button>`
      : `<button class="buy" data-buy="${act}:${x.id}" ${g < priceOf(x.price) ? 'disabled' : ''}>${coin(priceOf(x.price))}</button>`;
  let body = '',
    tabs = '';
  const extra = () => (SHOP_EXTRA[shopKey] || []).map(fn => fn({ town: townId, tier: T.tier })).join('');
  // the Outfitter in tabs (plan 56): what it sells, looks before their level, and the stylist when there is one
  const style = signs_() && S.looks ? extra() : '';
  const inTabs = signs_() && !!S.looks;
  if (inTabs) {
    const list = [['gear', 'Gear'], ['looks', 'Looks'], ...(style ? [['style', 'Stylist']] : [])];
    if (!list.some(t => t[0] === shopTab)) shopTab = 'gear';
    tabs = `<div class="segtabs stabs" role="group" aria-label="${esc(S.n)}">${list
      .map(
        ([id, n]) =>
          `<button type="button" data-shoptab="${id}" class="${shopTab === id ? 'on' : ''}" aria-pressed="${shopTab === id}">${n}</button>`,
      )
      .join('')}</div>`;
  }
  const showing = tab => !inTabs || shopTab === tab;
  if (S.kind === 'items') {
    // head and hands only while the Armoury (gear.js) is on
    const slots = [...S.slots, ...(flag('gearstats') ? S.more || [] : []), ...(flag('gather') ? S.gather || [] : [])];
    // with class battles on, the weapons go under a heading for each kind (plan 56)
    const heads = slots.flatMap(sl =>
      sl === 'weapon' && signs_() && flag('classes')
        ? CLASS_ORDER.map(c => [sl, WEAPON_HEAD[CLASSES[c].wt], CLASSES[c].wt])
        : [[sl, SLOTS[sl] || MORE_SLOTS[sl] || GATHER_SLOTS[sl], '']],
    );
    (showing('gear') ? heads : []).forEach(([sl, name, wt]) => {
      const list = stock('items', T.tier).filter(
        x => x.slot === sl && (!x.at || x.at === shopKey) && (!wt || weaponType(x.id) === wt),
      );
      if (!list.length) return;
      body +=
        `<div class="sect">${name}</div><div class="srows">` +
        list
          .map(x => {
            if (x.tool) return row(x, '', toolHave(x) ? '<button disabled>You have it</button>' : buyBtn(x, 'item'));
            // one with a gem in it is a piece of its own (plan 68): still hers, and worn from the Armoury
            if (state.inv.some(e => e?.id === x.id && e.gem))
              return row(x, '', '<button disabled>You have it</button>');
            const own = state.inv.includes(x.id),
              on = state.equip[sl] === x.id;
            return row(
              x,
              on ? 'on' : '',
              own
                ? on
                  ? `<button data-unequip="${sl}">Equipped</button>`
                  : `<button data-equip="${x.id}">Equip</button>`
                : buyBtn(x, 'item'),
            );
          })
          .join('') +
        '</div>';
    });
    if (S.looks && showing('looks')) {
      const L = lvlFrom(state.xp).c;
      const opts = LOOK_SLOTS.flatMap(([slot, label]) =>
        LOOK[slot]
          .filter(o => o[2] > L && !settings.unlockAll && !state.looks.includes(slot + ':' + o[0]))
          .map(o => ({ slot, label, id: o[0], n: o[1], need: o[2] })),
      );
      const lookRow = o =>
        `<div class="srow">${ico('dye')}<div class="si"><b>${esc(o.n)}</b><span>${esc(o.label)} · free at level ${showLv(o.need)}</span></div><button class="buy" data-buy="look:${o.slot}:${o.id}" ${g < o.need * LOOK_PRICE ? 'disabled' : ''}>${coin(o.need * LOOK_PRICE)}</button></div>`;
      body +=
        `<div class="sect">Looks early</div><p class="sub">Buy a look before its level. You can wear it from the Character tab.</p>` +
        (!opts.length
          ? '<p class="sub">You own every look.</p>'
          : inTabs
            ? LOOK_SLOTS.map(([slot, label]) => [slot, label, opts.filter(o => o.slot === slot)])
                .filter(x => x[2].length)
                .map(([slot, label, list]) =>
                  shopFold(
                    'look:' + slot,
                    label,
                    list.length,
                    `<div class="srows">${list.map(lookRow).join('')}</div>`,
                  ),
                )
                .join('')
            : opts.map(lookRow).join(''));
    }
  } else if (S.kind === 'spells') {
    const ct = castToday();
    body +=
      `<p class="sub">Learn a spell once, then cast one spell a day. It lasts until the daily reset.${ct ? ` Today: <b>${esc(ct.n)}</b>.` : ''}</p>` +
      stock('spells', T.tier)
        .map(x => {
          const known = state.spells.includes(x.id),
            on = ct && ct.id === x.id;
          return row(
            x,
            on ? 'on' : '',
            known
              ? on
                ? '<button disabled>Active today</button>'
                : `<button data-cast="${x.id}" ${ct ? 'disabled' : ''}>Cast</button>`
              : buyBtn(x, 'spell'),
          );
        })
        .join('');
  } else if (S.kind === 'perks') {
    body +=
      `<p class="sub">Perks are permanent. Rank trials for your professions are on the Professions tab.</p>` +
      stock('perks', T.tier)
        .map(x => {
          const known = state.perks.includes(x.id);
          return row(x, known ? 'on' : '', known ? '<button disabled>Learned</button>' : buyBtn(x, 'perk'));
        })
        .join('');
  }
  body += inTabs ? (shopTab === 'style' ? style : '') : extra();
  return `<div class="sheetdim" data-shop-close></div><div class="sheet" role="dialog" aria-label="${esc(S.n)}"><div class="grab"></div><div class="sbanner"><img class="pix" src="art/town/${typeof S.scene === 'function' ? S.scene(townId, villageAt(townId)) : S.scene}.png" alt="" onerror="this.onerror=null;this.src='art/town/trainer.png'"><div class="stitle">${esc(T.keep[shopKey] || `${PLACE[townId].n} ${S.n}`)}<span>${esc(S.ws ? `${S.n} · ${PROF[WORKSHOPS[S.ws].prof]?.n || ''}` : S.n)}</span></div><button class="sclose" data-shop-close aria-label="Close shop">✕</button></div>
  <div class="sgold">Your gold: ${coin(g)}</div>${tabs}<div class="slist${signs_() ? ' wide' : ''}">${body}</div></div>`;
}
function buy(spec) {
  const [kind, ...rest] = spec.split(':');
  let price = 0,
    name = '',
    apply;
  if (kind === 'look') {
    const [slot, id] = rest;
    const o = LOOK[slot].find(o => o[0] === id);
    if (!o) return;
    price = o[2] * LOOK_PRICE;
    name = o[1];
    apply = () => state.looks.push(slot + ':' + id);
  } else {
    const x = (kind === 'item' ? ITEMS : kind === 'spell' ? SPELLS : PERKS)[rest[0]];
    if (!x || (kind === 'item' ? wearLock(x.id) : x.lv > myLevel())) return;
    price = priceOf(x.price);
    name = x.n;
    apply =
      kind === 'item'
        ? () => {
            state.inv.push(x.id);
            if (!x.tool) state.equip[x.slot] = x.id; // a tool is never put on: gathering uses the best one
          }
        : kind === 'spell'
          ? () => state.spells.push(x.id)
          : () => state.perks.push(x.id);
  }
  if (state.gold < price) {
    toast('Not enough gold yet');
    return;
  }
  withUndo(() => {
    state.gold -= price;
    apply();
    state.log.unshift({ t: `Bought ${name}`, xp: 0, prof: null, ts: Date.now(), gold: -price });
    toast(
      `Bought ${name}${kind !== 'item' ? '' : ITEMS[rest[0]].tool ? '. Gathering uses it by itself.' : ' and equipped it'}`,
    );
    save();
    render();
  });
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('shopsigns', 'Town shops in groups, with a sign for each workshop and shorter shop lists (plan 56)');
  document.addEventListener(
    'toggle',
    e => {
      const k = e.target?.dataset?.sfold;
      if (!k) return;
      if (e.target.open) foldOpen.add(k);
      else foldOpen.delete(k);
    },
    true,
  );
  onLeave(() => !$('town').hidden && closeTown());
  onRender(() => {
    if (townId) queueMicrotask(renderTown);
  }, 'before');
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t.closest('#town')) return;
    let b;
    if (t.closest('[data-town-close]')) return closeTown();
    if (t.closest('[data-shop-close]')) {
      shopKey = '';
      return renderTown();
    }
    if ((b = t.closest('[data-shop]')) && !b.disabled) {
      shopKey = b.dataset.shop;
      shopTab = '';
      renderTown();
      return;
    }
    if ((b = t.closest('[data-shoptab]'))) {
      shopTab = b.dataset.shoptab;
      renderTown();
      const sl = $('town').querySelector('.slist');
      if (sl) sl.scrollTop = 0;
      return;
    }
    if ((b = t.closest('[data-buy]')) && !b.disabled) return buy(b.dataset.buy);
    if ((b = t.closest('[data-equip]'))) {
      const x = ITEMS[b.dataset.equip];
      state.equip[x.slot] = x.id;
      save();
      render();
      return;
    }
    if ((b = t.closest('[data-unequip]'))) {
      state.equip[b.dataset.unequip] = '';
      save();
      render();
      return;
    }
    if ((b = t.closest('[data-cast]')) && !b.disabled) {
      const x = SPELLS[b.dataset.cast];
      withUndo(() => {
        state.cast = { day: gameDay(), id: x.id };
        toast(`${x.n} is active until the daily reset`);
        save();
        render();
      });
      return;
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-town]');
    if (b) openTown(b.dataset.town);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && townId) {
      if (shopKey) {
        shopKey = '';
        renderTown();
      } else closeTown();
    }
  });
}

export { closeTown, coin, ico, openTown };
