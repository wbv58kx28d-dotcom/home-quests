// Home Quests: The quest board and the other per-hero views, the quest modal, and quest actions.
import { showChest } from './chest.js';
import { joinNames } from './together-rules.js';
import { chainDone, color, firstStep, liveSteps, nextPick, payWords, stepStarKey } from './rules.js';
import { BOOK_KINDS, READ_MAX, TELL, readSession, tellDone, tellStars, timerMin } from './reading-rules.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  doc,
  addDoc,
  collection,
  arrayUnion,
  arrayRemove,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  CNAME,
  ROMAN,
  STARTER_OFFER,
  active,
  auth,
  award,
  chars,
  emit,
  findQuest,
  flag,
  fs,
  gameDay,
  onTick,
  headerChip,
  houseQuests,
  isKid,
  isOwner,
  ironAvail,
  ironObj,
  ironSeq,
  lab,
  loaded,
  me,
  merge,
  myQuests,
  offers,
  onLeave,
  onRender,
  others,
  partyMul,
  profile,
  quote,
  quoteShow,
  lean,
  difEarn,
  render,
  rested,
  save,
  setHTML,
  setState,
  setUnsubs,
  settings,
  starTag,
  shown,
  stars,
  starsNow,
  capNow,
  starTaken,
  payNow,
  now,
  sameAs,
  oncePerDay,
  starredToday,
  stepStars,
  state,
  toast,
  unsubs,
  weekStart,
  withUndo,
} from './core.js';
import { bookBlock, readOn, readQuest } from './reading.js';
import { routineDailies, routineObjectives } from './routines.js';
import { GOOD_IDS, goodBonus, goodDay, goodToNext, partXP, partsOf, routinePic } from './routines-rules.js';
import { songBlock } from './songbook.js';
import { pathsBlock } from './paths.js';
import { lessonBlock } from './lessons.js';
import { hourName } from './admin.js';
import { bySkill, pay, qtOn, typeCards } from './questtypes.js';
import { countLine, leftLine } from './questtypes-rules.js';
import { festBoard } from './festival.js';
import { petBoardHtml } from './pets.js';
import { AP, apf, earnAP } from './travel.js';
import { buildsOf, buildsTxt } from './builds-rules.js';
import { buyReward } from './treasure.js';

// what a quest builds when it isn't its profession's own stat (switch `builds`): for award(), and in words
const buildSt = q => (flag('builds') && buildsOf(q)) || undefined;
const buildTag = q => (buildSt(q) ? ` · builds ${buildsTxt(buildSt(q))}` : '');

// ---------- render ----------

// pic: a picture file in place of the drawn sprite (a routine's own picture)
const qRow = ({ icon, col, nm, meta, btn, cls = '', pic = '' }) =>
  `<div class="q ${cls}">${pic ? `<img class="pix songic" src="${pic}" alt="" width="28" height="28">` : spr(icon, 28, col)}<div><div class="nm">${nm}</div><div class="mt">${meta}</div></div>${btn}</div>`;
// Another module can add a built-in daily of its own (the plant shelf's "Water your plants", plan 39):
// fn() returns today's entries, each {id, prof, n, min} like DAILY's, and optionally: meta (the row's own line),
// pic (a picture file), emoji (a kid tile's picture), open() (what the button does in place of the quest dialog),
// onDone() (called after the quest is finished and paid).
const dailySources = [];
export const dailySource = fn => dailySources.push(fn);
const sourced = () => dailySources.flatMap(f => f() || []);
// today's dailies (the road quest first when travelling); kid mode draws the same list as tiles
function dailyList() {
  const day = gameDay();
  if (state.daily.day !== day) state.daily = { day, done: [] };
  const road = state.map.to
    ? [
        {
          id: 'd-road',
          prof: 'iron',
          st: 'END',
          n: `Road quest: march toward ${PLACE[state.map.to].n}`,
          min: 20,
          road: 1,
        },
      ]
    : [];
  // a grown-up can switch built-in dailies off for one hero (plan 18), kept on the hero's chars document
  const off = flag('dailyoff') || flag('questboards') ? [].concat(chars[active]?.dailyOff || []) : [];
  return [
    // morning and evening tick lists (plan 24) and the good-day lists (plan 36), set per hero by a grown-up;
    // with parts on, each carries what is ticked so far today
    ...routineDailies().map(withParts),
    ...road.filter(d => !off.includes(d.id)),
    // a kid's list has its own "Help with the dishes", so the built-in Dishes daily is left off her board
    ...(profile.iron ? DAILY : DAILY.filter(d => !d.walk)).filter(
      d => !off.includes(d.id) && !(d.id === 'd-dish' && isKid() && shown(findQuest('k-dish'))),
    ),
    ...sourced().filter(d => !off.includes(d.id)),
    ...[...myQuests(), ...houseQuests()]
      .filter(q => q.type === 'daily')
      .map(q => ({
        id: q.id,
        prof: q.prof,
        n: q.n,
        min: firstStep(q)?.min || 15,
        diff: firstStep(q)?.diff || 1,
        party: q.party,
        st: buildSt(q),
        q,
      })),
  ];
}
// A daily with parts (plan 35 step 2, built in plan 36): a tick list ticked a few at a time, Stars when all are
// ticked. On with the good-day dailies, the quest types board or ticking on the board (`boardticks`).
const partsOn = () => flag('goodday') || flag('questtypes') || flag('boardticks');
function withParts(d) {
  if (!partsOn() || !d.routine) return d;
  const parts = partsOf(d, state.daily.part);
  return { ...d, parts, ...(parts.n && !parts.all ? { note: `${parts.n} of ${parts.of} done · keep going!` } : {}) };
}
// A quest made in the Quest Creator can be edited by its maker or a grown-up (docs/plans/02-edit-quest-stars.md)
export const canEditQuest = q =>
  flag('questedit') && !isKid() && !!q && !!q.uid && !q.gone && (q.uid === me.uid || isOwner);
