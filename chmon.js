// Home Quests: chore monsters (docs/plans/67-chore-monsters.md). Behind flag('chmon'); made on Quest boards.
// A grown-up ties a named monster to a real job of one hero's. Doing the job hits it; beating it pays its Stars,
// outside the daily cap and inside a weekly number for each hero. It is never fought in a battle. Rules: chmon-rules.js.
import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { STAR_MAX, stateDefaults } from './rules.js';
import {
  active,
  adminCard,
  afterAward,
  afterPay,
  award,
  chars,
  emit,
  feature,
  flag,
  fs,
  gameDay,
  isKid,
  isOwner,
  lab,
  labAct,
  labCard,
  loaded,
  onLoadChar,
  onRender,
  profile,
  render,
  save,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
  weekStart,
} from './core.js';
import {
  CHMON_DEFAULTS,
  CHMON_STATE,
  HITS_MAX,
  JOBS_MAX,
  KINDS,
  NAME_MAX,
  WEEK_MAX,
  adopt,
  beaten,
  hitsOn,
  inLine,
  jobWords,
  kindOf,
  kindPic,
  live,
  newMon,
  sentOff,
  spentToday,
  strike,
  weekLeft,
  weekMax,
} from './chmon-rules.js';

const on_ = () => loaded && flag('chmon') && !window.WORLD_TRY;
const RETRY = 60e3;
let mons = {}, // hero -> their document, from Firestore
  labMons = {}, // the Test lab's own
  heard = false,
  sub = null,
  retry = 0;
const all = () => (lab ? labMons : mons);
const recOf = cid => (cid === active ? state.chmon : chars[cid]?.state?.chmon);

// ---------- the documents ----------
function watch() {
  if (sub || lab || !fs || Date.now() < retry) return;
  sub = onSnapshot(
    collection(fs, 'chmons'),
    s => {
      mons = {};
      s.docs.forEach(d => (mons[d.id] = d.data()));
      heard = true;
      sync();
      render();
    },
    e => {
      console.warn('chore monsters', e);
      sub = null;
      retry = Date.now() + RETRY;
    },
  );
}
function unwatch() {
  sub?.();
  sub = null;
  mons = {};
  heard = false;
}
// the hero's save keeps a copy of the monster, so a hit counts with no signal too
function sync() {
  if (!on_() || !active || (!lab && !heard)) return;
  const next = adopt(state.chmon, all()[active]);
  if (!next) return;
  state.chmon = next;
  save();
}

// ---------- a finished quest ----------
function hit(ctx) {
  if (!on_() || !state.chmon?.m) return;
  const m = state.chmon.m,
    { rec, hit, again, down } = strike(state.chmon, ctx, gameDay());
  if (again) return void ctx.notes.push(`${m.name} was already hit by this today`);
  if (!hit) return;
  state.chmon = rec;
  if (!down) {
    const left = m.hits - rec.n;
    return void ctx.notes.push(`You hit ${inLine(m.name)}! ${left} more ${left === 1 ? 'hit' : 'hits'} to go`);
  }
  ctx.notes.push(`You beat ${inLine(m.name)}!`);
  // Its Stars are a quest of their own, paid once this one is: a kid's wait for a grown-up's check as any others do,
  // and the daily cap never counts them. Undo takes back both.
  const prof = ctx.src?.prof || ctx.prof;
  afterPay(() => {
    const had = state.stars || 0;
    award({
      xp: 0,
      prof,
      txt: `Boss defeated: ${m.name}`,
      stars: m.stars,
      nohit: true,
      solo: true,
      src: { kind: 'chmon', id: String(m.no) },
    });
    const pays = (state.stars || 0) > had ? `+${m.stars} ★` : `${m.stars} ★ after a grown-up checks`;
    if (!flag('recap')) toast(`${m.name} is beaten! ${pays}`);
    emit('cheer', { size: 'win', head: `${m.name} is beaten!`, sub: pays, pic: monPic(m.pic, 128) });
  });
}

