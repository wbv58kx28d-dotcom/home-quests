// Home Quests: Gear: rarity, item level, the Armoury screen (ECONOMY.md G3a, stream E).
// The rules (pieces, compare, sorting, the old save's slots) are in gear-rules.js; this file draws the Armoury,
// which stands open at the top of the Gear pane on the Me tab, with her fight numbers under it. Behind flag('gearstats').
import { showLv } from './rules.js';
import { $, esc } from './util.js';
import {
  castToday,
  feature,
  flag,
  fxSource,
  isKid,
  labAct,
  labCard,
  loaded,
  onRender,
  profile,
  render,
  save,
  settings,
  statIco,
  statInfo,
  statSource,
  sceneActors,
  state,
  toast,
} from './core.js';
import { ico } from './town.js';
import { sceneLightHtml, sceneStyle } from './scene.js';
import { heroSheet, wearLock } from './combat.js';
import { CLASSES, weaponMul } from './class-rules.js';
import { setLines } from './sets.js';
import { toolBelt, toolsOn } from './tools.js';
import { gemDot, gemPanel } from './gems.js';
import {
  GEAR_SLOTS,
  RARITY,
  SLOT_NAME,
  avgIlvl,
  compare,
  gearPoints,
  isWorn,
  newPiece,
  ownPieceFx,
  ownedPieces,
  piece,
  piecePoints,
  sortPieces,
  wornPieces,
} from './gear-rules.js';

let sel = '', // the stored piece being compared (its key)
  slotPick = '', // a worn slot tapped: the stored list shows only that slot
  sortBy = 'slot',
  sheetOpen = false; // "All stats" unfolded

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
const rar = p => RARITY[p.r];
// an item icon inside its rarity's Pixel Lab frame (art/icons/frame_<rarity>.png, laid over the icon)
const frame = (p, sz = 40) =>
  p
    ? `<span class="gfr" style="--rc:${rar(p).c};--sz:${sz}px">${ico(p.ic, sz)}<img class="pix gfrm" src="art/icons/frame_${rar(p).id}.png" alt=""></span>`
    : `<span class="gfr empty" style="--sz:${sz}px"></span>`;
// rarity is always named next to its colour (colour-blind players, and a child who hasn't learned the code)
const rarTag = p => `<b class="rtag" style="--rc:${rar(p).c}">${rar(p).n}</b>`;
// ---------- stat points (G3b) ----------
const statDiv = () => (flag('gearstats') ? (settings.gearStatDiv ?? 5) : 0);
const STAT_N = () => Object.fromEntries(STATS);
// "+2 Strength, +1 Endurance" for a piece (or a catalogue item id); '' when it has none
export function statLine(p) {
  const pts = piecePoints(p, statDiv()),
    N = STAT_N();
  return Object.entries(pts)
    .map(([k, v]) => `+${v} ${N[k] || k}`)
    .join(', ');
}
// the same line with each stat's picture, for places that take HTML ('' when the piece has none)
export function statLineHtml(p) {
  const pts = piecePoints(p, statDiv()),
    N = STAT_N();
  return Object.entries(pts)
    .map(([k, v]) => `<span class="stpt">${statIco(k)}+${v} ${esc(N[k] || k)}</span>`)
    .join(', ');
}
// (a gathering tool is never worn, so it has no points to show)
export const itemStatHtml = id => (ITEMS[id]?.tool ? '' : statLineHtml(piece(id, ITEMS)));
// the stat line of a catalogue item, for shops and crafting
export const itemStatLine = id => statLine(piece(id, ITEMS));
// gear points she wears but can't use yet: [{k, n: 'Strength', unused}]
const unusedStats = () => STATS.map(([k, n]) => ({ k, n, unused: statInfo(k).unused })).filter(x => x.unused > 0);
function unusedNote(kid) {
  const u = unusedStats();
  if (!u.length) return '';
  const list = u.map(x => `${x.unused} ${x.n}`).join(', ');
  return kid
    ? `<p class="sub aunused">Do ${esc(u[0].n)} quests to use all of your gear!</p>`
    : `<p class="sub aunused"><b>${esc(list)}</b> point${u.reduce((a, x) => a + x.unused, 0) > 1 ? 's' : ''} from gear ${u.reduce((a, x) => a + x.unused, 0) > 1 ? "aren't" : "isn't"} counting yet. Real-life quests raise your own stats, and gear can add up to half of each.</p>`;
}
// what else is helping her today: the spell cast at a Mage Tower and the perks she has learned. '' when neither
export function boostLine() {
  const ct = castToday(),
    pk = (state.perks || []).map(id => PERKS[id]).filter(Boolean);
  const bits = [
    ct ? `Spell today: <b>${esc(ct.n)}</b> (${esc(fxText(ct.fx))})` : '',
    pk.length ? `Perks: ${pk.map(p => `<b>${esc(p.n)}</b>`).join(', ')}` : '',
  ].filter(Boolean);
  return bits.length ? `<p class="sub">${bits.join(' · ')}</p>` : '';
}
const facts = p => `${rarTag(p)} · item level ${showLv(p.ilvl)}`; // shown on the hero-level scale, so it reads as the level needed
const arrow = (d, kid) =>
  `<span class="garrow g-${DIR[d][2]}">${DIR[d][0]}${kid || d !== 'same' ? ' ' + DIR[d][1] : ''}</span>`;

