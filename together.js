// Home Quests: quests done together (docs/plans/53-together.md). Behind flag('together').
// "Who joined you?" takes everyone who helped, and each family hero picked earns the quest's full reward: XP,
// gold, Stars, AP and a line in their own log. The finisher's game leaves a note per helper in `helps` once the
// Undo window has passed; the helper's own game pays it through award(), so their own bonuses, the daily Star cap
// and a grown-up's check all apply.
import {
  addDoc,
  collection,
  limit,
  orderBy,
  query,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {
  active,
  afterAward,
  award,
  chars,
  feature,
  flag,
  fs,
  gameDay,
  houseQuests,
  lab,
  later,
  listen,
  loaded,
  me,
  myQuests,
  on,
  onLoadChar,
  onReady,
  oncePerDay,
  partyMul,
  profile,
  rested,
  save,
  starTaken,
  sameAs,
  shift,
  starredToday,
  state,
  toast,
  withRecap,
} from './core.js';
import { dkey } from './util.js';
import { dailyList } from './board.js';
import { earnAP } from './travel.js';
import { PAID_KEEP, andList, heroesIn, notePay, questNote, questsDue } from './together-rules.js';

const on_ = () => flag('together');
let notes = [];
let fresh = []; // the notes of the quest being finished right now, until its AP is known

// The quest on the helper's own list: already counted there, or counted by this note so it isn't paid twice
function alreadyMine(h) {
  const s = h.src || {};
  if (s.kind === 'daily') {
    if (h.gday !== gameDay()) return false;
    if (state.daily.day === h.gday && state.daily.done.includes(s.id)) return true;
    if (dailyList().some(d => d.id === s.id)) {
      if (state.daily.day !== h.gday) state.daily = { day: h.gday, done: [] };
      state.daily.done.push(s.id);
    }
  } else if (s.kind === 'step' && s.step >= 0) {
    if ((state.prog[s.id] || []).includes(s.step)) return true;
    if ([...myQuests(), ...houseQuests()].some(q => q.id === s.id))
      state.prog[s.id] = [...(state.prog[s.id] || []), s.step];
  }
  return false;
}
// a chore anyone can repeat: count it for the helper too. A short one pays its Stars once a day, as on their board,
// and so does one that doubles something of theirs (a daily too)
function repStars(h, stars) {
  const daily = h.src?.kind === 'daily';
  if (h.src?.kind !== 'rep' && !daily) return stars;
  const q = [...myQuests(), ...houseQuests()].find(x => x.id === h.src.id);
  if (!q) return stars;
  if (!daily) state.reps[q.id] = (state.reps[q.id] || 0) + 1;
  if (h.gday !== gameDay()) return stars;
  if ((oncePerDay(q) && starredToday(q.id)) || sameAs(q)) return 0;
  starTaken(q);
  return stars;
}

function pay() {
  if (!loaded || lab || !on_() || !active || !Array.isArray(state.helped)) return;
  const due = questsDue(notes, { to: active, done: state.helped, now: Date.now() });
  if (due.length) withRecap(() => payAll(due), 'You helped!');
}
function payAll(due) {
  const said = [];
  for (const h of due) {
    state.helped = [...state.helped, h.id].slice(-PAID_KEEP); // marked first: award() saves and draws
    const p = notePay(h, PROF);
    const by = String(chars[h.from]?.name || h.by || 'Someone').slice(0, 40);
    if (alreadyMine(h)) {
      said.push(`${p.n} with ${by}: you had already counted it.`);
      save();
      continue;
    }
    const msg = award({
      xp: Math.round(p.xp * partyMul() * (rested() ? 2 : 1)),
      prof: p.prof,
      st: p.st,
      diff: p.diff,
      txt: p.n,
      party: String(h.with || by),
      boss: !!h.boss,
      day: !!h.day,
      capped: !!h.capped,
      stars: repStars(h, p.stars),
      nofeed: true, // the finisher's line is already in the family feed
      solo: true, // paid by a note: it must not send notes of its own
      joined: h.gday || dkey(new Date(h.ts - shift())), // the finisher's quest already hit the family's raid boss
    });
    said.push(`You did ${p.n} with ${by}! ${msg}`);
    toast(said.join(' '));
    if (p.ap) earnAP(p.ap, 'quest', true);
  }
  if (said.length > 1 || (said.length && /already counted/.test(said[0]))) toast(said.join(' '));
}

export function init() {
  feature('together', 'Quests together: pick everyone who helped, and each hero earns the full reward (plan 53)');
  afterAward(ctx => {
    if (!on_() || !ctx.party || ctx.solo) return;
    const ids = heroesIn(ctx.party, chars, active);
    if (!ids.length) return;
    const names = ids.map(id => chars[id].name);
    ctx.notes.push(
      lab
        ? `Test lab: ${andList(names)} would earn it too`
        : `${andList(names)} ${ids.length > 1 ? 'each earn' : 'earns'} it too`,
    );
    if (lab) return;
    for (const to of ids) {
      const note = questNote(ctx, {
        from: active,
        by: profile.name,
        to,
        toName: chars[to].name,
        names,
        day: gameDay(),
        ts: Date.now(),
      });
      fresh.push(note);
      // after the Undo window (Undo drops it)
      later(() =>
        addDoc(collection(fs, 'helps'), { ...note, uid: me.uid }).catch(err =>
          toast(`Could not save ${chars[to]?.name || 'the helper'}'s share: ` + (err.code || 'error')),
        ),
      );
    }
  });
  // the AP come after the reward (board.js): each helper earns them once
  on('questAP', ({ ap }) => {
    const seen = new Set();
    for (const n of fresh)
      if (!seen.has(n.to)) {
        seen.add(n.to);
        n.ap = Math.max(0, +ap || 0);
      }
    fresh = [];
  });
  listen(
    'the quests you helped with',
    () => query(collection(fs, 'helps'), orderBy('ts', 'desc'), limit(200)),
    s => {
      notes = s.docs.map(d => ({ ...d.data(), id: d.id }));
      pay();
    },
  );
  onLoadChar(() => setTimeout(pay, 0));
  onReady(pay);
}
