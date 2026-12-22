// Home Quests: Quest boards (docs/plans/46-quest-boards.md, switch `questboards`).
// One screen for everything on a hero's board. Pick a hero (or the Household), pick a day, and see that board
// by quest type; every row has the same switch, Stars and Edit, whatever made it (a tick list, a built-in, the
// chore library, a quest someone made). "+ Add" opens one catalogue that says when a chore is already on the
// board under another name. With the switch on this takes the place of the Quick chore and Chore library cards
// and the quest list on the Quest Creator, and of Admin's Quests, Built-in dailies and Routines cards.
import { SHORT_MIN, STAR_MAX, capCfg } from './rules.js';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  addView,
  chars,
  feature,
  flag,
  fs,
  gameDay,
  isKid,
  isOwner,
  lab,
  loaded,
  lookOf,
  me,
  onRender,
  ownCid,
  profile,
  quests,
  render,
  setSettings,
  settings,
  stars,
  state,
  toast,
} from './core.js';
import { STAR_BUILTIN } from './admin.js';
import { startNew } from './creator.js';
import { chmonCard } from './chmon.js';
import { FREQ, TYPES } from './questtypes-rules.js';
import { ROUTINES, ROUTINE_MAX, allItems, customId, customPut, isCustom, setCustom } from './routines-rules.js';
import { MOVES, buildsTxt } from './builds-rules.js';
import { DAY_LETTER, DAY_NAME, cleanDays, libDraft, libEntry, libView, weekdayOf } from './chorelib-rules.js';
import { whoOf, whoOptions, whoSave } from './questkit-rules.js';
import { routineSave } from './routines-rules.js';
import {
  HOUSE,
  SRC,
  boardRows,
  boardSum,
  bySkill,
  byType,
  catalogue,
  dailyOffNext,
  doubles,
  forDay,
  offRows,
  ownDraft,
  rowMeta,
  tickSwitch,
} from './questboards-rules.js';

const on_ = () => flag('questboards');
const grownUp = () => !isKid();
// read fresh each time: a family can add its own ticks (plan 48)
const itemOf = id => allItems().find(i => i[0] === id);
const ITEM_WORDS = new Proxy({}, { get: (_, id) => itemOf(id)?.[1] });
const ITEM_EMOJI = new Proxy({}, { get: (_, id) => itemOf(id)?.[2] });

// what the screen is showing: the hero, the day chip ('' all, 'today' or a weekday 0..6), the row being edited,
// the catalogue (a phone shows it in the board's place), its search and type, and the small "make my own" form
const ui = { hero: '', day: '', edit: '', cat: false, q: '', ct: '', open: new Set(), make: null, del: '' };

// ---------- the data ----------
const heroIds = () =>
  Object.keys(chars).sort(
    (a, b) =>
      (chars[b]?.kid ? 1 : 0) - (chars[a]?.kid ? 1 : 0) || String(chars[a]?.name).localeCompare(String(chars[b]?.name)),
  );
function heroNow() {
  if (ui.hero !== HOUSE && !chars[ui.hero]) {
    // a grown-up most often opens this for a kid's board; otherwise their own
    ui.hero = (isOwner && heroIds().find(id => chars[id]?.kid)) || (chars[active] ? active : heroIds()[0] || HOUSE);
  }
  return ui.hero;
}
const heroName = h => (h === HOUSE ? 'the Household' : String(chars[h]?.name || 'this hero'));
const rowsNow = () =>
  boardRows(heroNow(), {
    chars,
    quests: Object.values(quests).sort((a, b) => (+a.at || 0) - (+b.at || 0)),
    hidden: settings.hideStarters || [],
    flag,
    starter: STARTER,
    kidStarter: KID_STARTER,
    daily: DAILY,
    meUid: me?.uid,
    ownCid,
  });
const capOf = () => (flag('starcap') ? capCfg(settings).cap : 0);
const wdNow = () => (ui.day === '' ? null : ui.day === 'today' ? weekdayOf(gameDay()) : +ui.day);
// who may flip a row: the admin anything; another grown-up a quest they made
const canSwitch = r => (isOwner && grownUp()) || (r.kind === 'own' && quests[r.id]?.uid === me?.uid);

// ---------- pieces ----------
const sw = (r, label) =>
  `<button type="button" class="qbsw${r.on ? ' on' : ''}" role="switch" aria-checked="${r.on}" data-qbsw="${esc(r.key)}" aria-label="${esc(label)}"${canSwitch(r) ? '' : ' disabled'}><i></i></button>`;
// a tick list's Stars may follow its ticks (switch `starsize`), so they are read for the hero on screen
const starsOf = k => stars(k, ui.hero === HOUSE ? undefined : ui.hero);
const starBox = (k, label) =>
  isOwner && grownUp()
    ? `<span class="starin qbst">★<input type="number" min="0" max="${STAR_MAX}" step="1" data-astars="${esc(k)}" value="${starsOf(k)}" aria-label="Stars for ${esc(label)}"></span>`
    : `<span class="qbst qbstro">★ ${starsOf(k)}</span>`;