// ---------- the stat sheet: what her gear and stats come to in a fight ----------
const pic = (id, sz = 28) => `<img class="pix" src="art/icons/${id}.png" alt="" width="${sz}" height="${sz}">`;
const tile = (ic, n, label) => `<div class="gstat">${pic(ic)}<b class="num">${n}</b><span>${label}</span></div>`;
function statSheet(w, avg, kid) {
  const S = heroSheet(),
    C = CLASSES[S.cls];
  const tiles = `<div class="gstats">${C ? tile('class_' + S.cls, S.perTurn, 'Damage per turn') : ''}${tile('heart', S.hp, 'Health')}${C ? tile('shield', S.armour ? `+${S.armour}` : 0, 'Armour') : ''}${avg ? tile('gear', showLv(avg), 'Item level') : ''}</div>`;
  if (kid) return tiles;
  const row = (k, v, note = '') =>
    `<div class="gsrow"><span>${k}</span><b class="num">${v}</b>${note ? `<span class="sub">${note}</span>` : ''}</div>`;
  const stat = k => {
    const x = statInfo(k);
    return row(statIco(k) + esc(STAT_N()[k]), x.total, x.used ? `${x.real} + ${x.used} from gear` : '');
  };
  const pct = m => Math.round((m - 1) * 100);
  const attack = C
    ? `<h3>Attack</h3>${row('Solid hit', S.solid)}${row('Critical hit', S.crit)}${row('Glancing hit', S.glance)}${row('Weapon rarity', `+${pct(weaponMul(w.weapon?.r))}%`, 'to every hit')}${stat(C.stat)}`
    : '';
  const defence = `<h3>Defence</h3>${row('Health', S.hp)}${C ? row('Armour', `+${S.armour}`, 'health, from Uncommon or better armour') : ''}${S.cls === 'knight' ? row('Normal hits', '−15%', 'a Knight shrugs some off') : ''}${stat('END')}`;
  const fx = {};
  for (const p of Object.values(w)) for (const k in p?.fx) fx[k] = (fx[k] || 0) + p.fx[k];
  const bonus = Object.keys(fx).length
    ? `<h3>Gear bonuses</h3><p class="sub">${Object.entries(fx)
        .map(([k, v]) => esc(fxText({ [k]: v })))
        .join('<br>')}</p>`
    : '';
  return `${tiles}<details class="gsheet"${sheetOpen ? ' open' : ''}><summary>All stats${C ? ` · ${esc(C.n)}, level ${S.lv}` : ''}</summary><div class="gscols"><div>${attack}</div><div>${defence}</div></div>${bonus}
  ${C ? '<p class="sub">Damage per turn is an estimate: a mix of solid, critical and glancing hits on a monster of your class’s level, with no strong or weak element. Fast right answers beat it.</p>' : '<p class="sub">Damage shows here once class battles are switched on.</p>'}</details>`;
}
// "+4 damage per turn, −6 health" if she wore this piece, or a plain word when nothing changes
function wearChange(p) {
  const a = heroSheet(),
    b = heroSheet({ ...state.equip, [p.slot]: p.key });
  const d = [
    ['damage per turn', (b.perTurn || 0) - (a.perTurn || 0)],
    ['health', b.hp - a.hp],
  ].filter(x => x[1]);
  const swap = b.cls !== a.cls ? `<span>You’d fight as a <b>${esc(CLASSES[b.cls].n)}</b>, level ${b.lv}.</span>` : '';
  if (!d.length && !swap) return '';
  return `<p class="gdelta">${d.map(([n, v]) => `<b class="g-${v > 0 ? 'up' : 'down'}">${v > 0 ? '▲ +' : '▼ −'}${Math.abs(v)} ${n}</b>`).join('')}${swap}</p>`;
}

