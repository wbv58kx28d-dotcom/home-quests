// Home Quests: "Do this next" on the kid board (docs/plans/59-do-this-next.md, switch `dofirst`): one big card
// under the banner with the quest to do now, a "Read to me" button and "Something else". The rest of the board
// stays as it is below. Its big button carries the board's own data-daily / data-rep / data-step, so a quest is
// finished and paid exactly like from its row. kid.js draws it and hands over the rows.
import { esc } from './util.js';
import { active, feature, flag, loaded, now, render } from './core.js';
import { ticksOn } from './board.js';
import { nextAfter, nextOrder, nextPick, readWords, tileKey } from './kidnext-rules.js';

export const nextOn = () => flag('dofirst');

// for this visit only: the quest she asked for with "Something else", and whether its tick list is open
let asked = '',
  open = '',
  who = '',
  shown = null, // what the card shows now: {order, t, ticked}
  saying = '';

const canSpeak = () => 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
function hush() {
  if (!saying) return;
  saying = '';
  window.speechSynthesis.cancel();
}
function say(words, key) {
  const again = saying === key;
  hush();
  if (again) return; // a second tap stops it
  const u = new window.SpeechSynthesisUtterance(words);
  u.lang = 'en-US';
  u.rate = 0.9;
  u.onend = u.onerror = () => {
    if (saying === key) saying = '';
  };
  saying = key;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

const BTN = { daily: 'data-daily', rep: 'data-rep', step: 'data-step' };
// rows: open tiles in the board's order. dailiesLeft: how many of them are today's dailies.
// h: kid.js's drawing helpers {pic(t), pips(t), tiles(t), ticked(t)}. aside: the slim lines beside the card.
export function nextCard({ rows, dailiesLeft, h, aside }) {
  if (who !== active) {
    who = active;
    asked = open = '';
    hush();
  }
  const order = nextOrder(rows, new Date(now()).getHours(), t => h.ticked(t).length);
  const t = nextPick(order, asked);
  const side = `<div class="knside">${aside}</div>`;
  if (!t) {
    shown = null;
    hush();
    return `<div class="kntop">${side}</div>`;
  }
  const key = tileKey(t),
    ticked = h.ticked(t),
    of = t.routine?.length || 0,
    folds = ticksOn() && of > 0,
    isOpen = folds && open === key;
  if (saying && saying !== key) hush();
  shown = { order, t, ticked };
  const star = t.stars ? `<span class="knstar">★ ${t.stars}</span>` : '';
  const sub = of
    ? `${ticked.length} of ${of} done`
    : t.note
      ? esc(t.note)
      : t.of && t.of !== t.n
        ? esc(t.of)
        : t.check
          ? 'A grown-up will check'
          : '';
  const go = folds
    ? `<button type="button" class="kngo" data-knopen aria-expanded="${isOpen}">${isOpen ? 'Close' : ticked.length ? 'Keep going' : 'Start'}</button>`
    : `<button type="button" class="kngo" ${BTN[t.kind]}="${esc(t.id)}">${of || t.kind === 'step' || t.note ? 'Start' : 'I did it!'}</button>`;
  return `<div class="kntop"><section class="kncard" aria-label="Do this next">
 <div class="knhead"><h2 class="kidh">${dailiesLeft ? 'Do this next' : 'Dailies done! One more?'}</h2>${star}</div>
 <div class="knmain">${h.pic(t)}<div class="knt"><div class="knn">${esc(t.n)}</div>${sub ? `<div class="kns">${sub}</div>` : ''}${t.pay ? `<div class="kns">${esc(t.pay)}</div>` : ''}${of ? h.pips(t) : ''}</div></div>
 ${isOpen ? h.tiles(t) : ''}
 <div class="knbtns">${canSpeak() ? '<button type="button" class="knread" data-knread><img class="pix" src="art/kid/readaloud.png" alt="" width="32" height="32">Read to me</button>' : ''}${go}</div>
 ${order.length > 1 ? '<button type="button" class="knelse" data-knelse>Something else</button>' : ''}
</section>${side}</div>`;
}

export function init() {
  feature(
    'dofirst',
    'Do this next: one big card on top of the kid board with her next quest, a Read to me button and "Something else"',
  );
  document.addEventListener('click', e => {
    if (!loaded || !nextOn() || !shown) return;
    const b = e.target.closest('[data-knread],[data-knelse],[data-knopen]');
    if (!b) {
      // starting, ticking or going elsewhere: stop talking
      if (e.target.closest('button,a')) hush();
      return;
    }
    const key = tileKey(shown.t);
    if ('knread' in b.dataset) return say(readWords(shown.t, shown.ticked), key);
    hush();
    if ('knelse' in b.dataset) {
      asked = tileKey(nextAfter(shown.order, key));
      open = '';
    } else {
      open = open === key ? '' : key;
      asked = key; // the open list stays put, whatever the clock says
    }
    render();
    document.querySelector(`#kidBoard [${'knelse' in b.dataset ? 'data-knelse' : 'data-knopen'}]`)?.focus();
  });
  addEventListener('hashchange', hush);
}
