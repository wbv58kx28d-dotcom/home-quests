// Home Quests: real-life stats on the Me tab (docs/plans/44-life-stats.md). Behind flag('lifestats').
// A "Real life" pane beside Bars, Radar, Look, Gear and Titles: steps, real-life quests by profession, Stars,
// days and a few counts. The numbers live in state.life (life-rules.js), a lifetime tally that is kept from
// the start, switch or not, so turning the page on shows the whole story.
import { stateDefaults } from './rules.js';
import { LIFE_DEFAULTS, lifeAward, lifeSeed, lifeSteps, lifeView } from './life-rules.js';
import { $, dkey, esc } from './util.js';
import { afterAward, feature, flag, gameDay, on, onLoadChar, onRender, shift, state } from './core.js';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const n0 = n => (+n || 0).toLocaleString();
const dateOf = d => {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd));
};
const short = d => `${MON[dateOf(d).getUTCMonth()]} ${dateOf(d).getUTCDate()}`;
const big = n => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : n0(n));

// the tally, seeded from the save the first time it is needed
function life() {
  const L = state.life && typeof state.life === 'object' ? state.life : (state.life = LIFE_DEFAULTS());
  for (const [k, v] of Object.entries(LIFE_DEFAULTS())) if (L[k] === undefined) L[k] = v;
  if (!L.since) {
    const sh = shift();
    Object.assign(
      L,
      lifeSeed(state, gameDay(), ts => dkey(new Date(ts - sh))),
    );
  }
  return L;
}