// What one piece is worth in a fight: a weapon's is the damage per turn with it in hand, any other piece's is what
// it adds over an empty slot. [{n, v}], only what isn't zero.
function pieceWorth(p) {
  const wearing = key => heroSheet({ ...state.equip, [p.slot]: key });
  const a = wearing(p.key),
    weapon = p.slot === 'weapon',
    b = weapon ? {} : wearing('');
  return [
    { ic: 'class_' + a.cls, n: 'Damage per turn', v: (a.perTurn || 0) - (b.perTurn || 0) },
    { ic: 'heart', n: 'Health', v: weapon ? 0 : a.hp - b.hp },
  ].filter(x => x.v);
}
const worthTxt = (p, v) => (p.slot === 'weapon' ? v : `+${v}`);
// one item's own stats: its worth in a fight, its stat points and its bonuses
function pieceStats(p) {
  const row = (k, v) => `<div class="gsrow"><span>${k}</span><b class="num">${v}</b></div>`,
    N = STAT_N();
  return `<div class="apstats">${row('Item level', showLv(p.ilvl))}${pieceWorth(p)
    .map(x => row(`${pic(x.ic, 16)} ${x.n}`, worthTxt(p, x.v)))
    .join('')}${Object.entries(piecePoints(p, statDiv()))
    .map(([k, v]) => row(statIco(k) + ' ' + esc(N[k] || k), `+${v}`))
    .join('')}${Object.entries(p.fx)
    .map(([k, v]) => `<div class="gsrow"><span>${esc(fxText({ [k]: v }))}</span></div>`)
    .join('')}</div>`;
}
// the worn piece she tapped, right under the paper doll
function wornCard(p, kid) {
  return `<div class="awornc" id="aWorn" style="--rc:${rar(p).c}"><div class="awornh">${frame(p, kid ? 56 : 48)}<div><b>${esc(p.n)}</b><span class="sub">${esc(SLOT_NAME[p.slot])} · ${rarTag(p)}</span></div><button class="ghost mini" data-aall aria-label="Close">✕</button></div>
  ${pieceStats(p)}${gemPanel(p)}<div class="row"><button class="ghost" data-aoff="${p.slot}">Take it off</button></div></div>`;
}

// the paper doll (docs/UI-STYLE.md "Armoury"): the hero in the region scene, armour and weapon slots on each
// side, the other slots in a row under it. A green ▲ marks a slot with something better stored.
const DOLL_L = ['head', 'hands', 'weapon'],
  DOLL_R = ['chest', 'feet', 'trinket'],
  DOLL_LOW = ['offhand', 'pack', 'tool'];
function slotBtn(sl, w, better) {
  const p = w[sl];
  return `<button class="aslot${p ? '' : ' empty'}${slotPick === sl ? ' on' : ''}" data-aslot="${sl}" aria-pressed="${slotPick === sl}" aria-label="${esc(SLOT_NAME[sl])}: ${p ? `${esc(p.n)}, ${rar(p).n}` : 'empty'}${better.has(sl) ? ', something better stored' : ''}">${frame(p, 48)}${gemDot(p)}${better.has(sl) ? '<span class="aup" aria-hidden="true">▲</span>' : ''}<span class="an">${esc(SLOT_NAME[sl])}</span></button>`;
}
function wornGrid(w, better, kid) {
  return `<div class="adoll"><div class="acolx">${DOLL_L.map(sl => slotBtn(sl, w, better)).join('')}</div>
  <div class="ahero" style="${sceneStyle()}">${sceneLightHtml()}${heroSvg(profile.look, 96, false)}</div>
  <div class="acolx">${DOLL_R.map(sl => slotBtn(sl, w, better)).join('')}</div></div>
  <div class="alow">${DOLL_LOW.filter(sl => sl !== 'tool' || !toolsOn())
    .map(sl => slotBtn(sl, w, better))
    .join('')}</div>${slotPick && w[slotPick] ? wornCard(w[slotPick], kid) : ''}${beltHtml()}`;
}
// her gathering tools (plan 68): the best of each kind. Nothing to put on, so nothing to tap.
const beltHtml = () =>
  toolsOn()
    ? `<h3 class="abelth">Tool belt</h3><div class="abelt">${toolBelt()
        .map(
          t =>
            `<div class="${t.id ? '' : 'empty'}">${frame(t.id && piece(t.id, ITEMS), 40)}<b>${esc(t.n)}</b><span class="sub">${t.id ? esc(t.what) : 'None yet'}</span></div>`,
        )
        .join('')}</div>`
    : '';
