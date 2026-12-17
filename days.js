// Home Quests: active days (wave 3, roadmap 2.5): the days you played, your best week and a medal count.
// It only reads state.days, which award() has always kept. A kid's hero never sees a count of days in a row
// (roadmap 5.6: no streak that can break); a grown-up's does, with a twelve-week grid.
import { activeDays, dayGrid } from './rules.js';
import { $ } from './util.js';
import { feature, flag, gameDay, isKid, loaded, onRender, state } from './core.js';

const LETTER = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const NAME = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SAY = { on: 'played', today: 'today', off: 'a day off', later: 'still to come' };
const stamp = (x, i, px) =>
  `<span class="daycell ${x.st}" role="img" aria-label="${NAME[i]}: ${SAY[x.st]}">${
    x.st === 'later'
      ? `<i class="dayblank" style="width:${px}px;height:${px}px"></i>`
      : `<img class="pix" src="art/kid/day-${x.st}.png" alt="" width="${px}" height="${px}">`
  }<b>${LETTER[i]}</b></span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// the part every hero sees: this week's stamps, the count with its medal, the best week
function mainHtml(a, px) {
  const medal = a.next
    ? a.total
      ? `${a.next - a.total} more to the ${a.next} medal`
      : 'Do a quest to stamp your first day'
    : 'Every medal earned!';
  const best = !a.best.n
    ? ''
    : `<div class="daybest"><img class="pix" src="art/kid/bestweek.png" alt="" width="40" height="40"><div><div class="nm">${
        a.bestNow ? 'This is your best week yet!' : `Best week: ${plural(a.best.n, 'day')}`
      }</div><div class="sub">${a.bestNow ? plural(a.best.n, 'day') + ' so far' : `This week: ${plural(a.thisWeek, 'day')}`}</div></div></div>`;
  return `<div class="dayweek">${a.week.map((x, i) => stamp(x, i, px)).join('')}</div>
 <div class="daysum"><div class="daybest"><img class="pix${a.medal ? '' : ' dim'}" src="art/kid/days-100.png" alt="" width="40" height="40"><div><div class="nm">${plural(a.total, 'active day')}</div><div class="sub">${medal}</div></div></div>${best}</div>`;
}
// the grown-up's extras: days in a row (only while there is one) and twelve weeks at a glance
function grownHtml(a) {
  const row =
    a.run >= 2 || a.longest >= 2
      ? `<div class="note dayrun">${a.run >= 2 ? `${a.run} days in a row · ` : ''}longest ${plural(a.longest, 'day')}${a.lastWeek ? ` · last week ${plural(a.lastWeek, 'day')}` : ''}</div>`
      : '';
  const grid = dayGrid(state.days, gameDay())
    .map(
      w =>
        `<span class="daycol">${w.map(c => `<i class="${c.n < 0 ? 'later' : c.n > 2 ? 'hi' : c.n > 0 ? 'on' : ''}" title="${c.d}${c.n > 0 ? ': ' + c.n + ' done' : ''}"></i>`).join('')}</span>`,
    )
    .join('');
  return `${row}<div class="daygrid" role="img" aria-label="The last twelve weeks, one square a day">${grid}</div>`;
}
// the kid board's card (kid.js puts it under the pet line); '' while the switch is off
export function daysKid() {
  if (!flag('activedays')) return '';
  return `<div class="card kidcard kdays"><div class="body"><h2 class="kidh">My days</h2>${mainHtml(activeDays(state.days, gameDay()), 40)}</div></div>`;
}
function renderDays() {
  const card = $('daysCard');
  if (!card) return;
  const on = loaded && flag('activedays');
  card.hidden = !on;
  if (!on) return;
  const a = activeDays(state.days, gameDay());
  $('daysBadge').textContent = `${a.thisWeek} this week`;
  $('daysBody').innerHTML = mainHtml(a, 32) + (isKid() ? '' : grownHtml(a));
}
export function init() {
  feature('activedays', 'Active days: the days you played, your best week and a medal count');
  onRender(renderDays, { view: 'board' });
}
