// Home Quests: the chore library and favourites (docs/plans/29-chore-library.md, switch `chorelib`).
// The library is a card on the Quest Creator: about 120 common chores and habits in categories, with search,
// "For" and Stars, and Add on each. A chore added is an ordinary quest (with `lib` naming its entry, and `days`
// when it is for set weekdays). Hearts mark a hero's favourites (state.favs): they sit at the top of the library
// and of the board's lists. A chore with days shows on the board only on those days.
import { STAR_MAX, stateDefaults } from './rules.js';
import {
  CATS,
  LIB,
  dueOn,
  daysLabel,
  favFirst,
  isFav,
  libDraft,
  libEntry,
  libKey,
  libView,
  madeFrom,
  toggleFav,
  weekdayOf,
} from './chorelib-rules.js';
import { whoHero, whoLabel, whoOptions, whoSave } from './questkit-rules.js';
import { addDoc, collection, doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  chars,
  feature,
  flag,
  fs,
  gameDay,
  isKid,
  isOwner,
  lab,
  liveQuests,
  loaded,
  me,
  onRender,
  profile,
  questList,
  render,
  save,
  setSettings,
  settings,
  stars,
  state,
  toast,
} from './core.js';
import { MOVES, buildsTxt } from './builds-rules.js';
import { questExtra, questTools } from './board.js';

const on_ = () => flag('chorelib');
const skip = () => (flag('builds') ? [] : [MOVES]);
const favs = () => (Array.isArray(state.favs) ? state.favs : []);
const TYPE_N = { daily: 'daily', repeat: 'when it comes up' };

// ---------- favourites ----------
function flipFav(key, also) {
  let f = toggleFav(favs(), key);
  // un-hearting a chore added from the library also clears its library heart, or it would stay a favourite
  if (also && f.includes(also) && !f.includes(key)) f = toggleFav(f, also);
  state.favs = f;
  save();
  render();
}
const heart = (key, on, label, also = '') =>
  `<button type="button" class="clfav${on ? ' on' : ''}" data-clfav="${esc(key)}"${also ? ` data-clalso="${esc(also)}"` : ''} aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} favourites: ${esc(label)}" title="Favourite">${on ? '♥' : '♡'}</button>`;

// ---------- the library card ----------
const ui = { q: '', who: '', kidOnly: null, open: new Set() };
const defaultWho = () => {
  const kidId = Object.keys(chars).find(id => chars[id]?.kid && id !== active);
  return kidId ? 'hero:' + kidId : isKid() ? 'me' : 'house';
};
const whoNow = () => {
  const o = whoOptions(chars, active).map(([v]) => v);
  if (!o.includes(ui.who)) ui.who = defaultWho();
  return ui.who;
};
const forKid = who => {
  const id = whoHero(who, active);
  return who !== 'house' && who !== 'offer' && !!chars[id]?.kid;
};
function itemRow(e, live) {
  const made = madeFrom(e.id, live);
  const fav = favs().includes(libKey(e.id));
  const meta = [
    `${e.min} min`,
    TYPE_N[e.type],
    daysLabel(e.days),
    PROF[e.prof]?.n,
    flag('builds') && e.st && `builds ${buildsTxt(e.st)}`,
  ].filter(Boolean);
  const on = made.length
    ? `<div class="clon">On: ${made.map(q => esc(whoLabel(q, chars, me.uid))).join(', ')}</div>`
    : '';
  return `<div class="clitem">${heart(libKey(e.id), fav, e.n)}<div class="cltxt"><div class="nm">${esc(e.n)}</div><div class="mt">${meta.map(esc).join(' · ')}</div>${on}</div><button type="button" class="ghost mini" data-cladd="${esc(e.id)}">Add</button></div>`;
}
function libHtml() {
  const who = whoNow();
  const kidOnly = ui.kidOnly === null ? forKid(who) : ui.kidOnly;
  const v = libView({ query: ui.q, favs: favs(), kidOnly, skip: skip() });
  const live = liveQuests();
  const owner = isOwner && !isKid();
  const top = `<div class="cltop">
  <input type="search" class="qksearch" data-clsearch placeholder="Find a chore, like floss or garbage" aria-label="Find a chore" value="${esc(ui.q)}">
  <div class="clrow"><label>For<select data-clwho>${whoOptions(chars, active)
    .map(([val, l]) => `<option value="${esc(val)}" ${val === who ? 'selected' : ''}>${esc(l)}</option>`)
    .join('')}</select></label>${
    owner
      ? `<label class="qkst">Stars<input data-clstars type="number" min="0" max="${STAR_MAX}" step="1" value="${esc(ui.stars ?? 1)}"></label>`
      : ''
  }<label class="check clkid"><input type="checkbox" data-clkid ${kidOnly ? 'checked' : ''}> <span>Kid-friendly only</span></label></div>
  <p class="sub">Add puts a chore on the board for who it's for. ♥ marks your favourites: they go to the top here and on your board.</p></div>`;
  const favBlock = v.fav.length
    ? `<div class="sect clsect">♥ Your favourites</div>${v.fav.map(e => itemRow(e, live)).join('')}`
    : '';
  const cats = v.cats
    .map(
      c =>
        `<details class="clcat" data-clcat="${c.id}"${ui.q || ui.open.has(c.id) ? ' open' : ''}><summary><span class="clemo" aria-hidden="true">${c.e}</span><b>${esc(c.n)}</b> <span class="sub">${c.items.length}</span></summary>${c.items.map(e => itemRow(e, live)).join('')}</details>`,
    )
    .join('');
  return top + favBlock + (cats || '<p class="empty">Nothing matches that.</p>');
}
let drawnKey = '';
function drawLib() {
  const card = $('cLibCard');
  if (!card) return;
  card.hidden = !on_() || isKid() || !loaded;
  if (card.hidden) return;
  $('cLibCount').textContent = `${libView({ skip: skip() }).count} chores`;
  const live = liveQuests()
    .filter(q => q.lib)
    .map(q => q.id + q.lib + q.scope + q.cid)
    .join();
  const key = JSON.stringify([flag('builds'), ui, [...ui.open], favs(), live, Object.keys(chars), isOwner]);
  if (key === drawnKey) return;
  // keep the search box's place while she types
  const box = $('cLib'),
    typing = document.activeElement?.dataset?.clsearch !== undefined && box.contains(document.activeElement);
  const pos = typing ? document.activeElement.selectionStart : null;
  box.innerHTML = libHtml();
  drawnKey = key;
  if (typing) {
    const s = box.querySelector('[data-clsearch]');
    s.focus();
    s.setSelectionRange(pos, pos);
  }
}