// the pet's tip: one wearable upgrade in plain words (opens its compare card)
function petTip(stored, w) {
  const up = stored.find(x => !wearLock(x.id, x.need) && compare(x, w[x.slot]).dir === 'up');
  if (!up) return '';
  const cur = w[up.slot];
  const pet = sceneActors(56);
  return `<button class="card apettip" data-apiece="${esc(up.key)}">${pet ? `<span class="apet">${pet}</span>` : ''}<span class="bubble">Ooh, ${/^[aeiou]/i.test(up.n) ? 'an' : 'a'} ${esc(up.n)}! ${cur ? `It's better than your ${esc(cur.n)}.` : `Your ${esc(SLOT_NAME[up.slot]).toLowerCase()} slot is empty.`} Want to wear it?</span></button>`;
}

// one compare row per stat either piece has
function statRows(p, cur, row, num) {
  const a = piecePoints(p, statDiv()),
    b = cur ? piecePoints(cur, statDiv()) : {},
    N = STAT_N();
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .map(k =>
      row(statIco(k) + esc(N[k] || k), a[k] ? `+${a[k]}` : '–', b[k] ? `+${b[k]}` : '–', num(a[k] || 0, b[k] || 0)),
    )
    .join('');
}
// damage and health, each piece's own
function worthRows(p, cur, row, num) {
  const a = pieceWorth(p),
    b = cur ? pieceWorth(cur) : [];
  return ['Damage per turn', 'Health']
    .map(n => {
      const x = a.find(q => q.n === n)?.v || 0,
        y = b.find(q => q.n === n)?.v || 0;
      return x || y ? row(n, x ? worthTxt(p, x) : '–', y ? worthTxt(cur, y) : '–', num(x, y)) : '';
    })
    .join('');
}
function compareCard(p, w, kid) {
  const cur = w[p.slot],
    c = compare(p, cur),
    lock = wearLock(p.id, p.need); // "needs level 12", "needs Knight level 10" or ''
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
      row('Item level', showLv(p.ilvl), cur ? showLv(cur.ilvl) : '–', cur ? num(p.ilvl, cur.ilvl) : 'up') +
      worthRows(p, cur, row, num) +
      statRows(p, cur, row, num) +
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
  return `<div class="card acard" id="aCompare" style="--rc:${rar(p).c}"><header><h2>New for your ${esc(SLOT_NAME[p.slot]).toLowerCase()}</h2><button class="ghost mini" data-aclose aria-label="Close compare">✕</button></header><div class="body">
  <div class="acols">${col(p, 'This')}<div class="avs">${arrow(c.dir, true)}</div>${col(cur, 'Worn now')}</div>${rows}
  ${wearChange(p)}${kid ? pieceStats(p) : ''}
  <div class="row">${
    lock
      ? `<button disabled>${esc(lock[0].toUpperCase() + lock.slice(1))}</button>`
      : `<button class="big" data-awear="${esc(p.key)}">Wear it</button>`
  }<button class="qb ghost" data-aclose>Keep in bag</button></div></div></div>`;
}

