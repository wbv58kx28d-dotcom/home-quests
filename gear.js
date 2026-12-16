// Home Quests: Gear: rarity, item level, the Armoury screen (ECONOMY.md G3a, stream E).
// The rules (pieces, compare, sorting, the old save's slots) are in gear-rules.js; this file draws the Armoury
// and the gear part of the Character tab. Behind flag('gearstats').
import { lvlFrom } from './rules.js';
import { $, esc } from './util.js';
import {
  addView,
  feature,
  flag,
  fxSource,
  isKid,
  labAct,
  labCard,
  loaded,
  onRender,
  render,
  save,
  state,
  toast,
} from './core.js';
import { ico } from './town.js';
import {
  GEAR_SLOTS,
  RARITY,
  SLOT_NAME,
  avgIlvl,
  compare,
  isWorn,
  newPiece,
  ownPieceFx,
  ownedPieces,
  sortPieces,
  wornPieces,
} from './gear-rules.js';

let sel = '', // the stored piece being compared (its key)
  slotPick = '', // a worn slot tapped: the stored list shows only that slot
  sortBy = 'slot';

const EMPTY_HINT = {
  head: 'Nothing here yet',
  hands: 'Nothing here yet',
  pack: 'Packs come with gathering',
  tool: 'Tools come later',
};
const DIR = {
  up: ['▲', 'Better', 'up'],
  down: ['▼', 'Not as good', 'down'],
  side: ['◆', 'Different', 'side'],
  same: ['=', 'The same', 'same'],
};
const level = () => lvlFrom(state.xp).l;
const rar = p => RARITY[p.r];
// an item icon inside a frame in its rarity's colour (placeholder until the Pixel Lab frames exist)
const frame = (p, sz = 40) =>
  p
    ? `<span class="gfr" style="--rc:${rar(p).c}">${ico(p.ic, sz)}</span>`
    : `<span class="gfr empty" style="--sz:${sz}px"></span>`;
// rarity is always named next to its colour (colour-blind players, and a child who hasn't learned the code)
const rarTag = p => `<b class="rtag" style="--rc:${rar(p).c}">${rar(p).n}</b>`;
const facts = p => `${rarTag(p)} · item level ${p.ilvl}`;
const arrow = (d, kid) =>
  `<span class="garrow g-${DIR[d][2]}">${DIR[d][0]}${kid || d !== 'same' ? ' ' + DIR[d][1] : ''}</span>`;

// The gear card on the Character tab when the Armoury is on (hero.js calls this)
export function gearSummary() {
  const w = wornPieces(state, ITEMS),
    kid = isKid();
  const worn = GEAR_SLOTS.filter(([sl]) => w[sl]);
  const avg = avgIlvl(state, ITEMS);
  return `<div class="gsum">${
    worn.length
      ? worn
          .map(
            ([sl, name]) =>
              `<span class="gsumi" title="${esc(name)}: ${esc(w[sl].n)} (${rar(w[sl]).n})">${frame(w[sl], kid ? 48 : 36)}</span>`,
          )
          .join('')
      : '<span class="sub">Nothing worn yet. Shops in town sell gear.</span>'
  }</div><p class="row" style="margin-top:8px"><a class="abtn" href="#armoury">Open the Armoury</a>${kid ? '' : `<span class="sub">${worn.length} of ${GEAR_SLOTS.length} slots filled${avg ? ` · average item level ${avg}` : ''}</span>`}</p>`;
}

function wornGrid(w, kid) {
  return `<div class="aworn">${GEAR_SLOTS.map(([sl, name]) => {
    const p = w[sl];
    return `<button class="aslot${p ? '' : ' empty'}${slotPick === sl ? ' on' : ''}" data-aslot="${sl}" aria-pressed="${slotPick === sl}">${frame(p, kid ? 56 : 40)}<span class="ai"><span class="sub">${esc(name)}</span>${
      p
        ? `<b>${esc(p.n)}</b>${kid ? rarTag(p) : `<span class="sub">${facts(p)}</span>`}`
        : `<span class="sub">${esc(EMPTY_HINT[sl] || 'Empty')}</span>`
    }</span></button>`;
  }).join('')}</div>`;
}