// Remember chains this hero has finished, so a step added to one later doesn't reopen it (state.fin).
function noteFinished() {
  let added = false;
  for (const q of [...myQuests(), ...houseQuests()])
    if (
      (q.type === 'chain' || q.type === 'once') &&
      (state.prog[q.id] || []).length &&
      !state.fin.includes(q.id) &&
      chainDone(q, state.prog[q.id])
    ) {
      state.fin.push(q.id);
      added = true;
    }
  if (added) save(); // a chain finished before state.fin existed, or finished by an edit that removed its last steps
}
// Tick some of a list now and the rest later: each new tick pays its share of the list's XP; the Stars land
// with the last tick, when the daily counts as done.
function partsQuest(d) {
  const before = d.parts.ticked;
  openQuest({
    type: 'daily',
    title: d.n,
    icon: d.prof,
    col: PROF[d.prof].c,
    sections: [['Tick what you have done. Come back later for the rest', routineObjectives(d)]],
    min: d.min,
    party: d.q?.party,
    solo: true,
    parts: d.routine.map(i => before.includes(i[0])),
    onDone: r => partsDone(d, before, r),
  });
}
// the new ticks of a tick list (r.ticks: one flag per item, r.xp: the whole list's XP, r.p: who joined): each new
// tick pays its share; the Stars land with the last tick, when the daily counts as done
function partsDone(d, before, r) {
  const now = d.routine.filter((_, i) => r.ticks[i]).map(i => i[0]);
  const fresh = now.filter(id => !before.includes(id));
  if (!fresh.length) return;
  const ticked = [...before, ...fresh];
  state.daily.part = { ...(state.daily.part || {}), [d.id]: ticked };
  const all = ticked.length >= d.routine.length;
  if (all) state.daily.done.push(d.id);
  // each tick pays its share to its own skill (and stat), so reading-like ticks still grow the right stat;
  // ticks of the same skill go together in one award. The Stars ride on the last award.
  const groups = new Map();
  for (const id of fresh) {
    const it = d.routine.find(i => i[0] === id);
    const key = (it[3] || d.prof) + ':' + (it[4] || '');
    groups.set(key, [...(groups.get(key) || []), id]);
  }
  let n0 = before.length;
  [...groups].forEach(([key, ids], gi) => {
    const [prof, st] = key.split(':');
    const last = gi === groups.size - 1;
    award({
      xp: partXP(r.xp, ids.length, n0, d.routine.length),
      prof,
      st: st || undefined,
      diff: d.diff,
      txt: all && last ? d.n : `${d.n}: ${ticked.length} of ${d.routine.length}`,
      party: r.p,
      day: true,
      capped: true,
      stars: all && last ? stars(d.id) : 0,
      quiet: !last,
      solo: true,
      // the last tick is the whole list done: a chore monster may be waiting for that
      ...(all && last ? { src: { kind: 'daily', id: d.id, prof: d.prof } } : {}),
    });
    n0 += ids.length;
  });
  if (all) goodDayCheck();
}
// Tick one item of a routine right on the board (switch `boardticks`): no box to fill in, the tick saves at
// once with the usual Undo. Pays like ticking that one box in the list's own box; p = who joined ('' = nobody).
export function tickRoutine(id, item, p = '') {
  const d = routineDailies().find(x => x.id === id);
  if (!d || state.daily.done.includes(id) || !d.routine.some(i => i[0] === item)) return;
  const before = partsOf(d, state.daily.part).ticked;
  if (before.includes(item)) return;
  const ticks = d.routine.map(i => before.includes(i[0]) || i[0] === item);
  const xp = Math.round(quote(d.min, { allObj: true, party: p, type: 'daily' }));
  const ap = ((d.min / AP.min()) * lean('daily').ap) / d.routine.length;
  withUndo(
    () => {
      partsDone(d, before, { ticks, xp, p });
      if (ap) earnAP(ap, 'quest', true);
    },
    () => (state.daily.done.includes(id) ? 'All done!' : 'chips'),
  );
}
// Every good-day list done today: a Good Day. 3 in a row pays a bonus Star, 7 in a row 3 Stars and the
// Good Week chest (plan 36).
function goodDayCheck() {
  const lists = dailyList().filter(x => GOOD_IDS.includes(x.id));
  if (!flag('goodday') || !lists.length || !lists.every(x => state.daily.done.includes(x.id))) return;
  const today = gameDay();
  if (state.good?.last === today) return;
  state.good = goodDay(state.good, today);
  const b = goodBonus(state.good.run),
    had = state.stars || 0;
  award({
    xp: b.xp,
    prof: null,
    txt: b.chest
      ? `Good Week! ${state.good.run} Good Days in a row: chest opened`
      : `Good Day! ${state.good.run} in a row`,
    stars: b.stars,
    nofeed: !b.stars,
  });
  const held = (state.stars || 0) === had; // a kid's Stars wait for a grown-up's check (treasure.js)
  // the Good Week chest opens in 3D (switch `chest3d`), over the quest's own rewards table
  if (b.chest)
    setTimeout(
      () =>
        showChest({
          gold: true,
          head: 'Good Week chest!',
          loot: [
            { ic: 'rw_star', n: b.stars, t: held ? 'Stars after a grown-up checks' : b.stars === 1 ? 'Star' : 'Stars' },
            { ic: 'rw_xp', n: difEarn(b.xp), t: 'XP' },
          ],
        }),
      350,
    );
}
// the streak, under the dailies
function goodLine(kid) {
  if (!flag('goodday') || !dailyList().some(x => GOOD_IDS.includes(x.id))) return '';
  const g = state.good || {},
    y = gameDay();
  const run = g.last && (g.last === y || goodDay(g, y).run > 1) ? +g.run || 0 : 0;
  const next = goodToNext(run);
  // no streak yet: say what starts one instead of "streak: 0"
  if (!run)
    return kid
      ? `<p class="kpace">${next} Good Days in a row earn a bonus ★</p>`
      : `<div class="note cachenote">${next} Good Days in a row earn a bonus ★. Finish every good-day list to count the day.</div>`;
  return kid
    ? `<p class="kpace">🔥 Good Day streak: ${run}! ${next} more Good Day${next > 1 ? 's' : ''} for a bonus ★</p>`
    : `<div class="note cachenote">Good Day streak: ${run} in a row · ${next} more for a bonus ★. Finish every good-day list to count the day.</div>`;
}
// a part-done list's pips, like a chain's steps
const pips = p =>
  `<span class="steps partpips" aria-hidden="true">${Array.from({ length: p.of }, (_, i) => `<i class="${i < p.n ? 'f' : ''}"></i>`).join('')}</span>`;
