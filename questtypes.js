// Home Quests: quest types as folding cards (docs/plans/35-quest-types.md, switch `questtypes`).
// board.js and kid.js hand over what each type holds ({body, status, due}); this file draws the cards in the
// fixed order, remembers on the device which ones she folded, and has the Open all / Fold all button.
import { esc } from './util.js';
import { feature, flag, gameDay, lean, quote, render, settings, state, stars } from './core.js';
import { TOWER_NAME, TOWER_TOP, paidLeft, towerBest, towerSet } from './tower-rules.js';
import { AP, apf } from './travel.js';
import { matChips } from './gather.js';
import { hourName } from './admin.js';
import {
  FREQ,
  GAME_ONLY,
  LEVELLED,
  NEED,
  REWARDS,
  TYPES,
  TYPICAL,
  foldAll,
  foldRead,
  foldSet,
  isOpen,
  layoutRead,
  needList,
  pickTab,
  tabCount,
  tabName,
  payLevels,
  subGroups,
  typeList,
  typePays,
} from './questtypes-rules.js';

export const qtOn = () => flag('questtypes');
// sub-tabs: one type at a time (switch `questtabs`, on top of `questtypes`)
export const tabsOn = () => qtOn() && flag('questtabs');

const KEY = 'hq-qfold';
let store = null;
const folds = () => {
  if (!store) {
    try {
      store = foldRead(localStorage.getItem(KEY));
    } catch (e) {
      store = {};
    }
  }
  return store;
};
const keep = s => {
  store = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {}
};

// What one sitting pays, for a board's entry: {star, xp, ap}. o: {boss, party, xp, ap} (xp and ap given as they
// are when a quest has its own, like the Road quest's AP).
// o.type: the quest type, so the lean (switch `lean`) is in the numbers; an xp or ap given outright is not leaned.
export const pay = (min, key, o = {}) => ({
  star: key ? stars(key) : 0,
  xp: o.xp ?? quote(+min || 0, o.boss ? { boss: 1, party: o.party } : { allObj: 1, party: o.party, type: o.type }),
  ap: o.ap ?? ((+min || 0) / AP.min()) * lean(o.type, o.boss).ap + (o.boss ? AP.boss : 0),
});
const typical = () =>
  Object.fromEntries(
    Object.entries(TYPICAL).map(([k, t]) => [
      k,
      { ...(t.min ? pay(t.min, t.key, { type: k }) : {}), abil: t.abil, pet: t.pet },
    ]),
  );
const LV = ['', 'a little', 'some', 'a lot'];
const sym = (r, lv, size = 18) =>
  `<span class="qtrw" role="img" aria-label="${REWARDS[r][0]}${LEVELLED.includes(r) ? ': ' + LV[lv] : ''}" title="${REWARDS[r][0]}${LEVELLED.includes(r) ? ': ' + LV[lv] : ''}"><img class="pix" src="${REWARDS[r][1]}" alt="" width="${size}" height="${size}">${LEVELLED.includes(r) ? `<i class="qtlv l${lv}"><b></b><b></b><b></b></i>` : ''}</span>`;
const amount = (e, r) =>
  r === 'star' ? `${e.star} ★` : r === 'xp' ? `${Math.round(e.xp)} XP` : r === 'ap' ? `${apf(e.ap)} AP` : REWARDS[r][0];

// "I need": the reward picked on this device for this visit ('' = show the types)
let need = '';
const needBar = (tabs = false) =>
  `<div class="qtneedbar" role="group" aria-label="I need"><span class="sub">I need</span>${(tabs
    ? NEED
    : ['', ...NEED]
  )
    .map(
      r =>
        `<button type="button" class="qtchip${need === r ? ' on' : ''}" data-qtneed="${r}" aria-pressed="${need === r}">${r ? `<img class="pix" src="${REWARDS[r][1]}" alt="" width="18" height="18">${REWARDS[r][0]}` : 'All types'}</button>`,
    )
    .join('')}</div>${matChips()}`;
// the list in place of the cards: single quests that pay it, most first, each tagged with its type
function needBody(list, entries, kid) {
  if (GAME_ONLY.includes(need))
    return `<div class="card qtneedcard"><div class="body"><p class="sub">Real-life quests don't pay ${REWARDS[need][0].toLowerCase()}. You win it in battles and on the map.</p><div class="row"><a class="qb qtlink" href="#${flag('battlehub') ? 'battlehub' : 'map'}">${flag('battlehub') ? 'Go to Battle' : 'Go to the Map'}</a></div></div></div>`;
  // a type whose quests are not single rows (a lesson, a song, a dish) is one row that opens its card
  const tp = typical();
  const all = [
    ...entries,
    ...list
      .filter(t => !entries.some(e => e.type === t.id) && tp[t.id])
      .map(t => ({
        type: t.id,
        ...tp[t.id],
        html: kid
          ? `<button type="button" class="krow" data-qtgo="${t.id}"><img class="pix kidpic" src="${t.pic}" alt="" width="64" height="64"><span class="kt"><span class="kn">${esc(t.name)}</span><span class="km">Open to pick one</span></span></button>`
          : `<div class="q"><img class="pix songic" src="${t.pic}" alt="" width="28" height="28"><div><div class="nm">${esc(t.name)}</div><div class="mt">${esc(t.mean)}</div></div><button type="button" class="qb ghost" data-qtgo="${t.id}">Open</button></div>`,
      })),
  ];
  const rows = needList(all, need);
  return `<div class="card qtneedcard"><header><img class="pix" src="${REWARDS[need][1]}" alt="" width="24" height="24"><h2>Quests that pay ${REWARDS[need][0]}</h2><span class="badge">Most first</span></header><div class="body${kid ? ' krows' : ''}">${
    rows
      .map(
        e =>
          `<div class="qtnrow"><div class="qtntag"><span>${esc(TYPES[e.type][0])}</span><b>${LEVELLED.includes(need) ? '+' + amount(e, need) : ''}</b></div>${e.html}</div>`,
      )
      .join('') || `<p class="empty">Nothing open pays ${REWARDS[need][0]} right now.</p>`
  }</div></div>`;
}

