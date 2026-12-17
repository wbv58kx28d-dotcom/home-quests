// Home Quests: the shared household board (roadmap 2.2, docs/plans/22-shared-board.md). Pure: no DOM, no Firebase.
// house/{questId}: {day, today: [{cid, name, ts}], last: {cid, name, ts}, steps: {"<step>": {cid, name, ts}}, limit}
const TODAY_MAX = 20;

// who did it today ([] when the stored day is another day)
export const houseToday = (h, day) => (h && h.day === day && Array.isArray(h.today) ? h.today : []);

// the document after `who` ({cid, name, ts}) finishes it on `day`; a chain step also records the step.
// Only day, today, last and steps change: firestore.rules lets any family member write those.
export function houseRecord(h, who, day, step) {
  const w = { cid: String(who.cid || ''), name: String(who.name || '').slice(0, 30), ts: +who.ts || 0 };
  const out = { day, today: [...houseToday(h, day), w].slice(-TODAY_MAX), last: w };
  if (step != null) out.steps = { ...((h && h.steps) || {}), [String(step)]: w };
  return out;
}

// a daily limit a grown-up set: 0 (or nothing) is no limit
export const limitOk = n => Math.max(0, Math.min(20, Math.round(+n || 0)));
// at the limit today: {n, limit}; else null
export function houseFull(h, day) {
  const lim = limitOk(h && h.limit),
    n = houseToday(h, day).length;
  return lim && n >= lim ? { n, limit: lim } : null;
}

// "Last done today by Mum (2 times today)" / "Last done Tue by Dad" / ''. dayName(ts) names an earlier day.
export function houseLine(h, day, dayName = () => 'before') {
  if (!h || !h.last || !h.last.name) return '';
  const t = houseToday(h, day);
  if (t.length) return `Last done today by ${t[t.length - 1].name}${t.length > 1 ? ` (${t.length} times today)` : ''}`;
  return `Last done ${dayName(h.last.ts)} by ${h.last.name}`;
}

// step positions anyone in the family has done, and who did each
export const houseSteps = h =>
  Object.keys((h && h.steps) || {})
    .map(Number)
    .filter(n => Number.isInteger(n) && n >= 0);
export const stepBy = (h, i) => ((h && h.steps) || {})[String(i)] || null;
