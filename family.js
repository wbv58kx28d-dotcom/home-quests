// Home Quests: the family views: Party, the family feed and the adventure log.
import { collection, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $, dkey, esc } from './util.js';
import { active, chars, fs, listen, loaded, onRender, shift, state, titleFor, weekStart } from './core.js';

function renderLog() {
  const ws = weekStart();
  const wkXP = state.log.filter(l => dkey(new Date(l.ts - shift())) >= ws).reduce((a, l) => a + l.xp, 0);
  $('logSum').textContent = `${wkXP} XP this week`;
  $('logList').innerHTML = state.log.length
    ? state.log
        .slice(0, 80)
        .map(l => {
          const d = new Date(l.ts);
          return `<li>${spr(l.prof || 'board', 22, PROF[l.prof]?.c)}<div><div class="nm">${esc(l.t)}</div><div class="mt">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div></div><span class="xp">+${l.xp}${l.stars ? ` <span class="st">+${l.stars} ★</span>` : ''}</span></li>`;
        })
        .join('')
    : '<li><span></span><div class="empty">Your finished quests will be recorded here.</div><span></span></li>';
}
function renderFamily() {
  if (!loaded) return;
  const list = Object.entries(chars).sort((a, b) => (b[1].xp || 0) - (a[1].xp || 0));
  $('party').innerHTML =
    list
      .map(
        ([id, m]) =>
          `<div class="member">${heroSvg(m.look, 30)}<div><div class="nm">${esc(m.name)}${id === active ? ' (playing)' : ''}${m.email ? '' : ' · no login'}</div><div class="mt">${esc(titleFor(m.level))} · ${Number(m.xp) || 0} XP</div></div><span class="lvb">Lv ${Number(m.level) || 1}</span></div>`,
      )
      .join('') || '<p class="empty">No one here yet.</p>';
}
function renderFeed(items) {
  $('feed').innerHTML = items.length
    ? items
        .map(f => {
          const d = new Date(f.ts);
          return `<li>${heroSvg(f.look, 20)}<div><div class="nm">${esc(f.name)} ${f.xp ? 'finished' : ''} ${esc(f.t)}</div><div class="mt">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div></div><span class="xp">${f.xp ? '+' + Number(f.xp) : ''}</span></li>`;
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
        renderFeed(s.docs.map(d => d.data()));
      } catch (e) {
        console.error(e);
      }
    },
  );
  onRender(renderLog);
  onRender(renderFamily);
}