// one daily's row on the grown-up board
// Tick lists that fold open on the board (switch `boardticks`), on the kid board and the grown-up one: which
// are open on this device, and who joined (the grown-up fold's "With" picker), by daily id. Not saved.
export const ticksOn = () => flag('boardticks');
export const foldOpen = new Set();
const foldWith = {};
// the one-tap button's word: "Tick" reads as "do it", where "Done" could read as already done
export const tapWord = () => (ticksOn() ? 'Tick' : 'Done');
const itemImg = (id, emoji, px) => {
  const src = routinePic(id);
  return src
    ? `<img class="pix" src="${esc(src)}" alt="" width="${px}" height="${px}">`
    : `<span class="gtemo" aria-hidden="true">${esc(emoji || '')}</span>`;
};
// a routine's row on the grown-up board, folded (its items as tiny pictures) or open (a short list to tick)
function foldRow(d) {
  const { ticked } = partsOf(d, state.daily.part);
  const open = foldOpen.has(d.id),
    n = ticked.length,
    of = d.routine.length;
  const xp = Math.round(quote(d.min, { allObj: true, type: 'daily' }));
  const pipsHtml = `<span class="gpips" aria-hidden="true">${d.routine.map(([id, , emoji]) => `<span class="${ticked.includes(id) ? 'y' : ''}">${itemImg(id, emoji, 14)}</span>`).join('')}</span>`;
  const head = qRow({
    icon: d.prof,
    col: PROF[d.prof].c,
    nm: esc(d.n),
    pic: d.pic || routinePic(d.id),
    meta: open
      ? `${n} of ${of} · tick each one you did · ${difEarn(xp)} XP · ${PROF[d.prof].n}`
      : `${n} of ${of} ${pipsHtml} · ${difEarn(xp)} XP${starNow(asQuest(d), d.prof)}`,
    btn: `<button type="button" class="qb gop" data-rtfold="${esc(d.id)}" aria-expanded="${open}" aria-label="${open ? 'Close' : 'Open'} ${esc(d.n)}">${open ? '▴' : '▾'}</button>`,
  });
  if (!open) return head;
  const items = d.routine
    .map(([id, words, emoji], i) => {
      const y = ticked.includes(id);
      return `<button type="button" class="gi${y ? ' y' : ''}" data-rttick="${esc(d.id)}|${esc(id)}" aria-pressed="${y}"${y ? ' disabled' : ''}>${itemImg(id, emoji, 28)}<span class="gnm">${esc(words)}</span><span class="gxp">+${difEarn(partXP(xp, 1, i, of))} XP</span><span class="gbx" aria-hidden="true">${y ? '✓' : ''}</span></button>`;
    })
    .join('');
  const sr = stars(d.id);
  const withSel = `<select data-rtwith="${esc(d.id)}" aria-label="Who joined you?"><option value="">With: just me</option>${others()
    .map(([, m]) => `<option${foldWith[d.id] === m.name ? ' selected' : ''}>${esc(m.name)}</option>`)
    .join('')}<option${foldWith[d.id] === 'Someone else' ? ' selected' : ''}>Someone else</option></select>`;
  return `<div class="gfold">${head}<div class="glist">${items}</div><div class="gfoot"><span>${sr ? `★ ${sr} when all ${of} are ticked` : `Ticked as you go, all ${of} by the end of the day`}</span>${withSel}</div></div>`;
}
// a daily as a quest: the custom one's own document, or just its id
const asQuest = d => d.q || findQuest(d.id) || { id: d.id };
// the Stars on a row: what it pays now, or where they went (a double, or the daily cap is full)
const starNow = (q, prof) => (w => (w ? ` · ${w}` : starTag(q.id, prof)))(payWords(payNow(q)));
function dailyRow(d, done) {
  if (ticksOn() && d.routine?.length && !done) return foldRow(d);
  const meta = d.meta
    ? esc(d.meta)
    : d.road
      ? `+${apf(AP.road())} AP on the road · ${quoteShow(d.min, { allObj: 1, type: 'daily' })} XP`
      : d.walk
        ? `Walk ${state.walkGoal} miles · ${difEarn(Math.round(d.min * 2 * lean('daily').xp))}+ XP · Endurance`
        : d.parts?.n
          ? `${d.parts.n} of ${d.parts.of} ticked · Stars when all are done${pips(d.parts)}`
          : d.routine
            ? `${d.routine.length} to tick${d.parts ? ', any time today' : ''} · ${quoteShow(d.min, { allObj: 1, type: 'daily' })} XP · ${PROF[d.prof].n}`
            : `${d.min} min · ${quoteShow(d.min, { allObj: 1, type: 'daily' })} XP · ${PROF[d.prof].n}${d.q ? buildTag(d.q) : ''}`;
  const sm = done ? starTag(d.id, d.prof) : starNow(asQuest(d), d.prof);
  return qRow({
    icon: d.road ? 'boot' : d.walk ? 'walk' : d.id === 'd-dish' ? 'dish' : d.prof,
    col: PROF[d.prof].c,
    nm: esc(d.n),
    pic: d.pic || (d.routine ? routinePic(d.id) : ''),
    meta: meta + (d.meta && d.open ? '' : sm),
    cls: done ? 'done' : '',
    btn: done
      ? '<span class="qb ok" role="img" aria-label="Done today">✓</span>'
      : `<button class="qb" data-daily="${esc(d.id)}">${d.parts?.n ? `${d.parts.n}/${d.parts.of}` : d.parts ? 'Tick' : tapWord()}</button>`,
  });
}
function renderBoard() {
  const dl = dailyList();
  const doneN = dl.filter(d => state.daily.done.includes(d.id)).length;
  // with the daily Star cap on: how many of today's Stars from dailies and repeatables are earned
  const cap = capNow();
  $('resetBadge').textContent =
    `${doneN} of ${dl.length} done · resets ${hourName(+settings.resetHour || 0)}` +
    (cap ? ` · ★ ${Math.min(cap.used, cap.cap)} of ${cap.cap} today` : '');
  const ws = weekStart();
  const wk = Object.keys(state.days).filter(d => d >= ws).length;
  const dRows = dl.map(d => {
    const done = state.daily.done.includes(d.id);
    return { d, done, html: dailyRow(d, done) };
  });
  const dailiesHtml =
    (dl.length
      ? `<div class="segbar" aria-hidden="true">${dl.map(d => `<i class="${state.daily.done.includes(d.id) ? 'ok' : ''}"></i>`).join('')}</div>`
      : '') +
    dRows.map(r => r.html).join('') +
    goodLine() +
    `<div class="note cachenote">Weekly cache: active on ${Math.min(wk, 5)} of 5 days this week${state.cacheWk === ws ? ' · claimed' : ''}. ${wk >= 5 && state.cacheWk !== ws ? '<button class="go mini" data-cache>Open cache +100 XP</button>' : ''}</div>` +
    (profile.iron
      ? `<div class="row" style="margin-top:8px"><label style="flex:0 1 180px">Daily walk goal (miles)<input id="walkGoal" type="number" step="0.1" min="0.2" value="${state.walkGoal}"></label></div>`
      : '');
  const qt = qtOn();
  $('v-board').classList.toggle('qt', qt);
  $('qtWrap').hidden = !qt;
  setHTML('dailies', qt ? '' : dailiesHtml); // with quest types on, each list is drawn once, in its type card
  $('ironCard').hidden = !profile.iron;
  let ironHtml = '';
  const ironEntries = [];
  if (profile.iron) {
    const ch = IRONCH[state.iron.ch],
      seq = ironSeq(),
      done = new Set(state.iron.done),
      av = ironAvail();
    const avRows = av.map(s => ({
      s,
      html: qRow({
        icon: 'iron',
        col: s.p.k === 'str' ? '#ff8a2a' : s.p.k === 'walk' ? '#e3b35b' : '#62c96d',
        nm: esc(s.p.t),
        meta: `${s.p.f} · ${s.p.min} min · about ${quoteShow(s.p.min, { allObj: 1 })} XP · circuit ${s.circ}${starTag('iron')}`,
        btn: `<button class="qb" data-iron="${s.i}">Start</button>`,
      }),
    }));
    for (const r of avRows) ironEntries.push({ type: 'path', ...pay(r.s.p.min, 'iron'), abil: 1, html: r.html });
    $('ironTier').textContent = `${ch.n} · ${ROMAN[Math.min(7, state.iron.tier - 1)]}`;
    ironHtml = `<p class="sub">Chapter ${state.iron.ch + 1} of ${IRONCH.length}, ${ch.circ} circuit${ch.circ > 1 ? 's' : ''}. ${ch.n}: ${PHASES[ch.ph].eff} ${done.size} of ${seq.length} quests done.</p>
  <div class="steps">${seq.map(s => `<i class="${done.has(s.i) ? 'f' : ''}" title="${esc(s.p.t)}"></i>`).join('')}${ch.boss ? '<i class="b" title="Boss"></i>' : ''}</div>
  ${avRows.map(r => r.html).join('')}
  ${ch.boss ? qRow({ icon: 'boss', col: '#e05656', nm: 'Boss: ' + ch.boss.n, meta: av.length ? 'Unlocks when every quest in this chapter is done' : `${quoteShow(ch.boss.min, { boss: 1 })} XP · chapter finale${starTag('iron-boss')}`, cls: av.length ? 'lock' : '', btn: av.length ? '' : '<button class="qb" data-ironboss>Fight</button>' }) : av.length ? '' : `<button class="go" data-ironnext>Finish Deload and start Iron Path ${ROMAN[Math.min(7, state.iron.tier)]}</button>`}`;
    $('iron').innerHTML = qt ? '' : ironHtml;
  }
  const mq = myQuests().filter(q => q.type !== 'daily');
  const chains = mq
    .filter(q => q.type === 'chain' || q.type === 'once')
    .filter(q => !chainDone(q, state.prog[q.id], state.fin));
  const reps = mq.filter(q => q.type === 'repeat');
  // a house chain with no step left (hers, or the family's on the shared board) goes on a shelf, not an empty card
  const hq = houseQuests().filter(q => q.type !== 'daily'),
    hDone = hq.filter(q => q.type !== 'repeat' && chainOver(q));
  const of = offers();
  const offersHtml = of
    .map(q =>
      qRow({
        icon: q.prof,
        col: PROF[q.prof].c,
        nm: esc(q.n),
        meta: `${PROF[q.prof].n} · ${liveSteps(q).length} step${liveSteps(q).length > 1 ? 's' : ''}${q.by ? ' · from ' + esc(q.by) : ''}`,
        btn: `<button class="qb ghost" data-accept="${esc(q.id)}">Accept</button>`,
      }),
    )
    .join('');
  if (qt) {
    for (const id of ['profq', 'house', 'offers']) setHTML(id, '');
    return typesBoard({
      dl,
      doneN,
      dRows,
      dailiesHtml,
      ironHtml,
      ironEntries,
      chains,
      reps,
      mq,
      hq,
      hDone,
      of,
      offersHtml,
    });
  }
  setHTML('qtBoard', '');
  setHTML(
    'profq',
    `${pathsBlock()}${nextLine(chains, reps)}${chains.map(chainBlock).join('') || '<p class="empty">No open quest chains. Accept an offer below or make one in the Quest Creator.</p>'}
  ${reps.length ? `<div class="sect">Repeatable</div>${reps.map(repRow).join('')}` : ''}
  <div class="sect">Lore: reading</div>${bookBlock()}${songBlock()}${lessonBlock()}${doneBlock(mq)}`,
  );
  $('house').innerHTML =
    hq
      .filter(q => !hDone.includes(q))
      .map(q => (q.type === 'repeat' ? repRow(q) : chainBlock(q)))
      .join('') + houseDoneBlock(hDone) || '<p class="empty">No household quests yet.</p>';
  $('offers').innerHTML = offersHtml || '<p class="empty">No new offers.</p>';
}
// Quest types (plan 35, switch `questtypes`): the same rows as the cards above, sorted into one folding card per
// named type, in a fixed order. Nothing about a quest changes; only where it is drawn.
function typesBoard({
  dl,
  doneN,
  dRows,
  dailiesHtml,
  ironHtml,
  ironEntries,
  chains,
  reps,
  mq,
  hq,
  hDone,
  of,
  offersHtml,
}) {
  const houseTag = h => h.replace('<div class="mt">', '<div class="mt">Household · ');
  const hOpen = hq.filter(q => !hDone.includes(q));
  const isRead = q => !!q.read && readOn();
  const myReps = reps.filter(q => !isRead(q)),
    hReps = hOpen.filter(q => q.type === 'repeat' && !isRead(q)),
    readQs = [...reps, ...hOpen.filter(q => q.type === 'repeat')].filter(isRead);
  const hChains = hOpen.filter(q => q.type !== 'repeat');
  const books = state.books.filter(b => !b.done).length;
  // a rank trial is the boss of that skill's path: with Paths on, the path chapter carries it instead
  const trials = flag('paths')
    ? []
    : Object.keys(PROF).filter(k => state.skill[k] >= state.cap[k] && state.cap[k] < 100 && PROF[k].trial);
  const trialRowList = trials.map(k => {
    const ri = Math.min(3, Math.floor((state.cap[k] - 1) / 25));
    return qRow({
      icon: 'boss',
      col: PROF[k].c,
      nm: 'Rank trial: ' + esc(PROF[k].trial[ri]),
      meta: `${PROF[k].n} · 150 XP · skill cap goes to ${state.cap[k] + 25}${starTag('trial')}`,
      btn: `<button class="qb" data-trial="${k}">Trial</button>`,
    });
  });
  const trialRows = trialRowList.join('');
  const paths = pathsBlock();
  const pathBody = `${ironHtml ? `<div class="sect">Iron Path · ${esc($('ironTier').textContent)}</div>${ironHtml}` : ''}${paths}${trialRows ? `<div class="sect">Rank trials</div>${trialRows}` : ''}`;
  const fest = festBoard(),
    pet = petBoardHtml(),
    lessons = lessonBlock(),
    songs = songBlock();
  const left = dl.length - doneN;
  const parts = {
    daily: { body: dailiesHtml, status: leftLine(left, dl.length), due: left > 0 },
    fest: fest || {},
    rep: {
      body: bySkill([
        ...myReps.map(q => ({ prof: q.prof, html: repRow(q) })),
        ...hReps.map(q => ({ prof: q.prof, html: houseTag(repRow(q)) })),
      ]),
      status: countLine(myReps.length + hReps.length, 'quest'),
    },
    read: {
      body: readQs.map(repRow).join('') + bookBlock(),
      status: countLine(books, 'book'),
    },
    lesson: { body: lessons },
    song: { body: songs },
    cook: {
      body: flag('recipes')
        ? qRow({
            icon: 'cook',
            col: PROF.cook.c,
            nm: 'The recipe book',
            meta: 'Pick a dish, cook it for real, then tick it off',
            btn: '<a class="qb qtlink" href="#recipes">Open</a>',
          })
        : '',
    },
    chain: {
      body:
        chains.map(chainBlock).join('') +
        hChains.map(q => chainBlock(q).replace(/(<span class="ptag">[^<]*)/, '$1 · Household')).join('') +
        doneBlock(mq) +
        houseDoneBlock(hDone),
      status: countLine(chains.length + hChains.length, 'open', 'open'),
    },
    path: {
      body: pathBody.trim(),
      status: trials.length ? countLine(trials.length, 'trial') : '',
      due: !!trials.length,
    },
    pet: { body: pet ? `<a class="petline qtpet" href="#pets">${pet}</a>` : '' },
    offer: { body: offersHtml, status: countLine(of.length, 'new', 'new'), due: of.length > 0 },
  };
  // the open single quests with what each pays: they set the headers' reward levels and fill the "I need" list
  const stepEntries = (q, tag) => {
    const a = chainAvail(q),
      list = a.nonBoss.length ? a.next : a.boss ? [a.boss] : [];
    return list.map(x => ({
      type: 'chain',
      ...pay(x.s.min, stepStarKey(q.id, !!x.s.boss, settings.stars), { boss: !!x.s.boss, party: q.party }),
      html: qRow({
        icon: x.s.boss ? 'boss' : q.prof,
        col: x.s.boss ? '#e05656' : PROF[q.prof].c,
        nm: (x.s.boss ? 'Boss: ' : '') + esc(x.s.n),
        meta: `${tag}${esc(q.n)} · ${x.s.min} min${starTag(stepStarKey(q.id, !!x.s.boss, settings.stars), q.prof)}`,
        btn: `<button class="qb" data-step="${esc(q.id)}:${x.i}">${x.s.boss ? 'Fight' : 'Start'}</button>`,
      }),
    }));
  };
  const repEntry = (q, type, house) => ({
    type,
    ...pay(firstStep(q).min, q.id, { party: q.party, type }),
    html: house ? houseTag(repRow(q)) : repRow(q),
  });
  const entries = [
    ...dRows
      .filter(r => !r.done)
      .map(r => ({
        type: 'daily',
        ...pay(r.d.min, r.d.id, {
          type: 'daily',
          ...(r.d.road ? { ap: AP.road() } : r.d.walk ? { xp: Math.round(r.d.min * 2 * lean('daily').xp) } : {}),
        }),
        html: r.html,
      })),
    ...myReps.map(q => repEntry(q, 'rep')),
    ...hReps.map(q => repEntry(q, 'rep', true)),
    ...readQs.map(q => repEntry(q, 'read')),
    ...chains.flatMap(q => stepEntries(q, '')),
    ...hChains.flatMap(q => stepEntries(q, 'Household · ')),
    ...ironEntries,
    ...trials.map((k, i) => ({
      type: 'path',
      ...pay(30, 'trial', { boss: 1 }),
      abil: 1,
      html: trialRowList[i],
    })),
  ];
  setHTML('qtBoard', nextLine(chains, reps) + typeCards(parts, { entries }));
}
// "Good next quest" (plan 18): one open step picked by nextPick, with the same button its own row has
function nextLine(chains, reps) {
  if (!flag('nextquest')) return '';
  const cands = [
    ...chains.flatMap(q => {
      const a = chainAvail(q),
        list = a.nonBoss.length ? a.next : a.boss ? [a.boss] : [];
      return list.map(x => ({
        key: `step:${q.id}:${x.i}`,
        prof: q.prof,
        diff: x.s.diff,
        min: x.s.min,
        n: x.s.n,
        boss: !!x.s.boss,
        q,
      }));
    }),
    ...reps.map(q => ({
      key: `rep:${q.id}`,
      prof: q.prof,
      diff: firstStep(q)?.diff,
      min: firstStep(q)?.min,
      n: q.n,
      q,
    })),
  ].filter(c => PROF[c.prof]);
  const c = nextPick(cands, state.skill, REGION[PLACE[state.map.at]?.r]?.bonus);
  if (!c) return '';
  const [col] = color(+c.diff || 1, state.skill[c.prof]),
    [kind, id, i] = c.key.split(':');
  return `<div class="nextq">${qRow({
    icon: c.prof,
    col: PROF[c.prof].c,
    nm: `<span class="dot c-${col}" title="${CNAME[col]} skill-up" role="img" aria-label="${CNAME[col]} skill-up"></span>Good next quest: ${esc(c.n)}`,
    meta: `${PROF[c.prof].n}${c.q.n !== c.n ? ' · ' + esc(c.q.n) : ''} · ${+c.min || 0} min`,
    btn:
      kind === 'rep'
        ? `<button class="qb" data-rep="${esc(id)}">${tapWord()}</button>`
        : `<button class="qb" data-step="${esc(id)}:${i}">${c.boss ? 'Fight' : 'Start'}</button>`,
  })}</div>`;
}
function repRow(q) {
  const st = firstStep(q);
  const [c] = color(st.diff, state.skill[q.prof]);
  const b = guardOf(q)
    ? `<span class="qb ok">${esc(guardOf(q))}</span>`
    : `<button class="qb" data-rep="${esc(q.id)}">${tapWord()}</button>`;
  return qRow({
    icon: q.prof,
    col: PROF[q.prof].c,
    nm: `<span class="dot c-${c}" title="${CNAME[c]} skill-up" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(q.n)}`,
    meta: `${PROF[q.prof].n} · ${st.min} min${buildTag(q)} · ${quoteShow(st.min, { allObj: 1, party: q.party })} XP${q.party ? ' · party' : ''}${oncePerDay(q) && stars(q.id) ? (starredToday(q.id) ? ' · ★ again tomorrow' : starTag(q.id, q.prof) + ' once a day') : starNow(q, q.prof)} · you've done it ${state.reps[q.id] || 0}×${(x => (x ? '<br>' + x : ''))(extraOf(q))}`,
    // a tool beside the button (the limit box) makes two controls: keep them in one cell, so on a phone they
    // drop under the words together (style.css) and the words keep their width
    btn: (t => (t ? `<div class="row qtools">${t}${b}</div>` : b))(tools.map(f => f(q) || '').join('')),
  });
}
// Plug-ins for the shared household board (docs/plans/22-shared-board.md), so house.js needs no board edits:
//   questGuard(fn)   fn(q) returns a reason not to start it now ('' to allow), shown in place of the button
//   questExtra(fn)   fn(q) returns a short line of text for under the quest (escaped here)
//   sharedSteps(fn)  fn(q) returns step positions done by someone else that count for this hero too
//   questTools(fn)   fn(q) returns HTML for a small control beside a repeatable's button (a grown-up's limit box)
// and the event questDone {id, step, kind: 'rep'|'step'} after a repeatable or a chain step has paid out.
const guards = [],
  extras = [],
  shared = [],
  tools = [];
