// Home Quests: the shopping list (docs/plans/L2-cook-mode.md). Behind flag('shoplist'), under the recipe book.
// Tick the dishes you're cooking and get one merged list to tick off, copy or share. The picks and ticks stay
// on this device (localStorage); sharing the text is how the list reaches whoever is shopping.
import { $, esc } from './util.js';
import { feature, flag, loaded, onRender, render, toast } from './core.js';
import { book } from './recipes.js';
import { shopList, shopText } from './recipes-rules.js';

const KEY = 'hq-shoplist';
let open = false,
  mem = null; // the list while localStorage can't be used (private mode)
function load() {
  if (mem) return { picks: [...mem.picks], got: [...mem.got] };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      picks: Array.isArray(o.picks) ? o.picks.map(String) : [],
      got: Array.isArray(o.got) ? o.got.map(String) : [],
    };
  } catch (e) {
    return { picks: [], got: [] };
  }
}
function keep(o) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
    mem = null;
  } catch (e) {
    mem = o; // it lasts until the page is closed
  }
}
// the list as it stands: picked recipes that are still in the book, and the ticks that still match a line
function current() {
  const o = load(),
    all = book(),
    picked = all.filter(r => o.picks.includes(r.id)),
    items = shopList(picked),
    got = o.got.filter(k => items.some(i => i.key === k));
  return { all, picked, items, got };
}

function renderShop() {
  const box = $('shopBox');
  if (!box) return;
  if (!loaded || !flag('shoplist') || !flag('recipes')) {
    box.innerHTML = '';
    return;
  }
  const { all, picked, items, got } = current();
  const left = items.length - got.length;
  const badge = picked.length
    ? `${picked.length} ${picked.length === 1 ? 'dish' : 'dishes'} · ${left} to get`
    : 'Nothing picked';
  if (!open) {
    box.innerHTML = `<div class="card shopcard"><header><img class="pix cmbtnic" src="art/kid/basket.png" alt="" width="32" height="32"><h2>Shopping list</h2><span class="badge">${badge}</span><button class="ghost mini" data-shopopen="1">Open</button></header></div>`;
    return;
  }
  // things still to get first, ticked ones sink to the bottom
  const rows = [...items.filter(i => !got.includes(i.key)), ...items.filter(i => got.includes(i.key))];
  box.innerHTML = `<div class="card shopcard"><header><img class="pix cmbtnic" src="art/kid/basket.png" alt="" width="32" height="32"><h2>Shopping list</h2><span class="badge">${badge}</span><button class="ghost mini" data-shopopen="0">Close</button></header><div class="body">
  <h3>What are you cooking?</h3>
  <div class="shoppicks">${all.map(r => `<label class="shoppick"><input type="checkbox" data-shoppick="${esc(r.id)}"${picked.includes(r) ? ' checked' : ''}><span>${esc(r.n)}</span></label>`).join('')}</div>
  ${
    items.length
      ? `<h3>To get</h3><ul class="shopitems">${rows.map(i => `<li class="${got.includes(i.key) ? 'got' : ''}"><label><input type="checkbox" data-shopgot="${esc(i.key)}"${got.includes(i.key) ? ' checked' : ''}><span><b>${esc(i.text)}</b><span class="sub">${esc(i.from.join(', '))}</span></span></label></li>`).join('')}</ul>
  <div class="row"><button class="go" data-shopcopy>Copy the list</button>${navigator.share ? '<button class="ghost" data-shopshare>Share</button>' : ''}<button class="ghost" data-shopclear>Start again</button></div>`
      : `<p class="sub">${picked.length ? "These dishes don't list any ingredients." : 'Tick a dish or two and the list builds itself.'}</p>`
  }</div></div>`;
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    // no clipboard permission (an old browser, an insecure page): the old way
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e2) {}
    ta.remove();
    return ok;
  }
}

export function init() {
  feature('shoplist', 'Recipe book: a shopping list from the dishes you pick');
  onRender(renderShop, { view: 'recipes' });
  document.addEventListener('click', e => {
    if (!loaded || !flag('shoplist')) return;
    const o = e.target.closest('[data-shopopen]');
    if (o) {
      open = o.dataset.shopopen === '1';
      return render();
    }
    if (e.target.closest('[data-shopclear]')) {
      keep({ picks: [], got: [] });
      return render();
    }
    const c = e.target.closest('[data-shopcopy]'),
      s = e.target.closest('[data-shopshare]');
    if (!c && !s) return;
    const { items, got } = current(),
      text = shopText(items, got);
    if (s && navigator.share) return void navigator.share({ title: 'Shopping list', text }).catch(() => {});
    copy(text).then(ok => toast(ok ? 'Shopping list copied' : 'Could not copy the list here'));
  });
  document.addEventListener('change', e => {
    if (!loaded || !flag('shoplist')) return;
    const p = e.target.closest?.('[data-shoppick]'),
      g = e.target.closest?.('[data-shopgot]');
    if (!p && !g) return;
    const o = load();
    const flip = (list, id, on) => (on ? [...new Set([...list, id])] : list.filter(x => x !== id));
    if (p) o.picks = flip(o.picks, p.dataset.shoppick, p.checked);
    else o.got = flip(o.got, g.dataset.shopgot, g.checked);
    keep(o);
    render();
  });
}
