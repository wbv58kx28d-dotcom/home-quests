// Home Quests: "what does this material make?" (docs/plans/58-material-uses.md). Behind flag('matuse'), of use with
// 'craft' on. The Materials on the Me tab become buttons: tap Hide to see that the Tannery turns it into leather,
// what the leather makes after that, and which town makes each. Read-only: making stays in the towns.
import { matSteps } from './craft-rules.js';
import { MAT_TIER } from './gather-rules.js';
import { craftUses } from './craft.js';
import { $, esc } from './util.js';
import { feature, flag, loaded, state } from './core.js';
import { ico } from './town.js';

const on_ = () => flag('matuse') && flag('craft');
const matN = k => MATS[k] || k;
const have = k => Math.max(0, Math.floor(+state.mats?.[k] || 0));

// More things made from materials: matUses(() => [{n, pic, mats, makes, ws, where, shelf, line}]).
// makes: the material it gives, or ''. shelf: recipeShelf's words. line: what is missing, '' when nothing is.
const MORE = [];
export const matUses = fn => MORE.push(fn);

// The Materials on the Me tab: an even grid of tiles, in groups, always in the same order (MATS's), so a material
// keeps its place as the counts change. eatBtn(k): a meal's Eat button, or ''.
const kindOf = k => (MEALS[k] ? 'meal' : REFINED.includes(k) ? 'made' : MAT_TIER[k] ? 'gathered' : 'monster');
const KINDS = [
  ['gathered', 'Gathered'],
  ['made', 'Made at workshops'],
  ['meal', 'Meals'],
  ['monster', 'From monsters'],
];
function matTile(k, n, eat) {
  const inner = `${ico(matIc(k), 40)}<b>${n}</b><span>${esc(matN(k))}</span>`;
  const tile = on_()
    ? `<button type="button" class="mtile" data-matuse="${esc(k)}" aria-label="${esc(matN(k))}, you have ${n}. What does it make?">${inner}</button>`
    : `<div class="mtile">${inner}</div>`;
  return `<li>${tile}${eat}</li>`;
}
export function matsHtml(mats, eatBtn) {
  const order = Object.keys(MATS);
  const list = Object.entries(mats || {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  if (!list.length) return '<p class="sub">Defeated monsters drop materials for crafting.</p>';
  return `<div class="mats">${on_() ? '<p class="sub">Tap one to see what it makes, and where.</p>' : ''}${KINDS.map(
    ([id, title]) => {
      const mine = list.filter(([k]) => kindOf(k) === id);
      return mine.length
        ? `<h4>${title}</h4><ul class="mgrid">${mine.map(([k, n]) => matTile(k, n, eatBtn(k))).join('')}</ul>`
        : '';
    },
  ).join('')}</div>`;
}

const needsHtml = u =>
  Object.entries(u.mats)
    .map(
      ([k, n]) =>
        `<span class="${have(k) >= n ? 'ok' : 'no'}">${ico(matIc(k), 18)}${Math.min(have(k), n)}/${n} ${esc(matN(k))}</span>`,
    )
    .join('');
const rowHtml = u =>
  `<div class="srow crow${u.shelf === 'learn' ? ' locked' : ''}">${u.pic}<div class="si"><b>${esc(u.n)}</b><span class="muwhere">${esc(WORKSHOPS[u.ws].n)}${u.where ? ` · ${esc(u.where)}` : ''}</span><span class="cneeds">${needsHtml(u)}</span>${u.shelf === 'ready' ? '<span class="cok">Ready to make</span>' : u.line ? `<span class="cwhy">${esc(u.line)}</span>` : ''}</div></div>`;
const ORDER = ['ready', 'need', 'away', 'have', 'learn'];
const fold = (title, list, open) =>
  list.length
    ? `<details class="mufold"${open ? ' open' : ''}><summary><b>${title}</b><span class="sub">${list.length}</span></summary>${list.map(rowHtml).join('')}</details>`
    : '';
function stepHtml({ mat, uses }, i) {
  const list = [...uses].sort((a, b) => ORDER.indexOf(a.shelf) - ORDER.indexOf(b.shelf));
  // a refined good comes first: it is what the next step is about
  const main = list.filter(u => u.shelf !== 'learn' && !u.home).sort((a, b) => !!b.makes - !!a.makes),
    learn = list.filter(u => !main.includes(u) && !u.home),
    home = list.filter(u => !main.includes(u) && u.home);
  return `<h3 class="mustep">${ico(matIc(mat), 24)}${i ? 'Then made' : 'Made'} from ${esc(matN(mat))}</h3>${main.map(rowHtml).join('')}${fold('Recipes to learn', learn, !main.length)}${fold('Furniture for your home', home, !main.length && !learn.length)}`;
}
function openMat(k) {
  const steps = matSteps(k, [...craftUses(), ...MORE.flatMap(fn => fn())]);
  const meal = MEALS[k],
    gem = /^gem_/.test(k);
  const none = meal
    ? meal.ap
      ? `Ready to eat: +${meal.ap} AP. Use the Eat button beside it.`
      : `Ready to eat: +${meal.hp}% HP. You can have it at the start of a battle.`
    : gem
      ? 'Set it into Rare or better gear you are wearing: open the Armoury and tap the slot.'
      : `Nothing you can make uses this yet. The market at ${PLACE[MARKET_AT]?.n || 'Crossroads Keep'} buys it.`;
  const mo = $('mo');
  mo.oninput = null;
  mo.innerHTML = `<header class="muhead">${ico(matIc(k), 44)}<div><h2>${esc(matN(k))}</h2><p>You have ${have(k)}</p></div></header><div class="body">${steps.map(stepHtml).join('') || `<p>${esc(none)}</p>`}</div><div class="foot"><span></span><button type="button" class="go" data-close>Close</button></div>`;
  mo.scrollTop = 0;
  $('ov').classList.add('on');
}

export function init() {
  feature('matuse', 'Tap a material on the Me tab to see what it makes and which town makes it (plan 58)');
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-matuse]');
    if (b && loaded && on_()) openMat(b.dataset.matuse);
  });
}
