// Home Quests: the family week (docs/plans/09-weekly-summary.md). Pure rules: no DOM, no Firebase.
// A week is added up from what every save already holds: state.days (things done per game day) and state.log
// (the last 300 rewards). Nothing is stored. Heroes are never ranked (roadmap 5.6).
import { dayAdd, weekOf } from './rules.js';

const isDay = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
const num = n => (Number.isFinite(+n) ? +n : 0);

// One hero's week. `ws` is the week's Monday ('2026-12-14'), `today` the game day (days after it are still to
// come), dayOf(ts) turns a reward's time into its game day (the reset hour is the caller's business).
export function heroWeek(save, ws, today, dayOf) {
  const days = save?.days || {};
  const week = [];
  let active = 0,
    done = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayAdd(ws, i);
    const n = d <= today ? Math.max(0, Math.floor(num(days[d]))) : 0;
    week.push({ d, st: n > 0 ? 'on' : d > today ? 'later' : d === today ? 'today' : 'off' });
    if (n > 0) {
      active++;
      done += n;
    }
  }
  const end = dayAdd(ws, 7);
  let xp = 0,
    stars = 0,
    together = 0,
    moment = null;
  const byProf = {};
  for (const l of Array.isArray(save?.log) ? save.log : []) {
    if (!l || !Number.isFinite(+l.ts)) continue;
    const d = dayOf(+l.ts);
    if (!(d >= ws && d < end)) continue;
    stars += Math.max(0, Math.round(num(l.stars)));
    const x = Math.round(num(l.xp));
    if (x <= 0) continue; // an admin's correction is not part of anyone's week
    xp += x;
    if (l.party) together++;
    if (l.prof) byProf[l.prof] = (byProf[l.prof] || 0) + x;
    // the biggest moment: a real-life reward (it has a profession) beats a game one, then the most XP
    const real = l.prof ? 1 : 0;
    if (!moment || real > moment.real || (real === moment.real && x > moment.xp))
      moment = { t: String(l.t || ''), xp: x, real };
  }
  const top =
    Object.keys(byProf)
      .sort()
      .reduce((a, k) => (a && byProf[a] >= byProf[k] ? a : k), '') || '';
  return { week, active, done, xp, stars, together, top, moment: moment && moment.t ? moment : null };
}

// The family's best week ever, in day stamps (one hero's active day is one stamp), from every hero's state.days.
// The earliest week wins a tie, so "a new best" means really beating it. Days after `today` are ignored.
export function familyBest(daysList, today) {
  const perWeek = {};
  for (const days of daysList || [])
    for (const k of Object.keys(days || {}))
      if (isDay(k) && k <= today && num(days[k]) > 0) perWeek[weekOf(k)] = (perWeek[weekOf(k)] || 0) + 1;
  let best = { n: 0, ws: '' };
  Object.keys(perWeek)
    .sort()
    .forEach(w => {
      if (perWeek[w] > best.n) best = { n: perWeek[w], ws: w };
    });
  return best;
}

// The whole family's week. heroes = [{id, name, look, save}], in the order they should be shown.
export function familyWeek(heroes, ws, today, dayOf) {
  const rows = (heroes || []).map(h => ({
    id: h.id,
    name: h.name,
    look: h.look,
    ...heroWeek(h.save, ws, today, dayOf),
  }));
  const sum = k => rows.reduce((a, r) => a + r[k], 0);
  const best = familyBest(
    (heroes || []).map(h => h.save?.days),
    today,
  );
  const stamps = sum('active');
  return {
    ws,
    rows,
    stamps,
    done: sum('done'),
    xp: sum('xp'),
    stars: sum('stars'),
    together: sum('together'),
    playing: rows.filter(r => r.active > 0).length,
    best,
    bestNow: stamps > 0 && best.ws === ws, // the week on screen is the family's best yet
  };
}
