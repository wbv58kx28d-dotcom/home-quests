// Home Quests: parent tools (docs/plans/18-parent-tools.md). Level gifts on the Me tab and in the level-up toast
// (switch `levelgifts`), built-in dailies per hero in Admin (`dailyoff`), and the first-run tour with a
// "How it works" page (`tour`). The Treasure Shop half of level gifts is in treasure.js; "Make one like it" in
// creator.js and board.js; the good next quest line in board.js.
import { addDoc, collection, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  addView,
  adminCard,
  afterAward,
  chars,
  feature,
  flag,
  fs,
  isKid,
  isOwner,
  lab,
  loaded,
  onLoadChar,
  onRender,
  render,
  save,
  state,
  toast,
} from './core.js';
import { giftLevel, giftsUnlocked, lvlFrom } from './rules.js';
import { shopFor } from './treasure.js';
import { mo, ov } from './board.js';
import { tourFor, tourKey } from './tour-rules.js';

// ---------- level gifts ----------
const giftsOn = () => flag('levelgifts');
const myGifts = () =>
  shopFor(active)
    .filter(i => giftLevel(i))
    .sort((a, b) => giftLevel(a) - giftLevel(b));
function levelCard() {
  const box = $('rewards'),
    form = $('rwForm');
  if (!box || !loaded) return;
  if (form) form.hidden = giftsOn() && isKid();
  if (!giftsOn()) return;
  const L = lvlFrom(state.xp).l,
    gifts = myGifts();
  const rows = gifts
    .map(
      i =>
        `<div class="q lvrow${L >= giftLevel(i) ? ' got' : ''}"><span class="lvnum">${L >= giftLevel(i) ? '✓' : giftLevel(i)}</span><div><div class="nm">${esc(i.icon || '🎁')} ${esc(i.name)}</div><div class="mt">${L >= giftLevel(i) ? 'Unlocked: ask for it in the Treasure Shop' : 'Level ' + giftLevel(i)}${+i.cost ? ` · ★ ${+i.cost}` : ''}</div></div></div>`,
    )
    .join('');
  const old = state.rewards.length;
  box.insertAdjacentHTML(
    'afterbegin',
    `<div class="sub" style="margin-bottom:6px">${rows ? 'Gifts a grown-up set for your levels:' : isKid() ? 'A grown-up can set gifts for your levels in Admin.' : "Gifts for this hero's levels go in Admin, under Treasure Shop, with a level."}</div>${rows}${old && rows ? '<div class="sub" style="margin:8px 0 6px">Your own:</div>' : ''}`,
  );
  if (old && isOwner && !isKid() && !lab)
    box.insertAdjacentHTML(
      'beforeend',
      `<div class="row" style="margin-top:8px"><button class="ghost mini" data-giftmove>Move these to the Treasure Shop</button><span class="sub">Each becomes a ★ 0 gift for ${esc(chars[active]?.name || 'this hero')} at its level.</span></div>`,
    );
}
async function moveOld() {
  if (!isOwner || isKid() || lab || !state.rewards.length) return;
  const list = state.rewards.slice(),
    cid = active;
  try {
    for (const r of list)
      await addDoc(collection(fs, 'shop'), {
        icon: '🎁',
        name: String(r.t || 'A gift').slice(0, 80),
        cost: 0,
        lvl: Math.max(1, Math.min(60, Math.round(+r.lvl) || 1)),
        limit: '',
        for: cid,
        active: true,
        at: Date.now(),
      });
  } catch (err) {
    return toast('Could not move them: ' + (err.code || 'error'));
  }
  if (active !== cid) return;
  state.rewards = [];
  save();
  render();
  toast(`Moved ${list.length} level reward${list.length > 1 ? 's' : ''} to the Treasure Shop`);
}

