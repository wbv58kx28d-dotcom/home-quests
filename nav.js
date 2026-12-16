// Home Quests: Routing between views and the phone tab bar.
import { editorShown } from './editor.js';
import { $, esc } from './util.js';
import { isOwner, loaded, onReady, views } from './core.js';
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
// phones: More lists every tab that isn't in the bottom bar (the owner-only ones only for the owner)
function moreOpen(open) {
  const m = $('moreSheet'),
    b = $('tbMore');
  if (!m) return;
  if (open) {
    const cur = location.hash || '#board';
    m.innerHTML = [...document.querySelectorAll('#nav a')]
      .filter(a => !a.hidden && !['#board', '#map', '#family', '#character'].includes(a.getAttribute('href')))
      .map(
        a =>
          `<a href="${a.getAttribute('href')}" class="${a.getAttribute('href') === cur ? 'on' : ''}">${esc(a.textContent)}</a>`,
      )
      .join('');
  }
  m.hidden = !open;
  b.setAttribute('aria-expanded', String(open));
}

function route() {
  let h = location.hash.slice(1);
  const sm = h.match(/^steps-(\d{1,6})$/);
  if (sm) {
    pendingSteps = +sm[1];
    h = 'map';
    history.replaceState(null, '', location.pathname + '#map');
    if (loaded) takePending();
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
  $('tbMore').classList.toggle('on', !['board', 'map', 'family', 'character'].includes(v));
  moreOpen(false);
  if (v === 'map' && loaded && !mapSeen) renderMap();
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
