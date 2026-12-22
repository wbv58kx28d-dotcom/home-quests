// Home Quests: the Bestiary (docs/plans/17-bestiary-words-reactions.md). Behind flag('bestiary').
// Wins per monster in state.bestiary, a book in the Titles pane of the Character tab, a title for all of them.
import { stateDefaults } from './rules.js';
import { $, esc } from './util.js';
import { feature, flag, labAct, labCard, loaded, on, onRender, save, state } from './core.js';
import {
  bestiaryDone,
  bestiaryFound,
  bestiaryRows,
  bossKey,
  bossRows,
  countWin,
  countWins,
  weakLine,
} from './bestiary-rules.js';
import { BOSSES } from './raid-rules.js';
import { bossPic } from './raid.js';
import { ELEMENTS, MONSTER_ELEMENT, strongAgainst } from './class-rules.js';

const on_ = () => flag('bestiary');
const B = () => (state.bestiary && typeof state.bestiary === 'object' ? state.bestiary : (state.bestiary = {}));

// what the book says a monster is weak to: its element and the one that beats it while class battles are on
// (that is what a fight asks for then), the old "weak to steps" line otherwise
const weakOf = m =>
  weakLine({
    el: flag('classes') ? ELEMENTS[MONSTER_ELEMENT[m.id]]?.n : '',
    strong: flag('classes') ? ELEMENTS[strongAgainst(MONSTER_ELEMENT[m.id])]?.n : '',
    weak: WEAK_TXT[m.weak] || m.weak,
  });

// the family raid's bosses (plan 52), under the regions; they don't count towards the title
function bossPages(b) {
  const rows = bossRows(b, BOSSES);
  if (!flag('raid') && !rows.some(m => m.seen)) return '';
  return `<div class="bestr"><div class="sub">Family raid bosses</div><div class="bestg">${rows
    .map(
      m =>
        `<div class="bestm${m.seen ? '' : ' unseen'}">${bossPic(m.boss, 48)}<b>${esc(m.n)}</b><span class="sub">${m.seen ? `Beaten ${m.wins}× · ${esc(weakOf(MONSTERS[m.boss.mon]))}` : 'Not beaten yet'}</span></div>`,
    )
    .join('')}</div></div>`;
}
function renderBook() {
  const box = $('bestiaryBox');
  if (!box || !loaded) return;
  if (!on_()) {
    box.innerHTML = '';
    return;
  }
  const b = B(),
    total = Object.keys(MONSTERS).length,
    found = bestiaryFound(b, MONSTERS);
  box.innerHTML = `<h3 class="besth">Bestiary <span class="badge">${found} of ${total} found</span></h3>
  ${found ? '' : '<p class="sub">Every monster you beat goes in this book. The dark shapes are still out there.</p>'}
  ${bestiaryRows(b, MONSTERS, REGIONS)
    .map(
      g =>
        `<div class="bestr"><div class="sub">${esc(g.n)}</div><div class="bestg">${g.mons
          .map(
            m =>
              `<div class="bestm${m.seen ? '' : ' unseen'}"><img class="pix" src="art/mon/${esc(m.id)}.png" alt="" width="48" height="48"><b>${esc(m.n)}</b><span class="sub">${m.seen ? `Beaten ${m.wins}× · ${esc(weakOf(m))}` : 'Not found yet'}</span></div>`,
          )
          .join('')}</div></div>`,
    )
    .join('')}${bossPages(b)}`;
  // the title for the whole book sits with the other titles (hero.js redraws that list on every render)
  const t = $('titles');
  if (t && !t.querySelector('[data-besttitle]')) {
    const s = document.createElement('span');
    s.dataset.besttitle = '1';
    s.title = 'Beat every monster in the Bestiary';
    s.textContent = 'Monster Scholar';
    if (bestiaryDone(b, MONSTERS)) s.className = 'got';
    t.append(s);
  }
}

export function init() {
  stateDefaults({ bestiary: {} });
  feature('bestiary', 'Bestiary: a book of the monsters you have beaten');
  on('battleWin', ev => {
    if (!on_() || !MONSTERS[ev?.monster]) return;
    // the family raid's boss has a page of its own
    if (ev.raid) {
      state.bestiary = countWin(B(), bossKey(ev.raid));
      return save();
    }
    // a hunted pack: every monster in it goes in the book, not only the one that led it
    state.bestiary = countWins(B(), Array.isArray(ev.pack) ? ev.pack : [ev.monster], MONSTERS);
    save();
  });
  onRender(renderBook, { view: 'character' });
  labCard(
    'Bestiary',
    `<p class="sub">Turn on "Bestiary" under Features first. The book is on the Me tab, under Titles.</p>
    <div class="row"><button class="ghost" data-labact="bestHalf">Beat half the monsters</button><button class="ghost" data-labact="bestAll">Beat them all</button><button class="ghost" data-labact="bestNone">Empty the book</button></div>`,
  );
  const fill = (labDo, pick, msg) =>
    labDo(() => {
      state.bestiary = Object.fromEntries(
        Object.keys(MONSTERS)
          .filter(pick)
          .map((id, i) => [id, 1 + (i % 4)]),
      );
    }, msg);
  labAct('bestHalf', labDo => fill(labDo, (_, i) => i % 2 === 0, 'Half the Bestiary is filled in'));
  labAct('bestAll', labDo => fill(labDo, () => true, 'Every monster is in the Bestiary'));
  labAct('bestNone', labDo => fill(labDo, () => false, 'The Bestiary is empty'));
}