const dayChips = (sel, attr) =>
  DAY_LETTER.map(
    (l, i) =>
      `<button type="button" class="clday${sel.includes(i) ? ' on' : ''}" ${attr}="${i}" aria-pressed="${sel.includes(i)}" aria-label="${DAY_NAME[i]}">${l}</button>`,
  ).join('');

// the small editor under a row
function editHtml(r) {
  const owner = isOwner && grownUp();
  if (r.kind === 'tick') {
    const R = ROUTINES.find(x => x.k === r.k);
    const full = r.items.length >= ROUTINE_MAX;
    const delBtn = item =>
      owner && isCustom(item)
        ? ui.del === 'tick:' + item
          ? `<button type="button" class="mini danger" data-qbtickdel="${item}">Tap again: gone from every list</button>`
          : `<button type="button" class="linkish qbtickx" data-qbtickdel="${item}" aria-label="Delete the tick ${esc(ITEM_WORDS[item] || '')}">Delete</button>`
        : '';
    const listForm =
      owner && r.custom
        ? `<form class="qbown" data-qblistform="${esc(r.k)}"><input name="e" class="qbemo" maxlength="4" value="${esc(R.icon)}" aria-label="Picture (an emoji)"><input name="n" maxlength="40" value="${esc(R.n)}" aria-label="Routine name"><button class="ghost mini">Rename</button>${
            ui.del === 'list:' + r.k
              ? `<button type="button" class="mini danger" data-qblistdel="${esc(r.k)}">Tap again to delete this routine</button>`
              : `<button type="button" class="ghost mini" data-qblistdel="${esc(r.k)}">Delete routine</button>`
          }</form>`
        : '';
    return `<div class="qbedit"><p class="sub">Tick what belongs in ${esc(r.n)} for ${esc(heroName(ui.hero))}, up to ${ROUTINE_MAX}. It pays its Stars when every box is ticked that day.</p><div class="rtpick">${R.items
      .map(
        item =>
          `<span class="qbtick"><label><input type="checkbox" data-rtset="${esc(ui.hero)}:${r.k}:${item}" ${r.items.includes(item) ? 'checked' : full ? 'disabled' : ''}${owner ? '' : ' disabled'}> <span aria-hidden="true">${ITEM_EMOJI[item] || ''}</span> ${esc(ITEM_WORDS[item] || item)}</label>${delBtn(item)}</span>`,
      )
      .join('')}</div>${
      owner
        ? `<form class="qbown" data-qbtickform="${esc(r.k)}"><input name="e" class="qbemo" maxlength="4" placeholder="🙂" aria-label="Picture (an emoji)"><input name="n" maxlength="60" placeholder="Your own tick, like Practise piano" aria-label="Your own tick"><button class="go mini">Add tick</button></form><p class="sub">A tick you add can be picked in every routine, for every hero.</p>`
        : ''
    }${listForm}</div>`;
  }
  if (r.kind === 'bdaily')
    return `<div class="qbedit"><p class="sub">A built-in daily. The switch takes it off ${esc(heroName(ui.hero))}'s board only; its Stars are the same for everyone.</p></div>`;
  if (r.kind === 'builtin')
    return `<div class="qbedit"><p class="sub">A built-in quest. The switch hides it for ${esc(r.everyone)}, and its Stars are the same for ${esc(r.everyone)}.</p>${
      owner && flag('questkit')
        ? `<button type="button" class="ghost mini" data-qkbuilt="${esc(r.id)}">Make my own version to change it</button>`
        : ''
    }</div>`;
  const q = quests[r.id];
  if (!q) return '';
  const mine = owner || q.uid === me?.uid;
  if (!mine) return `<div class="qbedit"><p class="sub">Made by ${esc(q.by || 'someone else')}.</p></div>`;
  const single = q.type !== 'chain';
  const who = owner
    ? `<label class="qbf">Who it's for<select name="who">${whoOptions(chars, active)
        .map(
          ([v, l]) =>
            `<option value="${esc(v)}" ${(ui.editVals?.who ?? whoOf(q, active)) === v ? 'selected' : ''}>${esc(l)}</option>`,
        )
        .join('')}</select></label>`
    : '';
  const days = cleanDays(q.days);
  const del =
    ui.del === q.id
      ? `<button type="button" class="mini danger" data-qbdel="${esc(q.id)}">Tap again to delete for good</button>`
      : `<button type="button" class="ghost mini" data-qbdel="${esc(q.id)}">Delete</button>`;
  return `<form class="qbedit" data-qbform="${esc(q.id)}">
  ${single ? `<label class="qbf">Name<input name="n" maxlength="120" value="${esc(ui.editVals?.n ?? q.n)}"></label>` : ''}
  ${who}
  ${single ? `<label class="qbf qbmin">Minutes<input name="min" type="number" min="5" max="240" value="${Number(ui.editVals?.min ?? q.steps?.[0]?.min) || 15}"></label>` : ''}
  ${
    q.type === 'daily' || q.type === 'repeat'
      ? `<div class="cldays"><span class="cldayslbl">Which days</span>${dayChips(ui.editDays ?? days, 'data-qbeday')}<span class="sub">${(ui.editDays ?? days).length ? 'Shows on these days only' : 'Every day'}</span></div>`
      : ''
  }
  <div class="qbbtns">${single || owner ? '<button class="go mini">Save</button>' : ''}<button type="button" class="ghost mini" data-editq="${esc(q.id)}">${single ? 'Skill, difficulty and more' : 'Edit the steps'}</button>${del}</div></form>`;
}
function rowHtml(r, dbl) {
  const P = PROF[r.prof];
  const open = ui.edit === r.key;
  const warn = dbl[r.key] ? `<div class="qbwarn">Same thing as ${esc(dbl[r.key])}</div>` : '';
  return `<div class="qbrow${r.on ? '' : ' off'}${open ? ' open' : ''}" data-qbrow="${esc(r.key)}">${sw(r, `${r.n}: on ${heroName(ui.hero)}'s board`)}
  <div class="qbtx"><div class="nm">${esc(r.n)}</div><div class="mt"><span class="qbsrc ${r.src}">${SRC[r.src]}</span> ${esc(rowMeta(r, ITEM_WORDS))}${P && r.type === 'chain' ? ' · ' + esc(P.n) : ''}${flag('starsize') && r.type === 'rep' && r.min <= SHORT_MIN ? ' · Stars once a day' : ''}</div>${warn}</div>
  ${starBox(r.starKey, r.n)}<button type="button" class="ghost mini qbed" data-qbedit="${esc(r.key)}" aria-expanded="${open}">${open ? 'Close' : 'Edit'}</button></div>${open ? editHtml(r) : ''}`;
}
const TYPE_ID = { daily: 'daily', rep: 'rep', chain: 'chain' };
// a routine of your own: a new tick list the family names (owner, with the `routines` switch on)
const newListHtml = () =>
  !(isOwner && grownUp() && flag('routines'))
    ? ''
    : ui.newList
      ? `<form class="qbown" data-qbnewlistform><input name="e" class="qbemo" maxlength="4" placeholder="📋" aria-label="Picture (an emoji)"><input name="n" maxlength="40" placeholder="New routine, like After school" aria-label="New routine name"><button class="go mini">Create</button><button type="button" class="ghost mini" data-qbnewlist="0">Cancel</button></form>`
      : `<button type="button" class="ghost mini" data-qbnewlist="1">+ New routine</button>`;
function typeCard(g, dbl, wd) {
  const T = TYPES[TYPE_ID[g.type]];
  const body =
    g.type === 'rep'
      ? bySkill(g.rows)
          .map(
            s =>
              `<h3 class="qtsub">${esc(PROF[s.prof]?.n || 'Other')} <span>${s.rows.length}</span></h3>${s.rows.map(r => rowHtml(r, dbl)).join('')}`,
          )
          .join('')
      : g.rows.map(r => rowHtml(r, dbl)).join('');
  const shut = ui.open.has('shut:' + g.type);
  return `<details class="card cfold qtcard qbcard" id="qbT-${g.type}" data-qbtype="${g.type}"${shut ? '' : ' open'}><summary><img class="pix" src="${T[2]}" alt="" width="32" height="32"><div class="qthead"><h2>${esc(T[0])}</h2><div class="qtpays"><span class="qtfreq">${FREQ[TYPE_ID[g.type]]}</span></div></div><span class="badge${g.on ? ' qtdue' : ''}">${g.on} on</span></summary><div class="body">${
    body || `<p class="empty">${wd === null ? 'Nothing here yet.' : 'Nothing on this day.'}</p>`
  }<div class="qbbtns qbfoot"><button type="button" class="ghost mini qbaddt" data-qbadd="${g.type === 'chain' ? '' : g.type}">+ Add to ${esc(T[0])}</button>${g.type === 'daily' ? newListHtml() : ''}</div></div></details>`;
}
// the quest types that come from a feature of their own: their Stars in one place
const OTHER = STAR_BUILTIN.filter(([k]) => !/^d-/.test(k));
const otherCard = () =>
  isOwner && grownUp()
    ? `<details class="card cfold qbcard qbother"${ui.open.has('other') ? ' open' : ''} data-qbtype="other"><summary><img class="pix" src="art/kid/lore.png" alt="" width="32" height="32"><div class="qthead"><h2>Other quest types</h2><div class="qtpays"><span class="sub">Reading, Lessons, Songbook, Recipes, Paths</span></div></div></summary><div class="body"><p class="sub">These come from their own screens and are switched on under Admin, Features. What each pays, for everyone:</p>${OTHER.map(([k, l]) => `<div class="qbrow"><div class="qbtx"><div class="nm">${esc(l)}</div></div>${starBox(k, l)}</div>`).join('')}</div></details>`
    : '';

function sideHtml() {
  const h = heroNow();
  const tile = (id, name, pic, sub) =>
    `<button type="button" class="qbhero${id === h ? ' on' : ''}" data-qbhero="${esc(id)}" aria-pressed="${id === h}">${pic}<b>${esc(name)}</b><span>${esc(sub)}</span></button>`;
  const list = isOwner ? heroIds() : heroIds().filter(id => id === active);
  return (
    `<div class="qbheroes">` +
    list
      .map(id =>
        tile(
          id,
          chars[id]?.name || 'Hero',
          typeof heroSvg === 'function' ? heroSvg(lookOf(id, chars[id]?.look), 40, false) : '',
          chars[id]?.kid ? 'kid' : id === active ? 'playing' : 'grown-up',
        ),
      )
      .join('') +
    tile(HOUSE, 'Household', '<img class="pix" src="art/kid/board.png" alt="" width="40" height="40">', 'shared') +
    `</div>`
  );
}
function mainHtml() {
  const all = rowsNow();
  const wd = wdNow();
  const rows = forDay(all, wd);
  const dbl = doubles(all);
  const groups = byType(rows);
  const sum = boardSum(wd === null ? all : rows, starsOf);
  const dayName = ui.day === 'today' ? 'Today' : wd === null ? '' : DAY_NAME[wd];
  const order = [1, 2, 3, 4, 5, 6, 0];
  const chips =
    `<div class="qbdays" role="group" aria-label="Which day to show"><span class="sub">Show</span>` +
    [['', 'Everything'], ['today', 'Today'], ...order.map(i => [String(i), DAY_NAME[i].slice(0, 3)])]
      .map(
        ([v, l]) =>
          `<button type="button" class="chip${ui.day === v ? ' on' : ''}" data-qbday="${v}" aria-pressed="${ui.day === v}">${l}</button>`,
      )
      .join('') +
    `</div>`;
  const nDbl = Object.keys(dbl).length;
  const line = `<div class="qbsum"><b>${dayName ? esc(dayName) + ':' : 'In all:'}</b> ${sum.n} quest${sum.n === 1 ? '' : 's'} on ${esc(heroName(ui.hero))}'s board · up to <b class="g">${sum.stars} ★</b> if each daily and repeatable is done once${capOf() && sum.stars > capOf() ? ` (the daily cap pays ${capOf()}, the rest becomes XP and gold)` : ''}${nDbl ? ` · <b class="w">${nDbl} doubled</b>` : ''}</div>`;
  const nav = `<div class="qbnav">${groups.map(g => `<a href="#boards" data-qbgo="${g.type}"><img class="pix" src="${TYPES[TYPE_ID[g.type]][2]}" alt="" width="22" height="22">${esc(TYPES[TYPE_ID[g.type]][0])}<b>${g.on} on</b></a>`).join('')}</div>`;
  return {
    main:
      chips +
      line +
      `<div class="qbcards">${chmonCard(ui.hero, all)}${groups.map(g => typeCard(g, dbl, wd)).join('')}${otherCard()}</div>`,
    nav,
  };
}

