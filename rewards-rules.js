// Home Quests: the reward record behind the Me tab's Rewards pane (plan 54, switch `rewards`). Pure: no DOM.
// state.led keeps where every Star, gold piece, XP and material came from (or went). The reward log holds only
// the last 300 lines and never sees purchases or gathering, so this is its own record:
//   e    the entries, newest first: { a: when, t: words, k: source, s, g, x: amounts, m: { material: n }, w: with }
//   mo   totals by month, kept for good: { '2026-12': { s: { source: n }, g, x, m, out: { s, g, m } } }
//   snap what the hero held at the last look, and `top` the newest log line already read
// It is filled by comparing: each new log line is an entry, and whatever the totals moved beyond those lines
// (battle loot, a sale, a purchase) is an entry too. So a new way to earn can't be missed, only named "Other".
export const STAR_KEEP = 800; // entries with Stars kept (about three months at eight a day)
export const REST_KEEP = 300; // entries without Stars kept
export const RES = ['s', 'g', 'x', 'm'];

export const LED_DEFAULTS = () => ({ since: 0, e: [], mo: {}, snap: null, top: '', topTs: 0 });

const num = n => (Number.isFinite(+n) ? +n : 0);
const int = n => Math.round(num(n));
const keyOf = l => `${l.ts}|${String(l.t || '').slice(0, 60)}`;

export const held = st => ({
  s: int(st?.stars),
  g: int(st?.gold),
  x: int(st?.xp),
  m: Object.fromEntries(
    Object.entries(st?.mats || {})
      .map(([k, n]) => [k, int(n)])
      .filter(([, n]) => n > 0),
  ),
});

// where a log line came from: its profession, a battle, or the adventure
export const sourceOf = l =>
  l.prof ? l.prof : /^(Defeated |Won |Cleared floor )/.test(String(l.t || '')) ? 'battle' : 'game';

const sumM = (m, sign) => Object.values(m || {}).reduce((a, n) => a + (n * sign > 0 ? Math.abs(n) : 0), 0);
export const amount = (e, r) => (r === 'm' ? Object.values(e.m || {}).reduce((a, n) => a + n, 0) : e[r] || 0);
const has = e => !!(e.s || e.g || e.x || Object.keys(e.m || {}).length);

function put(led, e, monthOf) {
  if (!has(e)) return;
  led.e.unshift(e);
  const mo = (led.mo[monthOf(e.a)] ||= {});
  for (const r of RES) {
    const add = r === 'm' ? sumM(e.m, 1) : Math.max(0, e[r] || 0),
      out = r === 'm' ? sumM(e.m, -1) : Math.max(0, -(e[r] || 0));
    // held Stars that came back are not income: they come off what was spent
    if (add && e.k === 'treasure') (mo.out ||= {})[r] = Math.max(0, (mo.out[r] || 0) - add);
    else if (add) (mo[r] ||= {})[e.k] = (mo[r][e.k] || 0) + add;
    if (out) (mo.out ||= {})[r] = (mo.out[r] || 0) + out;
  }
}

function trim(led) {
  let stars = 0,
    rest = 0;
  led.e = led.e.filter(e => (e.s ? ++stars <= STAR_KEEP : ++rest <= REST_KEEP));
}

// the log lines not read yet, oldest first
function newLines(log, led) {
  const l = (Array.isArray(log) ? log : []).filter(x => x && Number.isFinite(+x.ts));
  const at = l.findIndex(x => keyOf(x) === led.top);
  return (at >= 0 ? l.slice(0, at) : l.filter(x => +x.ts > led.topTs)).reverse();
}

// Bring the record up to date with the save. why: { t, k } names a change that writes no log line (a sale, a
// purchase). quiet: the totals may have moved elsewhere (a save just loaded: an admin's reset or edit), so only
// the log lines are read. Returns the number of new entries.
export function settle(led, st, { now, why, quiet, monthOf }) {
  const first = !led.snap,
    before = led.e.length,
    cur = held(st),
    lines = newLines(st.log, led);
  const fresh = lines.map(l => {
    const e = { a: +l.ts, t: String(l.t || '').slice(0, 120), k: sourceOf(l) };
    if (int(l.stars)) e.s = int(l.stars);
    if (int(l.gold)) e.g = int(l.gold);
    if (int(l.xp)) e.x = int(l.xp);
    if (l.party) e.w = String(l.party).slice(0, 200);
    return e;
  });
  if (!first && !quiet) {
    const d = { m: {} };
    for (const r of ['s', 'g', 'x']) d[r] = cur[r] - led.snap[r] - fresh.reduce((a, e) => a + (e[r] || 0), 0);
    for (const k of new Set([...Object.keys(cur.m), ...Object.keys(led.snap.m || {})])) {
      const n = (cur.m[k] || 0) - (led.snap.m?.[k] || 0);
      if (n) d.m[k] = n;
    }
    if (has(d)) {
      // the loot of the line just written (a battle, something made), or the change that was named
      let e = why || !fresh.length ? null : fresh[fresh.length - 1];
      if (!e) fresh.push((e = { a: now, t: why?.t || 'Other changes', k: why?.k || 'game' }));
      for (const r of ['s', 'g', 'x'])
        if (d[r]) {
          e[r] = (e[r] || 0) + d[r];
          if (!e[r]) delete e[r];
        }
      if (Object.keys(d.m).length) e.m = d.m;
    }
  }
  if (!led.since) led.since = fresh[0]?.a || now;
  fresh.forEach(e => put(led, e, monthOf));
  led.snap = cur;
  const top = lines[lines.length - 1];
  if (top) {
    led.top = keyOf(top);
    led.topTs = Math.max(led.topTs, +top.ts);
  }
  const added = led.e.length - before;
  if (added) trim(led);
  return added;
}

// What the pane shows for one of the four (r): today's gain, this month by source, the entries by day
export function rewardsView(led, r, { today, dayOf, show = 30 }) {
  const all = led.e.filter(e => (r === 'm' ? Object.keys(e.m || {}).length : e[r]));
  const month = led.mo[today.slice(0, 7)] || {};
  const days = [];
  for (const e of all.slice(0, show)) {
    const d = dayOf(e.a);
    if (days[days.length - 1]?.d !== d) days.push({ d, list: [], in: 0, out: 0 });
    days[days.length - 1].list.push(e);
  }
  // a day's totals count the whole day, also when only part of it is shown
  for (const e of all) {
    const day = days.find(x => x.d === dayOf(e.a));
    if (!day) continue;
    day.in += r === 'm' ? sumM(e.m, 1) : Math.max(0, e[r]);
    day.out += r === 'm' ? sumM(e.m, -1) : Math.max(0, -e[r]);
  }
  return {
    from: Object.entries(month[r] || {}).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)),
    out: month.out?.[r] || 0,
    days,
    more: Math.max(0, all.length - show),
    n: all.length,
  };
}
// what came in today, for each of the four
export function todayIn(led, today, dayOf) {
  const t = { s: 0, g: 0, x: 0, m: 0 };
  for (const e of led.e)
    if (dayOf(e.a) === today) for (const r of RES) t[r] += r === 'm' ? sumM(e.m, 1) : Math.max(0, e[r] || 0);
  return t;
}
