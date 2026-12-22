// Home Quests: family boss raids (docs/plans/52-family-raids.md). Behind flag('raid'). This is step R1: the shared
// health bar, and gold for everyone who took part. The finishing battle and the family pot come later.
// A finished real-life quest hits the week's boss. Each hero's own game writes only that hero's total into
// raids/{Monday}, once the Undo window has passed, in a transaction, so two phones never overwrite each other.
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { stateDefaults, weekOf } from './rules.js';
import {
  active,
  adminCard,
  afterAward,
  because,
  chars,
  difEarn,
  emit,
  feature,
  flag,
  fs,
  gameDay,
  isOwner,
  lab,
  labAct,
  labCard,
  labClock,
  later,
  loaded,
  lookOf,
  onLoadChar,
  onRender,
  render,
  save,
  setLabClock,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
  weekStart,
} from './core.js';
import { colourOf } from './family.js';
import {
  GOT_KEEP,
  RAID_DEFAULTS,
  RAID_FIELDS,
  RAID_STATE,
  beaten,
  bossMax,
  bossOf,
  bossOfWeek,
  daysLeft,
  hpLeft,
  inLine,
  newRaid,
  raidHit,
  raidHits,
  raidSet,
  raidsDue,
  roomToday,
  tookPart,
  unsent,
  withMine,
} from './raid-rules.js';

const on_ = () => loaded && flag('raid') && !window.WORLD_TRY;
const RETRY = 60e3;
let raids = {}, // Monday -> the shared record, from Firestore
  heard = false, // the server has told us what there is
  sub = null,
  busy = false,
  waitTill = 0, // after a failed write (no signal), when to try again
  held = -1, // this week's total while its Undo button is still up
  labRaids = {}; // the Test lab's own bosses: it never writes the family's data

const all = () => (lab ? labRaids : raids);
// this week's boss as this hero sees it, with hits the server hasn't heard of yet
const raidNow = () => {
  if (lab) labRaids[weekStart()] ??= newRaid(weekStart(), sizeNow());
  return withMine(all()[weekStart()], active, state.raid);
};
const sizeNow = () =>
  bossMax(
    Object.entries(chars).map(([id, c]) => (id === active ? state.days : c.state?.days)),
    gameDay(),
    settings,
  );

// ---------- the shared record ----------
function watch() {
  if (sub || lab || !fs || Date.now() < waitTill) return;
  sub = onSnapshot(
    query(collection(fs, 'raids'), orderBy('wk', 'desc'), limit(5)),
    s => {
      raids = {};
      s.docs.forEach(d => (raids[d.id] = d.data()));
      heard = true;
      sync();
      render();
    },
    e => {
      console.warn('family raid', e);
      sub = null;
      waitTill = Date.now() + RETRY;
    },
  );
}
function unwatch() {
  sub?.();
  sub = null;
  raids = {};
  heard = false;
}
// Put a hero's total into the week's record, and bring the week's boss to town if nobody has yet
async function write(cid, rec) {
  if (busy || Date.now() < waitTill) return;
  busy = true;
  const wk = weekStart(),
    max = sizeNow(),
    ref = doc(fs, 'raids', wk);
  try {
    await runTransaction(fs, async tx => {
      const cur = await tx.get(ref),
        raid = cur.exists() ? cur.data() : newRaid(wk, max),
        mine = rec?.wk === wk && unsent(raid, cid, rec);
      if (!cur.exists()) tx.set(ref, mine ? { ...raid, dmg: { [cid]: rec.n || 0 }, at: { [cid]: Date.now() } } : raid);
      else if (mine)
        tx.update(ref, { [`dmg.${cid}`]: Math.max(rec.n || 0, raid.dmg?.[cid] || 0), [`at.${cid}`]: Date.now() });
    });
  } catch (e) {
    console.warn('Could not reach the family raid', e);
    waitTill = Date.now() + RETRY;
  } finally {
    busy = false;
  }
}
// Anything the server is missing: this week's boss, or hits made while there was no signal
function sync() {
  if (!on_() || lab || !heard || !active) return;
  const raid = raids[weekStart()],
    rec = state.raid,
    undoable = held >= 0 && rec?.n === held;
  if (!raid || (!undoable && unsent(raid, active, rec))) write(active, undoable ? null : { ...rec });
}

