// Home Quests: real-life stats (plan 44, switch `lifestats`). Pure rules: no DOM, no Firebase.
// state.life is a lifetime tally of real life only: steps by month, real-life quests by profession, the XP and
// Stars they paid, the treats handed over and the days something real was done. It only grows. The tally is
// kept from the day the switch first runs; what the save already held (the last 60 days of steps, the last 300
// rewards) seeds it once, so a hero who has played a while doesn't start at zero.
// The kid rule (roadmap 5.6): days and best weeks, never a streak that can break.
import { dayAdd, weekOf } from './rules.js';

const isDay = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
const num = n => (Number.isFinite(+n) ? +n : 0);
const whole = n => Math.max(0, Math.round(num(n)));

export const LIFE_DEFAULTS = () => ({
  since: '', // the first day counted, '' until the tally is seeded
  q: {}, // real-life quests done, by profession
  xp: 0, // XP real-life quests paid
  stars: 0, // Stars earned (a grown-up's checked Stars too)
  claims: 0, // real treats handed over
  steps: {}, // steps by month: { '2026-12': 81234 }
  best: { d: '', n: 0 }, // the most steps in one day
  days: {}, // real-life days by month: { '2026-12': 14 }
  last: '', // the last day counted in `days`, so a day counts once
  wk: { ws: '', n: 0 }, // this week's real-life days so far
  topWk: { ws: '', n: 0 }, // the best week for real-life days
});

// a reward is real life when it has a profession and paid something (an admin's correction is not)
export const isReal = l => !!l && !!l.prof && num(l.xp) > 0;

// one real-life day: counted once, in its month and its week
function dayIn(L, day) {
  if (!isDay(day) || day <= L.last) return;
  L.last = day;
  const mo = day.slice(0, 7);
  L.days[mo] = (L.days[mo] || 0) + 1;
  const ws = weekOf(day);
  if (L.wk.ws !== ws) L.wk = { ws, n: 0 };
  L.wk.n++;
  if (L.wk.n > L.topWk.n) L.topWk = { ws, n: L.wk.n };
}

// a real-life reward was paid (core.js afterAward): prof, xp, stars on game day `day`
export function lifeAward(L, { prof, xp, stars }, day) {
  if (!prof || !(num(xp) > 0)) {
    if (stars > 0) L.stars += whole(stars);
    return L;
  }
  L.q[prof] = (L.q[prof] || 0) + 1;
  L.xp += whole(xp);
  L.stars += whole(stars);
  dayIn(L, day);
  return L;
}

// steps were counted (travel.js logSteps): [{ day, prev, total }], each day's new steps above what it had
export function lifeSteps(L, todo) {
  for (const x of todo || []) {
    if (!x || !isDay(x.day)) continue;
    const add = whole(x.total) - whole(x.prev);
    if (add <= 0) continue;
    const mo = x.day.slice(0, 7);
    L.steps[mo] = (L.steps[mo] || 0) + add;
    if (whole(x.total) > L.best.n) L.best = { d: x.day, n: whole(x.total) };
  }
  return L;
}

// the first time: build the tally from what the save already holds. dayOf(ts) gives a reward's game day.
export function lifeSeed(save, today, dayOf) {
  const L = LIFE_DEFAULTS();
  const log = (Array.isArray(save?.log) ? save.log : []).filter(l => l && Number.isFinite(+l.ts));
  // oldest first, so days and weeks are counted in order
  const real = log.slice().sort((a, b) => a.ts - b.ts);
  let first = '';
  for (const l of real) {
    const d = dayOf(+l.ts);
    if (isReal(l)) {
      lifeAward(L, { prof: l.prof, xp: l.xp, stars: l.stars }, d);
      if (!first || d < first) first = d;
    } else if (l.prof && num(l.stars) > 0) L.stars += whole(l.stars); // a grown-up's checked Stars
  }
  const st = save?.map?.steps || {};
  for (const d of Object.keys(st).filter(isDay).sort()) {
    lifeSteps(L, [{ day: d, prev: 0, total: st[d] }]);
    if (!first || d < first) first = d;
  }
  L.since = first && first <= today ? first : today;
  return L;
}

const sum = o => Object.values(o || {}).reduce((a, n) => a + whole(n), 0);

// everything the page shows, worked out from the tally and the save. `today` is the game day.
export function lifeView(save, L, today) {
  const st = save?.map?.steps || {};
  const ws = weekOf(today);
  const daySteps = d => whole(st[d]);
  const last14 = [];
  for (let i = 13; i >= 0; i--) {
    const d = dayAdd(today, -i);
    last14.push({ d, n: daySteps(d) });
  }
  let week = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayAdd(ws, i);
    if (d <= today) week += daySteps(d);
  }
  // the average over the last 30 days that have a step count (days before the first count don't drag it down)
  const known = Object.keys(st)
    .filter(d => isDay(d) && d <= today && d > dayAdd(today, -30))
    .map(daySteps);
  const avg = known.length ? Math.round(known.reduce((a, n) => a + n, 0) / known.length) : 0;
  // the last six months, oldest first
  const months = [];
  const [y, m] = today.split('-').map(Number);
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1 - i, 1));
    const mo = dt.toISOString().slice(0, 7);
    months.push({ mo, steps: whole(L.steps[mo]), days: whole(L.days[mo]) });
  }
  const profs = Object.entries(L.q)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const thisWk = L.wk.ws === ws ? L.wk.n : 0;
  return {
    since: L.since,
    steps: {
      today: daySteps(today),
      week,
      avg,
      all: sum(L.steps),
      best: L.best,
      last14,
      months,
    },
    quests: whole(sum(L.q)),
    profs,
    xp: whole(L.xp),
    stars: { earned: whole(L.stars), have: whole(save?.stars), claims: whole(L.claims) },
    days: { all: sum(L.days), week: thisWk, best: L.topWk },
    books: (Array.isArray(save?.books) ? save.books : []).filter(b => b && b.done).length,
    cooked: sum(save?.cooked),
  };
}