// ---------- what a hero sees ----------
const monPic = (pic, px) => `<img class="pix cmpic" src="${kindPic(kindOf(pic))}" alt="" width="${px}" height="${px}">`;
const pips = (n, of) =>
  `<span class="cmpips" role="progressbar" aria-label="Hits" aria-valuemin="0" aria-valuemax="${of}" aria-valuenow="${n}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'y' : ''}"></i>`).join('')}</span>`;
// one slim line for the kid board (kid.js) and the Quests tab
export function chmonLine() {
  const r = on_() && state.chmon,
    m = r?.m;
  if (!m) return '';
  const say = spentToday(r, gameDay()) ? 'Hit for today! Hit it again tomorrow' : `Hit it with: ${jobWords(m, PROF)}`;
  return `<div class="knline cmline">${monPic(m.pic, 48)}<span class="knlt">${esc(m.name)}<small>${esc(say)}</small>${pips(r.n, m.hits)}</span><b>★ ${m.stars}</b></div>`;
}
function draw() {
  const on = on_();
  if (!on && sub) unwatch();
  if (on) watch();
  $('chmonRow').innerHTML = on && active ? chmonLine() : '';
}

// ---------- the card on Quest boards ----------
const FRESH = () => ({ name: KINDS[0].n, pic: KINDS[0].id, how: 'jobs', prof: 'hearth', jobs: [], hits: 5, stars: 5 });
const ui = { hero: '', open: false, make: null, sure: false, busy: false };
let picks = []; // the hero's quests the form offers

function formHtml(cid, left) {
  const m = ui.make,
    top = Math.min(left, STAR_MAX);
  const chip = (attr, v, on, label) =>
    `<button type="button" class="chip${on ? ' on' : ''}" ${attr}="${esc(v)}" aria-pressed="${on}">${label}</button>`;
  const jobs = picks
    .map(
      r =>
        `<label><input type="checkbox" data-cmjob="${esc(r.id)}"${m.jobs.includes(r.id) ? ' checked' : ''}> ${esc(r.n)}</label>`,
    )
    .join('');
  return `<form class="cmform" data-cmform>
  <div class="cmkinds" role="group" aria-label="Pick a monster">${KINDS.map(k => `<button type="button" class="cmkind${m.pic === k.id ? ' on' : ''}" data-cmkind="${k.id}" aria-pressed="${m.pic === k.id}" aria-label="${esc(k.n)}"><img class="pix" src="${kindPic(k)}" alt="" width="56" height="56"></button>`).join('')}</div>
  <label class="qbf">Name<input name="n" maxlength="${NAME_MAX}" value="${esc(m.name)}"></label>
  <div class="qbrowf"><span class="qklbl">What hurts it</span><span class="qbchips">${chip('data-cmhow', 'jobs', m.how === 'jobs', 'Jobs I pick')}${chip('data-cmhow', 'prof', m.how === 'prof', 'Any quest of one skill')}</span></div>
  ${
    m.how === 'prof'
      ? `<label class="qbf">Skill<select name="prof">${Object.entries(PROF)
          .map(([k, P]) => `<option value="${k}"${m.prof === k ? ' selected' : ''}>${esc(P.n)}</option>`)
          .join('')}</select></label>`
      : `<div class="cmjobs" role="group" aria-label="Jobs">${jobs || '<p class="empty">Nothing is on this board yet.</p>'}</div>`
  }
  <div class="cmnums"><label class="qbf">Hits to beat it<input name="hits" type="number" min="1" max="${HITS_MAX}" value="${esc(m.hits)}"></label>
  <label class="qbf">Stars for beating it<input name="stars" type="number" min="1" max="${top}" value="${esc(m.stars)}"></label></div>
  <p class="sub">Doing the job once is one hit, and the same job hits once a day. The jobs still pay their own Stars.</p>
  <div class="qbbtns"><button class="go mini"${ui.busy ? ' disabled' : ''}>Send it to ${esc(chars[cid]?.name || 'this hero')}</button><button type="button" class="ghost mini" data-cmcancel>Cancel</button></div></form>`;
}
// rows: the hero's board (questboards-rules.js boardRows). '' when the switch is off or for the Household.
export function chmonCard(cid, rows) {
  if (!on_() || !isOwner || isKid() || !chars[cid]) return '';
  if (ui.hero !== cid) Object.assign(ui, { hero: cid, make: null, sure: false });
  picks = rows.filter(r => r.on).sort((a, b) => a.n.localeCompare(b.n));
  const d = all()[cid],
    rec = recOf(cid),
    name = chars[cid].name || 'This hero',
    max = weekMax(settings, cid),
    left = weekLeft(d, weekStart(), max),
    on = live(d, rec),
    open = ui.open || !!ui.make;
  let body;
  if (!lab && !heard) body = '<p class="sub">Looking for monsters…</p>';
  else if (on)
    body = `<div class="cmnow">${monPic(d.pic, 72)}<div class="cmtx"><b>${esc(d.name)}</b><span class="sub">Hurt by ${esc(jobWords(d, PROF, 4))}</span>${pips(hitsOn(d, rec), d.hits)}<span class="sub">${hitsOn(d, rec)} of ${d.hits} hits · ★ ${d.stars} for beating it</span></div></div>
  <div class="qbbtns"><button type="button" class="${ui.sure ? 'danger' : 'ghost'} mini" data-cmoff>${ui.sure ? 'Tap again: it leaves and pays nothing' : 'Send it away'}</button></div>`;
  else {
    const last = d && !d.gone && beaten(d, rec) ? `<p class="sub">${esc(name)} beat ${esc(inLine(d.name))}!</p>` : '';
    body =
      ui.make && left
        ? formHtml(cid, left)
        : `${last}<p class="sub">Tie a monster to a real job. Every time ${esc(name)} does the job, it takes a hit. Beating it pays Stars on top of the daily cap.</p><div class="qbbtns"><button type="button" class="go mini" data-cmmake${left ? '' : ' disabled'}>Make a monster</button></div>`;
  }
  return `<details class="card cfold qtcard qbcard cmcard" id="cmCard"${open ? ' open' : ''}><summary>${monPic(on ? d.pic : 'room', 32)}<div class="qthead"><h2>Chore monster</h2><div class="qtpays"><span class="sub">★ ${left} of ${max} left this week</span></div></div><span class="badge${on ? ' qtdue' : ''}">${on ? `${hitsOn(d, rec)} of ${d.hits} hits` : 'none'}</span></summary><div class="body">${body}</div></details>`;
}
// what is typed is kept when a tap redraws the form
function keep(more = {}) {
  const f = document.querySelector('[data-cmform]');
  if (!ui.make) return;
  if (f) {
    ui.make.name = f.n.value;
    ui.make.hits = f.hits.value;
    ui.make.stars = f.stars.value;
    if (f.prof) ui.make.prof = f.prof.value;
  }
  Object.assign(ui.make, more);
}
const redraw = () => {
  document.activeElement?.blur?.(); // Quest boards leaves a part alone while something in it is being typed in
  render();
};
const fail = e => toast('Could not save: ' + (e.code || 'error'));
const paused = () => {
  if (lab) toast('Test mode: this would change the real boards, so it is paused. Exit test mode first.');
  return !!lab;
};
async function send() {
  if (!isOwner || ui.busy || !ui.make || paused()) return;
  keep();
  const cid = ui.hero,
    m = ui.make,
    draft = {
      ...m,
      prof: m.how === 'prof' ? m.prof : '',
      jobs: picks.filter(r => m.jobs.includes(r.id)).map(r => ({ id: r.id, n: r.n })),
    },
    opt = { wk: weekStart(), max: weekMax(settings, cid), by: profile.name, at: Date.now() },
    c = newMon(mons[cid], draft, opt);
  if (!c.ok) return toast(c.why);
  ui.busy = true;
  const ref = doc(fs, 'chmons', cid);
  try {
    await runTransaction(fs, async tx => {
      const s = await tx.get(ref),
        cur = s.exists() ? s.data() : null;
      // two grown-ups at once: the first one's monster stands
      if (live(cur, recOf(cid))) throw { code: 'someone just sent one' };
      const now = newMon(cur, draft, opt);
      if (!now.ok) throw { code: now.why };
      tx.set(ref, now.mon);
    });
    ui.make = null;
    ui.open = true;
    toast(`${c.mon.name} is on its way to ${chars[cid]?.name || 'the hero'}`);
  } catch (e) {
    fail(e);
  } finally {
    ui.busy = false;
    redraw();
  }
}
async function sendOff() {
  if (!isOwner || paused()) return;
  if (!ui.sure) {
    ui.sure = true;
    return redraw();
  }
  ui.sure = false;
  const cid = ui.hero,
    no = mons[cid]?.no,
    ref = doc(fs, 'chmons', cid);
  try {
    await runTransaction(fs, async tx => {
      const s = await tx.get(ref);
      if (s.exists() && s.data().no === no && live(s.data(), recOf(cid)))
        tx.update(ref, sentOff(s.data(), weekStart()));
    });
    toast('It went home. Its Stars are back in the week.');
  } catch (e) {
    fail(e);
  }
  redraw();
}

// ---------- Admin ----------
function renderAdmin(body) {
  const ids = Object.keys(chars).sort((a, b) => String(chars[a].name).localeCompare(String(chars[b].name))),
    key = ids.map(id => id + chars[id].name).join('|');
  if (body.dataset.key !== key) {
    body.dataset.key = key;
    body.innerHTML = `<p class="sub">Monsters you tie to a real job, one at a time for each hero (switch Chore monsters). Make them on Quest boards. Beating one pays Stars on top of the daily cap, up to this many a week:</p>${ids.map(id => `<label class="row">${esc(chars[id].name || 'Hero')} <span class="starin">★<input type="number" min="0" max="${WEEK_MAX}" step="1" data-cmweek="${esc(id)}" aria-label="Stars a week for ${esc(chars[id].name || 'Hero')}"></span></label>`).join('')}`;
  }
  body.querySelectorAll('[data-cmweek]').forEach(i => {
    if (document.activeElement !== i) i.value = weekMax(settings, i.dataset.cmweek);
  });
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature(
    'chmon',
    'Chore monsters: tie a named monster to a real job, and doing the job beats it for Stars. Made on Quest boards, so it needs that switch too (plan 67)',
  );
  stateDefaults({ chmon: CHMON_STATE() });
  settingDefaults(JSON.parse(JSON.stringify(CHMON_DEFAULTS)));
  adminCard('aChmon', 'Chore monsters', renderAdmin);
  $('raidRow').insertAdjacentHTML('afterend', '<div id="chmonRow"></div>');
  afterAward(hit);
  onLoadChar(() => setTimeout(sync, 0));
  onRender(draw, 'before');
  addEventListener('online', () => {
    retry = 0;
    if (loaded) draw();
  });
  document.addEventListener('click', e => {
    const b = loaded && e.target.closest('#cmCard button');
    if (!b) return;
    const D = b.dataset;
    if (D.cmmake !== undefined) ui.make = FRESH();
    else if (D.cmcancel !== undefined) ui.make = null;
    else if (D.cmkind) {
      keep();
      const was = KINDS.some(k => k.n === ui.make.name.trim()) || !ui.make.name.trim();
      keep({ pic: D.cmkind });
      if (was) ui.make.name = kindOf(D.cmkind).n; // a name typed by hand stays
    } else if (D.cmhow) keep({ how: D.cmhow });
    else if (D.cmoff !== undefined) return void sendOff();
    else return;
    if (D.cmoff === undefined) ui.sure = false;
    if (D.cmmake !== undefined)
      ui.make.stars = Math.min(5, weekLeft(all()[ui.hero], weekStart(), weekMax(settings, ui.hero)));
    redraw();
  });
  document.addEventListener('submit', e => {
    if (!e.target.closest('[data-cmform]')) return;
    e.preventDefault();
    send();
  });
  // so a redraw while the form is open never loses what was typed
  document.addEventListener('input', e => e.target.closest?.('[data-cmform]') && keep());
  document.addEventListener('change', e => {
    const D = e.target.dataset || {};
    if (D.cmjob !== undefined && ui.make) {
      const j = ui.make.jobs.filter(x => x !== D.cmjob);
      if (e.target.checked && j.length >= JOBS_MAX) {
        e.target.checked = false;
        return toast(`${JOBS_MAX} jobs at most. For more, pick a whole skill.`);
      }
      return keep({ jobs: e.target.checked ? [...j, D.cmjob] : j });
    }
    if (D.cmweek === undefined || !isOwner) return;
    const v = Math.max(0, Math.min(WEEK_MAX, Math.round(+e.target.value || 0)));
    e.target.value = v;
    setSettings({ ...settings, chmonWeeks: { ...settings.chmonWeeks, [D.cmweek]: v } });
    setDoc(doc(fs, 'meta', 'settings'), settings).catch(err => toast('Could not save: ' + err.message));
  });
  // 'toggle' doesn't bubble: listen on the way down
  document.addEventListener(
    'toggle',
    e => {
      if (e.target.id === 'cmCard') ui.open = e.target.open;
    },
    true,
  );
  labCard(
    'Chore monsters',
    '<p class="sub">Turn the switch on under "Features in this tab". This monster is only in this tab.</p><div class="row"><button class="ghost" data-labact="cmNew">Send a monster: 3 hits, any Hearthkeeping quest</button><button class="ghost" data-labact="cmLow">Leave it 1 hit</button></div>',
  );
  labAct('cmNew', labDo =>
    labDo(() => {
      const c = newMon(
        { no: Math.max(+labMons[active]?.no || 0, +state.chmon?.won || 0) },
        { ...FRESH(), prof: 'hearth', hits: 3 },
        { wk: weekStart(), max: WEEK_MAX },
      );
      labMons[active] = c.mon;
      sync();
    }, 'The Messy Room Monster is here'),
  );
  labAct('cmLow', labDo =>
    labDo(() => {
      if (state.chmon?.m) state.chmon.n = state.chmon.m.hits - 1;
    }, 'One hit to go'),
  );
}