export const questGuard = fn => guards.push(fn);
export const questExtra = fn => extras.push(fn);
export const sharedSteps = fn => shared.push(fn);
export const questTools = fn => tools.push(fn);
// why a quest can't be started right now ('' when it can): the kid board shows such a chore as done for today
export const questBlocked = q => guardOf(q);
const guardOf = q => (q ? guards.map(f => f(q) || '').find(Boolean) || '' : '');
const extraOf = q =>
  extras
    .map(f => f(q) || '')
    .filter(Boolean)
    .map(esc)
    .join(' · ');
function chainAvail(q) {
  const d = new Set([...(state.prog[q.id] || []), ...shared.flatMap(f => f(q) || [])]);
  const open = liveSteps(q).filter(x => !d.has(x.i));
  const nonBoss = open.filter(x => !x.s.boss);
  return { nonBoss, next: nonBoss.slice(0, 3), boss: open.find(x => x.s.boss), d };
}
// What a confirmed two-tap button does, for kinds a feature adds: armAction('kind', id => ...). The board
// saves and redraws afterwards.
const ARMED = {};
export const armAction = (kind, fn) => {
  ARMED[kind] = fn;
};
// Two-tap buttons for things that are hard to undo (remove a book, drop a quest): the first tap arms it
let qArm = '';

