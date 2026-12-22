// Home Quests: family boss raids (docs/plans/52-family-raids.md). Behind flag('raid'). The shared
// health bar (R1) and each hero's finishing battle with its loot (R2). The family pot comes later.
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
  postFeed,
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
import { bt, myClass, myClassLv, openRaid } from './combat.js';
import { myLevel } from './travel.js';
import { potPerWin, potWin } from './pot.js';
import { lootToPack } from './gather.js';
import { REGION_MAT } from './craft-rules.js';
import { MONSTER_PART } from './class-rules.js';
import {
  GOT_KEEP,
  RAID_DEFAULTS,
  RAID_FIELDS,
  RAID_STATE,
  beaten,
  bossMax,
  bossOf,
  bossWins,
  bossOfWeek,
  daysLeft,
  finUnsent,
  hpLeft,
  inLine,
  markLine,
  markPast,
  newRaid,
  raidHit,
  raidHits,
  raidFoe,
  raidLoot,
  raidSet,
  raidsDue,
  roomToday,
  titleAt,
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
    const line = await runTransaction(fs, async tx => {
      const cur = await tx.get(ref),
        raid = cur.exists() ? cur.data() : newRaid(wk, max),
        mine = rec?.wk === wk && unsent(raid, cid, rec);
      if (!cur.exists()) tx.set(ref, mine ? { ...raid, dmg: { [cid]: rec.n || 0 }, at: { [cid]: Date.now() } } : raid);
      else if (mine)
        tx.update(ref, { [`dmg.${cid}`]: Math.max(rec.n || 0, raid.dmg?.[cid] || 0), [`at.${cid}`]: Date.now() });
      // the hit that takes the bar past a mark writes the feed line, so there is only ever one
      const mark = mine ? markPast(raid.max, hpLeft(raid), hpLeft(withMine(raid, cid, { ...rec, in: true }))) : '';
      return mark ? markLine(raid, mark) : '';
    });
    if (line && active === cid) postFeed(line, 0);
  } catch (e) {
    console.warn('Could not reach the family raid', e);
    waitTill = Date.now() + RETRY;
  } finally {
    busy = false;
  }
}
// Tell the family this hero won their finishing battle
async function writeFin(cid, raid) {
  if (busy || Date.now() < waitTill) return;
  busy = true;
  const ref = doc(fs, 'raids', raid.wk);
  try {
    const first = await runTransaction(fs, async tx => {
      const cur = await tx.get(ref);
      if (!cur.exists() || cur.data().fin?.[cid]) return false;
      tx.update(ref, { [`fin.${cid}`]: true });
      return true;
    });
    if (first && active === cid) postFeed(`won the finishing battle against ${inLine(bossOf(raid.boss).n)}`, 0);
  } catch (e) {
    console.warn('Could not reach the family raid', e);
    waitTill = Date.now() + RETRY;
  } finally {
    busy = false;
  }
}
// Anything the server is missing: this week's boss, hits made while there was no signal, or a finishing battle
function sync() {
  if (!on_() || lab || !heard || !active) return;
  const raid = raids[weekStart()],
    rec = state.raid,
    undoable = held >= 0 && rec?.n === held;
  if (!raid || (!undoable && unsent(raid, active, rec))) return void write(active, undoable ? null : { ...rec });
  const won = finUnsent(raids, active, rec);
  if (won) writeFin(active, won);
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

// ---------- the finishing battle ----------
// An empty bar means the boss is staggered. Everyone who helped has one battle to finish it, in their own game, for
// their share of the loot. It is free, can be tried again, and waits as long as the record is among the last five.
const due = () => (on_() && active ? raidsDue(all(), active, state.raid) : []);
let hailing = false;
function hail() {
  hailing = false;
  const r = due().at(-1);
  if (!r || state.raid.hail === r.wk || bt) return;
  state.raid = { ...state.raid, hail: r.wk };
  save();
  const b = bossOf(r.boss);
  emit('cheer', {
    size: 'win',
    head: `${b.n} is staggered!`,
    sub: 'Your family did it! One last battle is yours.',
    pic: bossPic(b, 128),
  });
  toast(`Your family wore ${inLine(b.n)} down! Finish the fight for your loot.`);
}
function finish(wk) {
  const r = due().find(x => x.wk === wk);
  if (!r) return;
  openRaid({
    foe: raidFoe(r, flag('classes') ? myClassLv(myClass()) : myLevel()),
    wk,
    pic: bossPic(bossOf(r.boss), 0), // sized by raid.css
    win: () => won(r),
  });
}
// the battle is won: this hero's loot, once a boss
function won(r) {
  if ((state.raid.got || []).includes(r.wk)) return { got: {}, gold: 0, pot: 0 };
  const b = bossOf(r.boss),
    n = inLine(b.n),
    got = raidLoot(REGION_MAT[b.id], flag('classes') ? MONSTER_PART[b.mon] : '', settings),
    gold = difEarn(raidSet(settings, 'raidGold'));
  const won = bossWins(state);
  won[b.id] = (won[b.id] || 0) + 1;
  state.raid = { ...state.raid, got: [...(state.raid.got || []), r.wk].slice(-GOT_KEEP), won };
  // it comes once a week, so a full pack never costs a hero their share
  const { left } = lootToPack(got);
  for (const k in left) if (left[k] > 0) state.mats[k] = (state.mats[k] || 0) + left[k];
  state.gold += gold;
  const pot = potWin(r.wk); // Stars for the family pot, never for the hero
  state.wins = (state.wins || 0) + 1;
  state.log.unshift({ t: `Finished ${n} with the family`, xp: 0, prof: null, ts: Date.now(), gold });
  const title = titleAt(Object.values(won).reduce((a, n) => a + n, 0));
  emit('battleWin', { monster: b.mon, region: b.id, at: state.map?.at, how: 'battle', gold, raid: b.id });
  emit('cheer', {
    size: 'win',
    head: `${b.n} is beaten!`,
    sub:
      [title && `New title: ${title}`, pot && `+${pot} ★ for the family pot`].filter(Boolean).join(' · ') ||
      'You landed the last blow!',
    pic: bossPic(b, 128),
  });
  if (lab) (r.fin ??= {})[active] = true;
  save();
  sync();
  return { got, gold, pot };
}
// the battle that waits, as one line: the boards and the Battle screen
const finishLine = r => {
  const b = bossOf(r.boss);
  return `<button type="button" class="knline rdline rdfin" data-raidfight="${r.wk}">${bossPic(b, 40)}<span class="knlt">${esc(b.n)} is staggered!<small>Win the last battle for your loot</small></span><span class="rdgo">Fight</span></button>`;
};
export const raidFinish = () => due().map(finishLine).join('');
// one family week, for "Our week" (week.js): its boss, whether it was beaten, and what each hero did
export function raidWeek(ws) {
  const r = on_() ? withMine(all()[ws], active, state.raid) : null;
  return r
    ? { n: inLine(bossOf(r.boss).n), pic: bossPic(bossOf(r.boss), 48), beaten: beaten(r), dmg: r.dmg || {} }
    : null;
}

// ---------- what the family sees ----------
// a pixel crown, until each boss has its own picture
const crown = ([x, y]) =>
  `<svg class="rdcrown" style="left:${x}%;bottom:${100 - y}%" viewBox="0 0 12 7" aria-hidden="true" shape-rendering="crispEdges"><path fill="#7a4a12" d="M0 0h2v2h1v1h1V2h1V0h2v2h1v1h1V2h1V0h2v7H0z"/><path fill="#f4c34f" d="M1 1v5h10V1h-1v2H9v1H7V1H5v3H3V3H2V1z"/><path fill="#ff6b5a" d="M3 5h1v1H3zM8 5h1v1H8z"/><path fill="#8fc8ff" d="M5 5h2v1H5z"/></svg>`;
export const bossPic = (b, px) =>
  `<span class="rdboss"${px ? ` style="--px:${px}px"` : ''}><img class="pix" src="art/mon/${b.pic || b.mon}.png" alt="" width="${px || 96}" height="${px || 96}">${b.pic ? '' : crown(b.crown)}</span>`;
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
  const raid = raidNow(),
    last = due();
  if (!raid) return '';
  // this week's boss, unless its own battle is one of the lines above it
  if (last.some(r => r.wk === raid.wk)) return raidFinish();
  const b = bossOf(raid.boss),
    down = beaten(raid);
  return `${raidFinish()}<a class="knline rdline${down ? ' down' : ''}" href="#family">${bossPic(b, 40)}<span class="knlt">${esc(b.n)}${down ? '<small>Beaten! A new boss comes on Monday</small>' : bar(raid)}</span><b>${down ? '✓' : n0(hpLeft(raid))}</b></a>`;
}
function faces(raid) {
  return Object.keys(chars)
    .sort()
    .map(id => {
      const c = chars[id],
        n = raid.dmg?.[id] || 0,
        in_ = tookPart(raid, id);
      return `<li class="${in_ ? '' : 'rest'}" style="--mc:${colourOf(id)}"><span class="favatar">${heroSvg(lookOf(id, c.look), 28)}</span><span class="rdwho"><b class="fname">${esc(c.name)}</b><span class="sub">${n ? `${n0(n)} damage` : in_ ? 'Joined in' : 'Not yet this week'}${raid.fin?.[id] ? ' · Finished it' : ''}</span></span></li>`;
    })
    .join('');
}
function cardHtml(raid) {
  const b = bossOf(raid.boss),
    down = beaten(raid),
    mine = due().some(r => r.wk === raid.wk),
    room = roomToday(state.raid, gameDay(), settings),
    cap = raidSet(settings, 'raidDay');
  const foot = down
    ? mine
      ? `Your battle is free, and you can try it as often as you like.${potPerWin() ? ` Win it and ${potPerWin()} ★ go to the family pot.` : ''}`
      : (state.raid?.got || []).includes(raid.wk)
        ? 'You finished it! Your loot is in your pack.'
        : tookPart(raid, active)
          ? 'Your battle opens in a moment.'
          : 'Finish any real-life quest this week and you get a battle and loot too.'
    : room
      ? `Every real-life quest hits the boss for its worth, up to ${cap} a day for each hero. You can still hit for ${room} today.`
      : `You hit as hard as one hero can today (${cap}). Your next hit is tomorrow.`;
  return `<div class="rdscene${down && !mine ? ' down' : ''}">${bossPic(b, 96)}<span class="pill rdleft">${down ? (mine ? 'Staggered!' : 'Beaten!') : leaveLine()}</span></div>
 <div class="body"><h2 class="rdname">${esc(b.n)}</h2>
 <p class="sub">${down ? 'Your family did it together. A new boss comes on Monday.' : esc(b.line)}</p>
 <div class="rdhp">${bar(raid)}<b>${n0(hpLeft(raid))} of ${n0(raid.max)}</b></div>
 <ul class="rdfaces">${faces(raid)}</ul>
 ${mine ? `<button type="button" class="go rdfight" data-raidfight="${raid.wk}">Finish the fight!</button>` : ''}<p class="sub">${foot}</p></div>`;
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
  const last = due().at(-1);
  if (last && !hailing && !bt && state.raid.hail !== last.wk) {
    hailing = true;
    setTimeout(hail, 0); // not inside a draw: it saves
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
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-raidfight]');
    if (b && loaded) finish(b.dataset.raidfight);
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
