// Home Quests: the family week (docs/plans/L1-weekly-summary.md). Behind flag('weeksum').
// "Our week" on the Family tab: the family added up as one team, then each hero's own week. It only reads the
// saves everyone already shares; nothing is stored. Heroes keep a fixed order and are never ranked.
import { dayAdd, weekOf } from './rules.js';
import { $, dkey, esc } from './util.js';
import { active, chars, feature, flag, gameDay, loaded, lookOf, onRender, render, shift, state } from './core.js';
import { colourOf } from './family.js';
import { familyWeek } from './week-rules.js';
import { raidWeek } from './raid.js';

const NAME = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SAY = { on: 'played', today: 'today', off: 'a day off', later: 'still to come' };
const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
let pick = ''; // 'this' or 'last' once someone has tapped; until then the card chooses

const heroes = () =>
  Object.keys(chars)
    .sort()
    .map(id => ({ id, name: chars[id].name, look: lookOf(id), save: id === active ? state : chars[id].state }));
const weekFor = which => {
  const today = gameDay(),
    ws = weekOf(today);
  const sh = shift();
  return familyWeek(heroes(), which === 'last' ? dayAdd(ws, -7) : ws, today, ts => dkey(new Date(ts - sh)));
};
const stamp = (x, i) =>
  `<span class="wkday ${x.st}" role="img" aria-label="${NAME[i]}: ${SAY[x.st]}">${
    x.st === 'on' ? '<img class="pix" src="art/kid/day-on.png" alt="" width="20" height="20">' : '<i></i>'
  }</span>`;
const nums = r =>
  [r.xp ? `${r.xp.toLocaleString()} XP` : '', r.stars ? `${r.stars.toLocaleString()} ★` : ''].filter(Boolean);

function heroRow(r, raid) {
  const who = `<span class="favatar">${heroSvg(r.look, 28)}</span>`;
  if (!r.active)
    return `<li class="wkhero rest" style="--mc:${colourOf(r.id)}">${who}<div><div class="nm"><b class="fname">${esc(r.name)}</b></div><div class="sub">Resting this week</div></div><img class="pix" src="art/kid/day-off.png" alt="" width="32" height="32"></li>`;
  const most = PROF[r.top]?.n ? `Mostly ${esc(PROF[r.top].n)}` : '';
  const hit = raid?.dmg[r.id] ? `Hit ${esc(raid.n)} for ${raid.dmg[r.id].toLocaleString()}` : '';
  const big = r.moment ? `Biggest moment: ${esc(r.moment.t)}` : '';
  return `<li class="wkhero" style="--mc:${colourOf(r.id)}">${who}<div><div class="nm"><b class="fname">${esc(r.name)}</b></div>
  <div class="wkdays">${r.week.map(stamp).join('')}</div>
  <div class="mt">${[plural(r.active, 'day'), `${plural(r.done, 'thing')} done`, ...nums(r)].join(' · ')}</div>
  ${most || big || hit ? `<div class="sub">${[most, hit, big].filter(Boolean).join(' · ')}</div>` : ''}</div></li>`;
}
// the week's raid boss, once the family has beaten it. One that got away is not mentioned.
const raidHtml = raid =>
  raid?.beaten
    ? `<div class="wkfam">${raid.pic}<div><div class="nm">The family beat ${esc(raid.n)}!</div></div></div>`
    : '';
function familyHtml(w, which) {
  if (!w.stamps)
    return `<div class="wkfam"><img class="pix dim" src="art/kid/bestweek.png" alt="" width="48" height="48"><div><div class="nm">${which === 'last' ? 'Nobody played last week' : 'A fresh week'}</div><div class="sub">${which === 'last' ? 'A week off is fine. This week is a new start.' : 'The first quest anyone finishes stamps the first day.'}</div></div></div>`;
  const best = w.bestNow
    ? which === 'last'
      ? "That was the family's best week so far!"
      : "This is the family's best week yet!"
    : w.best.n
      ? `The family's best week: ${plural(w.best.n, 'day stamp')}`
      : '';
  return `<div class="wkfam"><img class="pix" src="art/kid/bestweek.png" alt="" width="48" height="48"><div><div class="nm">Together: ${[plural(w.stamps, 'day stamp'), `${plural(w.done, 'thing')} done`, ...nums(w)].join(' · ')}</div>
  <div class="sub">${[w.together ? `${plural(w.together, 'quest')} done together` : '', best].filter(Boolean).join(' · ')}</div></div></div>`;
}

function renderWeek() {
  const tab = $('famTabWeek'),
    pane = $('weekPane');
  if (!tab || !pane) return;
  const on = loaded && flag('weeksum');
  tab.hidden = !on;
  if (!on) {
    // switched off while it was showing: go back to the feed
    if (!pane.hidden) document.querySelector('[data-famtab="feed"]')?.click();
    return;
  }
  if (pane.hidden) return;
  let w = weekFor(pick || 'this'),
    which = pick || 'this';
  // Monday morning: nothing yet this week, so open on the week that just ended
  if (!pick && !w.stamps) {
    const last = weekFor('last');
    if (last.stamps) [w, which] = [last, 'last'];
  }
  const from = new Date(w.ws + 'T12:00:00'),
    to = new Date(dayAdd(w.ws, 6) + 'T12:00:00');
  const fmt = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  $('weekBadge').textContent = `${fmt(from)} to ${fmt(to)}`;
  const raid = raidWeek(w.ws);
  $('weekBody').innerHTML = `<div class="segtabs wkpick" role="group" aria-label="Which week">${[
    ['this', 'This week'],
    ['last', 'Last week'],
  ]
    .map(
      ([k, l]) =>
        `<button type="button" data-weekpick="${k}" class="${k === which ? 'on' : ''}" aria-pressed="${k === which}">${l}</button>`,
    )
    .join(
      '',
    )}</div>${familyHtml(w, which)}${raidHtml(raid)}<ul class="wklist">${w.rows.map(r => heroRow(r, raid)).join('')}</ul>`;
}

export function init() {
  feature('weeksum', 'The family week: what everyone did this week and last, on the Family tab');
  onRender(renderWeek, { view: 'family' });
  document.addEventListener('click', e => {
    if (!loaded || !flag('weeksum')) return;
    const b = e.target.closest('[data-weekpick]');
    if (b) {
      pick = b.dataset.weekpick === 'last' ? 'last' : 'this';
      return render();
    }
    // the tab itself is switched by family.js; draw the pane once it shows
    if (e.target.closest('[data-famtab="week"]')) renderWeek();
  });
}
