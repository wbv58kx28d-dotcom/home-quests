// Home Quests: chore monsters (docs/plans/67-chore-monsters.md, switch `chmon`). Pure rules: no DOM, no Firebase.
// A grown-up sends one hero a monster tied to a real job ("The Messy Room Monster"). Only that job hurts it, one hit
// for each time it is done, and beating it pays the Stars the grown-up set. chmons/{hero}: { no, name, pic, hits, stars,
// jobs: [{ id, n }] or prof, by, at, gone, wk, spent }. One document for each hero, so there is never more than one
// live monster; `no` goes up with each new one. Only a grown-up writes it: the hero's hits are in their own save.
import { STAR_MAX } from './rules.js';
import { raidHits } from './raid-rules.js';

export const CHMON_DEFAULTS = {
  chmonWeek: 15, // Stars a week a hero can win from chore monsters (Josh, 2026-12-22)
  chmonWeeks: {}, // {hero: Stars}: a hero's own number
};
export const WEEK_MAX = 100;
export const HITS_MAX = 20;
export const JOBS_MAX = 12;
export const NAME_MAX = 40;
const n0 = v => Math.max(0, Math.round(+v || 0));
const set = v => v !== undefined && v !== null && v !== '' && isFinite(+v);

// The monsters to pick from; the name can be changed. mon: the picture that stands in until art/mon/chore_<id>.png is
// drawn (docs/ART-REQUESTS-COMBAT.md section 9); then add its `pic`.
export const KINDS = [
  { id: 'room', n: 'The Messy Room Monster', mon: 'goblin' },
  { id: 'laundry', n: 'The Laundry Golem', mon: 'golem' },
  { id: 'dish', n: 'The Dirty Dish Imp', mon: 'imp' },
  { id: 'toys', n: 'The Toy Troll', mon: 'troll' },
  { id: 'study', n: 'The Homework Wraith', mon: 'wraith' },
  { id: 'garden', n: 'The Weed Giant', mon: 'treant' },
];
export const kindOf = id => KINDS.find(k => k.id === id) || KINDS[0];
export const kindPic = k => `art/mon/${k.pic || k.mon}.png`;
// the name inside a sentence: "You hit the Toy Troll"
export const inLine = n => String(n || '').replace(/^The /, 'the ');

// ---------- the weekly Star budget ----------
// A monster's Stars count in the week it is made, so what a hero was promised is always paid in full.
export const weekMax = (settings, cid) => {
  const own = settings?.chmonWeeks?.[cid],
    all = settings?.chmonWeek;
  return Math.min(WEEK_MAX, n0(set(own) ? own : set(all) ? all : CHMON_DEFAULTS.chmonWeek));
};
export const weekUsed = (d, wk) => (d?.wk === wk ? n0(d.spent) : 0);
export const weekLeft = (d, wk, max) => Math.max(0, max - weekUsed(d, wk));

// ---------- the monster ----------
// what the hero's own save says about it. rec: state.chmon
export const beaten = (d, rec) => !!d && n0(rec?.won) >= d.no;
export const live = (d, rec) => !!d && !d.gone && d.no > 0 && !beaten(d, rec);
export const hitsOn = (d, rec) => (rec?.m && rec.m.no === d?.no ? Math.min(n0(rec.n), d.hits) : 0);

// What a grown-up filled in: { ok, why, mon }. d: the hero's document so far, max: the hero's week
export function newMon(d, draft, { wk, max, by = '', at = 0 }) {
  const name = String(draft?.name || '')
      .trim()
      .slice(0, NAME_MAX),
    hits = Math.round(+draft?.hits),
    stars = Math.round(+draft?.stars),
    left = weekLeft(d, wk, max),
    prof = String(draft?.prof || ''),
    jobs = prof
      ? []
      : (draft?.jobs || []).slice(0, JOBS_MAX).map(j => ({ id: String(j.id), n: String(j.n || '').slice(0, 80) }));
  const no = why => ({ ok: false, why });
  if (!name) return no('Give the monster a name');
  if (!prof && !jobs.length) return no('Pick at least one job that hurts it');
  if (!(hits >= 1 && hits <= HITS_MAX)) return no(`Set 1 to ${HITS_MAX} hits`);
  if (!left) return no('This week’s chore monster Stars are used up. A new week starts on Monday');
  const top = Math.min(left, STAR_MAX);
  if (!(stars >= 1 && stars <= top)) return no(`Set 1 to ${top} Stars: ${left} left this week`);
  return {
    ok: true,
    mon: {
      no: n0(d?.no) + 1,
      name,
      pic: kindOf(draft.pic).id,
      hits,
      stars,
      jobs,
      prof,
      by: String(by).slice(0, 40),
      at,
      gone: false,
      wk,
      spent: weekUsed(d, wk) + stars,
    },
  };
}
// A grown-up sends an unbeaten one away: its Stars go back into the week it was made in
export const sentOff = (d, wk) => ({
  gone: true,
  ...(d.wk === wk ? { spent: Math.max(0, n0(d.spent) - n0(d.stars)) } : {}),
});

