// Home Quests: what a finished quest paid, as table rows (docs/plans/55-quest-recap.md). Pure, no DOM:
// tests/plan55.test.js checks it. core.js collects a recap while a quest pays out; recap.js draws it.

// the totals a recap measures from, so every way to earn (a story's gold, an arrival's XP) lands in the rows
export const recapStart = s => ({
  from: totals(s),
  awards: [], // {txt, xp, stars, held, quiet, why, notes} per award()
  ap: [], // {n, sub} per earnAP()
  said: [], // toast text the rows already cover
  extra: [], // toast text they don't
});
function totals(s) {
  return {
    xp: +s.xp || 0,
    gold: +s.gold || 0,
    stars: +s.stars || 0,
    skill: { ...s.skill },
    mats: { ...s.mats },
  };
}

// A toast shown while a quest pays out: keep only what is new in it. prev is the toast it may have added to.
export function recapHear(rec, t, prev) {
  let x = String(t);
  if (prev && x.startsWith(prev)) x = x.slice(prev.length);
  for (const m of [...rec.said].sort((a, b) => b.length - a.length)) if (m) x = x.split(m).join(' · ');
  rec.extra.push(...pieces(x));
}
const pieces = t =>
  String(t)
    .split(' · ')
    .map(p => p.trim())
    .filter(p => p && !/^\+[\d.,]+ (XP|gold|AP|★)$/.test(p));

const plain = t =>
  t
    .replace(/[.!\s]+$/, '')
    .trim()
    .toLowerCase();
const r1 = n => Math.round(n * 10) / 10;

// rec + the save as it is now -> {name, boss, rows: [{k, id, n, have, sub}], held, notes: [text]}
// k: stars, held, xp, gold, ap, skill, heart, mat. n: earned; have: the total now (left out where it says nothing).
export function recapView(rec, s) {
  const now = totals(s),
    was = rec.from,
    main = rec.awards.find(a => !a.quiet) || rec.awards[0],
    rows = [],
    notes = [];
  const add = (k, n, o = {}) => n > 0 && rows.push({ k, n: r1(n), ...o });
  const why = [...new Set(rec.awards.flatMap(a => a.why))];
  add('stars', now.stars - was.stars, { have: now.stars });
  add(
    'held',
    rec.awards.reduce((t, a) => t + a.held, 0),
  );
  add('xp', now.xp - was.xp, { have: now.xp, sub: why.filter(w => !/Star/.test(w)).join(', ') });
  add('gold', now.gold - was.gold, { have: now.gold });
  add(
    'ap',
    rec.ap.reduce((t, a) => t + a.n, 0),
    { sub: rec.ap.at(-1)?.sub || '' },
  );
  for (const k in now.skill) add('skill', now.skill[k] - (was.skill[k] || 0), { id: k, have: now.skill[k] });

  notes.push(...why.filter(w => /Star/.test(w)));
  for (const a of rec.awards) {
    // a second reward in the same go (a Good Day, a place reached): its own line, its numbers are in the rows
    if (a !== main && !a.quiet) {
      const got = [a.xp && `${a.xp} XP`, a.stars && `${a.stars} ★`].filter(Boolean).join(', ');
      notes.push(got ? `${a.txt} (${got})` : a.txt);
    }
    for (const n of a.notes) {
      const h = n.match(/^(.+) \+(\d+) ♥(?: \((.+)\))?$/);
      if (h) add('heart', +h[2], { id: h[1], sub: h[3] || '' });
      else if (!/ after a grown-up checks$/.test(n)) notes.push(n);
    }
  }
  for (const k in now.mats) add('mat', now.mats[k] - (was.mats[k] || 0), { id: k, have: now.mats[k] });
  const named = new Set(rec.awards.map(a => plain(a.txt)));
  notes.push(...rec.extra.filter(x => !named.has(plain(x))));
  // a one-step quest logs its name twice: "Rake leaves (Rake leaves complete)"
  const once = t => t.replace(/(.+) \(\1 complete\)/, '$1');
  const txt = once(main?.txt || '');
  return {
    name: txt.replace(/^Boss defeated: /, ''),
    boss: /^Boss defeated: /.test(txt),
    rows,
    notes: [...new Set(notes.map(once))],
  };
}
