// Home Quests: quest types as folding cards (docs/plans/35-quest-types.md, switch `questtypes`).
// board.js and kid.js hand over what each type holds ({body, status, due}); this file draws the cards in the
// fixed order, remembers on the device which ones she folded, and has the Open all / Fold all button.
import { esc } from './util.js';
import { feature, flag, render, settings } from './core.js';
import { hourName } from './admin.js';
import { foldAll, foldRead, foldSet, isOpen, subGroups, typeList } from './questtypes-rules.js';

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

// The cards for a board. kid: the rows are the kid board's big tiles, so the body is a .krows grid.
export function typeCards(parts, { kid = false } = {}) {
  const list = typeList(parts);
  if (!list.length) return '';
  const f = folds();
  const anyOpen = list.some(t => isOpen(f, t.id, t.due));
  const bar = `<div class="qtbar"><span class="sub">${list.length} quest type${list.length === 1 ? '' : 's'}</span><button type="button" class="ghost mini" data-qtall="${anyOpen ? 0 : 1}">${anyOpen ? 'Fold all' : 'Open all'}</button></div>`;
  return (
    bar +
    list
      .map(t => {
        const open = isOpen(f, t.id, t.due);
        const mean = esc(t.mean.replace('{reset}', hourName(+settings.resetHour || 0)));
        return `<details class="card cfold qtcard${kid ? ' qtkid' : ''}" data-qt="${t.id}"${open ? ' open' : ''}><summary><img class="pix" src="${t.pic}" alt="" width="32" height="32"><div class="qthead"><h2>${esc(t.name)}</h2><p class="sub">${mean}</p></div>${t.status ? `<span class="badge${t.due ? ' qtdue' : ''}">${esc(t.status)}</span>` : ''}</summary><div class="body${kid ? ' krows' : ''}">${t.body}</div></details>`;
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
    const b = e.target.closest('[data-qtall]');
    if (!b || !qtOn()) return;
    keep(foldAll(b.dataset.qtall === '1'));
    render();
  });
}
