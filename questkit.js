// Home Quests: easier quest making, above all on a phone (docs/plans/27-easy-quest-editing.md, switch `questkit`).
// One quest list (Admin and the Quest Creator draw the same rows, each with Edit and Copy), a quick chore form,
// the built-in quests folded with search and "Copy", "+ New" on the board, and Admin's cards folded on a phone.
// The form's own changes (the hero picker, step chips, copies) are in creator.js.
import { STAR_MAX } from './rules.js';
import { quickChore, whoLabel, whoOf, whoOptions, whoSave, whoHero, matches } from './questkit-rules.js';
import {
  addDoc,
  collection,
  doc,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  chars,
  feature,
  flag,
  fs,
  isKid,
  isOwner,
  lab,
  liveQuests,
  me,
  onRender,
  profile,
  quests,
  save,
  setHTML,
  setSettings,
  settings,
  shown,
  stars,
  state,
  toast,
} from './core.js';
import { armed } from './admin.js';
import { canEditQuest } from './board.js';
import { startNew } from './creator.js';

export const qkOn = () => flag('questkit');
const grownUp = () => !isKid();
const TYPE_N = { chain: 'chain', once: 'one-off', repeat: 'repeatable', daily: 'daily' };

// ---------- the quest list ----------
const starBox = (k, label) =>
  `<span class="starin">★<input type="number" min="0" max="${STAR_MAX}" step="1" data-astars="${esc(k)}" value="${stars(k)}" aria-label="Stars for ${esc(label)}"></span>`;
const whoSelect = q =>
  `<select data-qkwho="${esc(q.id)}" aria-label="Who ${esc(q.n)} is for">${whoOptions(chars, active)
    .map(([v, l]) => `<option value="${esc(v)}" ${whoOf(q, active) === v ? 'selected' : ''}>${esc(l)}</option>`)
    .join('')}</select>`;
function questRow(q, admin) {
  const P = PROF[q.prof],
    nm = String(q.n ?? q.id);
  const meta = [
    q.bad ? '<b class="danger">Broken, hidden from the board</b>' : '',
    esc(P?.n || ''),
    TYPE_N[q.type] || esc(String(q.type ?? '')),
    esc(whoLabel(q, chars, me.uid)),
    q.by && q.uid !== me.uid ? 'by ' + esc(String(q.by)) : '',
    q.gone ? 'retired' : '',
  ].filter(Boolean);
  const edit = !q.gone && !q.bad && canEditQuest(q);
  const btns = [
    edit ? `<button type="button" class="ghost mini" data-editq="${esc(q.id)}">Edit</button>` : '',
    !q.bad && P ? `<button type="button" class="ghost mini" data-qkcopy="${esc(q.id)}">Copy</button>` : '',
    q.gone
      ? admin
        ? `<button type="button" class="ghost mini" data-agone="${esc(q.id)}">Restore</button>`
        : ''
      : `<button type="button" class="ghost mini" data-retire="${esc(q.id)}">Retire</button>`,
    admin
      ? armed === 'qdel:' + q.id
        ? `<button type="button" class="mini danger" data-aqdel="${esc(q.id)}">Confirm delete</button>`
        : `<button type="button" class="ghost mini" data-aqdel="${esc(q.id)}">Delete</button>`
      : '',
  ].join('');
  const owner = isOwner && grownUp();
  return `<div class="qkq${q.gone || q.bad ? ' lock' : ''}" data-s="${esc(nm + ' ' + (P?.n || '') + ' ' + whoLabel(q, chars, me.uid))}">
  <div class="qkqh">${spr(P ? q.prof : 'boss', 26, P?.c)}<div><div class="nm">${esc(nm)}</div><div class="mt">${meta.join(' · ')}</div></div></div>
  ${owner && !q.gone && !q.bad ? `<div class="qkqc">${whoSelect(q)}${starBox(q.id, nm)}</div>` : ''}
  <div class="qkqb">${btns}</div></div>`;
}
const searchBox = (box, n) =>
  n > 5
    ? `<input type="search" class="qksearch" data-qksearch="${box}" placeholder="Find a quest" aria-label="Find a quest" value="${esc(query[box] || '')}">`
    : '';
