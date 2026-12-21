// Home Quests: seasonal festivals (docs/plans/31-seasons-weather.md, switch `seasons`).
// One short festival a season with five real-life quests. Each pays like a quest (XP, AP, a Star, the grown-up
// check when that is on). Three of the five keep the festival's keepsake for that year (state.fest).
// The grown-up board gets a festival card at the top; kid.js puts festKid() rows on the kid board.
import { FESTIVALS, FEST_KEEP, festDone, festKept, festMark, festivalOn } from './sky-rules.js';
import { stateDefaults } from './rules.js';
import { $, esc } from './util.js';
import {
  award,
  checkFor,
  feature,
  flag,
  loaded,
  now,
  onRender,
  render,
  save,
  settings,
  stars,
  starTag,
  state,
  toast,
} from './core.js';
import { openQuest, tapWord } from './board.js';

const on_ = () => flag('seasons');
const festNow = () => (on_() ? festivalOn(new Date(now()), settings) : null);
const QUEST_MIN = 20; // every festival quest counts as about 20 minutes (40 XP)
const PIC = { frostfire: '❄', blossom: '🌸', midsummer: '🏮', harvest: '🎃' };
// the festival's badge (Pixel Lab, art/fest/); `dim` for one still to earn
const badge = (id, px, dim) =>
  `<img class="pix festbadge${dim ? ' dim' : ''}" src="art/fest/badge_${id}.png" width="${px}" height="${px}" alt="">`;

function doQuest(qid) {
  const f = festNow();
  const q = f?.quests.find(x => x[0] === qid);
  if (!q || festDone(state, f.key).includes(qid)) return;
  openQuest({
    title: q[1],
    icon: q[2],
    col: PROF[q[2]].c,
    sections: [[f.n, [[q[1], QUEST_MIN + ' min']]]],
    min: QUEST_MIN,
    onDone: r => {
      const f2 = festNow();
      if (!f2 || f2.key !== f.key) return;
      const m = festMark(state, f2, qid);
      if (!m.fresh) return;
      award({ xp: r.xp, prof: q[2], txt: `${f2.n}: ${q[1]}`, party: r.p, stars: stars('fest') });
      if (m.keep) {
        award({ xp: 100, prof: null, txt: `${f2.n} keepsake: ${f2.title} ${f2.year}`, quiet: true });
        toast(`${PIC[f2.id]} You kept the ${f2.n} keepsake: ${f2.title}!`);
      }
      save();
      render();
    },
  });
}
// how far she is: "2 of 3 for the keepsake" or the keepsake she has
function progLine(f) {
  const n = festDone(state, f.key).length;
  return festKept(state, f.key)
    ? `${badge(f.id, 32)} Keepsake earned: <b>${esc(f.title)} ${f.year}</b>`
    : `${badge(f.id, 24, true)} ${Math.min(n, FEST_KEEP)} of ${FEST_KEEP} for the keepsake: <b>${esc(f.title)}</b>`;
}
const endsLine = f => {
  const [m, d] = f.to;
  return `Until ${new Date(2000, m - 1, d).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`;
};
// the kid board's rows: the festival's open quests, under a small heading
export function festKid() {
  const f = festNow();
  if (!f) return '';
  const done = festDone(state, f.key);
  const open = f.quests.filter(q => !done.includes(q[0]));
  return `<div class="festkid"><div class="festhead">${badge(f.id, 28)} <b>${esc(f.n)}</b> <span>${progLine(f)}</span></div>${open
    .map(
      q =>
        `<button type="button" class="krow" data-fest="${q[0]}"><span class="kidpic" aria-hidden="true">${badge(f.id, 48)}</span><span class="kt"><span class="kn">${esc(q[1])}</span><span class="km">${stars('fest')} ★${checkFor(q[2]) ? ' after a check' : ''} · festival quest</span></span><span class="kbtn" aria-hidden="true">✓</span></button>`,
    )
    .join('')}</div>`;
}
// the grown-up board's card, above Today
// The festival's quests for its quest type card (plan 35): {body, status, due}, or null when no festival is on.
export function festBoard() {
  const f = festNow();
  if (!f) return null;
  const done = festDone(state, f.key);
  const left = f.quests.length - done.length;
  return {
    body: `<div class="festcard"><p class="sub">${esc(f.n)} · ${endsLine(f)} · ${progLine(f)}</p>${f.quests
      .map(q => {
        const ok = done.includes(q[0]);
        return `<div class="qrow${ok ? ' done' : ''}"><span>${ok ? '✓ ' : ''}${esc(q[1])}<span class="sub">${ok ? '' : starTag('fest', q[2])}</span></span>${ok ? '' : `<button class="qb" data-fest="${q[0]}">${tapWord()}</button>`}</div>`;
      })
      .join('')}</div>`,
    status: left > 0 ? `${left} of ${f.quests.length} left` : 'All done',
    due: left > 0,
  };
}
function drawCard() {
  const f = festNow();
  let c = $('festCard');
  if (!f) {
    if (c) c.hidden = true;
    return;
  }
  if (!c) {
    const host = document.querySelector('#v-board .grid > div');
    if (!host) return;
    c = document.createElement('div');
    c.className = 'card festcard';
    c.id = 'festCard';
    host.prepend(c);
  }
  c.hidden = false;
  const done = festDone(state, f.key);
  c.innerHTML = `<header>${badge(f.id, 28)}<h2>${esc(f.n)}</h2><span class="badge">${endsLine(f)}</span></header><div class="body">
  <p class="sub">${progLine(f)}</p>
  ${f.quests
    .map(q => {
      const ok = done.includes(q[0]);
      return `<div class="qrow${ok ? ' done' : ''}"><span>${ok ? '✓ ' : ''}${esc(q[1])}<span class="sub">${ok ? '' : starTag('fest', q[2])}</span></span>${ok ? '' : `<button class="qb" data-fest="${q[0]}">${tapWord()}</button>`}</div>`;
    })
    .join('')}</div>`;
}

export function init() {
  feature('seasons', 'Seasons: festivals with real-life quests, and weather that helps an element in fights (plan 31)');
  stateDefaults({ fest: {} });
  onRender(drawCard, { view: 'board' });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fest]');
    if (b && loaded) doQuest(b.dataset.fest);
  });
}
export { FESTIVALS };