function renderArmoury() {
  const sec = $('gearArm');
  if (!sec || !loaded) return;
  if (!flag('gearstats')) return void (sec.innerHTML = '');
  const kid = isKid(),
    w = wornPieces(state, ITEMS),
    all = ownedPieces(state, ITEMS).filter(p => p.slot !== 'tool');
  let stored = sortPieces(
    all.filter(p => !isWorn(state, p.key)),
    sortBy,
  );
  if (slotPick) stored = stored.filter(p => p.slot === slotPick);
  const p = sel && all.find(x => x.key === sel && !isWorn(state, x.key));
  if (sel && !p) sel = '';
  const avg = avgIlvl(state, ITEMS);
  const better = new Set(
    all
      .filter(x => !isWorn(state, x.key) && !wearLock(x.id, x.need) && compare(x, w[x.slot]).dir === 'up')
      .map(x => x.slot),
  );
  const tip = petTip(
    all.filter(x => !isWorn(state, x.key)),
    w,
  );
  const rows = stored
    .map(x => {
      const d = compare(x, w[x.slot]).dir;
      return `<button class="arow${sel === x.key ? ' on' : ''}${wearLock(x.id, x.need) ? ' locked' : ''}" data-apiece="${esc(x.key)}">${frame(x, kid ? 56 : 40)}<span class="ai"><b>${esc(x.n)}</b><span class="sub">${esc(SLOT_NAME[x.slot] || x.slot)} · ${kid ? rarTag(x) : facts(x)}${wearLock(x.id, x.need) ? ` · ${wearLock(x.id, x.need)}` : ''}</span>${statLine(x) ? `<span class="astat">${statLineHtml(x)}</span>` : ''}${kid ? '' : `<span class="sub">${esc(fxText(x.fx))}</span>`}</span>${arrow(d, kid)}</button>`;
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
  const keepFocus = document.activeElement?.closest?.('#gearArm') ? document.activeElement : null;
  const focusKey = keepFocus && [...Object.entries(keepFocus.dataset)].map(([k, v]) => `[data-${k}="${v}"]`)[0];
  sec.innerHTML = `<div class="armoury${kid ? ' kid' : ''}">
  <div class="card"><header><h2>Armoury</h2></header><div class="body">
   <p class="sub">${'Tap an item to see its stats.'}</p>
   ${wornGrid(w, better, kid)}
   ${statSheet(w, avg, kid)}
   ${setLines()}
   ${unusedNote(kid)}
   ${boostLine()}
  </div></div>
  ${p ? '' : tip}
  ${p ? compareCard(p, w, kid) : ''}
  <div class="card"><header><h2>${slotPick ? `Stored: ${esc(SLOT_NAME[slotPick])}` : 'Stored'}</h2>${slotPick ? '<button class="ghost mini" data-aall>Show all</button>' : ''}${sorter}</header><div class="body">
   ${rows ? `<div class="alist">${rows}</div>` : `<p class="empty">${slotPick ? 'Nothing else for this slot yet.' : 'Everything you own is worn. Gear you find or buy and don’t wear waits here.'}</p>`}
  </div></div></div>`;
  if (focusKey) sec.querySelector(focusKey)?.focus();
}

function wear(key) {
  const p = ownedPieces(state, ITEMS).find(x => x.key === key);
  if (!p) return;
  if (wearLock(p.id, p.need)) return toast(`${p.n} ${wearLock(p.id, p.need)}`);
  state.equip[p.slot] = p.key;
  sel = '';
  toast(`Wearing ${p.n}`);
  save();
  render();
  $('gearArm')?.querySelector(`[data-aslot="${p.slot}"]`)?.focus();
}

// side effects (event listeners, first draw), run by app.js in order
export function init() {
  feature('gearstats', 'Gear: rarity, item level and the Armoury');
  onRender(renderArmoury, { view: 'character' });
  // toggle doesn't bubble, so it is caught on the way down
  $('gearArm').addEventListener('toggle', e => e.target.matches('.gsheet') && (sheetOpen = e.target.open), true);
  // pieces of their own (crafted, improved) aren't in ITEMS, so fxSum() can't see them: add their bonuses here
  fxSource(s => ownPieceFx(s, ITEMS));
  // stat points from worn gear (G3b); core.js caps them at half the real-life stat
  statSource(s => gearPoints(s, ITEMS, statDiv()));
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t.closest('#gearArm')) return;
    let b;
    if ((b = t.closest('[data-aslot]'))) {
      const sl = b.dataset.aslot;
      slotPick = slotPick === sl ? '' : sl;
      sel = '';
      render();
      $('aWorn')?.scrollIntoView({ block: 'nearest' });
      return;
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
      $('gearArm')?.querySelector(`[data-apiece="${k}"]`)?.focus();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'aSort') {
      sortBy = e.target.value;
      render();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sel && location.hash === '#character') {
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