const armBtn = (key, label, sure) =>
  `<button class="ghost mini${qArm === key ? ' danger' : ''}" data-arm="${esc(key)}">${qArm === key ? sure : label}</button>`;
function chainBlock(q) {
  const { next, boss, nonBoss, d } = chainAvail(q);
  const P = PROF[q.prof];
  const dropable = state.accepted.includes(q.id);
  return `<div class="card chaincard" style="--pc:${P.c}"><header>${spr(q.prof, 22, P.c)}<h3>${esc(q.n)}</h3><span class="ptag">${P.n}</span>${dropable ? armBtn('drop:' + q.id, 'Drop', 'Tap again to drop') : ''}${canEditQuest(q) ? `<button class="ghost mini" data-editq="${esc(q.id)}">Edit</button>` : ''}</header><div class="body">
 <div class="steps">${liveSteps(q)
   .map(({ s, i }) => `<i class="${s.boss ? 'b ' : ''}${d.has(i) ? 'f' : ''}" title="${esc(s.n)}"></i>`)
   .join('')}</div>${(x => (x ? `<p class="sub">${x}</p>` : ''))(extraOf(q))}
 ${next
   .map(x => {
     const [c] = color(x.s.diff, state.skill[q.prof]);
     return qRow({
       icon: q.prof,
       col: P.c,
       nm: `<span class="dot c-${c}" title="${CNAME[c]} skill-up" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(x.s.n)}`,
       meta: `${x.s.min} min · ${quoteShow(x.s.min, { allObj: 1, party: q.party })} XP · difficulty ${x.s.diff}${starTag(q.id, q.prof)}`,
       btn: `<button class="qb" data-step="${esc(q.id)}:${x.i}">Start</button>`,
     });
   })
   .join('')}
 ${boss ? qRow({ icon: 'boss', col: '#e05656', nm: 'Boss: ' + esc(boss.s.n), meta: nonBoss.length ? 'Unlocks when the other steps are done' : `${quoteShow(boss.s.min, { boss: 1, party: q.party })} XP · ${boss.s.min} min${starTag(stepStarKey(q.id, true, settings.stars))}`, cls: nonBoss.length ? 'lock' : '', btn: nonBoss.length ? '' : `<button class="qb" data-step="${esc(q.id)}:${boss.i}">Fight</button>` }) : ''}
 </div></div>`;
}
// every step of a chain is done, counting steps the family did on the shared board
const chainOver = q => {
  const a = chainAvail(q);
  return !a.nonBoss.length && !a.boss;
};
// Finished house chains. No "Run it again" here: a house chain's steps are shared, and a restart would have to
// clear every hero's progress. A grown-up can make another like it.
function houseDoneBlock(done) {
  if (!done.length) return '';
  return `<details class="shelf"><summary>Finished together: ${done.length}</summary>${done
    .map(q =>
      qRow({
        icon: q.prof,
        col: PROF[q.prof].c,
        nm: esc(q.n),
        meta: `${PROF[q.prof].n} · ${liveSteps(q).length} step${liveSteps(q).length > 1 ? 's' : ''} done${(x => (x ? '<br>' + x : ''))(extraOf(q))}`,
        btn:
          flag('templates') && !isKid()
            ? `<button class="ghost mini" data-tmpl="${esc(q.id)}">Make one like it</button>`
            : '<span class="qb ok">Done</span>',
      }),
    )
    .join('')}</details>`;
}
// finished chains stay findable, and a chain (not a one-time quest) can be run again from the start
function doneBlock(mq) {
  const done = mq.filter(q => (q.type === 'chain' || q.type === 'once') && chainDone(q, state.prog[q.id], state.fin));
  if (!done.length) return '';
  return `<details class="shelf"><summary>Completed quests: ${done.length}</summary>${done.map(q => qRow({ icon: q.prof, col: PROF[q.prof].c, nm: esc(q.n), meta: `${PROF[q.prof].n} · ${liveSteps(q).length} step${liveSteps(q).length > 1 ? 's' : ''} done`, btn: `<span class="qbtns">${q.type === 'chain' ? `<button class="mini" data-rerun="${esc(q.id)}">Run it again</button>` : ''}${flag('templates') && !isKid() ? `<button class="ghost mini" data-tmpl="${esc(q.id)}">Make one like it</button>` : ''}</span>` })).join('')}</details>`;
}
// ---------- quest modal ----------
const ov = $('ov'),
  mo = $('mo');