// The cards for a board. kid: the rows are the kid board's big tiles, so the body is a .krows grid.
// entries: the board's open single quests, [{type, star, xp, ap, abil, html}]: they set each header's reward
// levels and are what the "I need" list shows.
export function typeCards(parts, { kid = false, entries = [] } = {}) {
  const list = typeList(parts).map(t => ({
    ...t,
    mean: t.mean.replace('{reset}', hourName(+settings.resetHour || 0)),
  }));
  if (!list.length) return '';
  if (tabsOn()) return tabsHtml(list, entries, kid, payLevels(typePays(entries, typical())));
  if (need) return needBar() + needBody(list, entries, kid);
  const f = folds();
  const anyOpen = list.some(t => isOpen(f, t.id, t.due));
  const lv = payLevels(typePays(entries, typical()));
  const bar = `<div class="qtbar"><span class="sub">${list.length} quest type${list.length === 1 ? '' : 's'}</span><button type="button" class="ghost mini" data-qtall="${anyOpen ? 0 : 1}">${anyOpen ? 'Fold all' : 'Open all'}</button></div>`;
  return needBar() + bar + list.map(t => cardHtml(t, { kid, lv, open: isOpen(f, t.id, t.due) })).join('');
}

// One type's card: a folding <details> on the scrolling board, a plain card (header + body) as a tab's page
function cardHtml(t, { kid, lv, open = true, tab = false }) {
  const pays = Object.keys(REWARDS)
    .filter(r => lv[t.id]?.[r])
    .map(r => sym(r, lv[t.id][r]))
    .join('');
  const head = `<img class="pix" src="${t.pic}" alt="" width="32" height="32"><div class="qthead"><h2>${esc(t.name)}</h2><div class="qtpays"><span class="qtfreq">${FREQ[t.id]}</span>${pays}</div></div>${t.status ? `<span class="badge${t.due ? ' qtdue' : ''}">${esc(t.status)}</span>` : ''}`;
  const body = `<div class="body${kid ? ' krows' : ''}"><p class="sub qtmean">${esc(t.mean)}</p>${t.body}</div>`;
  return tab
    ? `<section class="card qtcard qtpane${kid ? ' qtkid' : ''}" data-qt="${t.id}" role="tabpanel" aria-label="${esc(t.name)}"><header>${head}</header>${body}</section>`
    : `<details class="card cfold qtcard${kid ? ' qtkid' : ''}" data-qt="${t.id}"${open ? ' open' : ''}><summary>${head}</summary>${body}</details>`;
}

