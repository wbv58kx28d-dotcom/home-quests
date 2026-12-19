// Home Quests: quest types as folding cards (docs/plans/35-quest-types.md, switch `questtypes`).
// board.js and kid.js hand over what each type holds ({body, status, due}); this file draws the cards in the
// fixed order, remembers on the device which ones she folded, and has the Open all / Fold all button.
import { esc } from './util.js';
import { feature, flag, quote, render, settings, stars } from './core.js';
import { AP, apf } from './travel.js';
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
  needList,
  payLevels,
  subGroups,
  typeList,
  typePays,
} from './questtypes-rules.js';

export const qtOn = () => flag('questtypes');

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
export const pay = (min, key, o = {}) => ({
  star: key ? stars(key) : 0,
  xp: o.xp ?? quote(+min || 0, o.boss ? { boss: 1, party: o.party } : { allObj: 1, party: o.party }),
  ap: o.ap ?? (+min || 0) / AP.min() + (o.boss ? AP.boss : 0),
});
const typical = () =>
  Object.fromEntries(
    Object.entries(TYPICAL).map(([k, t]) => [k, { ...(t.min ? pay(t.min, t.key) : {}), abil: t.abil, pet: t.pet }]),
  );
const LV = ['', 'a little', 'some', 'a lot'];
const sym = (r, lv, size = 18) =>
  `<span class="qtrw" role="img" aria-label="${REWARDS[r][0]}${LEVELLED.includes(r) ? ': ' + LV[lv] : ''}" title="${REWARDS[r][0]}${LEVELLED.includes(r) ? ': ' + LV[lv] : ''}"><img class="pix" src="${REWARDS[r][1]}" alt="" width="${size}" height="${size}">${LEVELLED.includes(r) ? `<i class="qtlv l${lv}"><b></b><b></b><b></b></i>` : ''}</span>`;
const amount = (e, r) =>
  r === 'star' ? `${e.star} ★` : r === 'xp' ? `${Math.round(e.xp)} XP` : r === 'ap' ? `${apf(e.ap)} AP` : REWARDS[r][0];

// "I need": the reward picked on this device for this visit ('' = show the types)
let need = '';
const needBar = () =>
  `<div class="qtneedbar" role="group" aria-label="I need"><span class="sub">I need</span>${['', ...NEED]
    .map(
      r =>
        `<button type="button" class="qtchip${need === r ? ' on' : ''}" data-qtneed="${r}" aria-pressed="${need === r}">${r ? `<img class="pix" src="${REWARDS[r][1]}" alt="" width="18" height="18">${REWARDS[r][0]}` : 'All types'}</button>`,
    )
    .join('')}</div>`;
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
  if (need) return needBar() + needBody(list, entries, kid);
  const f = folds();
  const anyOpen = list.some(t => isOpen(f, t.id, t.due));
  const lv = payLevels(typePays(entries, typical()));
  const bar = `<div class="qtbar"><span class="sub">${list.length} quest type${list.length === 1 ? '' : 's'}</span><button type="button" class="ghost mini" data-qtall="${anyOpen ? 0 : 1}">${anyOpen ? 'Fold all' : 'Open all'}</button></div>`;
  return (
    needBar() +
    bar +
    list
      .map(t => {
        const open = isOpen(f, t.id, t.due);
        const pays = Object.keys(REWARDS)
          .filter(r => lv[t.id]?.[r])
          .map(r => sym(r, lv[t.id][r]))
          .join('');
        return `<details class="card cfold qtcard${kid ? ' qtkid' : ''}" data-qt="${t.id}"${open ? ' open' : ''}><summary><img class="pix" src="${t.pic}" alt="" width="32" height="32"><div class="qthead"><h2>${esc(t.name)}</h2><div class="qtpays"><span class="qtfreq">${FREQ[t.id]}</span>${pays}</div></div>${t.status ? `<span class="badge${t.due ? ' qtdue' : ''}">${esc(t.status)}</span>` : ''}</summary><div class="body${kid ? ' krows' : ''}"><p class="sub qtmean">${esc(t.mean)}</p>${t.body}</div></details>`;
      })
      .join('')
  );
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
  document.addEventListener('click', e => {
    // her own tap on a header is what the device remembers (a card that opens by itself because something is due
    // is not a choice); the click lands before the card flips
    const sum = e.target.closest('.qtcard > summary');
    if (sum && qtOn()) return keep(foldSet(folds(), sum.parentElement.dataset.qt, !sum.parentElement.open));
    const n = e.target.closest('[data-qtneed]');
    if (n && qtOn()) {
      need = NEED.includes(n.dataset.qtneed) ? n.dataset.qtneed : '';
      return render();
    }
    // a type's row in the "I need" list: back to the types, with that card open
    const go = e.target.closest('[data-qtgo]');
    if (go && qtOn()) {
      need = '';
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
