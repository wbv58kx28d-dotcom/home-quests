// Home Quests: printables (docs/plans/24-real-life-bridges.md, roadmap 2.18). Behind flag('printables').
// A grown-ups' tab with four sheets built from what the game already knows: a quest card, the routine chart, a
// certificate and reward coupons. Each is drawn on screen as it will print; "Print" opens the browser's own
// print box (print.css hides everything but the sheet). Printing changes no save.
import { esc } from './util.js';
import {
  STARTER_OFFER,
  active,
  addView,
  chars,
  feature,
  flag,
  isOwner,
  liveQuests,
  loaded,
  onRender,
  stars,
  lookOf,
} from './core.js';
import { kidLocked } from './kid.js';
import { feedItems } from './family.js';
import { rewardPic, shopFor } from './treasure.js';
import { PRINT_DAYS, certPicks, certificate, coupons, questCard, routineChart } from './print-rules.js';
import { routinePic } from './routines-rules.js';
// a routine's or a tick's picture on the chart; a family's own has none, so its emoji stands in
const pchic = (id, emoji) =>
  routinePic(id)
    ? `<img class="pix pchic" src="${routinePic(id)}" alt="" width="28" height="28">`
    : `<span class="pchic" aria-hidden="true">${esc(emoji || '')}</span> `;
// the sheets' own pictures (art/print/<name>.png, docs/ART-REQUESTS-REALLIFE.md section 7), drawn for white paper
const art = (name, cls, w, h = w) =>
  `<img class="pix ${cls}" src="art/print/${name}.png" alt="" width="${w}" height="${h}">`;

const on_ = () => flag('printables');
const SHEETS = [
  ['quest', 'Quest card'],
  ['chart', 'Routine chart'],
  ['cert', 'Certificate'],
  ['coupon', 'Reward coupons'],
];
let view = null;
let ui = { sheet: 'quest', hero: '', quest: '', cert: 0, name: '', deed: '', picked: null };

