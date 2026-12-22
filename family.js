// Home Quests: the family views: Party, the family feed and the adventure log.
import { collection, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, dkey, esc } from './util.js';
import { contentLv, feedWords } from './rules.js';
import {
  active,
  chars,
  flag,
  fs,
  listen,
  loaded,
  lookOf,
  onRender,
  memberExtras,
  sceneActors,
  settings,
  shift,
  state,
  titleFor,
  weekStart,
} from './core.js';
import { apf } from './travel.js';
import { andList } from './together-rules.js';
import { feedWith } from './pal-rules.js';
import { sceneLightHtml, sceneStyle } from './scene.js';

// each family member's colour (name tags, feed names, avatar rings), by the order their heroes were made
const MEMBER_C = ['#ff8a2a', '#8fc8ff', '#c49bff', '#62c96d', '#ff6b7a', '#f4c34f'];
const memberIds = () => Object.keys(chars).sort();
export const colourOf = id => MEMBER_C[Math.max(0, memberIds().indexOf(id)) % MEMBER_C.length];
const colourByName = n => {
  const id = memberIds().find(k => chars[k].name === n);
  return id ? colourOf(id) : 'var(--line)';
};
let famTab = 'feed';
let lastFeed = [];
// the newest family feed lines, for other screens (the Certificate printable)
export const feedItems = () => lastFeed;
// extra HTML under a feed line: feedExtra(line => html). A line is the feed document plus its id.
const feedExtras = [];
export const feedExtra = fn => feedExtras.push(fn);

function renderLog() {
  const ws = weekStart();
  const wkXP = state.log.filter(l => dkey(new Date(l.ts - shift())) >= ws).reduce((a, l) => a + l.xp, 0);
  $('logSum').textContent = `${wkXP} XP this week`;
  $('logList').innerHTML = logRows();
  if ($('famLog')) $('famLog').innerHTML = logRows();
  if ($('famLogSum')) $('famLogSum').textContent = `${wkXP} XP this week`;
}
function logRows() {
  return state.log.length
    ? state.log
        .slice(0, 80)
        .map(l => {
          const d = new Date(l.ts);
          return `<li>${spr(l.prof || 'board', 22, PROF[l.prof]?.c)}<div><div class="nm">${esc(l.t)}</div><div class="mt">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div></div><span class="xp">+${l.xp}${l.stars ? ` <span class="st">+${l.stars} ★</span>` : ''}</span></li>`;
        })
        .join('')
    : '<li><span></span><div class="empty">Your finished quests will be recorded here.</div><span></span></li>';
}
// the party banner (docs/UI-STYLE.md "Family + log"): every hero standing together in the region scene
function renderBanner() {
  const ids = memberIds();
  const heroes = ids
    .map(id => {
      const m = chars[id];
      // each hero's companion stands with them (the player's own plays its idle loop)
      return `<span class="fmember" style="--mc:${colourOf(id)}">${heroSvg(lookOf(id, m.look), 48, false)}<span class="ftag">${esc(m.name)} · ${Number(m.level) || 1}</span></span>${id === active ? sceneActors(48) : sceneActors(36, id)}`;
    })
    .join('');
  const ws = weekStart();
  const partyN = state.log.filter(l => l.party && dkey(new Date(l.ts - shift())) >= ws).length;
  $('famBanner').innerHTML =
    `<div class="scene famscene" style="${sceneStyle()}">${sceneLightHtml()}<div class="fparty">${heroes}</div><span class="pill whopill">Your party</span><div class="pills"><span class="a">➤ ${apf(state.map.ap)} AP</span></div></div>`;
  $('famBonus').innerHTML =
    `<img class="pix" src="art/icons/mugs.png" alt="" width="40" height="40"><div><div class="nm">Quests done together give everyone +${Math.round(+settings.partyPct || 0)}% XP${flag('together') ? ', and everyone who helped earns the reward' : ''}</div><div class="sub">Party quests this week</div></div><b class="fnum">${partyN}</b>`;
}
function setFamTab(t) {
  famTab = t;
  document.querySelectorAll('[data-fampane]').forEach(el => (el.hidden = el.dataset.fampane !== t));
  document.querySelectorAll('[data-famtab]').forEach(b => {
    const on = b.dataset.famtab === t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
}
function renderFamily() {
  if (!loaded) return;
  renderBanner();
  if (!document.querySelector('[data-famtab].on')) setFamTab(famTab);
  if (famTab === 'log' && flag('onemenu')) setFamTab('feed'); // it is Me > Log then
  renderFeed(lastFeed);
  const list = Object.entries(chars).sort((a, b) => (b[1].xp || 0) - (a[1].xp || 0));
  $('party').innerHTML =
    list
      .map(
        ([id, m]) =>
          `<div class="member" style="--mc:${colourOf(id)}">${heroSvg(lookOf(id, m.look), 30)}<div><div class="nm">${esc(m.name)}${id === active ? ' (playing)' : ''}${m.email ? '' : ' · no login'}</div><div class="mt">${esc(titleFor(contentLv(m.level)))} · ${Number(m.xp) || 0} XP</div></div><span class="lvb">Lv ${Number(m.level) || 1}</span></div>${memberExtras(id)}`,
      )
      .join('') || '<p class="empty">No one here yet.</p>';
}
// who a line is about: its hero, and whoever did the quest with them (plan 70)
function feedNames(f) {
  const names = [
    `<b class="fname">${esc(f.name)}</b>`,
    ...feedWith(f, chars).map(id => `<b class="fname" style="--mc:${colourOf(id)}">${esc(chars[id].name)}</b>`),
  ];
  return andList(names);
}
function renderFeed(items) {
  lastFeed = items;
  $('feed').innerHTML = items.length
    ? items
        .map(f => {
          const d = new Date(f.ts);
          return `<li style="--mc:${colourByName(f.name)}"><span class="favatar">${heroSvg(lookOf(f.cid, f.look), 28)}</span><div><div class="nm">${feedNames(f)} ${esc(feedWords(f.t, f.xp))}</div><div class="mt">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div>${feedExtras.map(fn => fn(f)).join('')}</div><span class="xp">${f.xp ? '+' + Number(f.xp) : ''}</span></li>`;
        })
        .join('')
    : '<li><span></span><div class="empty">Family quests will show up here.</div><span></span></li>';
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  listen(
    'the family feed',
    () => query(collection(fs, 'feed'), orderBy('ts', 'desc'), limit(40)),
    s => {
      try {
        renderFeed(s.docs.map(d => ({ ...d.data(), id: d.id })));
      } catch (e) {
        console.error(e);
      }
    },
  );
  onRender(renderLog, { view: ['family', 'log'] });
  $('famTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-famtab]');
    if (b) setFamTab(b.dataset.famtab);
  });
  onRender(renderFamily, { view: 'family' });
}