// ---------- a hero's own part, kept in the save ----------
// state.chmon = { m, n, day, ids, won, wins }: a copy of the monster (so a hit counts with no signal), the hits on it,
// what hit it today, the number of the last one beaten and how many were beaten in all.
export const CHMON_STATE = () => ({ m: null, n: 0, day: '', ids: [], won: 0, wins: 0 });
const COPY = ['no', 'name', 'pic', 'hits', 'stars', 'jobs', 'prof'];
// Bring the copy up to date with the document. Returns the new record, or null when nothing changes.
export function adopt(rec, d) {
  const r = { ...CHMON_STATE(), ...rec },
    m = live(d, r) ? Object.fromEntries(COPY.map(k => [k, d[k] ?? ''])) : null;
  if (JSON.stringify(m) === JSON.stringify(r.m && Object.fromEntries(COPY.map(k => [k, r.m[k] ?? ''])))) return null;
  return r.m?.no === m?.no ? { ...r, m } : { ...r, m, n: 0, day: '', ids: [] };
}

// What a finished quest counts as for this monster: a key that hits once a day, or '' when it doesn't hurt it.
// ctx: award()'s. One tick of a list is not the job done; the list's last tick is (it says where it came from).
export function hitKey(m, ctx) {
  if (!m || !raidHits(ctx) || ctx.src?.kind === 'chmon') return '';
  const src = ctx.src,
    id = src?.id ? String(src.id) : '';
  if (!id && ctx.solo && ctx.day && !ctx.joined) return '';
  if (m.prof ? (src?.prof || ctx.prof) !== m.prof : !m.jobs?.some(j => j.id === id)) return '';
  // with no quest behind it (a book, a song) its name does, without the numbers: "Read for 15 minutes"
  return id ? id + (src.kind === 'step' ? ':' + src.step : '') : String(ctx.txt || '').replace(/\d+/g, '#');
}
// One finished quest. Returns { rec, hit, again, down }: down is the monster this hit beat.
export function strike(rec, ctx, today) {
  const r = { ...CHMON_STATE(), ...rec },
    key = hitKey(r.m, ctx);
  if (!key) return { rec: r, hit: false, again: false, down: null };
  if (r.day !== today) Object.assign(r, { day: today, ids: [] });
  if (r.ids.includes(key)) return { rec: r, hit: false, again: true, down: null };
  r.ids = [...r.ids, key];
  r.n++;
  if (r.n < r.m.hits) return { rec: r, hit: true, again: false, down: null };
  return {
    rec: { ...r, m: null, n: 0, day: '', ids: [], won: r.m.no, wins: n0(r.wins) + 1 },
    hit: true,
    again: false,
    down: r.m,
  };
}
// did every job that hurts it hit already today (never known for a whole skill)
export const spentToday = (rec, today) =>
  !!rec?.m && !rec.m.prof && rec.day === today && rec.m.jobs.every(j => rec.ids.some(k => k.split(':')[0] === j.id));

// what hurts it, in words: "Tidy your room or Make your bed". profs: data.js PROF
export function jobWords(m, profs, max = 2) {
  if (m.prof) return `any ${profs[m.prof]?.n || 'real-life'} quest`;
  const l = (m.jobs || []).map(j => j.n),
    show = l.length > max + 1 ? [...l.slice(0, max), `${l.length - max} more`] : l;
  return show.length > 1 ? `${show.slice(0, -1).join(', ')} or ${show[show.length - 1]}` : show[0] || '';
}
