// Home Quests: printables (docs/plans/24-real-life-bridges.md, roadmap 2.18). Pure rules: what goes on each sheet.
import { liveSteps } from './rules.js';
import { ROUTINES, routineIds, allItems } from './routines-rules.js';

const text = (v, n) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
export const PRINT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const COUPONS_MAX = 16;

// A quest card: the quest's name, a box to tick by hand for every live step (the boss last and marked), and the
// prize. `stars` is what each finished step pays (0: no Star line).
export function questCard(q, { stars = 0 } = {}) {
  if (!q) return null;
  const steps = liveSteps(q).map(x => ({ n: text(x.s.n, 90), boss: !!x.s.boss, min: +x.s.min || 0 }));
  if (!steps.length) return null;
  const per = Math.max(0, Math.round(+stars || 0));
  const total = per * steps.length;
  return {
    title: text(q.n, 80),
    prof: q.prof,
    steps: [...steps.filter(s => !s.boss), ...steps.filter(s => s.boss)],
    minutes: steps.reduce((n, s) => n + s.min, 0),
    prize: total ? (steps.length > 1 ? `★ ${per} for every box · ★ ${total} in all` : `★ ${total}`) : '',
  };
}
// The routine chart for the fridge: each routine's items as rows, a box for every day of the week. A hero with no
// routine set gets the kid starter lists, so the sheet is never empty.
export function routineChart(char) {
  const item = Object.fromEntries(allItems().map(i => [i[0], i]));
  const rows = c =>
    ROUTINES.filter(r => r.flag === 'routines')
      .map(r => ({
        id: r.id,
        n: r.n,
        icon: r.icon,
        items: routineIds(c, r.k)
          .map(id => item[id])
          .filter(Boolean),
      }))
      .filter(r => r.items.length);
  const own = rows(char);
  return own.length ? own : rows({ kid: true });
}
// What a feed line says on a certificate, or '' when the line is not a feat worth one (a boss, a new rank, a
// level-up).
export function certDeed(t) {
  const s = text(t, 140);
  let m;
  if ((m = s.match(/^Boss defeated:\s*(.+)$/i))) return `defeated a boss: ${m[1]}`;
  if (/^reached level \d+$/i.test(s)) return s.toLowerCase();
  if ((m = s.match(/^(.+): reached (Journeyman|Expert|Master)$/))) return `reached ${m[2]} in ${m[1]}`;
  return '';
}
// the feats to offer on the Certificate sheet, newest first: [{name, deed, ts}]
export function certPicks(feed, max = 12) {
  const out = [];
  for (const f of feed || []) {
    const deed = certDeed(f?.t);
    if (deed && f.name) out.push({ name: text(f.name, 40), deed, ts: +f.ts || 0 });
    if (out.length >= max) break;
  }
  return out;
}
// a certificate's words, from a pick or typed by hand; null without a name and a deed
export function certificate({ name, deed, ts } = {}) {
  const n = text(name, 40),
    d = text(deed, 140);
  return n && d ? { name: n, deed: d, ts: +ts || 0 } : null;
}
// The coupons to print: the ticked rewards that the shop still has, in the shop's order, sixteen at most
export function coupons(items, picked) {
  const want = new Set(picked || []);
  return (items || [])
    .filter(i => i && want.has(i.id) && i.name)
    .slice(0, COUPONS_MAX)
    .map(i => ({
      id: i.id,
      name: text(i.name, 60),
      cost: Math.max(0, Math.round(+i.cost || 0)),
      icon: i.icon,
      pic: i.pic,
    }));
}
