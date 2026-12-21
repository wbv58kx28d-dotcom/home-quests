// Home Quests: the Rewards pane on the Me tab (docs/plans/54-rewards-record.md). Behind flag('rewards').
// Four tiles (Stars, gold, XP, materials); the one picked shows where it came from this month and every entry by
// day, spending included. The record itself (state.led, rewards-rules.js) is kept from the start, switch or not.
import { stateDefaults } from './rules.js';
import { LED_DEFAULTS, amount, held, rewardsView, settle, todayIn } from './rewards-rules.js';
import { $, dkey, esc } from './util.js';
import {
  feature,
  flag,
  gameDay,
  loaded,
  now,
  onLoadChar,
  onRender,
  onSave,
  shift,
  state,
  takeBecause,
} from './core.js';
import { ico } from './town.js';

const n0 = n => (+n || 0).toLocaleString();
const TILES = [
  ['s', 'rw_star', 'Stars'],
  ['g', 'rw_gold', 'Gold'],
  ['x', 'rw_xp', 'XP'],
  ['m', 'pouch', 'Materials'],
];
const SRC = {
  treasure: ['Treasure', '#f4c34f'],
  battle: ['Battles', '#ff8a6b'],
  gather: ['Gathering', '#62c96d'],
  game: ['Adventure', '#8fc8ff'],
};
const PAGE = 30;
let pick = 's',
  show = PAGE;

const dayOf = ts => dkey(new Date(ts - shift()));
const monthOf = ts => dayOf(ts).slice(0, 7);
function led() {
  const L = state.led && typeof state.led === 'object' ? state.led : (state.led = LED_DEFAULTS());
  for (const [k, v] of Object.entries(LED_DEFAULTS())) if (L[k] === undefined) L[k] = v;
  return L;
}
const settleNow = quiet => settle(led(), state, { now: now(), why: takeBecause(), quiet, monthOf });

const srcName = k => PROF[k]?.n || SRC[k]?.[0] || 'Other';
const srcCol = k => PROF[k]?.c || SRC[k]?.[1] || '#aaa2a4';
const unit = (r, n) => (r === 's' ? `${n0(n)} ★` : r === 'g' ? `${n0(n)} gold` : r === 'x' ? `${n0(n)} XP` : n0(n));
const signed = (r, n) => `${n < 0 ? '−' : '+'}${unit(r, Math.abs(n))}`;
const dayName = (d, today) => {
  const [y, m, dd] = d.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  const back = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, dd)) / 864e5);
  if (back === 0) return 'Today';
  if (back === 1) return 'Yesterday';
  return new Date(y, m - 1, dd).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};

function row(e, r) {
  const n = amount(e, r),
    time = new Date(e.a).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const val =
    r === 'm'
      ? Object.entries(e.m)
          .map(
            ([k, c]) =>
              `<span class="${c < 0 ? 'neg' : ''}">${c < 0 ? '−' : '+'}${n0(Math.abs(c))} ${esc(MATS[k] || k)}</span>`,
          )
          .join('')
      : `<span class="${n < 0 ? 'neg' : ''}">${signed(r, n)}</span>`;
  const icon = PROF[e.k]
    ? spr(e.k, 22, PROF[e.k].c)
    : ico(e.k === 'battle' ? 'sword' : e.k === 'gather' ? 'pick' : e.k === 'treasure' ? 'rw_star' : 'compass', 22);
  return `<li>${icon}<div><b>${esc(e.t)}</b><small>${time}${e.w ? ` · with ${esc(e.w)}` : ''}</small></div><div class="rwv">${val}</div></li>`;
}