// ---------- sub-tabs (switch `questtabs`) ----------
// The layout is picked on each device; the open tab is kept for this visit, and a new visit opens on what's due.
const LAY = 'hq-qlayout';
let layout = null;
const lay = () => {
  if (!layout) {
    try {
      layout = layoutRead(localStorage.getItem(LAY));
    } catch (e) {
      layout = layoutRead();
    }
  }
  return layout;
};
let tab = '';
// The Cloudclimb Tower, when it is on: a button to its page with her best floor and the rewards left today
const towerOnBoard = () => flag('tower') && flag('classes') && !!state.map;
const TOWER_PIC = 'art/icons/cloudclimb.png';
function towerBtn(side) {
  if (!towerOnBoard()) return '';
  const best = towerBest(state.tower),
    cap = towerSet(settings, 'towerDaily'),
    left = paidLeft(state.tower, gameDay(), cap);
  const fl = best ? `Floor ${best}` : 'Unclimbed';
  if (side)
    return `<a class="qttower side" href="#tower" aria-label="${TOWER_NAME}: ${fl}"><img class="pix" src="${TOWER_PIC}" alt="" width="32" height="32"><span>Tower</span><small>${best ? `Fl ${best}` : 'New'}</small></a>`;
  const today = cap ? (left ? `${left} of ${cap} reward fights left` : 'Rewards won for today') : 'Practice only today';
  return `<a class="qttower top" href="#tower"><img class="pix" src="${TOWER_PIC}" alt="" width="44" height="44"><span class="qttw"><b>${TOWER_NAME}</b><span>${best ? `Best floor ${best} of ${TOWER_TOP}` : 'Not climbed yet'} · ${today}</span></span><span class="qb">Climb</span></a>`;
}
function tabsHtml(list, entries, kid, lv) {
  tab = pickTab(list, tab);
  const side = lay() === 'side';
  const one = (id, pic, name, n, due) =>
    `<button type="button" class="qttab${tab === id ? ' on' : ''}" role="tab" aria-selected="${tab === id}" data-qttab="${id}"><img class="pix" src="${pic}" alt="" width="${side ? 32 : 24}" height="${side ? 32 : 24}"><span>${esc(name)}</span>${n ? `<i class="qtn${due ? ' due' : ''}">${n}</i>` : ''}</button>`;
  const types = list.map(t => one(t.id, t.pic, tabName(t.id), tabCount(t.status), t.due)).join('');
  const needTab = one('need', REWARDS.star[1], 'I need', '', false);
  const nav = side
    ? `<div class="qttabs" role="tablist" aria-label="Quest types">${needTab}<hr>${types}${towerOnBoard() ? '<hr>' + towerBtn(true) : ''}</div>`
    : `<div class="qttabs" role="tablist" aria-label="Quest types">${types}${needTab}</div>`;
  const t = list.find(x => x.id === tab);
  const page =
    tab === 'need'
      ? needBar(true) +
        (need
          ? needBody(list, entries, kid)
          : `<div class="card qtneedcard"><div class="body"><p class="sub">Pick what you need. You'll see every open quest that pays it, most first.${matChips() ? ' Tap a resource to see where to gather it.' : ''}</p></div></div>`)
      : cardHtml(t, { kid, lv, tab: true });
  const switcher = `<div class="qtlay" role="group" aria-label="Tabs layout"><span class="sub">Tabs</span>${[
    ['top', 'Top'],
    ['side', 'Side'],
  ]
    .map(
      ([k, n]) =>
        `<button type="button" class="qtchip${lay() === k ? ' on' : ''}" data-qtlay="${k}" aria-pressed="${lay() === k}">${n}</button>`,
    )
    .join('')}</div>`;
  return `<div class="qtt ${side ? 'qtside' : 'qttop'}${kid ? ' qtkidt' : ''}">${switcher}${side ? '' : towerBtn(false) + nav}<div class="qtgrid"><div class="qtpage">${page}</div>${side ? nav : ''}</div></div>`;
}

// Rows of one type under sub-headings by skill ("Hearthkeeping · 3"). rows: [{prof, html}]; with only one skill
// in the list the headings are left off.
export function bySkill(rows) {
  const g = subGroups(rows, r => r.prof, Object.keys(PROF));
  if (g.length < 2) return rows.map(r => r.html).join('');
  return g
    .map(
      ([k, l]) =>
        `<h3 class="qtsub">${esc(PROF[k]?.n || 'Other')} <span>${l.length}</span></h3>${l.map(r => r.html).join('')}`,
    )
    .join('');
}

export function init() {
  feature('questtypes', 'Quest types: every kind of quest in its own named card that folds (plan 35)');
  feature('lean', 'XP and AP lean: Dailies pay more AP and less XP, Reading, Songbook and Lessons more XP (plan 35)');
  feature(
    'questtabs',
    'Quest tabs: one quest type at a time, picked from tabs on top or a side rail (needs Quest types)',
  );
  document.addEventListener('click', e => {
    // her own tap on a header is what the device remembers (a card that opens by itself because something is due
    // is not a choice); the click lands before the card flips
    const sum = e.target.closest('.qtcard > summary');
    if (sum && qtOn()) return keep(foldSet(folds(), sum.parentElement.dataset.qt, !sum.parentElement.open));
    const tb = e.target.closest('[data-qttab]');
    if (tb && tabsOn()) {
      tab = tb.dataset.qttab;
      render();
      return document
        .querySelector('.qtt:not([hidden]) .qttab.on')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const ly = e.target.closest('[data-qtlay]');
    if (ly && tabsOn()) {
      layout = layoutRead(ly.dataset.qtlay);
      try {
        localStorage.setItem(LAY, layout);
      } catch (err) {}
      return render();
    }
    const n = e.target.closest('[data-qtneed]');
    if (n && qtOn()) {
      need = NEED.includes(n.dataset.qtneed) ? n.dataset.qtneed : '';
      return render();
    }
    // a type's row in the "I need" list: back to the types, with that card open
    const go = e.target.closest('[data-qtgo]');
    if (go && qtOn()) {
      need = '';
      tab = go.dataset.qtgo;
      keep(foldSet(folds(), go.dataset.qtgo, true));
      render();
      return document
        .querySelector(`.qtcard[data-qt="${go.dataset.qtgo}"]:not([hidden])`)
        ?.scrollIntoView({ block: 'start' });
    }
    const b = e.target.closest('[data-qtall]');
    if (!b || !qtOn()) return;
    keep(foldAll(b.dataset.qtall === '1'));
    render();
  });
}
