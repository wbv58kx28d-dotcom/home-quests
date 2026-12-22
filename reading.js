// Home Quests: reading: books on the Quest board, reading sessions and the bookshelf.
import { BOOK_LEVELS, bookDiff, bookReview, bookSpine, color, libraryCard, stateDefaults } from './rules.js';
import { BOOK_KINDS, bankLine, bankRead, bookKind, bookStars, readCfg } from './reading-rules.js';
import { $, esc } from './util.js';
import {
  CNAME,
  award,
  emit,
  feature,
  flag,
  loaded,
  now,
  quote,
  render,
  save,
  settings,
  stars,
  state,
  toast,
} from './core.js';
import { armAction, armBtn, openQuest } from './board.js';

const libOn = () => flag('library');
// reading by the minute (plan 25): a timer, minutes or pages; a Star for every 15 reading minutes, banked
const readOn = () => flag('readtime');
const cfg = () => readCfg(settings);
const bank = () => +state.read?.bank || 0;
const readLine = () => bankLine(bank(), cfg());
// One reading session. pick: the book it opens on ('' for another book). quest: the board quest it was started
// from, if any (the kid list's reading quest), so it counts as done like any repeatable.
function readQuest(pick, quest) {
  const books = state.books
    .filter(b => !b.done)
    .map(b => ({ id: b.id, t: b.t, left: Math.max(0, b.pages - b.read), kind: bookKind(b) }));
  const diffFor = b => (b ? diffOf(b) : Math.max(1, Math.round(state.skill.lore) + 3)); // another book: just right
  openQuest({
    type: 'read',
    title: 'Reading',
    icon: 'lore',
    col: PROF.lore.c,
    sections: [],
    min: 0,
    askRead: { books, pick: books.some(b => b.id === pick) ? pick : books[0]?.id || '', cfg: cfg() },
    onDone: r => {
      const b = state.books.find(x => x.id === r.read.book);
      const got = bankRead(bank(), r.read.min, cfg());
      // all: every reading minute ever, for the home's reading lamp (plan 23 H4)
      state.read = { ...(state.read || {}), bank: got.bank, all: (+state.read?.all || 0) + (+r.read.min || 0) };
      const mins = `${r.read.min} minute${r.read.min === 1 ? '' : 's'}`;
      let xp = r.xp,
        txt = b ? `Read ${b.t} for ${mins}` : `Read for ${mins}`,
        done = false,
        fin = 0; // the Stars for finishing it, less what telling its story already paid
      if (b && r.read.pages) {
        b.read = Math.min(b.pages, b.read + r.read.pages);
        if (b.read >= b.pages) {
          done = b.done = true;
          b.fin = now();
          fin = bookStars(state.read, b, stars('book-done'), now());
          xp += quote(0, { boss: 1 }); // the boss minimum (bossXP), doubled when rested
          txt = `Boss defeated: finished ${b.t}`;
        }
      }
      if (quest) state.reps[quest.id] = (state.reps[quest.id] || 0) + 1;
      award({
        xp,
        prof: 'lore',
        diff: diffFor(b),
        txt,
        party: r.p,
        boss: done,
        day: true,
        stars: got.stars + fin,
        ...(quest ? { src: { kind: 'read', id: quest.id } } : {}),
      });
      if (quest) emit('questDone', { id: quest.id, kind: 'rep' });
      if (!got.stars) toast(readLine());
    },
  });
}
// difficulty of a book for this reader: the level set on it, or pages / 5 as before
const diffOf = b => (libOn() ? bookDiff(b, state.skill.lore) : Math.min(100, Math.max(1, Math.round(b.pages / 5))));
// The library card (wave 3): stamps for finished books, the shelf, and her reviews
function libraryHtml() {
  const L = libraryCard(state.books);
  const stamps = Array.from(
    { length: L.slots },
    (_, i) =>
      `<img class="pix" src="art/kid/${i < L.done.length ? 'stamp-book' : 'stamp-empty'}.png" alt="" width="28" height="28">`,
  ).join('');
  const spines = L.done
    .map(b => {
      const sp = bookSpine(b.t, b.pages);
      return `<i class="spine" style="height:${sp.h}px;background:hsl(${sp.hue} 45% 42%)" title="${esc(b.t)}"></i>`;
    })
    .join('');
  const rows = [...L.done]
    .reverse()
    .map(b =>
      b.rate
        ? `<div class="librow"><b>${esc(b.t)}</b><span class="librate" aria-label="${b.rate} out of 5">${'★'.repeat(b.rate)}${'☆'.repeat(5 - b.rate)}</span><div class="mt">${b.pages} pages${b.note ? ` · “${esc(b.note)}”` : ''}</div></div>`
        : `<form class="librow" data-bookreview="${esc(b.id)}"><b>${esc(b.t)}</b><div class="mt">${b.pages} pages · How was it?</div><div class="libstars" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="false" data-bookstar="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">☆</button>`).join('')}</div><div class="row"><input name="note" maxlength="100" placeholder="One line about it (if you like)" aria-label="One line about the book"><button class="qb">Save</button></div></form>`,
    )
    .join('');
  return `<div class="libcard"><div class="scenebanner"><img class="pix" src="art/town/library.png" alt=""></div><div class="libtop"><img class="pix" src="art/kid/libcard.png" alt="" width="56" height="56"><div><div class="nm">Library card</div><div class="mt">${L.done.length} book${L.done.length === 1 ? '' : 's'} finished · ${L.pages.toLocaleString()} pages read</div><div class="libstamps" role="img" aria-label="${L.done.length} stamps">${stamps}</div></div></div>
  ${L.done.length ? `<div class="libshelf" aria-hidden="true">${spines}</div><div class="libplank" aria-hidden="true"></div><details class="shelf"${L.done.some(b => !b.rate) ? ' open' : ''}><summary>My books and reviews</summary>${rows}</details>` : '<p class="sub">Finish a book to earn your first stamp.</p>'}</div>`;
}
function bookBlock() {
  return (
    (readOn()
      ? `<div class="note readnote">${esc(readLine())} <button type="button" class="mini" data-readfree>Read another book</button></div>`
      : '') +
    state.books
      .filter(b => !b.done)
      .map(b => {
        const diff = diffOf(b);
        const [c] = color(diff, state.skill.lore);
        const pct = Math.round((100 * b.read) / b.pages);
        return `<div class="q">${spr('lore', 28, PROF.lore.c)}<div><div class="nm"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(b.t)}</div><div class="mt">${b.read} of ${b.pages} pages · ${pct}%${readOn() ? ` · ${BOOK_KINDS[bookKind(b)][0]}` : (n => (n ? ` · ${n} ★ a session` : ''))(stars('book'))}</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${pct}%;background:${PROF.lore.c}"></i></div></div><div style="display:grid;gap:6px"><button data-book="${esc(b.id)}">Log pages</button>${armBtn('bookdel:' + b.id, 'Remove', 'Tap again to remove')}</div></div>`;
      })
      .join('') +
    (() => {
      if (libOn()) return libraryHtml();
      const shelf = state.books.filter(b => b.done);
      return shelf.length
        ? `<details class="shelf"><summary>Bookshelf: ${shelf.length} finished</summary>${shelf.map(b => `<div class="mt" style="padding:4px 0">${esc(b.t)} · ${b.pages} pages</div>`).join('')}</details>`
        : '';
    })() +
    `<form id="bookForm" class="row" style="margin-top:8px"><label style="flex:3 1 180px">Add a book<input id="bkT" placeholder="Title" required></label><label style="flex:1 1 90px">Pages<input id="bkP" type="number" min="${libOn() ? 4 : 10}" value="${libOn() ? 32 : 300}" required></label>${
      libOn()
        ? `<label style="flex:1 1 120px">For you it's<select id="bkL">${Object.entries(BOOK_LEVELS)
            .map(([k, l]) => `<option value="${k}"${k === 'right' ? ' selected' : ''}>${l}</option>`)
            .join('')}</select></label>`
        : ''
    }${
      readOn()
        ? `<label style="flex:1 1 120px">Kind<select id="bkK">${Object.entries(BOOK_KINDS)
            .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
            .join('')}</select></label>`
        : ''
    }<button>Add book</button></form>`
  );
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  armAction('bookdel', id => {
    const b = state.books.find(x => x.id === id);
    state.books = state.books.filter(x => x.id !== id);
    toast(b ? `Removed ${b.t}. Pages already logged keep their XP.` : 'Removed');
  });
  // a reading session on a book
  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !loaded) return;
    const D = t.dataset;
    if (D.readfree !== undefined && readOn()) return readQuest('');
    if (D.book) {
      if (readOn()) return readQuest(D.book);
      const b = state.books.find(x => x.id === D.book);
      const diff = diffOf(b);
      openQuest({
        type: 'read',
        title: b.t,
        icon: 'lore',
        col: PROF.lore.c,
        sections: [['Reading session', [['Read', '', 'Log the pages you read below.']]]],
        min: 0,
        askPages: Math.max(1, b.pages - b.read),
        onDone: r => {
          const pg = r.pages;
          b.read = Math.min(b.pages, b.read + pg);
          let xp = r.xp,
            fin = 0,
            txt = `Read ${pg} pages of ${b.t}`;
          if (b.read >= b.pages) {
            b.done = true;
            b.fin = now();
            state.read ??= { bank: 0 };
            fin = bookStars(state.read, b, stars('book-done'), now());
            xp += quote(0, { boss: 1 }); // the boss minimum (bossXP), doubled when rested
            txt = `Boss defeated: finished ${b.t}`;
          }
          award({
            xp,
            prof: 'lore',
            diff,
            txt,
            party: r.p,
            boss: b.done,
            day: true,
            stars: stars('book') + fin,
          });
        },
      });
    }
  });
  stateDefaults({ read: { bank: 0 } });
  feature('readtime', 'Reading by the minute: a timer, minutes or pages, and a Star for every 15 reading minutes');
  feature('library', 'Library card: stamps, a bookshelf, reviews and a reading level per book');
  // her review of a finished book: tap the stars, add a line, save
  document.addEventListener('click', e => {
    const st = e.target.closest('[data-bookstar]');
    if (!st) return;
    const n = +st.dataset.bookstar;
    st.parentElement.dataset.rate = n;
    st.parentElement.querySelectorAll('button').forEach((b, i) => {
      b.textContent = i < n ? '★' : '☆';
      b.setAttribute('aria-checked', String(i + 1 === n));
    });
  });
  document.addEventListener('submit', e => {
    const rf = e.target.closest('[data-bookreview]');
    if (!rf) return;
    e.preventDefault();
    if (!loaded) return;
    const b = state.books.find(x => x.id === rf.dataset.bookreview);
    if (!bookReview(b, rf.querySelector('.libstars').dataset.rate, rf.elements.note.value))
      return toast('Tap the stars to say how you liked it');
    save();
    render();
    toast(`Thanks for the review of ${b.t}!`);
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'bookForm') {
      e.preventDefault();
      document.activeElement?.blur();
      state.books.push({
        id: 'b' + Date.now(),
        t: $('bkT').value.trim(),
        pages: Math.max(libOn() ? 4 : 10, +$('bkP').value || 300),
        read: 0,
        ...(libOn() && $('bkL')?.value ? { lvl: $('bkL').value } : {}),
        ...(readOn() && $('bkK')?.value === 'graphic' ? { kind: 'graphic' } : {}),
      });
      save();
      render();
    }
  });
}

export { bookBlock, readLine, readOn, readQuest };