// askPages: the most pages that can be logged (pages left in the book)
// The reading session's own fields (plan 25): which book, a timer, minutes, pages and the kind of book.
// askRead: {books: [{id, t, left, kind}], pick: a book's id or '', cfg}. The timer's start time is kept on the
// device (hq-readtimer), so closing the box, or the app, leaves it running.
const READ_KEY = 'hq-readtimer';
const readT0 = () => {
  try {
    const t = JSON.parse(localStorage.getItem(READ_KEY) || 'null');
    return t && t.who === active && +t.t0 > 0 ? +t.t0 : 0;
  } catch (e) {
    return 0;
  }
};
const readT0Set = t0 => {
  try {
    if (t0) localStorage.setItem(READ_KEY, JSON.stringify({ t0, who: active }));
    else localStorage.removeItem(READ_KEY);
  } catch (e) {}
};
let readTick = 0;
function readHtml(a) {
  const opt = a.books.map(
    b => `<option value="${esc(b.id)}"${b.id === a.pick ? ' selected' : ''}>${esc(b.t)}</option>`,
  );
  return `<label style="margin-top:12px">Which book?<select id="moBook">${opt.join('')}<option value=""${a.pick ? '' : ' selected'}>Another book</option></select></label>
  <label id="moKindRow">What kind of book?<select id="moKind">${Object.entries(BOOK_KINDS)
    .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
    .join('')}</select></label>
  <div class="readtimer"><span id="moClock" aria-live="off">0:00</span><button type="button" class="ghost" id="moTimer">Start the timer</button></div>
  <div class="row"><label>Minutes read<input id="moMin" type="number" min="0" max="${READ_MAX}" step="1" value="0" inputmode="numeric"></label><label>Pages read<input id="moPages" type="number" min="0" step="1" value="0" inputmode="numeric"></label></div>
  <p class="sub" id="moReadHint"></p>`;
}
// joinPicks(fn): fn() returns the names already picked when the quest box opens (the hero she set out with, pal.js)
const picks = [];
export const joinPicks = fn => picks.push(fn);
// Who joined in: one name in a list, or (switch `together`) everyone who helped. solo: the others earn nothing
// from it, so the box says where they get theirs
function joinHtml(party, solo, unpaid) {
  const pct = Math.round((partyMul() - 1) * 100);
  if (!flag('together'))
    return `<label style="margin-top:12px">Who joined you? (${party ? 'party quest' : 'optional'}, +${pct}% XP)<select id="moParty"><option value="">Just me</option>${others()
      .map(([, m]) => `<option>${esc(m.name)}</option>`)
      .join('')}<option ${party ? 'selected' : ''}>Someone else</option></select></label>`;
  const got = solo || unpaid ? [] : picks.flatMap(f => f() || []);
  const box = (v, on) =>
    `<label class="joinc"><input type="checkbox" value="${esc(v)}"${on ? ' checked' : ''}>${esc(v)}</label>`;
  return `<fieldset class="joins" id="moParty"><legend>Who joined you? (${party ? 'party quest' : 'optional'}, +${pct}% XP)</legend><div>${others()
    .map(([, m]) => box(m.name, got.includes(m.name)))
    .join(
      '',
    )}${box('Someone else', party && !got.length)}</div>${others().length ? `<p class="sub">${solo ? 'Everyone ticks this one on their own board to earn it.' : 'Pick everyone who helped. Each hero earns the full reward.'}</p>` : ''}</fieldset>`;
}
// everyone picked, as one line for the log: '' = just me
function joined() {
  const el = $('moParty');
  return el.tagName === 'SELECT' ? el.value : joinNames([...el.querySelectorAll('input:checked')].map(c => c.value));
}
function openQuest({
  title,
  icon,
  col,
  sections,
  min,
  boss,
  onDone,
  party,
  askMiles,
  askPages,
  askMin,
  askRead,
  noAP,
  solo, // the heroes who joined get nothing from this one (a tick list, the road quest)
  unpaid, // helpers aren't paid from this one either (a rank trial): nobody is picked ahead of time
  type, // the quest type, for the XP and AP lean (switch `lean`)
  parts, // a daily with parts: one flag per objective, true = ticked earlier today (shown ticked, locked)
}) {
  const readBook = () => askRead.books.find(b => b.id === $('moBook').value) || null;
  // the session as typed: a running timer counts as its minutes so far
  const readNow = () => {
    const b = readBook(),
      t0 = readT0();
    const pages = Math.max(0, Math.min(b ? b.left : 2000, Math.round(+$('moPages').value || 0)));
    const typed = t0 ? timerMin(t0, Date.now()) : Math.max(0, Math.round(+$('moMin').value || 0));
    const kind = b ? b.kind : $('moKind').value;
    return { ...readSession({ min: typed, pages, kind }, askRead.cfg), pages, kind, book: b ? b.id : '' };
  };
  // askMin: {lo, hi, start}: she says how many minutes it took (a practice session), and `min` follows it
  const minIn = () => Math.min(askMin.hi, Math.max(askMin.lo, Math.round(+($('moMin')?.value || 0)) || askMin.start));
  const pagesIn = () => Math.min(askPages, Math.max(1, Math.round(+($('moPages').value || 0))));
  // a quest with a single objective has no tick box: there is nothing to tick off, and the box used to hold back
  // the all-objectives XP (+10) until it was ticked, so Complete alone paid less than the board said
  const single = !parts && sections.reduce((n, [, list]) => n + list.length, 0) === 1;
  mo.innerHTML = `<header>${spr(icon, 32, col)}<h2>${esc(title)}</h2><button class="ghost" data-close>Close</button></header><div class="body">
  ${sections.map(([h, list]) => `<div class="sect">${esc(h)}</div>${list.map((o, oi) => `<label class="obj${o[3] ? ' objpic' : ''}${single ? ' obj1' : ''}">${single ? '' : `<input type="checkbox" data-o${parts?.[oi] ? ' checked disabled' : ''}>`}${o[3] ? `<img class="pix" src="${o[3]}" alt="" width="40" height="40">` : ''}<div><div><b>${esc(o[0])}</b> <span class="rx">${esc(o[1] || '')}</span></div>${o[2] ? `<div class="cue">${esc(o[2])}</div>` : ''}</div></label>`).join('')}`).join('')}
  ${askMiles ? `<label style="margin-top:12px">Miles walked<input id="moMiles" type="number" step="0.1" min="0" value="${state.walkGoal}"></label>` : ''}
  ${askMin ? `<label style="margin-top:12px">Minutes (${askMin.lo} to ${askMin.hi})<input id="moMin" type="number" min="${askMin.lo}" max="${askMin.hi}" step="5" value="${askMin.start}"></label>` : ''}
  ${askRead ? readHtml(askRead) : ''}
  ${askPages ? `<label style="margin-top:12px">Pages read this session (${askPages} left)<input id="moPages" type="number" min="1" max="${askPages}" value="${Math.min(20, askPages)}"></label>` : ''}
  ${joinHtml(party, solo, unpaid)}
 </div><div class="foot"><span class="gain" id="moGain"></span><button class="go" id="moDone">Complete quest</button></div>`;
  const upd = () => {
    if (!$('moParty')) return; // the dialog box is shared: ignore typing in a later dialog
    const all = [...mo.querySelectorAll('[data-o]')].every(c => c.checked);
    const p = joined();
    if (askMin) min = minIn();
    let rd = null;
    if (askRead) {
      rd = readNow();
      min = rd.min;
      const b = readBook();
      $('moKindRow').hidden = !!b;
      $('moPages').max = b ? b.left : 2000;
      $('moMin').disabled = !!readT0();
      $('moTimer').textContent = readT0() ? 'Stop the timer' : 'Start the timer';
      $('moReadHint').textContent = rd.min
        ? rd.by === 'pages'
          ? `${rd.pages} pages count as ${rd.min} reading minutes.`
          : rd.pages
            ? 'The minutes count. The pages move your bookmark.'
            : ''
        : 'Use the timer, or type the minutes or the pages you read.';
      $('moDone').disabled = !rd.min;
    }
    const ln = lean(type, boss);
    let xp = askPages
      ? Math.round(pagesIn() * 3 * ln.xp * (rested() ? 2 : 1) * (p ? partyMul() : 1))
      : Math.round(quote(min, { allObj: askRead ? false : all, boss, party: p, type }));
    let ap = noAP ? 0 : (askPages ? pagesIn() / AP.pages : min / AP.min()) * ln.ap + (boss ? AP.boss : 0);
    const ticks = [...mo.querySelectorAll('[data-o]')].map(c => c.checked);
    if (parts) {
      // the whole list's XP (every box counts) is shared out over its boxes: this time pays the new ticks' share
      const before = parts.filter(Boolean).length,
        fresh = ticks.filter((t, i) => t && !parts[i]).length;
      xp = Math.round(quote(min, { allObj: true, party: p, type }));
      ap = (ap * fresh) / parts.length;
      $('moDone').disabled = !fresh;
      $('moDone').textContent = all ? 'Complete quest' : 'Save ticks';
      $('moGain').textContent = fresh
        ? `+${partXP(xp, fresh, before, parts.length)} XP${rested() ? ' (rested 2×)' : ''}${ap ? ` · +${apf(AP.worth(ap))} AP` : ''}${all ? '' : ' · Stars when all are ticked'}`
        : 'Tick a box you have done';
      return { xp, all, p, ap, ticks, pages: 0, min, read: null };
    }
    $('moGain').textContent = `+${xp} XP${rested() ? ' (rested 2×)' : ''}${ap ? ` · +${apf(AP.worth(ap))} AP` : ''}`;
    return { xp, all, p, ap, ticks, pages: askPages ? pagesIn() : rd ? rd.pages : 0, min, read: rd };
  };
  mo.oninput = upd;
  if (askRead) {
    const clock = () => {
      const c = $('moClock');
      if (!c || !c.isConnected) return clearInterval(readTick);
      const t0 = readT0(),
        s = t0 ? Math.max(0, Math.floor((Date.now() - t0) / 1000)) : 0;
      c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (t0) upd();
    };
    $('moTimer').onclick = () => {
      const t0 = readT0();
      if (t0) $('moMin').value = timerMin(t0, Date.now()); // stopped: its minutes land in the box, to fix if wrong
      readT0Set(t0 ? 0 : Date.now());
      clock();
      upd();
    };
    clearInterval(readTick);
    readTick = setInterval(clock, 1000);
    clock();
  }
  upd();
  ov.classList.add('on');
  $('moDone').focus();
  $('moDone').onclick = () => {
    const r = upd();
    if (askRead) {
      if (!r.read.min) return;
      readT0Set(0);
      clearInterval(readTick);
    }
    ov.classList.remove('on');
    withUndo(
      () => {
        onDone(r);
        emit('questAP', { ap: r.ap });
        if (r.ap) earnAP(r.ap, 'quest', true);
      },
      parts && !r.all ? 'Ticks saved' : 'Quest complete!',
    );
  };
}