const tile = (val, label, sub = '') =>
  `<div class="lftile"><b>${val}</b><span>${esc(label)}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;

// a column per entry; the bar's height is its share of the tallest. `on` marks today / this month.
function bars(list, { label, val, on, aria }) {
  const top = Math.max(1, ...list.map(val));
  return `<div class="lfbars" role="list">${list
    .map((x, i) => {
      const v = val(x),
        h = v ? Math.max(4, Math.round((100 * v) / top)) : 0;
      return `<div class="lfbar${on(x) ? ' on' : ''}" role="listitem" title="${esc(aria(x))}" aria-label="${esc(aria(x))}"><span class="lfv">${v && (on(x) || v === top) ? big(v) : ''}</span><i style="height:${h}%"></i><span class="lfl">${label(x, i)}</span></div>`;
    })
    .join('')}</div>`;
}

function render() {
  const pane = $('lifePane'),
    btn = document.querySelector('[data-metab="life"]');
  const on = flag('lifestats');
  if (btn) btn.hidden = !on;
  if (!pane) return;
  if (!on) {
    pane.hidden = true;
    // the pane was showing when the switch went off: back to Bars
    if (btn?.classList.contains('on')) document.querySelector('[data-metab="bars"]')?.click();
    return;
  }
  const today = gameDay(),
    v = lifeView(state, life(), today),
    S = v.steps;
  const thisMo = today.slice(0, 7);
  let h = `<div class="lftiles">${tile(n0(S.today), 'steps today')}${tile(n0(S.week), 'steps this week')}${tile(n0(v.quests), 'real-life quests')}${tile(`★ ${n0(v.stars.earned)}`, 'Stars earned')}</div>`;

  h += `<div class="sect">Steps, last two weeks</div>${bars(S.last14, {
    val: x => x.n,
    on: x => x.d === today,
    label: x => (x.d === today ? 'Today' : WD[dateOf(x.d).getUTCDay()].slice(0, 2)),
    aria: x => `${x.d === today ? 'Today' : `${WD[dateOf(x.d).getUTCDay()]} ${short(x.d)}`}: ${n0(x.n)} steps`,
  })}<p class="sub lfnote">${[
    S.avg ? `About ${n0(S.avg)} a day lately` : '',
    S.best.n ? `best day ${n0(S.best.n)} (${short(S.best.d)})` : '',
    `${n0(S.all)} counted in all`,
  ]
    .filter(Boolean)
    .join(' · ')}.</p>`;

  h += `<div class="sect">Steps by month</div>${bars(S.months, {
    val: x => x.steps,
    on: x => x.mo === thisMo,
    label: x => MON[+x.mo.slice(5) - 1],
    aria: x => `${MON[+x.mo.slice(5) - 1]}: ${n0(x.steps)} steps, ${x.days} real-life day${x.days === 1 ? '' : 's'}`,
  })}`;

  const pTop = Math.max(1, ...v.profs.map(p => p[1]));
  h += `<div class="sect">Real-life quests by profession</div>${
    v.profs.length
      ? v.profs
          .map(([k, n]) => {
            const P = PROF[k] || { n: k, c: '#aaa2a4' };
            return `<div class="statbar lfprof" style="--sc:${P.c}"><span class="sn">${PROF[k] ? spr(k, 18, P.c) : ''}${esc(P.n)}</span><div class="bar"><i style="width:${(100 * n) / pTop}%"></i></div><b>${n0(n)}</b></div>`;
          })
          .join('')
      : '<p class="sub">Finish a real-life quest and it shows up here.</p>'
  }`;

  const D = v.days;
  h += `<div class="sect">Days and rewards</div><ul class="lflist">
   <li><b>${n0(D.all)}</b> day${D.all === 1 ? '' : 's'} with something real done${D.week ? `, <b>${D.week}</b> this week` : ''}</li>
   ${D.best.n ? `<li>Best week: <b>${D.best.n}</b> day${D.best.n === 1 ? '' : 's'} (week of ${short(D.best.ws)})</li>` : ''}
   <li><b>${n0(v.xp)}</b> XP from real life</li>
   <li><b>★ ${n0(v.stars.earned)}</b> Stars earned, <b>★ ${n0(v.stars.have)}</b> saved now${v.stars.claims ? `, <b>${n0(v.stars.claims)}</b> treat${v.stars.claims === 1 ? '' : 's'} handed over` : ''}</li>
   ${v.books ? `<li><b>${n0(v.books)}</b> book${v.books === 1 ? '' : 's'} finished</li>` : ''}
   ${v.cooked ? `<li><b>${n0(v.cooked)}</b> recipe${v.cooked === 1 ? '' : 's'} cooked</li>` : ''}
  </ul><p class="sub lfnote">Counting since ${short(v.since)}, ${v.since.slice(0, 4)}. Only real life counts here: steps and quests, never battles or games.</p>`;
  $('lifeBox').innerHTML = h;
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('lifestats', 'Real-life stats: steps, real-life quests and Stars on the Me tab (plan 44)');
  stateDefaults({ life: LIFE_DEFAULTS() });
  // the tally is kept whether the page is on or not
  // a quiet award is game play (a landmark's activity, a battle) unless it says it is real (the kitchen helper's)
  afterAward(ctx => lifeAward(life(), ctx.quiet && !ctx.real ? { stars: ctx.stars } : ctx, gameDay()));
  on('starsIn', ev => (life().stars += Math.max(0, Math.round(+ev?.n || 0))));
  on('claim', () => life().claims++);
  on('steps', ev => lifeSteps(life(), ev?.days));
  onLoadChar(() => life());
  // the tab and its pane go in beside the others on the Me tab
  const tabs = $('meTabs'),
    col = document.querySelector('#v-character .megrid > div');
  if (tabs && col) {
    tabs.insertAdjacentHTML(
      'beforeend',
      '<button type="button" role="tab" data-metab="life" hidden aria-label="Real life">Life</button>',
    );
    col.insertAdjacentHTML(
      'beforeend',
      '<div class="card" data-mepane="life" id="lifePane" hidden><header><h2>Real life</h2></header><div class="body" id="lifeBox"></div></div>',
    );
  }
  onRender(render, { view: 'character' });
}
