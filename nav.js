// Home Quests: Routing between views and the phone tab bar.
import { editorShown } from './editor.js';
import { linkCount, moreGroups, tabOf } from './menu-rules.js';
import { $, esc } from './util.js';
import { leave, feature, flag, isKid, isOwner, loaded, onReady, onRender, render, views } from './core.js';
import { mapSeen, renderMap, takePending } from './travel.js';

// ---------- routing ----------
const VIEWS = [
  'board',
  'map',
  'family',
  'professions',
  'character',
  'treasure',
  'creator',
  'log',
  'admin',
  'lab',
  'mapedit',
];
let pendingSteps = null;
// the four tabs in the bottom bar; Pets takes Family's place once pets are switched on (Family moves to More).
// Kids get a fifth, Treasure, and no More: Quests, Map, Pets, Treasure, Me
const kidTabs = () => loaded && flag('kid') && isKid();
const TABS = () => ['board', 'map', flag('pets') ? 'pets' : 'family', ...(kidTabs() ? ['treasure'] : []), 'character'];
// the page title under the scene strip; views not listed here (pets, the kid board) draw their own top
const TITLES = {
  board: 'Quest board',
  map: 'Map',
  family: 'Family',
  professions: 'Professions',
  character: 'Me',
  treasure: 'Treasure',
  creator: 'Quest Creator',
  log: 'Log',
  admin: 'Admin',
  lab: 'Test lab',
  mapedit: 'Map editor',
};
let cur = 'board';
// one menu (menu.js, switch `onemenu`): picture rows on the tabs, picture tiles in More
const one = () => loaded && flag('onemenu');
const moreLinks = () =>
  [...document.querySelectorAll('#nav a')]
    .filter(a => !a.hidden)
    .map(a => ({ id: a.getAttribute('href').slice(1), ...linkCount(a.textContent) }));
function syncTabs() {
  const pets = flag('pets');
  $('tbPets').hidden = !pets;
  $('tbFamily').hidden = pets;
  // kids get five tabs (Treasure in More's place) and no More; the kid board's Play cards lead to the rest
  const kid = kidTabs();
  $('tbMore').hidden = kid;
  $('tbTreasure').hidden = !kid;
  const tab = one() ? tabOf(cur, pets) : cur;
  $('tbMore').classList.toggle('on', !TABS().includes(tab));
  // one menu: a screen in a tab's row lights its tab, and More shows how many requests wait inside
  if (one())
    document.querySelectorAll('#tabbar a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + tab));
  const n = one() && !kid ? moreLinks().reduce((s, l) => s + (TABS().includes(l.id) ? 0 : l.n), 0) : 0;
  $('tbMoreN').hidden = !n;
  $('tbMoreN').textContent = n || '';
  const t = TITLES[cur] || '';
  $('pgTitle').textContent = t;
  $('pgTitle').hidden = !t || (cur === 'board' && kid);
}
// phones: More lists every tab that isn't in the bottom bar (the owner-only ones only for the owner)
function moreOpen(open) {
  const m = $('moreSheet'),
    b = $('tbMore');
  if (!m) return;
  if (open) {
    const cur = location.hash || '#board';
    if (one())
      m.innerHTML = moreGroups(moreLinks(), TABS())
        .map(
          ([name, list]) =>
            `<h2 class="mgroup">${esc(name)}</h2><div class="mtiles">${list
              .map(
                x =>
                  `<a href="#${x.id}" class="${'#' + x.id === cur ? 'on' : ''}"><img class="pix" src="art/${x.pic}" alt="" width="32" height="32"><span>${esc(x.label)}</span>${x.n ? `<i class="mn">${x.n}</i>` : ''}</a>`,
              )
              .join('')}</div>`,
        )
        .join('');
    else
      m.innerHTML = [...document.querySelectorAll('#nav a')]
        .filter(a => !a.hidden && !TABS().includes(a.getAttribute('href').slice(1)))
        .map(
          a =>
            `<a href="${a.getAttribute('href')}" class="${a.getAttribute('href') === cur ? 'on' : ''}">${esc(a.textContent)}</a>`,
        )
        .join('');
  }
  m.hidden = !open;
  b.setAttribute('aria-expanded', String(open));
}

const safeDecode = t => {
  try {
    return decodeURIComponent(t);
  } catch {
    return t;
  }
};

function route() {
  let h = location.hash.slice(1);
  // #steps-N is today's total; #steps7-<list> is the week form ("YYYY-MM-DD=total" per day) that catches up missed days
  const sm = h.match(/^steps-(\d{1,6})$/) || h.match(/^steps7-(.+)$/);
  if (sm) {
    pendingSteps = h.startsWith('steps7-') ? { week: safeDecode(sm[1]) } : +sm[1];
    h = 'map';
    history.replaceState(null, '', location.pathname + '#map');
    if (loaded) takePending();
  }
  // the Armoury is the Gear pane on the Me tab
  if (h === 'armoury') {
    h = 'character';
    // before sign-in the tabs aren't listening yet; onReady runs route() again
    if (loaded) {
      history.replaceState(null, '', location.pathname + '#character');
      document.querySelector('[data-metab="gear"]')?.click();
    }
  }
  const all = [...VIEWS, ...views.map(x => x.id)];
  const ownerOnly = ['admin', 'lab', 'mapedit', ...views.filter(x => x.owner).map(x => x.id)];
  let v = all.includes(h) ? h : 'board';
  if (ownerOnly.includes(v) && loaded && !isOwner) v = 'board';
  all.forEach(x => $('v-' + x).classList.toggle('on', x === v));
  document.querySelectorAll('#nav a,#tabbar a').forEach(a => {
    const on = a.getAttribute('href') === '#' + v;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const was = cur;
  cur = v;
  if (v !== was) leave(); // town, battle and dialogs belong to the screen they opened on
  document.body.dataset.view = v;
  syncTabs();
  moreOpen(false);
  if (v === 'map' && loaded && !mapSeen) renderMap();
  // 1.7: only the screen showing is kept drawn, so draw the one she just opened
  if (loaded && flag('fastdraw') && v !== was) render();
  // every screen opens at its top, not at the scroll position of the one before it
  if (v !== was) scrollTo(0, 0);
}

// other modules change these through setters (an imported binding is read-only)
const setPendingSteps = x => (pendingSteps = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  $('tbMore').onclick = e => {
    e.stopPropagation();
    moreOpen($('moreSheet').hidden);
  };
  document.addEventListener('click', e => {
    if (!$('moreSheet').hidden && !e.target.closest('#moreSheet')) moreOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('moreSheet').hidden) {
      moreOpen(false);
      $('tbMore').focus();
    }
  });
  feature('fastdraw', 'Speed: draw only the screen that is showing');
  onRender(syncTabs);
  addEventListener('hashchange', route);
  route();
  // again after sign-in: views that features add (addView) exist by then, and owner-only ones are known
  onReady(route);
  addEventListener('hashchange', () => {
    if (location.hash === '#mapedit' && loaded && isOwner) editorShown();
  });
  $('icDaily').innerHTML = spr('sun', 24, '#f4c34f');
  $('icIron').innerHTML = spr('iron', 24);
  $('icProf').innerHTML = spr('board', 24, '#c58cff');
  $('icHouse').innerHTML = spr('hearth', 24, '#e3b35b');
}

export { pendingSteps, setPendingSteps };