// ---------- a finished quest ----------
function hit(ctx) {
  if (!on_() || !raidHits(ctx)) return;
  const raid = raidNow(),
    down = beaten(raid);
  const { rec, dealt } = raidHit(state.raid, {
    today: gameDay(),
    xp: ctx.plain,
    joined: ctx.joined,
    hp: raid ? hpLeft(raid) : null,
    settings,
  });
  state.raid = rec;
  const name = inLine(bossOf(raid?.boss || bossOfWeek(weekStart())).n);
  if (dealt) ctx.notes.push(`You hit ${name} for ${dealt}!`);
  else if (ctx.joined && !down && weekOf(ctx.joined) === weekStart()) ctx.notes.push(`You helped fight ${name}`);
  // sent once the Undo button is gone: a quest that is taken back never hits
  const cid = active,
    mine = { ...rec };
  held = rec.n;
  later(() => {
    held = -1;
    if (lab) {
      if (labRaids[mine.wk]) labRaids[mine.wk] = withMine(labRaids[mine.wk], cid, mine);
      draw();
    } else if (heard && mine.wk === weekStart() && unsent(raids[mine.wk] || { wk: mine.wk }, cid, mine))
      write(cid, mine);
  });
}

// ---------- the boss is beaten ----------
let paying = false;
function pay() {
  paying = false;
  if (!on_() || !active || !state.raid) return;
  const due = raidsDue(all(), active, state.raid);
  if (!due.length) return;
  for (const r of due) {
    const g = difEarn(raidSet(settings, 'raidGold')),
      n = inLine(bossOf(r.boss).n);
    state.raid = { ...state.raid, got: [...(state.raid.got || []), r.wk].slice(-GOT_KEEP) };
    state.gold += g;
    if (g) because(`Beat ${n} together`);
    emit('cheer', {
      size: 'win',
      head: `${bossOf(r.boss).n} is beaten!`,
      sub: g ? `Your family did it! +${g} gold` : 'Your family did it!',
      pic: bossPic(bossOf(r.boss), 128),
    });
    toast(`Your family beat ${n}!${g ? ` +${g} gold` : ''}`);
    save();
  }
  render();
}

// ---------- what the family sees ----------
// a pixel crown, until each boss has its own picture
const crown = ([x, y]) =>
  `<svg class="rdcrown" style="left:${x}%;bottom:${100 - y}%" viewBox="0 0 12 7" aria-hidden="true" shape-rendering="crispEdges"><path fill="#7a4a12" d="M0 0h2v2h1v1h1V2h1V0h2v2h1v1h1V2h1V0h2v7H0z"/><path fill="#f4c34f" d="M1 1v5h10V1h-1v2H9v1H7V1H5v3H3V3H2V1z"/><path fill="#ff6b5a" d="M3 5h1v1H3zM8 5h1v1H8z"/><path fill="#8fc8ff" d="M5 5h2v1H5z"/></svg>`;
const bossPic = (b, px) =>
  `<span class="rdboss" style="--px:${px}px"><img class="pix" src="art/mon/${b.pic || b.mon}.png" alt="" width="${px}" height="${px}">${b.pic ? '' : crown(b.crown)}</span>`;
const bar = raid => {
  const hp = hpLeft(raid);
  return `<span class="rdbar" role="progressbar" aria-label="${esc(bossOf(raid.boss).n)}'s health" aria-valuemin="0" aria-valuemax="${raid.max}" aria-valuenow="${hp}"><i style="width:${(100 * hp) / raid.max}%"></i></span>`;
};
const n0 = n => Math.round(n).toLocaleString();
const leaveLine = () => {
  const d = daysLeft(gameDay());
  return d <= 1 ? 'Slips away tonight' : `${d} days left`;
};
// one slim line for the kid board (kid.js) and the Quests tab: the boss, its bar and what is left
export function raidLine() {
  if (!on_()) return '';
  const raid = raidNow();
  if (!raid) return '';
  const b = bossOf(raid.boss),
    down = beaten(raid);
  return `<a class="knline rdline${down ? ' down' : ''}" href="#family">${bossPic(b, 40)}<span class="knlt">${esc(b.n)}${down ? '<small>Beaten! A new boss comes on Monday</small>' : bar(raid)}</span><b>${down ? '✓' : n0(hpLeft(raid))}</b></a>`;
}
function faces(raid) {
  return Object.keys(chars)
    .sort()
    .map(id => {
      const c = chars[id],
        n = raid.dmg?.[id] || 0,
        in_ = tookPart(raid, id);
      return `<li class="${in_ ? '' : 'rest'}" style="--mc:${colourOf(id)}"><span class="favatar">${heroSvg(lookOf(id, c.look), 28)}</span><span class="rdwho"><b class="fname">${esc(c.name)}</b><span class="sub">${n ? `${n0(n)} damage` : in_ ? 'Joined in' : 'Not yet this week'}</span></span></li>`;
    })
    .join('');
}
function cardHtml(raid) {
  const b = bossOf(raid.boss),
    down = beaten(raid),
    gold = difEarn(raidSet(settings, 'raidGold')),
    room = roomToday(state.raid, gameDay(), settings),
    cap = raidSet(settings, 'raidDay');
  const foot = down
    ? tookPart(raid, active)
      ? gold
        ? `You took part: +${gold} gold.`
        : 'You took part!'
      : `Finish any real-life quest this week and you get your ${gold} gold too.`
    : room
      ? `Every real-life quest hits the boss for its worth, up to ${cap} a day for each hero. You can still hit for ${room} today.`
      : `You hit as hard as one hero can today (${cap}). Your next hit is tomorrow.`;
  return `<div class="rdscene${down ? ' down' : ''}">${bossPic(b, 96)}<span class="pill rdleft">${down ? 'Beaten!' : leaveLine()}</span></div>
 <div class="body"><h2 class="rdname">${esc(b.n)}</h2>
 <p class="sub">${down ? 'Your family did it together. A new boss comes on Monday.' : esc(b.line)}</p>
 <div class="rdhp">${bar(raid)}<b>${n0(hpLeft(raid))} of ${n0(raid.max)}</b></div>
 <ul class="rdfaces">${faces(raid)}</ul>
 <p class="sub">${foot}</p></div>`;
}
function draw() {
  const on = on_();
  if (!on && sub) unwatch();
  if (on) {
    watch();
    sync();
  }
  const raid = on && active ? raidNow() : null;
  const card = $('raidCard'),
    row = $('raidRow');
  card.hidden = !raid;
  card.innerHTML = raid ? cardHtml(raid) : '';
  row.innerHTML = raid ? raidLine() : '';
  if (on && !paying && raidsDue(all(), active, state.raid).length) {
    paying = true;
    setTimeout(pay, 0); // not inside a draw: paying saves and draws again
  }
}