// ---------- actions ----------

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  headerChip(
    () => `<span class="g">◆ ${state.gold.toLocaleString()}</span>`,
    () => `${state.gold.toLocaleString()} gold`,
  );
  // not part of drawing the board: the Map's quest markers read state.fin too
  onRender(noteFinished, 'before');
  // the dailies start afresh on a new day, whichever screen is showing
  onTick(() => {
    if (state.daily.day !== gameDay()) state.daily = { day: gameDay(), done: [] };
  });
  onRender(renderBoard, { view: 'board' });
  // tick lists on the board (switch `boardticks`): fold one open or shut, tick one item, pick who joined
  document.addEventListener('click', e => {
    if (!loaded) return;
    const f = e.target.closest('[data-rtfold]'),
      t = e.target.closest('[data-rttick]');
    if (f) {
      const id = f.dataset.rtfold;
      if (foldOpen.has(id)) foldOpen.delete(id);
      else foldOpen.add(id);
      render();
    } else if (t) {
      const [id, item] = t.dataset.rttick.split('|');
      tickRoutine(id, item, foldWith[id] || '');
    }
  });
  document.addEventListener('change', e => {
    const id = e.target.dataset?.rtwith;
    if (id) foldWith[id] = e.target.value;
  });
  document.addEventListener('focusout', e => {
    const s = e.target.closest?.('[data-stale]');
    if (s)
      setTimeout(() => {
        if (!s.contains(document.activeElement)) render();
      }, 0);
  });
  document.addEventListener('click', e => {
    if (qArm && !e.target.closest('[data-arm]')) {
      qArm = '';
      render();
    }
  });
  onLeave(() => ov.classList.remove('on'));
  ov.addEventListener('click', e => {
    if (e.target === ov || e.target.closest('[data-close]')) ov.classList.remove('on');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') ov.classList.remove('on');
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t || !loaded) return;
    const D = t.dataset;
    if (D.iron !== undefined) {
      const i = +D.iron;
      const p = PLAN[i % 7];
      openQuest({
        title: p.t,
        icon: 'iron',
        col: '#ff8a2a',
        sections: ironObj(p),
        min: p.min,
        onDone: r => {
          state.iron.done.push(i);
          award({ xp: r.xp, prof: 'iron', st: p.st, txt: `Iron Path: ${p.t}`, party: r.p, stars: stars('iron') });
        },
      });
    } else if (D.ironboss !== undefined) {
      const ch = IRONCH[state.iron.ch];
      openQuest({
        title: 'Boss: ' + ch.boss.n,
        icon: 'boss',
        col: '#e05656',
        sections: [['Objectives', ch.boss.obj.map(o => [o])]],
        min: ch.boss.min,
        boss: 1,
        unpaid: true,
        onDone: r => {
          state.iron.ch++;
          state.iron.done = [];
          award({
            xp: r.xp,
            prof: 'iron',
            st: 'STR',
            txt: `Boss defeated: ${ch.boss.n}`,
            boss: true,
            stars: stars('iron-boss'),
          });
        },
      });
    } else if (D.ironnext !== undefined) {
      state.iron = { tier: state.iron.tier + 1, ch: 0, done: [] };
      toast(`Iron Path ${ROMAN[Math.min(7, state.iron.tier - 1)]} begins. Go a little heavier.`);
      save();
      render();
    } else if (D.daily === 'd-road') {
      const dest = PLACE[state.map.to];
      if (!dest) return;
      openQuest({
        title: 'Road quest: march toward ' + dest.n,
        icon: 'boot',
        col: '#e3b35b',
        sections: [
          [
            'Objective',
            [
              [
                'Spend 20 minutes moving: a walk, a hike, the treadmill or active chores',
                '20 min',
                'Without a step tracker, this is how you travel.',
              ],
            ],
          ],
        ],
        min: 20,
        noAP: 1,
        solo: true, // it is this hero's own march on the map
        onDone: r => {
          state.daily.done.push('d-road');
          award({
            xp: r.xp,
            prof: 'iron',
            st: 'END',
            txt: 'Road quest: marched toward ' + dest.n,
            party: r.p,
            day: true,
            capped: true,
            stars: stars('d-road'),
            solo: true,
            src: { kind: 'daily', id: 'd-road' },
          });
          earnAP(AP.road(), 'road', true);
        },
      });
    } else if (D.daily) {
      const own = sourced().find(x => x.id === D.daily);
      if (own?.open) return own.open();
      const base =
        own ||
        DAILY.find(x => x.id === D.daily) ||
        routineDailies()
          .map(withParts)
          .find(x => x.id === D.daily);
      const q = base ? null : findQuest(D.daily);
      if (!base && !q) return;
      const d = base || {
        id: q.id,
        prof: q.prof,
        n: q.n,
        min: firstStep(q).min,
        diff: firstStep(q).diff,
        st: buildSt(q),
      };
      if (d.parts) return partsQuest(d);
      openQuest({
        type: 'daily',
        title: d.n,
        icon: d.walk ? 'walk' : d.id === 'd-dish' ? 'dish' : d.prof,
        col: PROF[d.prof].c,
        sections: d.routine
          ? [['Tick each one you did', routineObjectives(d)]]
          : [['Objective', [[d.walk ? `Walk ${state.walkGoal} miles` : d.n, d.min + ' min']]]],
        min: d.min,
        askMiles: d.walk,
        solo: !!d.routine,
        party: d.q?.party,
        onDone: r => {
          state.daily.done.push(d.id);
          const dq = asQuest(d),
            same = stars(d.id) ? sameAs(dq) : '',
            pay = starsNow(dq);
          starTaken(dq);
          const txt = d.walk ? `Daily walk: ${+($('moMiles')?.value || 0)} mi` : d.n;
          award({
            xp: r.xp,
            prof: d.prof,
            st: d.st,
            diff: d.diff,
            txt,
            party: r.p,
            day: true,
            capped: true,
            stars: pay,
            why: same && `Stars ${same}`,
            worth: same ? stars(d.id) : pay,
            solo: !!d.routine,
            src: { kind: 'daily', id: d.id },
          });
          d.onDone?.();
        },
      });
    } else if (D.cache !== undefined) {
      state.cacheWk = weekStart();
      award({ xp: 100, prof: null, txt: 'Weekly cache opened' });
    } else if (D.rep) {
      const q = findQuest(D.rep);
      if (guardOf(q)) return toast(guardOf(q));
      if (q.read && readOn()) return readQuest('', q); // the reading quest: timer, minutes or pages
      const st = firstStep(q);
      openQuest({
        title: q.n,
        icon: q.prof,
        col: PROF[q.prof].c,
        sections: [['Objective', [[st.n, st.min + ' min']]]],
        min: st.min,
        party: q.party,
        onDone: r => {
          state.reps[q.id] = (state.reps[q.id] || 0) + 1;
          // a short chore pays its Stars once a day (switch `starsize`); the XP is paid every time
          const pay = starsNow(q),
            same = stars(q.id) ? sameAs(q) : '';
          starTaken(q);
          award({
            xp: r.xp,
            prof: q.prof,
            st: buildSt(q),
            diff: st.diff,
            txt: q.n,
            party: r.p,
            day: true,
            capped: true,
            stars: pay,
            why: same && `Stars ${same}`,
            worth: same ? stars(q.id) : pay,
            src: { kind: 'rep', id: q.id },
          });
          emit('questDone', { id: q.id, kind: 'rep' });
        },
      });
    } else if (D.step) {
      const [id, ix] = D.step.split(':');
      const q = findQuest(id);
      if (guardOf(q)) return toast(guardOf(q));
      const st = q.steps[+ix];
      openQuest({
        title: (st.boss ? 'Boss: ' : '') + st.n,
        icon: st.boss ? 'boss' : q.prof,
        col: st.boss ? '#e05656' : PROF[q.prof].c,
        sections: [[q.n, [[st.n, st.min + ' min', 'Difficulty ' + st.diff]]]],
        min: st.min,
        boss: st.boss,
        party: q.party,
        onDone: r => {
          const pr = (state.prog[id] = state.prog[id] || []);
          if (!pr.includes(+ix)) pr.push(+ix);
          const fin = chainDone(q, pr);
          if (fin && !state.fin.includes(id)) state.fin.push(id);
          // telling the story of a book she also logged: that book's own Stars are part of this boss's
          const worth = stepStars(q.id, st.boss),
            tell = st.boss && id === TELL ? tellStars(state.books, worth, stars('book-done'), now()) : null;
          if (tell) tellDone((state.read ??= { bank: 0 }), state.books, worth, now());
          award({
            xp: r.xp,
            prof: q.prof,
            st: buildSt(q),
            diff: st.diff,
            txt: (st.boss ? 'Boss defeated: ' : '') + st.n + (fin ? ` (${q.n} complete)` : ''),
            party: r.p,
            boss: !!st.boss,
            stars: tell ? tell.stars : worth,
            worth,
            why: tell?.paid ? `${tell.paid} Stars already came with ${tell.book.t}` : '',
            src: { kind: 'step', id, step: +ix },
          });
          emit('questDone', { id, step: +ix, kind: 'step' });
        },
      });
    } else if (D.trial) {
      const k = D.trial,
        ri = Math.min(3, Math.floor((state.cap[k] - 1) / 25));
      openQuest({
        title: 'Rank trial: ' + PROF[k].trial[ri],
        icon: 'boss',
        col: PROF[k].c,
        sections: [['Trial', [[PROF[k].trial[ri]]]]],
        min: 30,
        boss: 1,
        unpaid: true,
        onDone: r => {
          state.cap[k] += 25;
          award({
            xp: r.xp,
            prof: k,
            txt: `${PROF[k].n}: reached ${RANKS[ri + 1]}`,
            boss: true,
            stars: stars('trial'),
          });
        },
      });
    } else if (D.accept) {
      state.accepted.push(D.accept);
      toast('Quest accepted');
      save();
      render();
    } else if (D.arm) {
      const k = D.arm;
      if (qArm !== k) {
        qArm = k;
        render();
        return;
      }
      qArm = '';
      const [kind, id] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
      if (ARMED[kind]) {
        ARMED[kind](id);
      } else if (kind === 'buy') {
        buyReward(id);
        return;
      } else if (kind === 'drop') {
        state.accepted = state.accepted.filter(x => x !== id);
        delete state.prog[id];
        state.fin = state.fin.filter(x => x !== id);
        toast('Quest dropped. It is back on the offers list.');
      }
      save();
      render();
    } else if (D.rerun) {
      delete state.prog[D.rerun];
      state.fin = state.fin.filter(x => x !== D.rerun);
      const q = findQuest(D.rerun);
      toast(`${q ? q.n : 'Quest'} is ready to run again`);
      save();
      render();
    } else if (D.rwdel) {
      state.rewards = state.rewards.filter(r => r.id !== D.rwdel);
      save();
      render();
    } else if (D.retire) {
      updateDoc(doc(fs, 'quests', D.retire), { gone: true }).catch(err =>
        toast('Could not retire: ' + (err.code || 'error')),
      );
    } else if (D.unallow) {
      updateDoc(doc(fs, 'meta', 'allow'), { emails: arrayRemove(D.unallow) }).catch(err =>
        toast('Could not remove: ' + (err.code || 'error')),
      );
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'walkGoal') {
      const v = +e.target.value;
      if (v > 0) {
        state.walkGoal = Math.round(v * 10) / 10;
        save();
        render();
      }
    }
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'rwForm') {
      e.preventDefault();
      const t = $('rwTxt').value.trim();
      if (!t) return;
      state.rewards.push({ id: 'r' + Date.now(), lvl: Math.max(2, +$('rwLvl').value || 5), t });
      $('rwTxt').value = '';
      save();
      render();
    } else if (f.id === 'profForm') {
      e.preventDefault();
      profile.name = $('pfName').value.trim() || profile.name;
      profile.iron = $('pfIron').checked;
      toast('Profile saved');
      save();
      render();
    } else if (f.id === 'allowForm') {
      e.preventDefault();
      const em = $('allowEmail').value.trim().toLowerCase();
      if (!em) return;
      updateDoc(doc(fs, 'meta', 'allow'), { emails: arrayUnion(em) })
        .then(() => {
          $('allowEmail').value = '';
          toast('Added ' + em);
        })
        .catch(err => toast('Could not add: ' + (err.code || 'error')));
    }
  });
  $('signOut').onclick = () => {
    unsubs.forEach(f => f());
    setUnsubs([]);
    signOut(auth);
  };
  $('impGo').onclick = async () => {
    let s;
    try {
      s = JSON.parse($('impTxt').value);
      if (!s || typeof s.xp !== 'number') throw 0;
    } catch (e) {
      $('impMsg').textContent = "That doesn't look like a save.";
      return;
    }
    const old =
      !lab && Array.isArray(s.custom)
        ? s.custom.filter(c => c && !c.gone && PROF[c.prof] && Array.isArray(c.steps))
        : [];
    delete s.custom;
    setState(merge(s));
    // the prototype showed every starter chain, so accept the ones with progress
    STARTER_OFFER.forEach(q => {
      if ((state.prog[q.id] || []).length && !state.accepted.includes(q.id)) state.accepted.push(q.id);
    });
    // bring custom quests over as your own, keeping their progress
    for (const c of old) {
      try {
        const ref = await addDoc(collection(fs, 'quests'), {
          uid: me.uid,
          cid: active,
          by: profile.name,
          prof: c.prof,
          type: c.type,
          n: String(c.n).slice(0, 120),
          scope: 'me',
          steps: c.steps.slice(0, 12),
          party: c.party ? 1 : 0,
          gone: false,
          at: Date.now(),
        });
        if (state.prog[c.id]) {
          state.prog[ref.id] = state.prog[c.id];
          delete state.prog[c.id];
        }
        if (state.reps[c.id]) {
          state.reps[ref.id] = state.reps[c.id];
          delete state.reps[c.id];
        }
      } catch (e) {}
    }
    $('impMsg').textContent = 'Imported.';
    $('impTxt').value = '';
    save();
    render();
  };
}

export { chainAvail, dailyList, goodLine, armBtn, mo, openQuest, ov, qRow };