const query = {};
// hide the rows a search leaves out, without drawing again (so typing keeps its place)
function applySearch(box) {
  const el = $(box),
    q = query[box] || '';
  if (!el) return;
  el.querySelectorAll('.qkq, .qkb').forEach(r => (r.hidden = !!q && !matches(r.dataset.s, q)));
  el.querySelectorAll('details.qkbuilt').forEach(d => {
    const any = [...d.querySelectorAll('.qkb')].some(r => !r.hidden);
    d.hidden = !!q && !any;
    if (q && any) d.open = true;
  });
  el.querySelectorAll('.qksect').forEach(
    h => (h.hidden = !!q && ![...el.querySelectorAll('.qkq')].some(r => !r.hidden)),
  );
  el.querySelectorAll('.qknone').forEach(p => {
    p.hidden = !q || [...el.querySelectorAll('.qkq, .qkb')].some(r => !r.hidden);
  });
}

// ---------- the built-in quests, folded ----------
const openBuilt = new Set();
function builtRows(list, kid) {
  return list
    .map(q => {
      const kind = kid
        ? q.type === 'repeat'
          ? 'her board'
          : 'her quest'
        : q.type === 'repeat'
          ? 'household'
          : 'offer';
      return `<div class="qkb" data-s="${esc(q.n + ' ' + (PROF[q.prof]?.n || ''))}"><label class="check"><input type="checkbox" data-astarter="${q.id}" ${shown(q) ? 'checked' : ''}> <span>${esc(q.n)} <span class="sub">· ${kind}</span></span></label><span class="qkbr">${starBox(q.id, q.n)}<button type="button" class="ghost mini" data-qkbuilt="${q.id}">Copy</button></span>${
        kid && q.type !== 'repeat'
          ? `<label class="sub qkboss">Its boss step pays${starBox(q.id + '-boss', q.n + ' boss')}</label>`
          : ''
      }</div>`;
    })
    .join('');
}
function builtHtml() {
  const part = (key, title, list, kid, note) => {
    const off = list.filter(q => !shown(q)).length;
    return `<details class="qkbuilt" data-qkbuilt-box="${key}"${openBuilt.has(key) ? ' open' : ''}><summary><b>${title}</b> <span class="sub">${list.length - off} on${off ? `, ${off} hidden` : ''}</span></summary><p class="sub">${note}</p>${builtRows(list, kid)}</details>`;
  };
  return (
    part(
      'grown',
      'Built-in quests',
      STARTER,
      false,
      'Untick to hide one from everyone. Copy makes your own version you can change; the built-in is hidden once your copy is made.',
    ) +
    part(
      'kid',
      "Built-in quests for a kid's hero",
      KID_STARTER,
      true,
      'A hero ticked "This is a kid" gets these in place of the list above. A copy goes on her board.',
    )
  );
}