// ---------- adding a chore ----------
async function addFrom(id, btn) {
  if (lab) return toast('Test mode: new quests would reach the whole family, so this is paused. Exit test mode first.');
  const e = libEntry(id);
  if (!e) return;
  const who = whoNow();
  const hero = whoHero(who, active);
  const skill = hero === active ? state.skill?.[e.prof] : chars[hero]?.state?.skill?.[e.prof];
  const d = libDraft(e, skill);
  const w = whoSave(who, active);
  const q = {
    uid: me.uid,
    cid: w.cid || active,
    by: profile.name,
    ...d,
    scope: w.scope,
    party: 0,
    gone: false,
    at: Date.now(),
  };
  if (btn) btn.disabled = true;
  try {
    const ref = await addDoc(collection(fs, 'quests'), q);
    if (w.scope === 'offer') {
      state.accepted.push(ref.id);
      save();
    }
    if (isOwner && !isKid()) {
      const n = Math.max(0, Math.min(STAR_MAX, Math.round(+(ui.stars ?? 1)) || 0));
      if (n !== stars(ref.id)) {
        setSettings({ ...settings, stars: { ...(settings.stars || {}), [ref.id]: n } });
        await setDoc(doc(fs, 'meta', 'settings'), settings).catch(() =>
          toast('Chore added, but not its Stars. Set them in the quest list.'),
        );
      }
    }
    toast(`Added: ${e.n}, ${whoLabel(q, chars, me.uid)}${d.days ? ' · ' + daysLabel(d.days) : ''}`);
  } catch (err) {
    toast('Could not add: ' + (err.code || 'error'));
  } finally {
    if (btn) btn.disabled = false;
  }
}

export function init() {
  feature(
    'chorelib',
    'Chore library: about 120 common chores in categories to add in one tap, hearts for favourites (top of the board), chores on set weekdays',
  );
  stateDefaults({ favs: [] });
  // the board: a chore for set weekdays shows only on its days; favourites first
  questList(list => {
    if (!on_()) return list;
    const wd = weekdayOf(gameDay());
    return favFirst(
      list.filter(q => dueOn(q, wd)),
      favs(),
    );
  });
  questExtra(q => (on_() && q.days ? daysLabel(q.days) : ''));
  questTools(q => (on_() && q.id ? heart(q.id, isFav(q, favs()), q.n, q.lib ? libKey(q.lib) : '') : ''));
  onRender(drawLib);
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-clfav]');
    if (f) {
      if (!loaded) return;
      // the board row's heart also clears the library heart of a chore added from the library
      flipFav(f.dataset.clfav, f.dataset.clalso || '');
      return;
    }
    const a = e.target.closest('[data-cladd]');
    if (a) addFrom(a.dataset.cladd, a);
  });
  document.addEventListener('input', e => {
    if (e.target.dataset?.clsearch !== undefined) {
      ui.q = e.target.value;
      drawLib();
    } else if (e.target.dataset?.clstars !== undefined) ui.stars = e.target.value;
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset?.clwho !== undefined) {
      ui.who = t.value;
      ui.kidOnly = null;
      drawLib();
    } else if (t.dataset?.clkid !== undefined) {
      ui.kidOnly = t.checked;
      drawLib();
    }
  });
  // 'toggle' doesn't bubble: listen on the way down so a redraw keeps a category open
  document.addEventListener(
    'toggle',
    e => {
      const c = e.target.dataset?.clcat;
      if (!c || ui.q) return;
      e.target.open ? ui.open.add(c) : ui.open.delete(c);
    },
    true,
  );
}
export { CATS };
