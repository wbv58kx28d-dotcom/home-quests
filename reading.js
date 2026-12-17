// Home Quests: reading: books on the Quest board, reading sessions and the bookshelf.
import { BOOK_LEVELS, bookDiff, bookReview, bookSpine, color, libraryCard } from './rules.js';
import { $, esc } from './util.js';
import { CNAME, award, feature, flag, loaded, now, quote, render, save, stars, state, toast } from './core.js';
import { armAction, armBtn, openQuest } from './board.js';

const libOn = () => flag('library');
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
    state.books
      .filter(b => !b.done)
      .map(b => {
        const diff = diffOf(b);
        const [c] = color(diff, state.skill.lore);
        const pct = Math.round((100 * b.read) / b.pages);
        return `<div class="q">${spr('lore', 28, PROF.lore.c)}<div><div class="nm"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(b.t)}</div><div class="mt">${b.read} of ${b.pages} pages · ${pct}%${(n => (n ? ` · ${n} ★ a session` : ''))(stars('book'))}</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${pct}%;background:${PROF.lore.c}"></i></div></div><div style="display:grid;gap:6px"><button data-book="${esc(b.id)}">Log pages</button>${armBtn('bookdel:' + b.id, 'Remove', 'Tap again to remove')}</div></div>`;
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
    if (D.book) {
      const b = state.books.find(x => x.id === D.book);
      const diff = diffOf(b);
      openQuest({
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
            txt = `Read ${pg} pages of ${b.t}`;
          if (b.read >= b.pages) {
            b.done = true;
            b.fin = now();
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
            stars: stars('book') + (b.done ? stars('book-done') : 0),
          });
        },
      });
    }
  });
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
      });
      save();
      render();
    }
  });
}

export { bookBlock };