// ---------- quick chore ----------
const quickWho = () => {
  const o = whoOptions(chars, active);
  const kidId = Object.keys(chars).find(id => chars[id]?.kid && id !== active);
  return { o, def: kidId ? 'hero:' + kidId : isKid() ? 'me' : 'house' };
};
function quickHtml(box) {
  const { o, def } = quickWho();
  const owner = isOwner && grownUp();
  return `<form class="qkquick" data-qkquick="${box}">
  <input name="n" maxlength="120" placeholder="New chore, like Feed the cat" aria-label="New chore">
  <div class="qkqrow"><label>For<select name="who">${o.map(([v, l]) => `<option value="${esc(v)}" ${v === def ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>${
    owner
      ? `<label class="qkst">Stars<input name="stars" type="number" min="0" max="${STAR_MAX}" step="1" value="1"></label>`
      : ''
  }<button class="go">Add</button></div>
  <p class="sub">A repeatable ${esc(PROF.hearth.n)} chore, 15 minutes, easy for who it's for. <button type="button" class="linkish" data-qkfull="${box}">Use the full form</button> for steps or another skill.</p></form>`;
}
// draw the quick form only when nobody is typing in it, and only when its "For" list changed
function drawQuick(box) {
  const el = $(box);
  if (!el) return;
  const key = JSON.stringify(quickWho()) + (isOwner ? 1 : 0);
  if (el.dataset.key === key) return;
  if (el.contains(document.activeElement) || el.querySelector('[name=n]')?.value) return;
  el.innerHTML = quickHtml(box);
  el.dataset.key = key;
}
async function addQuick(form) {
  if (lab) return toast('Test mode: new quests would reach the whole family, so this is paused. Exit test mode first.');
  const who = form.who.value;
  const hero = whoHero(who, active);
  const skill = hero === active ? state.skill?.hearth : chars[hero]?.state?.skill?.hearth;
  const d = quickChore(form.n.value, skill);
  if (!d) {
    form.n.focus();
    return toast('Type the chore first.');
  }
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
  const btn = form.querySelector('button.go');
  btn.disabled = true;
  try {
    const ref = await addDoc(collection(fs, 'quests'), q);
    if (w.scope === 'offer') {
      state.accepted.push(ref.id);
      save();
    }
    const n = form.stars ? Math.max(0, Math.min(STAR_MAX, Math.round(+form.stars.value) || 0)) : null;
    if (n !== null && n !== stars(ref.id)) {
      setSettings({ ...settings, stars: { ...(settings.stars || {}), [ref.id]: n } });
      await setDoc(doc(fs, 'meta', 'settings'), settings).catch(() =>
        toast('Chore added, but not its Stars. Set them in the list.'),
      );
    }
    form.n.value = '';
    toast(`Added: ${d.n}, ${whoLabel(q, chars, me.uid)}`);
  } catch (err) {
    toast('Could not add: ' + (err.code || 'error'));
  } finally {
    btn.disabled = false;
  }
}

// ---------- drawing ----------
// Admin's Quests card (admin.js calls this in place of its own list when the switch is on)
export function renderQkAdmin() {
  $('aQuick').hidden = false;
  $('aQuestNew').hidden = false;
  $('aStartersHead').hidden = true;
  drawQuick('aQuick');
  const all = Object.values(quests).sort((a, b) => (a.gone ? 1 : 0) - (b.gone ? 1 : 0) || (+b.at || 0) - (+a.at || 0));
  if (
    setHTML(
      'aQuests',
      searchBox('aQuestCard', all.length + STARTER.length) +
        '<div class="sect qksect">Your quests</div>' +
        (all.length ? all.map(q => questRow(q, true)).join('') : '<p class="empty">No custom quests yet.</p>'),
    )
  )
    applySearch('aQuestCard');
  if (!$('aStarters').contains(document.activeElement)) {
    $('aStarters').innerHTML = builtHtml() + '<p class="sub qknone" hidden>Nothing matches that.</p>';
    applySearch('aQuestCard');
  }
}
// the list on the Quest Creator (hero.js calls this in place of its own when the switch is on)
export function renderQkMine() {
  const m = liveQuests()
    .filter(q => q.uid === me.uid || canEditQuest(q))
    .sort((a, b) => (+b.at || 0) - (+a.at || 0));
  $('mineTitle').textContent = isOwner && grownUp() ? 'All quests' : 'Quests you made';
  if (
    setHTML(
      'mine',
      m.length
        ? searchBox('mine', m.length) +
            m.map(q => questRow(q, false)).join('') +
            '<p class="sub qknone" hidden>Nothing matches that.</p>'
        : '<p class="empty">Quests you create show up here and on the Quest board.</p>',
    )
  )
    applySearch('mine');
}
function renderEverywhere() {
  const on = qkOn() && grownUp();
  document.querySelectorAll('.qknewb').forEach(b => (b.hidden = !on));
  $('cQuickCard').hidden = !on;
  if (!on) {
    $('aQuick').hidden = $('aQuestNew').hidden = true;
    $('aStartersHead').hidden = false;
    $('mineTitle').textContent = 'Quests you made';
  } else drawQuick('cQuick');
  adminFolds();
}

// ---------- Admin on a phone: every card folded to its header, so the headers read as a menu ----------
const NARROW = '(max-width: 700px)';
const openCards = new Set(JSON.parse(sessionStorage.getItem('hq-qk-open') || '[]'));
const keepOpen = () => sessionStorage.setItem('hq-qk-open', JSON.stringify([...openCards]));
const adminCards = () =>
  [...document.querySelectorAll('#v-admin .card')].filter(c => !c.parentElement.closest('.card'));
function adminFolds() {
  const view = $('v-admin'),
    on = qkOn() && isOwner;
  view.classList.toggle('qkfolds', on);
  if (!on) return;
  adminCards().forEach((c, i) => {
    if (!c.id) c.id = 'aCard' + i;
    const h = c.querySelector(':scope > header');
    if (h && !h.dataset.qkfold) {
      h.dataset.qkfold = c.id;
      h.title = 'Tap to open or fold';
      h.tabIndex = 0;
    }
    c.classList.toggle('qkshut', !openCards.has(c.id));
    if (h) h.setAttribute('aria-expanded', String(openCards.has(c.id) || !matchMedia(NARROW).matches));
  });
}
function toggleCard(id) {
  const c = $(id);
  if (!c) return;
  const now = !openCards.has(id);
  now ? openCards.add(id) : openCards.delete(id);
  keepOpen();
  adminFolds();
  if (now) c.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

export function init() {
  feature(
    'questkit',
    'Easier quest making: pick one hero, quick chores, labelled step chips, one quest list with Edit and Copy, built-in copies, Admin folded on a phone',
  );
  onRender(renderEverywhere);
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-qkquick]');
    if (!f) return;
    e.preventDefault();
    addQuick(f);
  });
  document.addEventListener('click', e => {
    const full = e.target.closest('[data-qkfull]');
    if (full) {
      const f = full.closest('form');
      const n = f.n.value.trim();
      startNew(f.who.value);
      if (n) {
        $('cfName').value = n;
        f.n.value = '';
      }
      $('cfName').dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const h = e.target.closest('[data-qkfold]');
    if (h && !e.target.closest('button, a, input, select, label') && matchMedia(NARROW).matches)
      toggleCard(h.dataset.qkfold);
  });
  document.addEventListener('keydown', e => {
    const h = e.target.dataset?.qkfold;
    if (h && (e.key === 'Enter' || e.key === ' ') && matchMedia(NARROW).matches) {
      e.preventDefault();
      toggleCard(h);
    }
  });
  document.addEventListener('input', e => {
    const s = e.target.dataset?.qksearch;
    if (!s) return;
    query[s] = e.target.value;
    applySearch(s);
  });
  document.addEventListener('change', e => {
    const id = e.target.dataset?.qkwho;
    if (!id || !isOwner) return;
    updateDoc(doc(fs, 'quests', id), whoSave(e.target.value, active))
      .then(() => toast('Updated'))
      .catch(err => toast('Could not change: ' + (err.code || 'error')));
  });
  // 'toggle' doesn't bubble: listen on the way down, so a redraw keeps a built-in list open
  document.addEventListener(
    'toggle',
    e => {
      const k = e.target.dataset?.qkbuiltBox;
      if (!k) return;
      e.target.open ? openBuilt.add(k) : openBuilt.delete(k);
    },
    true,
  );
}
