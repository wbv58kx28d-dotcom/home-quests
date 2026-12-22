// Home Quests: parent tools (docs/plans/18-parent-tools.md). Level gifts on the Me tab and in the level-up toast
// (switch `levelgifts`), built-in dailies per hero in Admin (`dailyoff`), and the first-run tour with a
// "How it works" page (`tour`). The Treasure Shop half of level gifts is in treasure.js; "Make one like it" in
// creator.js and board.js; the good next quest line in board.js.
import { addDoc, collection, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { heroDue } from './herostart.js';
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
import { tourKey, tourSteps } from './tour-rules.js';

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
// A spotlight walk over the real menu: the screen dims and one tab (or the Star count, or the first quest)
// is lit up with a short bubble beside it. Steps come from tour-rules.js; the menu's tabs are read from the
// phone tab bar (its hidden flags say which tabs this hero has, even when a wide screen shows the text row).
let step = 0,
  steps = [],
  tourTimer = 0;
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
// the menu as this hero sees it, in order
const menuTabs = () =>
  [...document.querySelectorAll('#tabbar > a, #tabbar > button')]
    .filter(x => !x.hidden)
    .map(x => (x.id === 'tbMore' ? 'more' : x.getAttribute('href')?.slice(1)))
    .filter(Boolean);
const shown = el => {
  if (!el || el.hidden) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};
// the thing to light up for a step: the first of its places that is on screen
function spotEl(spot) {
  const q =
    spot === 'more'
      ? ['#tbMore', '#nav']
      : spot === 'stars'
        ? ['#purse .s', '#chips .s']
        : spot === 'first'
          ? isKid()
            ? ['#kidBoard button.krow', '#kidBoard .krow']
            : ['#dailies .q', '#v-board .q']
          : spot
            ? [`#tabbar a[href="#${spot}"]`, `#nav a[href="#${spot}"]`]
            : [];
  for (const sel of q) {
    const el = [...document.querySelectorAll(sel)].find(shown);
    if (el) return el;
  }
  return null;
}
const spotBox = () => {
  let d = $('tourSpot');
  if (d) return d;
  d = document.createElement('div');
  d.id = 'tourSpot';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-labelledby', 'tourT');
  document.body.append(d);
  return d;
};
const tourOn = () => !!$('tourSpot')?.classList.contains('on');
function endTour() {
  const d = $('tourSpot');
  if (d) {
    d.classList.remove('on');
    d.innerHTML = '';
  }
  document.body.classList.remove('touron');
}
// where the bubble goes: under the lit-up thing if it is in the top half of the screen, else over it
function place() {
  const d = $('tourSpot');
  if (!d || !tourOn()) return;
  const hole = d.querySelector('.tshole'),
    card = d.querySelector('.tscard'),
    el = spotEl(steps[step]?.[4]);
  card.style.top = card.style.bottom = '';
  if (!el) {
    hole.hidden = true;
    d.classList.add('mid');
    return;
  }
  d.classList.remove('mid');
  hole.hidden = false;
  const r = el.getBoundingClientRect(),
    pad = 6,
    vh = innerHeight,
    // kept on screen: a tab at the very edge would lose its outline
    x0 = Math.max(2, r.left - pad),
    x1 = Math.min(document.documentElement.clientWidth - 2, r.right + pad),
    y0 = Math.max(2, r.top - pad),
    y1 = Math.min(vh - 2, r.bottom + pad);
  Object.assign(hole.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
  if (r.top + r.height / 2 > vh / 2) card.style.bottom = vh - r.top + pad + 12 + 'px';
  else card.style.top = r.bottom + pad + 12 + 'px';
}
function showStep(n) {
  step = Math.max(0, Math.min(steps.length - 1, n));
  const [p, t, line, , spot] = steps[step],
    last = step === steps.length - 1;
  const d = spotBox();
  d.innerHTML = `<div class="tshole" hidden></div><div class="tscard" aria-live="polite"><header>${pic(p, 32)}<h2 id="tourT">${esc(t)}</h2><button type="button" class="ghost mini" data-tour="skip">Skip</button></header><p class="tourline">${esc(line)}</p><div class="tourdots" aria-label="Step ${step + 1} of ${steps.length}">${steps.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div><div class="foot">${step ? '<button type="button" class="ghost" data-tour="back">Back</button>' : '<span></span>'}<button type="button" class="go" data-tour="${last ? 'done' : 'next'}">${last ? "Let's go!" : 'Next'}</button></div></div>`;
  d.classList.add('on');
  document.body.classList.add('touron');
  // the first quest may be below the fold: bring it into view before lighting it up
  const el = spotEl(spot);
  if (el && spot === 'first') el.scrollIntoView({ block: 'center' });
  place();
  requestAnimationFrame(place);
  d.querySelector('[data-tour="next"],[data-tour="done"]')?.focus();
}
function startTour() {
  ov.classList.remove('on');
  if ((location.hash || '#board') !== '#board') location.hash = '#board';
  steps = tourSteps(isKid(), menuTabs());
  markSeen(active);
  // after the board has drawn (fastdraw draws the screen on its route)
  setTimeout(() => showStep(0), 80);
}
// something else is on top: the Who's playing picker, a dialog, the town, a battle or cook mode
const busy = () =>
  heroDue() ||
  document.body.classList.contains('whoon') ||
  ov.classList.contains('on') ||
  tourOn() ||
  ['town', 'battle', 'cookOv'].some(id => $(id) && !$(id).hidden);
// a hero who hasn't seen the tour on this device gets it once nothing else is showing
function maybeTour() {
  if (tourTimer || !flag('tour') || !active || lab || seen(active)) return;
  tourTimer = setTimeout(() => {
    tourTimer = 0;
    if (flag('tour') && active && !lab && !seen(active) && !busy()) startTour();
  }, 600);
}
function renderHelp() {
  const sec = $('v-help');
  if (!sec) return;
  sec.innerHTML = `<div class="card"><header><h2>How it works</h2></header><div class="body"><div class="howgrid">${tourSteps(
    isKid(),
    menuTabs(),
  )
    .slice(0, -1)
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
  onLoadChar(maybeTour);
  onRender(maybeTour);
  addEventListener('resize', place);
  addEventListener('scroll', place, { passive: true });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && tourOn()) endTour();
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-giftmove]')) return void moveOld();
    const t = e.target.closest('[data-tour]');
    if (t) {
      const k = t.dataset.tour;
      if (k === 'done' || k === 'skip') endTour();
      else if (k === 'again') startTour();
      else showStep(step + (k === 'next' ? 1 : -1));
    }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset?.doff) dailyToggle(e.target);
  });
}