// ---------- the catalogue ----------
const HOW = [
  ['daily', 'Daily'],
  ['repeat', 'Any time'],
  ['once', 'Once'],
];
const MINS = [5, 10, 15, 30];
function makeHtml() {
  const m = ui.make;
  if (!m)
    return `<button type="button" class="qbmake" data-qbmake><div class="qbtx"><div class="nm">Make my own${ui.q ? `: "${esc(ui.q)}"` : ' quest'}</div><div class="mt">Name it, then pick how often, which days and how long</div></div><span class="go mini">Make</span></button>`;
  return `<form class="qbmake open" data-qbmakeform>
  <label class="qbf">Name<input name="n" maxlength="120" value="${esc(m.n)}" placeholder="Feed the cat"></label>
  <div class="qbrowf"><span class="qklbl">How often</span><span class="qbchips">${HOW.map(([v, l]) => `<button type="button" class="chip${m.how === v ? ' on' : ''}" data-qbhow="${v}" aria-pressed="${m.how === v}">${l}</button>`).join('')}</span></div>
  ${m.how === 'once' ? '' : `<div class="cldays"><span class="cldayslbl">Which days</span>${dayChips(m.days, 'data-qbmday')}<span class="sub">${m.days.length ? 'These days only' : 'Every day'}</span></div>`}
  <div class="qbrowf"><span class="qklbl">Minutes</span><span class="qbchips">${MINS.map(v => `<button type="button" class="chip${m.min === v ? ' on' : ''}" data-qbmin="${v}" aria-pressed="${m.min === v}">${v}</button>`).join('')}</span></div>
  <div class="qbrowf"><span class="qklbl">Skill</span><select name="prof">${Object.entries(PROF)
    .filter(([k]) => k !== 'iron')
    .map(([k, P]) => `<option value="${k}" ${m.prof === k ? 'selected' : ''}>${esc(P.n)}</option>`)
    .join('')}</select></div>
  <div class="qbbtns"><button class="go mini">Add to ${esc(heroName(ui.hero))}'s board</button><button type="button" class="ghost mini" data-qbfull>Steps and a boss: the full form</button><button type="button" class="ghost mini" data-qbmake="0">Cancel</button></div></form>`;
}
function catItem(e) {
  const meta = [
    e.type === 'daily' ? 'Daily' : 'Any time',
    e.days?.length ? DAY_NAME[e.days[0]] + 's' : '',
    `${e.min} min`,
    flag('builds') && e.st ? `builds ${buildsTxt(e.st)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const state_ = e.on
    ? `<div class="clon">On ${esc(heroName(ui.hero))}'s board</div>`
    : e.same
      ? `<div class="qbwarn">${esc(e.same)} already</div>`
      : '';
  return `<div class="clitem"><div class="cltxt"><div class="nm">${esc(e.n)}</div><div class="mt">${esc(meta)}</div>${state_}</div>${
    e.on
      ? `<span class="qbsw on" aria-hidden="true"><i></i></span>`
      : `<button type="button" class="ghost mini" data-qblib="${esc(e.id)}">Add</button>`
  }</div>`;
}
function catListHtml() {
  const rows = rowsNow();
  const kid = ui.hero !== HOUSE && !!chars[ui.hero]?.kid;
  const v = catalogue(
    libView({
      query: ui.q,
      favs: state.favs || [],
      kidOnly: kid && ui.kidOnly !== false,
      skip: flag('builds') ? [] : [MOVES],
    }),
    rows,
    {
      type: ui.ct,
    },
  );
  const off = offRows(rows, ui.q).filter(r => !ui.ct || r.type === ui.ct);
  const offBlock = off.length
    ? `<details class="clcat"${ui.q || ui.open.has('cat:off') ? ' open' : ''} data-qbcat="off"><summary><span class="clemo" aria-hidden="true">💤</span><b>Switched off for ${esc(heroName(ui.hero))}</b> <span class="sub">${off.length}</span></summary>${off
        .map(
          r =>
            `<div class="clitem"><div class="cltxt"><div class="nm">${esc(r.n)}</div><div class="mt"><span class="qbsrc ${r.src}">${SRC[r.src]}</span> ${esc(rowMeta(r, ITEM_WORDS))}</div></div>${sw(r, r.n)}</div>`,
        )
        .join('')}</details>`
    : '';
  const cats = v.cats
    .map(
      c =>
        `<details class="clcat" data-qbcat="${c.id}"${ui.q || ui.open.has('cat:' + c.id) ? ' open' : ''}><summary><span class="clemo" aria-hidden="true">${c.e}</span><b>${esc(c.n)}</b> <span class="sub">${c.items.length}</span></summary>${c.items.map(catItem).join('')}</details>`,
    )
    .join('');
  return (
    makeHtml() +
    offBlock +
    (cats || (offBlock ? '' : '<p class="empty">Nothing in the library matches that. Make your own above.</p>'))
  );
}
function catTopHtml() {
  const kid = ui.hero !== HOUSE && !!chars[ui.hero]?.kid;
  return `<input type="search" class="qksearch" data-qbq placeholder="Find a chore, or type a new one" aria-label="Find a chore, or type a new one" value="${esc(ui.q)}">
  <div class="qbdays">${[
    ['', 'All'],
    ['daily', 'Dailies'],
    ['rep', 'Repeatables'],
  ]
    .map(
      ([v, l]) =>
        `<button type="button" class="chip${ui.ct === v ? ' on' : ''}" data-qbct="${v}" aria-pressed="${ui.ct === v}">${l}</button>`,
    )
    .join(
      '',
    )}${kid ? `<label class="check qbkid"><input type="checkbox" data-qbkid ${ui.kidOnly !== false ? 'checked' : ''}> <span>Kid-friendly only</span></label>` : ''}</div>`;
}

// ---------- drawing ----------
let view = null;
const drawn = {};
// replace a part only when it changed, and not while someone is typing in it
function put(id, html) {
  const el = $(id);
  if (!el || drawn[id] === html) return;
  const a = document.activeElement;
  if (a && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox') return;
  el.innerHTML = html;
  drawn[id] = html;
}
function draw() {
  if (!view) return;
  const ok = on_() && grownUp() && loaded;
  if (!ok) {
    put(
      'qbRoot',
      `<div class="card"><div class="body"><p class="sub">${on_() ? 'Quest boards is for grown-ups.' : 'Turn on "Quest boards" under Admin, Features to use this screen.'}</p></div></div>`,
    );
    return;
  }
  if (!$('qbSide')) {
    drawn.qbRoot = '';
    $('qbRoot').innerHTML =
      `<div class="qbtitle"><h1 class="pghead">Quest boards</h1><button type="button" class="go mini" data-qbadd="">+ Add</button></div>
      <div class="qbgrid"><div class="qbcol qbleft"><div id="qbSide"></div><div id="qbNav"></div></div>
      <div class="qbcol" id="qbMain"></div>
      <div class="qbcol card qbcat" id="qbCat"><header><h2 id="qbCatTitle"></h2><button type="button" class="ghost mini qbdone" data-qbdone>Back to the board</button></header><div class="body"><div id="qbCatTop"></div><div id="qbCatList"></div></div></div></div>`;
    for (const k of ['qbSide', 'qbNav', 'qbMain', 'qbCatTop', 'qbCatList']) drawn[k] = '';
  }
  view.classList.toggle('qbadding', ui.cat);
  put('qbSide', sideHtml());
  const m = mainHtml();
  put('qbNav', m.nav);
  put('qbMain', m.main);
  $('qbCatTitle').textContent = `Add to ${heroName(ui.hero)}'s board`;
  put('qbCatTop', catTopHtml());
  put('qbCatList', catListHtml());
}
// the old doors: hidden while this screen is on (they come back when the switch goes off)
function hideOld() {
  const on = on_() && grownUp();
  const link = document.querySelector('#nav a[href="#boards"]');
  if (link) link.hidden = !on || document.body.classList.contains('kidlock');
  document.body.classList.toggle('qbon', on);
  if (!on) return;
  for (const id of ['cQuickCard', 'cLibCard']) if ($(id)) $(id).hidden = true;
  if (!$('qbBack')) {
    const a = document.createElement('a');
    a.id = 'qbBack';
    a.href = '#boards';
    a.className = 'qbback';
    a.textContent = '‹ Back to Quest boards';
    $('v-creator').prepend(a);
  }
  const cr = document.querySelector('#nav a[href="#creator"]');
  if (cr) cr.hidden = true;
}

// ---------- changing things ----------
const fail = err => toast('Could not save: ' + (err.code || 'error'));
function flip(key) {
  const r = rowsNow().find(x => x.key === key);
  if (!r || !canSwitch(r)) return;
  const want = !r.on;
  const said = () => toast(`${r.n}: ${want ? 'on' : 'off'}${r.kind === 'builtin' ? ' for ' + r.everyone : ''}`);
  if (lab) return toast('Test mode: this would change the real boards, so it is paused. Exit test mode first.');
  if (r.kind === 'tick' && want && r.custom) {
    // a routine the family made has no starter list: open it to tick what belongs in it
    ui.edit = r.key;
    toast(`Tick what belongs in ${r.n} for ${heroName(ui.hero)}`);
    return draw();
  }
  if (r.kind === 'tick') {
    const c = chars[ui.hero];
    const next = tickSwitch(c, r.k, want);
    c.routines = next; // drawn at once; the chars listener brings the saved copy back
    updateDoc(doc(fs, 'chars', ui.hero), { routines: next })
      .then(said)
      .catch(fail);
  } else if (r.kind === 'bdaily') {
    const c = chars[ui.hero];
    const next = dailyOffNext(c, r.id, want);
    c.dailyOff = next;
    updateDoc(doc(fs, 'chars', ui.hero), { dailyOff: next })
      .then(said)
      .catch(fail);
  } else if (r.kind === 'builtin') {
    const h = new Set(settings.hideStarters || []);
    want ? h.delete(r.id) : h.add(r.id);
    setSettings({ ...settings, hideStarters: [...h] });
    setDoc(doc(fs, 'meta', 'settings'), settings)
      .then(said)
      .catch(fail);
  } else {
    updateDoc(doc(fs, 'quests', r.id), { gone: !want })
      .then(said)
      .catch(fail);
  }
  render();
}
// a family's own ticks and routines live in meta/settings (rtItems, rtLists), so every hero and device has them
function saveCustom(more, done) {
  if (!isOwner) return;
  if (lab) return toast('Test mode: this would change the real boards, so it is paused. Exit test mode first.');
  setSettings({ ...settings, ...more });
  setCustom(settings.rtItems, settings.rtLists);
  setDoc(doc(fs, 'meta', 'settings'), settings)
    .then(() => done && toast(done))
    .catch(fail);
  render();
}
const emojiOf = (f, fallback) => f.e.value.trim() || fallback;
function addTick(f) {
  const n = f.n.value.trim();
  if (!n) return toast('Type the tick first.');
  const k = f.dataset.qbtickform;
  const id = customId();
  const e = emojiOf(f, '✅');
  f.n.value = f.e.value = '';
  document.activeElement?.blur?.();
  saveCustom({ rtItems: customPut(settings.rtItems, 'id', { id, n, e }) }, `Added the tick: ${n}`);
  // and tick it in this routine for the hero on screen, when there is room
  const c = chars[ui.hero];
  const ids = c ? ROUTINES.find(r => r.k === k)?.items.includes(id) && routineSave(c, k, id, true) : null;
  if (ids && ids[k].includes(id)) {
    c.routines = ids;
    updateDoc(doc(fs, 'chars', ui.hero), { routines: ids }).catch(fail);
    render();
  }
}
function addList(f) {
  const n = f.n.value.trim();
  if (!n) return toast('Give the routine a name first.');
  const k = customId();
  ui.newList = false;
  ui.edit = 'tick:' + k;
  saveCustom(
    { rtLists: customPut(settings.rtLists, 'k', { k, n, e: emojiOf(f, '📋') }) },
    `Made the routine: ${n}. Tick what belongs in it.`,
  );
}
// the fields that say who a new quest is for, from the hero tile
const whoFields = () => (ui.hero === HOUSE ? { scope: 'house' } : { scope: 'me', cid: ui.hero });
const skillOf = prof =>
  ui.hero === active || ui.hero === HOUSE ? state.skill?.[prof] : chars[ui.hero]?.state?.skill?.[prof];
async function addQuest(d, btn) {
  if (lab) return toast('Test mode: new quests would reach the whole family, so this is paused. Exit test mode first.');
  if (!d) return;
  const w = whoFields();
  const q = {
    uid: me.uid,
    cid: w.cid || active,
    by: profile.name,
    ...d,
    scope: w.scope,
    party: 0,
    gone: false,
    at: Date.now(),
  };
  if (btn) btn.disabled = true;
  try {
    await addDoc(collection(fs, 'quests'), q);
    toast(`Added to ${heroName(ui.hero)}'s board: ${d.n}`);
    return true;
  } catch (err) {
    toast('Could not add: ' + (err.code || 'error'));
  } finally {
    if (btn) btn.disabled = false;
  }
}
async function saveForm(f) {
  const q = quests[f.dataset.qbform];
  if (!q) return;
  const up = { edited: Date.now() };
  if (f.n) {
    const n = f.n.value.trim().slice(0, 120);
    if (!n) return toast('Give it a name first.');
    const min = Math.max(5, Math.min(240, Math.round(+f.min.value) || 15));
    up.n = n;
    up.steps = [{ ...q.steps[0], n, min }, ...q.steps.slice(1)];
  }
  if (f.who && f.who.value !== whoOf(q, active)) Object.assign(up, whoSave(f.who.value, active));
  if (ui.editDays && (q.type === 'daily' || q.type === 'repeat')) up.days = cleanDays(ui.editDays);
  try {
    await updateDoc(doc(fs, 'quests', q.id), up);
    ui.edit = '';
    ui.editDays = ui.editVals = null;
    toast('Saved: ' + (up.n || q.n));
    render();
  } catch (err) {
    fail(err);
  }
}

export function init() {
  feature(
    'questboards',
    "Quest boards: one screen for everything on a hero's board (tick lists, built-ins, library chores, your own), with the same switch, Stars and Edit on every row and one Add list. Takes the place of Quick chore, the Chore library card and Admin's quest cards",
  );
  view = addView('boards', 'Quest boards');
  view.innerHTML = '<div id="qbRoot"></div>';
  const link = document.querySelector('#nav a[href="#boards"]');
  if (link) link.hidden = true;
  onRender(hideOld);
  onRender(draw, { view: 'boards' });
  view.addEventListener('click', e => {
    const t = e.target;
    const D = t.closest('button, a, summary')?.dataset || {};
    if (D.qbhero !== undefined) {
      Object.assign(ui, { hero: D.qbhero, edit: '', editDays: null, editVals: null, kidOnly: undefined, del: '' });
    } else if (D.qbday !== undefined) ui.day = D.qbday;
    else if (D.qbsw !== undefined) return flip(D.qbsw);
    else if (D.qbedit !== undefined) {
      ui.edit = ui.edit === D.qbedit ? '' : D.qbedit;
      ui.editDays = ui.editVals = null;
      ui.del = '';
    } else if (D.qbadd !== undefined) {
      ui.cat = true;
      ui.ct = D.qbadd;
      setTimeout(() => $('qbCat')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 0);
    } else if (D.qbdone !== undefined) ui.cat = false;
    else if (D.qbct !== undefined) ui.ct = D.qbct;
    else if (D.qbgo !== undefined) {
      e.preventDefault();
      ui.open.delete('shut:' + D.qbgo);
      setTimeout(() => $('qbT-' + D.qbgo)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 0);
    } else if (D.qbeday !== undefined) {
      const q = quests[ui.edit.slice(4)];
      const f = view.querySelector('[data-qbform]');
      ui.editVals = { n: f?.n?.value, min: f?.min?.value, who: f?.who?.value };
      const cur = ui.editDays ?? cleanDays(q?.days);
      ui.editDays = cur.includes(+D.qbeday) ? cur.filter(x => x !== +D.qbeday) : cleanDays([...cur, +D.qbeday]);
    } else if (D.qbmake !== undefined) {
      ui.make =
        D.qbmake === '0'
          ? null
          : { n: ui.q, how: ui.ct === 'daily' ? 'daily' : 'repeat', days: [], min: 15, prof: 'hearth' };
    } else if (D.qbhow !== undefined) keepMake({ how: D.qbhow });
    else if (D.qbmin !== undefined) keepMake({ min: +D.qbmin });
    else if (D.qbmday !== undefined) {
      const d = ui.make.days;
      keepMake({ days: d.includes(+D.qbmday) ? d.filter(x => x !== +D.qbmday) : cleanDays([...d, +D.qbmday]) });
    } else if (D.qbfull !== undefined) {
      const n = view.querySelector('[data-qbmakeform] [name=n]')?.value.trim() || '';
      ui.make = null;
      startNew(ui.hero === HOUSE ? 'house' : ui.hero === active ? 'me' : 'hero:' + ui.hero);
      if (n) {
        $('cfName').value = n;
        $('cfName').dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    } else if (D.qblib !== undefined) {
      const en = libEntry(D.qblib);
      if (en) addQuest(libDraft(en, skillOf(en.prof)), t.closest('button'));
      return;
    } else if (D.qbnewlist !== undefined) ui.newList = D.qbnewlist === '1';
    else if (D.qbtickdel !== undefined) {
      if (ui.del !== 'tick:' + D.qbtickdel) ui.del = 'tick:' + D.qbtickdel;
      else {
        ui.del = '';
        return saveCustom({ rtItems: customPut(settings.rtItems, 'id', { id: D.qbtickdel, n: '' }) }, 'Tick deleted');
      }
    } else if (D.qblistdel !== undefined) {
      if (ui.del !== 'list:' + D.qblistdel) ui.del = 'list:' + D.qblistdel;
      else {
        ui.del = ui.edit = '';
        return saveCustom({ rtLists: customPut(settings.rtLists, 'k', { k: D.qblistdel, n: '' }) }, 'Routine deleted');
      }
    } else if (D.qbdel !== undefined) {
      if (ui.del !== D.qbdel) ui.del = D.qbdel;
      else {
        deleteDoc(doc(fs, 'quests', D.qbdel))
          .then(() => toast('Deleted'))
          .catch(fail);
        ui.edit = ui.del = '';
      }
    } else return;
    forceDraw();
  });
  // what is typed in the "make my own" form is kept when a chip redraws it
  const keepMake = more => {
    const f = view.querySelector('[data-qbmakeform]');
    ui.make = { ...ui.make, n: f?.n.value ?? ui.make.n, prof: f?.prof.value ?? ui.make.prof, ...more };
  };
  const forceDraw = () => {
    document.activeElement?.blur?.();
    draw();
  };
  view.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.qbform) return saveForm(f);
    if (f.dataset.qbtickform) return addTick(f);
    if (f.dataset.qbnewlistform !== undefined) return addList(f);
    if (f.dataset.qblistform) {
      const n = f.n.value.trim();
      if (!n) return toast('Give the routine a name first.');
      document.activeElement?.blur?.();
      return saveCustom(
        { rtLists: customPut(settings.rtLists, 'k', { k: f.dataset.qblistform, n, e: emojiOf(f, '📋') }) },
        'Renamed',
      );
    }
    if (f.dataset.qbmakeform !== undefined) {
      keepMake({});
      const d = ownDraft(ui.make, skillOf(ui.make.prof));
      if (!d) return toast('Give it a name first.');
      if (await addQuest(d, f.querySelector('button.go'))) {
        ui.make = null;
        ui.q = '';
        drawn.qbCatTop = '';
        forceDraw();
      }
    }
  });
  view.addEventListener('input', e => {
    if (e.target.dataset?.qbq === undefined) return;
    ui.q = e.target.value;
    drawn.qbCatList = null;
    $('qbCatList').innerHTML = drawn.qbCatList = catListHtml();
  });
  view.addEventListener('change', e => {
    if (e.target.dataset?.qbkid === undefined) return;
    ui.kidOnly = e.target.checked;
    draw();
  });
  // 'toggle' doesn't bubble: listen on the way down, so a redraw keeps what was folded or opened
  view.addEventListener(
    'toggle',
    e => {
      const d = e.target.dataset || {};
      if (d.qbtype === 'other') e.target.open ? ui.open.add('other') : ui.open.delete('other');
      else if (d.qbtype) e.target.open ? ui.open.delete('shut:' + d.qbtype) : ui.open.add('shut:' + d.qbtype);
      else if (d.qbcat && !ui.q) e.target.open ? ui.open.add('cat:' + d.qbcat) : ui.open.delete('cat:' + d.qbcat);
    },
    true,
  );
}