const heroId = () => (chars[ui.hero] ? ui.hero : (Object.entries(chars).find(([, c]) => c.kid)?.[0] ?? active));
const quests = () => [...liveQuests(), ...STARTER_OFFER].filter(q => q && q.type !== 'daily');
const box = '<i class="pbox"></i>';
const opt = (v, label, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
const heroSel = () =>
  `<label>Hero<select data-print="hero">${Object.entries(chars)
    .map(([id, c]) => opt(id, c.name || id, id === heroId()))
    .join('')}</select></label>`;
const who = () => {
  const c = chars[heroId()] || {};
  return `<div class="pwho">${heroSvg(lookOf(heroId(), c.look), 96, false)}<b>${esc(c.name || '')}</b></div>`;
};
const date = ts =>
  new Date(ts || Date.now()).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

function questSheet() {
  const list = quests();
  const q = list.find(x => x.id === ui.quest) || list[0];
  const card = questCard(q, { stars: q ? stars(q.id) : 0 });
  const ctl = `${heroSel()}<label>Quest<select data-print="quest">${list.map(x => opt(x.id, x.n, x === q)).join('')}</select></label>`;
  if (!card) return [ctl, '<p class="pempty">No quests to print yet. Make one in the Quest Creator.</p>'];
  return [
    ctl,
    `<div class="pcard"><div class="phead">${who()}<div><div class="pkick">${esc(PROF[card.prof]?.n || 'Quest')} quest</div><h2>${esc(card.title)}</h2></div>${art('quest-scroll', 'pscroll', 96)}</div>
  <ol class="psteps">${card.steps.map(s => `<li>${box}<span>${s.boss ? '<b>Boss:</b> ' : ''}${esc(s.n)}</span></li>`).join('')}</ol>
  <div class="pprize">${card.prize ? `<b>The prize:</b> ${card.prize}` : 'Tick every box to finish the quest!'}</div></div>`,
  ];
}
function chartSheet() {
  const c = chars[heroId()] || {};
  const rows = routineChart(c);
  return [
    heroSel(),
    `<div class="pcard"><div class="phead">${who()}<div><div class="pkick">My week</div><h2>${esc(c.name || 'My')}${c.name ? "'s" : ''} routines</h2></div>${art('chart-sun-moon', 'pscroll', 96, 48)}</div>
  ${rows
    .map(
      r =>
        `<table class="pchart"><thead><tr><th>${pchic(r.id, r.icon)}${esc(r.n)}</th>${PRINT_DAYS.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>${r.items
          .map(
            ([id, words, emoji]) =>
              `<tr><td>${pchic(id, emoji)}${esc(words)}</td>${PRINT_DAYS.map(() => `<td>${box}</td>`).join('')}</tr>`,
          )
          .join('')}</tbody></table>`,
    )
    .join('')}
  <div class="pprize">Tick a box each day you did it. Then tell the game!</div></div>`,
  ];
}
function certSheet() {
  const picks = certPicks(feedItems());
  const own = ui.cert === 'own' || !picks.length;
  const p = own
    ? { name: ui.name || chars[heroId()]?.name, deed: ui.deed, ts: 0 }
    : picks[Math.min(+ui.cert || 0, picks.length - 1)];
  const cert = certificate(p);
  const ctl = `<label>For<select data-print="cert">${picks.map((x, i) => opt(i, `${x.name}: ${x.deed}`, !own && i === (+ui.cert || 0))).join('')}${opt('own', 'Write my own…', own)}</select></label>${
    own
      ? `<label>Name<input data-print="name" maxlength="40" value="${esc(ui.name || chars[heroId()]?.name || '')}"></label><label style="flex:3 1 240px">What they did<input data-print="deed" maxlength="140" placeholder="kept her room tidy for a whole week" value="${esc(ui.deed)}"></label>`
      : ''
  }`;
  if (!cert) return [ctl, '<p class="pempty">Type what they did and the certificate appears here.</p>'];
  return [
    ctl,
    `<div class="pcard pcert">${['tl', 'tr', 'bl', 'br'].map(k => art('cert-corner', 'pcorner ' + k, 96)).join('')}<div class="pkick">Home Quests</div><div class="pcbanner">${art('cert-banner', 'pcbannerimg', 256, 64)}<h2>Certificate</h2></div><div class="psubtitle">of a quest well done</div>
  <p>This certifies that</p><div class="pcname">${esc(cert.name)}</div><p class="pdeed">${esc(cert.deed)}</p>
  ${art('cert-seal', 'pseal', 96)}<div class="psign"><span>${date(cert.ts)}</span><span class="pline">Signed</span></div></div>`,
  ];
}
function couponSheet() {
  const items = shopFor(heroId());
  if (!ui.picked) ui.picked = items.slice(0, 8).map(i => i.id);
  const list = coupons(items, ui.picked);
  const ctl = `${heroSel()}<fieldset class="ppick"><legend>Rewards to print</legend>${items
    .map(
      i =>
        `<label><input type="checkbox" data-printpick="${esc(i.id)}"${ui.picked.includes(i.id) ? ' checked' : ''}> ${esc(i.name)}</label>`,
    )
    .join('')}</fieldset>`;
  if (!list.length) return [ctl, '<p class="pempty">Tick a reward from the Treasure Shop to make its coupon.</p>'];
  return [
    ctl,
    `<div class="pcoupons">${list
      .map(
        c =>
          `<div class="pcoupon">${rewardPic(c, { cls: 'pcpic' })}<div><div class="pkick">Reward coupon</div><b>${esc(c.name)}</b><div class="pcfor">For: <i></i></div></div><span class="pcost">${c.cost ? `${art('coupon-star', 'pcstar', 24)}${c.cost}` : ''}</span></div>`,
      )
      .join('')}</div>`,
  ];
}
const DRAW = { quest: questSheet, chart: chartSheet, cert: certSheet, coupon: couponSheet };

function renderPrint(force) {
  const link = document.querySelector('#nav a[href="#print"]');
  const can = on_() && isOwner && !kidLocked();
  if (link) link.hidden = !can;
  if (!view || !loaded) return;
  if (!can) {
    view.innerHTML = `<div class="card"><div class="body"><p class="sub">${on_() ? 'Printables are for grown-ups.' : "Printables aren't switched on yet."}</p></div></div>`;
    return;
  }
  if (!force && view.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
  const [ctl, sheet] = DRAW[ui.sheet]();
  view.innerHTML = `<div class="card noprint"><header><h2>Printables</h2><span class="badge">For the fridge</span></header><div class="body">
  <div class="ptabs" role="tablist">${SHEETS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === ui.sheet}" class="${k === ui.sheet ? 'on' : ''}" data-printsheet="${k}">${n}</button>`).join('')}</div>
  <div class="row pctl">${ctl}</div>
  <div class="pgo"><button type="button" class="go" data-printgo>Print</button><span class="sub">Opens your browser's print box. "Save as PDF" works too.</span></div></div></div>
  <div id="printSheet" class="psheet psheet-${ui.sheet}">${sheet}</div>`;
}

export function init() {
  feature('printables', 'Printables: quest cards, a routine chart, certificates and reward coupons to print');
  view = addView('print', 'Printables');
  onRender(() => renderPrint(), { view: 'print' });
  // the nav link follows the switch on every screen, not only while this one shows
  onRender(() => {
    const link = document.querySelector('#nav a[href="#print"]');
    if (link) link.hidden = !(on_() && isOwner && !kidLocked());
  });
  view.addEventListener('click', e => {
    if (!loaded || !on_()) return;
    const s = e.target.closest('[data-printsheet]');
    if (s) {
      ui.sheet = s.dataset.printsheet;
      return renderPrint(true);
    }
    if (e.target.closest('[data-printgo]')) window.print();
  });
  view.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.printpick) {
      const set = new Set(ui.picked || []);
      if (t.checked) set.add(t.dataset.printpick);
      else set.delete(t.dataset.printpick);
      ui.picked = [...set];
      return renderPrint(true);
    }
    const k = t.dataset.print;
    if (!k) return;
    ui[k] = t.value;
    if (k === 'hero') ui.picked = null; // another hero's shelf: start from its first rewards
    renderPrint(true);
  });
}