function compareCard(p, w, kid) {
  const cur = w[p.slot],
    c = compare(p, cur),
    L = level(),
    tooHigh = p.need > L;
  const col = (x, label) =>
    `<div class="acol"><span class="sub">${label}</span>${frame(x, kid ? 64 : 48)}${x ? `<b>${esc(x.n)}</b>${rarTag(x)}` : '<b>Nothing</b>'}</div>`;
  let rows = '';
  if (!kid) {
    const row = (k, a, b, d) =>
      `<tr><th scope="row">${k}</th><td>${a}</td><td>${b}</td><td>${d ? arrow(d) : ''}</td></tr>`;
    const num = (a, b) => (a > b ? 'up' : a < b ? 'down' : '');
    rows =
      `<table class="acmp"><thead><tr><th></th><th>This</th><th>Worn now</th><th></th></tr></thead><tbody>` +
      row('Rarity', rar(p).n, cur ? rar(cur).n : '–', cur ? num(p.r, cur.r) : 'up') +
      row('Item level', p.ilvl, cur ? cur.ilvl : '–', cur ? num(p.ilvl, cur.ilvl) : 'up') +
      c.lines
        .map(l =>
          row(
            esc(fxText({ [l.k]: 1 }).replace(/^\+1%? ?/, '')),
            l.a ? `+${l.a}` : '–',
            l.b ? `+${l.b}` : '–',
            num(l.a, l.b),
          ),
        )
        .join('') +
      `</tbody></table>`;
  }
  return `<div class="card acard" id="aCompare"><header><h2>${esc(SLOT_NAME[p.slot])}: compare</h2><button class="ghost mini" data-aclose aria-label="Close compare">✕</button></header><div class="body">
  <div class="acols">${col(p, 'This')}<div class="avs">${arrow(c.dir, true)}</div>${col(cur, 'Worn now')}</div>${rows}
  ${!kid && p.fx && Object.keys(p.fx).length ? `<p class="sub">${esc(fxText(p.fx))}</p>` : ''}
  <div class="row">${
    tooHigh
      ? `<button disabled>Needs level ${p.need}</button><span class="sub">You are level ${L}.</span>`
      : `<button class="go" data-awear="${esc(p.key)}">Wear it</button>`
  }<button class="ghost" data-aclose>Close</button></div></div></div>`;
}

function renderArmoury() {
  const sec = $('v-armoury');
  if (!sec || !loaded) return;
  if (!flag('gearstats')) {
    sec.innerHTML =
      '<div class="card"><header><h2>Armoury</h2></header><div class="body"><p class="empty">The Armoury isn’t open yet. A grown-up can switch it on in Admin.</p></div></div>';
    return;
  }
  const kid = isKid(),
    w = wornPieces(state, ITEMS),
    all = ownedPieces(state, ITEMS),
    L = level();
  let stored = sortPieces(
    all.filter(p => !isWorn(state, p.key)),
    sortBy,
  );
  if (slotPick) stored = stored.filter(p => p.slot === slotPick);
  const p = sel && all.find(x => x.key === sel && !isWorn(state, x.key));
  if (sel && !p) sel = '';
  const avg = avgIlvl(state, ITEMS);
  const rows = stored
    .map(x => {
      const d = compare(x, w[x.slot]).dir;
      return `<button class="arow${sel === x.key ? ' on' : ''}${x.need > L ? ' locked' : ''}" data-apiece="${esc(x.key)}">${frame(x, kid ? 56 : 40)}<span class="ai"><b>${esc(x.n)}</b><span class="sub">${esc(SLOT_NAME[x.slot] || x.slot)} · ${kid ? rarTag(x) : facts(x)}${x.need > L ? ` · needs level ${x.need}` : ''}</span>${kid ? '' : `<span class="sub">${esc(fxText(x.fx))}</span>`}</span>${arrow(d, kid)}</button>`;
    })
    .join('');
  const sorter = kid
    ? ''
    : `<label class="sub asort">Sort <select id="aSort">${[
        ['slot', 'Slot'],
        ['level', 'Item level'],
        ['rarity', 'Rarity'],
      ]
        .map(([k, n]) => `<option value="${k}" ${sortBy === k ? 'selected' : ''}>${n}</option>`)
        .join('')}</select></label>`;
  const keepFocus = document.activeElement?.closest?.('#v-armoury') ? document.activeElement : null;
  const focusKey = keepFocus && [...Object.entries(keepFocus.dataset)].map(([k, v]) => `[data-${k}="${v}"]`)[0];
  sec.innerHTML = `<div class="armoury${kid ? ' kid' : ''}">
  <div class="card"><header><h2>Armoury</h2><a class="abtn mini" href="#character">‹ Character</a></header><div class="body">
   <p class="sub">${kid ? 'Tap a slot to see what fits there.' : `What you wear. Tap a slot to see only the gear that fits it.${avg ? ` Average item level worn: <b>${avg}</b>.` : ''}`}</p>
   ${wornGrid(w, kid)}
   ${!kid ? `<p class="sub arar">${RARITY.map(r => `<b class="rtag" style="--rc:${r.c}">${r.n}</b>`).join(' · ')}</p>` : ''}
  </div></div>
  ${p ? compareCard(p, w, kid) : ''}
  <div class="card"><header><h2>${slotPick ? `Stored: ${esc(SLOT_NAME[slotPick])}` : 'Stored'}</h2>${slotPick ? '<button class="ghost mini" data-aall>Show all</button>' : ''}${sorter}</header><div class="body">
   ${slotPick && w[slotPick] ? `<div class="row aoffrow"><span class="sub">Wearing <b>${esc(w[slotPick].n)}</b>.</span><button class="ghost mini" data-aoff="${slotPick}">Take it off</button></div>` : ''}
   ${rows ? `<div class="alist">${rows}</div>` : `<p class="empty">${slotPick ? 'Nothing else for this slot yet.' : 'Everything you own is worn. Gear you find or buy and don’t wear waits here.'}</p>`}
   ${kid ? '' : '<p class="sub">Gear lives here, never in your pack. Item level: higher is stronger, and you need to be at least that level to wear it.</p>'}
  </div></div></div>`;
  if (focusKey) sec.querySelector(focusKey)?.focus();
}

