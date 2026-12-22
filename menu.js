// Home Quests: one menu (docs/plans/74-one-menu.md, switch `onemenu`). Every screen has one home: a row of picture
// buttons at the top of Map, Pets and Me, and picture tiles in More (nav.js opens it). Tablets and computers get
// the phone's tab bar. menu-rules.js says what goes where.
import { $, esc } from './util.js';
import { feature, flag, isKid, loaded, onReady, onRender, state } from './core.js';
import { homeNews, homeOwned } from './home.js';
import { plantNews } from './plants.js';
import { towerPageOn } from './tower.js';
import { rowOf, tabOf } from './menu-rules.js';

const link = id => document.querySelector(`#nav a[href="#${id}"]`);
const kid = () => flag('kid') && isKid();
// can this hero open the screen now? Most say so with their own menu link; these have none of their own
function can(id) {
  if (id === 'tower') return towerPageOn();
  if (id === 'home') return flag('home');
  if (id === 'plants') return flag('home') && flag('nursery') && homeOwned();
  // as before, a kid's menu leaves these two out
  if (id === 'professions' || id === 'log') return !kid();
  const a = link(id);
  return !!a && !a.hidden;
}
// a number on a button: monsters about, new things for the home, plants to water or pick
const news = id =>
  id === 'battlehub' ? (state.enc || []).length : id === 'home' ? homeNews() : id === 'plants' ? plantNews() : 0;

let shown = '';
function draw() {
  const on = loaded && flag('onemenu');
  document.body.classList.toggle('onemenu', on);
  const box = $('menuRow');
  let h = '';
  if (on) {
    const cur = document.body.dataset.view,
      pets = flag('pets');
    h = rowOf(tabOf(cur, pets), { pets, can })
      .map(([id, label, pic]) => {
        const n = id === cur ? 0 : news(id);
        return `<a href="#${id}" class="${id === cur ? 'on' : ''}" ${id === cur ? 'aria-current="page"' : ''}><img class="pix" src="art/${pic}" alt="" width="32" height="32"><span>${esc(label)}</span>${n ? `<i class="mn">${n}</i>` : ''}</a>`;
      })
      .join('');
  }
  if (h === shown) return;
  shown = h;
  box.innerHTML = h;
  box.hidden = !h;
}

// after every other module: it reads which menu links they left showing
export function init() {
  feature('onemenu', 'One menu: picture rows on Map, Pets and Me, a sorted More, five tabs on Me (plan 74)');
  onRender(draw);
  onReady(draw);
  addEventListener('hashchange', draw); // after nav.js has changed the screen
}
