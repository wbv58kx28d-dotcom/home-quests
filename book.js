// Home Quests: her storybook (docs/plans/B1-storybook.md). Behind flag('storybook').
// Each finished week becomes a short chapter about the hero's real week, written from the save (book-rules.js)
// and stored in state.book so it never changes. From Sunday the week's chapter-so-far can be read at bedtime;
// the first load after Monday's reset seals it. Every hero has a book; a grown-up can read and print any of them.
import { dayAdd, lvlFrom, setLevelCurve, stateDefaults, weekOf } from './rules.js';
import { $, dkey, esc } from './util.js';
import {
  active,
  addView,
  chars,
  feature,
  flag,
  fs,
  gameDay,
  isOwner,
  lab,
  loaded,
  onRender,
  onTick,
  render,
  save,
  shift,
  state,
  toast,
  lookOf,
} from './core.js';
import { doc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { showDraft, weekFacts, weeksToSeal, worthIt, writeChapter } from './book-rules.js';

const on_ = () => loaded && flag('storybook');
// a vignette per epithet (art/book/<id>.png, docs/ART-REQUESTS-STORYBOOK.md); the emoji shows if a file is missing
const EMOJI = {
  kind: '💛',
  wise: '📖',
  brave: '⚔️',
  strong: '💪',
  explorer: '🧭',
  cook: '🍳',
  bard: '🎵',
  clever: '🔧',
  busy: '⭐',
};
const VIG = Object.keys(EMOJI);
const vig = (pic, size) => {
  const id = VIG.includes(pic) ? pic : 'busy';
  return `<img class="pix bkimg" src="art/book/${id}.png" alt="" width="${size}" height="${size}" data-bkemoji="${EMOJI[id]}">`;
};
let view = null;
let ui = { hero: '', at: -1 }; // at: the chapter showing (-1 = the cover and contents; ch.length = the draft)

const freshBook = () => ({ ch: [], seen: 0, from: '' });
const bookOf = s => (s && s.book && Array.isArray(s.book.ch) ? s.book : freshBook());
const heroId = () => (ui.hero && chars[ui.hero] ? ui.hero : active);
const saveOf = id => (id === active ? state : chars[id]?.state);
const nameOf = id => chars[id]?.name || 'Our hero';
const dayOf = ts => dkey(new Date(ts - shift()));
const placeNames = () => new Set((globalThis.PLACES || []).map(p => p.n).filter(Boolean));
const levelOf = xp => {
  setLevelCurve(flag('levels'));
  return lvlFrom(xp).l;
};
// a grown-up's note for a week: on the hero's own document (chars/<id>.bookNotes), so the owner can write it from
// any device without touching the save; the hero's game copies it into the chapter when it seals the week
const noteKey = ws => 'w' + String(ws).replace(/-/g, '');
const noteFor = (id, ws) => {
  const n = chars[id]?.bookNotes?.[noteKey(ws)];
  return n && String(n.t || '').trim() ? { t: String(n.t).slice(0, 240), by: String(n.by || '').slice(0, 40) } : null;
};
const canNote = () => isOwner && !document.body.classList.contains('kidlock');
const facts = (s, ws) => weekFacts(s, ws, gameDay(), dayOf, { places: placeNames(), levelOf });
const range = ws => {
  const f = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
  return `${f(ws)} to ${f(dayAdd(ws, 6))}, ${new Date(dayAdd(ws, 6) + 'T12:00:00').getFullYear()}`;
};

// seal every finished week since the last chapter (the hero being played only: it is this device's save)
function seal() {
  if (!on_() || !state) return false;
  const today = gameDay();
  let changed = false;
  if (!state.book || !Array.isArray(state.book.ch)) {
    state.book = freshBook();
    changed = true;
  }
  const b = state.book;
  if (!b.from) {
    b.from = weekOf(today); // the book starts with the week it was switched on; nothing is written backwards
    return true;
  }
  for (const ws of weeksToSeal(b, today)) {
    const f = facts(state, ws);
    if (!worthIt(f)) continue;
    const c = writeChapter(f, nameOf(active), b.ch.length + 1, `${active}:${ws}`);
    const note = noteFor(active, ws);
    b.ch.push({
      ws,
      n: b.ch.length + 1,
      title: c.title,
      lines: c.lines,
      ep: c.ep,
      pic: c.pic,
      ...(note ? { note } : {}),
    });
    changed = true;
  }
  return changed;
}

// this week's chapter-so-far, from Sunday on (not stored)
function draft(id) {
  const s = saveOf(id);
  const today = gameDay();
  if (!s || !showDraft(today)) return null;
  const ws = weekOf(today);
  const f = facts(s, ws);
  if (!worthIt(f)) return null;
  const n = bookOf(s).ch.length + 1;
  const note = noteFor(id, ws);
  return { ws, n, draft: true, ...writeChapter(f, nameOf(id), n, `${id}:${ws}`), ...(note ? { note } : {}) };
}

const newCount = () => {
  const b = bookOf(state);
  return Math.max(0, b.ch.length - (+b.seen || 0));
};
// the kid board's Play card (kid.js); '' while the switch is off
export function bookCard() {
  if (!on_()) return '';
  const n = newCount();
  return `<a class="kplaycard bkcard" href="#book"><img class="kidpic bkpic" src="art/kid/storybook.png" alt="" width="64" height="64"><span class="kn">My storybook</span>${n ? '<span class="bknew">New chapter!</span>' : ''}</a>`;
}

const pageHtml = c => `<article class="bkpage${c.draft ? ' draft' : ''}">
  <div class="bkvig" aria-hidden="true">${vig(c.pic, 64)}</div>
  <div class="bkdates">${esc(range(c.ws))}${c.draft ? ' · still being written' : ''}</div>
  <h2>${esc(c.title)}</h2>
  ${c.lines.map(l => `<p>${esc(l)}</p>`).join('')}
  ${c.note ? `<p class="bknote">“${esc(c.note.t)}”${c.note.by ? `<span>A note from ${esc(c.note.by)}</span>` : ''}</p>` : ''}
</article>`;
// on Sunday's draft a grown-up can add a note; it is sealed into the chapter on Monday
const noteBox = c => `<div class="bknotebox">
  <label>A note for the chapter<textarea data-bk="note" maxlength="240" rows="2" placeholder="So proud of you this week!">${esc(c.note?.t || '')}</textarea></label>
  <div class="row"><label>From<input data-bk="by" maxlength="40" value="${esc(c.note?.by || localStorage.getItem('hq-booknoteby') || '')}" placeholder="Dad"></label>
  <button type="button" data-bknote>Save the note</button></div>
  <p class="sub">It goes into the chapter when the week ends on Monday, and prints with it.</p></div>`;
const coverHtml = (id, n) => `<div class="bkcover">
  <div class="bkfig">${typeof heroSvg === 'function' ? heroSvg(lookOf(id), 96, false) : ''}</div>
  <div><div class="bkkick">The storybook of</div><h2>${esc(nameOf(id))}</h2>
  <div class="sub">${n ? `${n} chapter${n === 1 ? '' : 's'} so far` : 'The first chapter is written when the first week ends.'}</div></div>
</div>`;

function renderBook() {
  if (!view) return;
  const link = document.querySelector('#nav a[href="#book"]');
  if (link) link.hidden = !on_();
  if (!on_()) {
    view.innerHTML =
      '<div class="card"><div class="body"><p class="empty">The storybook is switched off.</p></div></div>';
    return;
  }
  const id = heroId();
  const b = bookOf(saveOf(id));
  const dr = draft(id);
  const all = dr ? [...b.ch, dr] : b.ch;
  if (ui.at >= all.length) ui.at = all.length - 1;
  // opening her own book counts as seeing the new chapters (with `fastdraw` off this draws on every screen)
  if (document.body.dataset.view === 'book' && id === active && state.book && (+state.book.seen || 0) < b.ch.length) {
    state.book.seen = b.ch.length;
    save();
  }
  const who =
    isOwner && !document.body.classList.contains('kidlock') && Object.keys(chars).length > 1
      ? `<label class="bkwho">Whose book<select data-bk="hero">${Object.keys(chars)
          .sort()
          .map(k => `<option value="${esc(k)}"${k === id ? ' selected' : ''}>${esc(nameOf(k))}</option>`)
          .join('')}</select></label>`
      : '';
  let body;
  if (ui.at < 0)
    body = `${coverHtml(id, b.ch.length)}
    ${
      all.length
        ? `<ol class="bktoc">${all
            .map(
              (c, i) =>
                `<li><button type="button" data-bkgo="${i}"><span aria-hidden="true">${vig(c.pic, 32)}</span> ${esc(c.title)}${c.draft ? ' <em>(still being written)</em>' : ''}</button></li>`,
            )
            .join('')}</ol>`
        : ''
    }`;
  else {
    const c = all[ui.at];
    body = `${pageHtml(c)}${c.draft && canNote() ? noteBox(c) : ''}
    <div class="row bknav">
      <button type="button" class="ghost" data-bkgo="${ui.at - 1}">${ui.at ? 'Back' : 'Contents'}</button>
      ${'speechSynthesis' in window ? '<button type="button" data-bkread>Read to me</button>' : ''}
      ${ui.at < all.length - 1 ? `<button type="button" data-bkgo="${ui.at + 1}">Next</button>` : ''}
    </div>`;
  }
  const printBtns = b.ch.length
    ? `<div class="row bkprintrow">${ui.at >= 0 && !all[ui.at]?.draft ? '<button type="button" class="ghost" data-bkprint="one">Print this chapter</button>' : ''}<button type="button" class="ghost" data-bkprint="all">Print the whole book</button></div>`
    : '';
  view.innerHTML = `<div class="card bkcardwrap"><header><h2>Storybook</h2>${who}</header><div class="body">${body}${printBtns}</div></div><div id="bookPrint"></div>`;
}

function printBook(which) {
  const id = heroId();
  const b = bookOf(saveOf(id));
  const list = which === 'one' && b.ch[ui.at] ? [b.ch[ui.at]] : b.ch;
  const box = $('bookPrint');
  if (!box || !list.length) return;
  box.innerHTML = `${which === 'one' ? '' : `<section class="bkpp">${coverHtml(id, b.ch.length)}</section>`}${list
    .map(c => `<section class="bkpp">${pageHtml(c)}</section>`)
    .join('')}`;
  document.body.classList.add('bkprinting');
  const done = () => document.body.classList.remove('bkprinting');
  window.addEventListener('afterprint', done, { once: true });
  window.print();
  setTimeout(done, 1000);
}

async function saveNote() {
  const id = heroId();
  const ws = weekOf(gameDay());
  const t = (view.querySelector('[data-bk="note"]')?.value || '').trim().slice(0, 240),
    by = (view.querySelector('[data-bk="by"]')?.value || '').trim().slice(0, 40);
  if (by) localStorage.setItem('hq-booknoteby', by);
  // keep the last few weeks' notes only: a note is copied into its chapter when the week is sealed
  const keep = Object.fromEntries(
    Object.entries(chars[id]?.bookNotes || {}).filter(([k]) => k >= noteKey(dayAdd(ws, -28))),
  );
  if (t) keep[noteKey(ws)] = { t, by, ts: Date.now() };
  else delete keep[noteKey(ws)];
  try {
    if (!lab) await updateDoc(doc(fs, 'chars', id), { bookNotes: keep });
    if (chars[id]) chars[id].bookNotes = keep;
    toast(t ? 'Note saved. It goes into the chapter on Monday.' : 'Note removed.');
    render();
  } catch (e) {
    console.error(e);
    toast('The note could not be saved. Try again in a moment.');
  }
}

function readAloud() {
  const id = heroId();
  const b = bookOf(saveOf(id));
  const dr = draft(id);
  const c = (dr ? [...b.ch, dr] : b.ch)[ui.at];
  if (!c || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const words = [c.title.replace(/^Chapter (\d+):/, 'Chapter $1.'), ...c.lines];
  if (c.note) words.push(c.note.by ? `A note from ${c.note.by}: ${c.note.t}` : c.note.t);
  const u = new window.SpeechSynthesisUtterance(words.join(' '));
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

export function init() {
  feature('storybook', 'Storybook: a chapter about each real week, kept in a book to reread and print (plan B1)');
  stateDefaults({ book: freshBook() });
  view = addView('book', 'Storybook');
  // a vignette whose file is missing shows its emoji instead (error events don't bubble, so listen while capturing)
  view.addEventListener(
    'error',
    e => {
      const em = e.target?.dataset?.bkemoji;
      if (em) e.target.replaceWith(em);
    },
    true,
  );
  onTick(seal);
  onRender(renderBook, { view: 'book' });
  // the nav link follows the switch on every screen
  onRender(() => {
    const link = document.querySelector('#nav a[href="#book"]');
    if (link) link.hidden = !on_();
  });
  view.addEventListener('click', e => {
    if (!on_()) return;
    const g = e.target.closest('[data-bkgo]');
    if (g) {
      window.speechSynthesis?.cancel();
      ui.at = Math.max(-1, +g.dataset.bkgo || 0);
      renderBook();
      return view.scrollIntoView?.({ block: 'start' });
    }
    if (e.target.closest('[data-bkread]')) return readAloud();
    if (e.target.closest('[data-bknote]') && canNote()) return saveNote();
    const p = e.target.closest('[data-bkprint]');
    if (p) printBook(p.dataset.bkprint);
  });
  view.addEventListener('change', e => {
    if (e.target.dataset.bk === 'hero') {
      ui = { hero: e.target.value, at: -1 };
      render();
    }
  });
}