function wear(key) {
  const p = ownedPieces(state, ITEMS).find(x => x.key === key);
  if (!p) return;
  if (p.need > level()) return toast(`Needs level ${p.need}`);
  state.equip[p.slot] = p.key;
  sel = '';
  toast(`Wearing ${p.n}`);
  save();
  render();
  $('v-armoury')?.querySelector(`[data-aslot="${p.slot}"]`)?.focus();
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature('gearstats', 'Gear: rarity, item level and the Armoury');
  addView('armoury', 'Armoury');
  // reached from the Character tab, not the nav bar
  document.querySelector('#nav a[href="#armoury"]')?.setAttribute('hidden', '');
  onRender(renderArmoury);
  // pieces of their own (crafted, improved) aren't in ITEMS, so fxSum() can't see them: add their bonuses here
  fxSource(s => ownPieceFx(s, ITEMS));
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t.closest('#v-armoury')) return;
    let b;
    if ((b = t.closest('[data-aslot]'))) {
      const sl = b.dataset.aslot;
      slotPick = slotPick === sl ? '' : sl;
      sel = '';
      return render();
    }
    if (t.closest('[data-aall]')) {
      slotPick = '';
      return render();
    }
    if ((b = t.closest('[data-apiece]'))) {
      sel = sel === b.dataset.apiece ? '' : b.dataset.apiece;
      render();
      if (sel) $('aCompare')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if ((b = t.closest('[data-awear]'))) return wear(b.dataset.awear);
    if ((b = t.closest('[data-aoff]'))) {
      state.equip[b.dataset.aoff] = '';
      save();
      return render();
    }
    if (t.closest('[data-aclose]')) {
      const k = sel;
      sel = '';
      render();
      $('v-armoury')?.querySelector(`[data-apiece="${k}"]`)?.focus();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'aSort') {
      sortBy = e.target.value;
      render();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sel && location.hash === '#armoury') {
      sel = '';
      render();
    }
  });

  labCard(
    'Gear (Armoury)',
    `<p class="sub">Switch on “Gear” under Features in this tab first. Sample pieces are pieces of their own, the kind crafting will make, at other rarities and levels.</p><div class="row"><button class="ghost" data-labact="gearSamples">Give sample pieces</button><button class="ghost" data-labact="gearOff">Take off all gear</button><a class="abtn" href="#armoury">Open the Armoury</a></div>`,
  );
  labAct('gearSamples', labDo =>
    labDo(() => {
      for (const [id, r, il] of [
        ['chain', 2, 9],
        ['chain', 3, 12],
        ['ring', 4, 6],
        ['wingboots', 3, 30],
        ['sword', 1, 3],
        ['jerkin', 0, 1],
      ])
        if (ITEMS[id]) state.inv.push(newPiece(id, r, il));
      Object.keys(ITEMS).forEach(id => {
        if (!state.inv.includes(id)) state.inv.push(id);
      });
    }, 'Sample pieces and every shop item are in the Armoury'),
  );
  labAct('gearOff', labDo =>
    labDo(() => {
      for (const sl in state.equip) state.equip[sl] = '';
    }, 'All gear taken off'),
  );
}
