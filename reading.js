// Home Quests: reading: books on the Quest board, reading sessions and the bookshelf.
import { color } from './rules.js';
import { $, esc } from './util.js';
import { CNAME, award, loaded, quote, render, save, stars, state, toast } from './core.js';
import { armAction, armBtn, openQuest } from './board.js';

function bookBlock() {
  return (
    state.books
      .filter(b => !b.done)
      .map(b => {
        const diff = Math.min(100, Math.max(1, Math.round(b.pages / 5)));
        const [c] = color(diff, state.skill.lore);
        const pct = Math.round((100 * b.read) / b.pages);
        return `<div class="q">${spr('lore', 28, PROF.lore.c)}<div><div class="nm"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(b.t)}</div><div class="mt">${b.read} of ${b.pages} pages · ${pct}%${(n => (n ? ` · ${n} ★ a session` : ''))(stars('book'))}</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${pct}%;background:${PROF.lore.c}"></i></div></div><div style="display:grid;gap:6px"><button data-book="${esc(b.id)}">Log pages</button>${armBtn('bookdel:' + b.id, 'Remove', 'Tap again to remove')}</div></div>`;
      })
      .join('') +
    (() => {
      const shelf = state.books.filter(b => b.done);
      return shelf.length
        ? `<details class="shelf"><summary>Bookshelf: ${shelf.length} finished</summary>${shelf.map(b => `<div class="mt" style="padding:4px 0">${esc(b.t)} · ${b.pages} pages</div>`).join('')}</details>`
        : '';
    })() +
    `<form id="bookForm" class="row" style="margin-top:8px"><label style="flex:3 1 180px">Add a book<input id="bkT" placeholder="Title" required></label><label style="flex:1 1 90px">Pages<input id="bkP" type="number" min="10" value="300" required></label><button>Add book</button></form>`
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
      const diff = Math.min(100, Math.max(1, Math.round(b.pages / 5)));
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
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'bookForm') {
      e.preventDefault();
      document.activeElement?.blur();
      state.books.push({
        id: 'b' + Date.now(),
        t: $('bkT').value.trim(),
        pages: Math.max(10, +$('bkP').value || 300),
        read: 0,
      });
      save();
      render();
    }
  });
}

export { bookBlock };