// ---------- built-in dailies per hero ----------
const BUILTIN = () => [...DAILY.map(d => [d.id, d.n]), ['d-road', 'Road quest']];
function dailyAdmin(body) {
  if (!flag('dailyoff')) {
    body.innerHTML =
      '<p class="sub">Turn on "Dailies per hero" under Features to choose which built-in dailies each hero gets.</p>';
    return;
  }
  if (body.contains(document.activeElement)) return;
  const list = BUILTIN();
  body.innerHTML = `<p class="sub">Untick a daily to take it off that hero's board. Dailies you make in the Quest Creator are not changed here.</p>
  <table class="dofft"><thead><tr><th>Hero</th>${list.map(([, n]) => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${Object.entries(
    chars,
  )
    .map(([id, c]) => {
      const off = [].concat(c.dailyOff || []);
      return `<tr><td>${esc(c.name || id)}</td>${list
        .map(
          ([d, n]) =>
            `<td><input type="checkbox" data-doff="${esc(id)}:${esc(d)}" ${off.includes(d) ? '' : 'checked'} aria-label="${esc(n)} for ${esc(c.name || id)}"></td>`,
        )
        .join('')}</tr>`;
    })
    .join('')}</tbody></table>`;
}
function dailyToggle(t) {
  const [id, d] = t.dataset.doff.split(':');
  const c = chars[id];
  if (!c || !isOwner) return;
  const off = new Set([].concat(c.dailyOff || []));
  if (t.checked) off.delete(d);
  else off.add(d);
  const next = [...off];
  c.dailyOff = next; // drawn at once; the chars listener brings the saved copy back
  render();
  updateDoc(doc(fs, 'chars', id), { dailyOff: next })
    .then(() => toast('Saved'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}

// ---------- tour and How it works ----------
let step = 0;
const seen = cid => {
  try {
    return !!localStorage.getItem(tourKey(cid));
  } catch {
    return true;
  }
};
const markSeen = cid => {
  try {
    localStorage.setItem(tourKey(cid), '1');
  } catch {
    /* private mode: it shows again next time */
  }
};
const pic = (f, sz) => `<img class="pix" src="art/${esc(f)}" alt="" width="${sz}" height="${sz}">`;
function showTour(from = 0) {
  const cards = tourFor(isKid());
  step = Math.max(0, Math.min(cards.length - 1, from));
  const [p, t, line] = cards[step];
  mo.innerHTML = `<header>${pic(p, 32)}<h2>${esc(t)}</h2><button class="ghost" data-close data-tourskip>Skip</button></header><div class="body tourb"><div class="tourpic">${pic(p, 96)}</div><p class="tourline">${esc(line)}</p><div class="tourdots" aria-label="Card ${step + 1} of ${cards.length}">${cards.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div></div><div class="foot">${step ? '<button class="ghost" data-tour="back">Back</button>' : '<span></span>'}<button class="go" data-tour="${step === cards.length - 1 ? 'done' : 'next'}">${step === cards.length - 1 ? "Let's go!" : 'Next'}</button></div>`;
  ov.classList.add('on');
  markSeen(active);
}
function renderHelp() {
  const sec = $('v-help');
  if (!sec) return;
  sec.innerHTML = `<div class="card"><header><h2>How it works</h2></header><div class="body"><div class="howgrid">${tourFor(
    isKid(),
  )
    .map(
      ([p, t, line, more]) =>
        `<div class="howit">${pic(p, 48)}<div><b>${esc(t)}</b><p>${esc(line)}</p><p class="sub">${esc(more)}</p></div></div>`,
    )
    .join(
      '',
    )}</div><div class="row" style="margin-top:12px"><button class="go" data-tour="again">Show the tour again</button></div></div></div>`;
}

export function init() {
  feature('levelgifts', 'Level gifts: Treasure Shop rewards that unlock at a level');
  feature('dailyoff', 'Dailies per hero: switch built-in dailies off for one hero');
  feature('templates', 'Make one like it: copy a finished quest with harder steps');
  feature('nextquest', 'Good next quest: a pick at the top of your quests');
  feature('tour', 'Tour: a first-run tour and a How it works page');
  onRender(levelCard, { view: 'character' });
  afterAward(ctx => {
    if (!giftsOn() || ctx.quiet) return;
    const to = lvlFrom(state.xp).l,
      from = lvlFrom(state.xp - (+ctx.xp || 0)).l;
    if (to <= from) return;
    const g = giftsUnlocked(shopFor(active), from, to);
    if (g.length) ctx.notes.push('New in the Treasure Shop: ' + g.map(i => i.name).join(', '));
  });
  adminCard('aDailyOff', 'Built-in dailies', dailyAdmin);
  addView('help', 'How it works');
  onRender(() => {
    const a = document.querySelector('#nav a[href="#help"]');
    if (a) a.hidden = !flag('tour');
    if (flag('tour')) renderHelp();
  });
  onLoadChar(cid => {
    if (flag('tour') && cid && !seen(cid) && !lab) setTimeout(() => cid === active && !seen(cid) && showTour(0), 600);
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-giftmove]')) return void moveOld();
    const t = e.target.closest('[data-tour]');
    if (t) {
      const k = t.dataset.tour;
      if (k === 'done') ov.classList.remove('on');
      else showTour(k === 'again' ? 0 : step + (k === 'next' ? 1 : -1));
    }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset?.doff) dailyToggle(e.target);
  });
}