function render() {
  const pane = $('rewardsPane'),
    btn = document.querySelector('[data-metab="rewards"]'),
    is = flag('rewards');
  if (btn) btn.hidden = !is;
  if (!pane) return;
  if (!is) {
    pane.hidden = true;
    if (btn?.classList.contains('on')) document.querySelector('[data-metab="bars"]')?.click();
    return;
  }
  if (loaded) settleNow();
  const today = gameDay(),
    L = led(),
    have = held(state),
    got = todayIn(L, today, dayOf),
    v = rewardsView(L, pick, { today, dayOf, show });
  const total = { ...have, m: Object.values(have.m).reduce((a, n) => a + n, 0) };
  const name = TILES.find(t => t[0] === pick)[2];
  let h = `<div class="rwtiles" role="group" aria-label="Pick one to see its history">${TILES.map(
    ([r, ic, n]) =>
      `<button type="button" class="${r === pick ? 'on' : ''}" data-rwpick="${r}" aria-pressed="${r === pick}">${ico(ic, 24)}<b>${n0(total[r])}</b><span>${n}</span><small>${got[r] ? `+${n0(got[r])} today` : '&nbsp;'}</small></button>`,
  ).join('')}</div>`;
  if (pick === 'm' && total.m)
    h += `<div class="sect">In your pack</div><div class="rwmats">${Object.entries(have.m)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `<span>${ico(matIc(k), 20)}${n0(n)} ${esc(MATS[k] || k)}</span>`)
      .join('')}</div>`;
  if (v.from.length) {
    const top = v.from[0][1];
    h += `<div class="sect">Where your ${name === 'XP' ? 'XP' : name === 'Stars' ? 'Stars' : name.toLowerCase()} came from this month</div><div class="rwsrc">${v.from
      .map(
        ([k, n]) =>
          `<div><span>${esc(srcName(k))}</span><p><i style="width:${Math.max(3, (100 * n) / top)}%;background:${srcCol(k)}"></i></p><b>${n0(n)}</b></div>`,
      )
      .join(
        '',
      )}</div>${v.out ? `<p class="sub rwnote">${pick === 'm' ? 'Used' : 'Spent'} this month: ${unit(pick, v.out)}</p>` : ''}`;
  }
  h += v.days
    .map(
      d =>
        `<div class="rwday"><span>${dayName(d.d, today)}</span><em>${[d.in ? `+${unit(pick, d.in)}` : '', d.out ? `${pick === 'm' ? 'used' : 'spent'} ${unit(pick, d.out)}` : ''].filter(Boolean).join(', ')}</em></div><ul class="rwlist">${d.list.map(e => row(e, pick)).join('')}</ul>`,
    )
    .join('');
  if (!v.n)
    h += `<p class="empty">${pick === 'm' ? 'Materials you gather, win or use from now on show up here.' : 'Nothing here yet. Finish a quest and it shows up.'}</p>`;
  if (v.more) h += `<button type="button" class="ghost rwmore" data-rwmore>Show older (${n0(v.more)} more)</button>`;
  $('rewardsBox').innerHTML = h;
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('rewards', 'Rewards on the Me tab: where every Star, gold, XP and material came from, by day (plan 54)');
  stateDefaults({ led: LED_DEFAULTS() });
  onSave(() => settleNow());
  // another tab, an older version or an admin's reset may have moved the totals since: read the log, not the gap
  onLoadChar(() => {
    takeBecause();
    show = PAGE;
    settleNow(true);
  });
  const tabs = $('meTabs'),
    col = document.querySelector('#v-character .megrid > div');
  if (tabs && col) {
    tabs.insertAdjacentHTML(
      'beforeend',
      '<button type="button" role="tab" data-metab="rewards" hidden>Rewards</button>',
    );
    col.insertAdjacentHTML(
      'beforeend',
      '<div class="card" data-mepane="rewards" id="rewardsPane" hidden><header><h2>Rewards</h2></header><div class="body" id="rewardsBox"></div></div>',
    );
    $('rewardsBox').addEventListener('click', e => {
      const p = e.target.closest('[data-rwpick]');
      if (p) {
        pick = p.dataset.rwpick;
        show = PAGE;
      } else if (e.target.closest('[data-rwmore]')) show += 60;
      else return;
      render();
      if (p) document.querySelector(`[data-rwpick="${pick}"]`)?.focus();
    });
  }
  onRender(render, { view: 'character' });
}