// ---------- Admin ----------
function renderAdmin(body) {
  if (!body.dataset.drawn) {
    body.dataset.drawn = '1';
    body.innerHTML = `<p class="sub">A new boss comes every Monday (switch Family raid). Health is set when it arrives, so a change to that counts from the next boss. Gold is before each hero's difficulty. Raids pay no Stars to a hero.</p>${RAID_FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-raidset="${k}"></label>`).join('')}`;
  }
  RAID_FIELDS.forEach(([k]) => {
    const i = body.querySelector(`[data-raidset="${k}"]`);
    if (document.activeElement !== i) i.value = raidSet(settings, k);
  });
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('raid', 'Family raid: a weekly boss the whole family wears down with real-life quests (plan 52)');
  stateDefaults({ raid: RAID_STATE() });
  settingDefaults({ ...RAID_DEFAULTS });
  adminCard('aRaid', 'Family raid', renderAdmin);
  $('famBanner').insertAdjacentHTML('afterend', '<div class="card rdcard" id="raidCard" hidden></div>');
  $('waitCard').insertAdjacentHTML('afterend', '<div id="raidRow"></div>');
  afterAward(hit);
  onLoadChar(() => {
    held = -1;
    setTimeout(sync, 0);
  });
  onRender(draw);
  addEventListener('online', () => {
    waitTill = 0;
    if (loaded) draw();
  });
  document.addEventListener('change', e => {
    const f = RAID_FIELDS.find(x => x[0] === e.target.dataset?.raidset);
    if (!f || !isOwner) return;
    const v = Math.max(f[2], Math.min(f[3], Math.round(+e.target.value || 0)));
    e.target.value = v;
    setSettings({ ...settings, [f[0]]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings).catch(err => toast('Could not save: ' + err.message));
  });
  labCard(
    'Family raid',
    '<p class="sub">Turn the switch on under "Features in this tab". This boss is only in this tab; the family’s own is not touched.</p><div class="row"><button class="ghost" data-labact="raidFam">The others hit for 200</button><button class="ghost" data-labact="raidLow">Leave it 20 health</button><button class="ghost" data-labact="raidNext">Jump to next Monday</button></div>',
  );
  const other = () => Object.keys(chars).find(id => id !== active) || 'someone';
  const famHit = n => {
    const r = all()[weekStart()] || raidNow(),
      id = other();
    r.dmg[id] = (r.dmg[id] || 0) + n;
    r.at[id] = Date.now();
  };
  labAct('raidFam', labDo => labDo(() => famHit(200), 'The rest of the family hit for 200'));
  labAct('raidLow', labDo => labDo(() => famHit(Math.max(0, hpLeft(raidNow()) - 20)), 'Almost beaten: finish a quest'));
  labAct('raidNext', labDo =>
    labDo(() => setLabClock(labClock + daysLeft(gameDay()) * 864e5), 'It is Monday: a new boss is in town'),
  );
}
