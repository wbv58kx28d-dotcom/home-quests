// Home Quests: kid mode rules (stream A). Pure logic: no DOM, no Firebase, so the tests can load it.

// ---------- parent PIN ----------
// The PIN is a speed bump for a 7-year-old on a shared tablet, not security. meta/settings (where its hash
// is kept) can be read by everyone on the family list, and a 4-digit PIN is guessed in a blink from its
// hash. The real lock is the Firestore rules: isOwner() decides who may change settings, the shop or the
// inbox, whatever this screen shows.
export const PIN_RE = /^\d{4,6}$/;
export const pinValid = p => PIN_RE.test(String(p ?? ''));
export async function hashPin(pin) {
  const data = new TextEncoder().encode('hq-kid-pin:' + String(pin));
  const buf = await globalThis.crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// true when the typed PIN matches the stored hash; with no PIN set, anything unlocks
export async function pinMatches(pin, hash) {
  if (!hash) return true;
  if (!pinValid(pin)) return false;
  return (await hashPin(pin)) === hash;
}
// an unlock lasts `min` minutes from `at` (ms); 0 or less means until locked by hand
export const unlockedNow = (until, t) => !!until && t < until;
export const unlockUntil = (t, min) => t + Math.max(1, Math.min(240, Math.round(+min) || 30)) * 6e4;

// ---------- the kid board ----------
// One tile per thing she can do today, in a fixed order: open dailies, chores, next steps of her quest
// chains, other repeatables, then what's done today. Each tile names the board button it stands for
// (data-daily, data-rep, data-step), so the kid board reuses the board's own quest flow.
//   dailies: [{id, prof, n}]  repeats: [quest]  chains: [{q, step: {s, i}, boss}]
//   done: ids of dailies done today. stars(id) and check(prof) say what a tile pays.
export function kidTiles({ dailies = [], repeats = [], chains = [], done = [], stars = () => 0, check = () => false }) {
  const isDone = new Set(done);
  const tile = (kind, id, prof, n, starKey, extra = {}) => {
    const st = stars(starKey);
    return { kind, id, prof, n, stars: st, check: !!st && !!check(prof), done: false, ...extra };
  };
  const open = [],
    shut = [];
  for (const d of dailies) {
    const t = tile('daily', d.id, d.prof, d.n, d.id, {
      qid: d.id,
      icon: d.road ? 'road' : d.walk ? 'walk' : d.id === 'd-dish' ? 'dish' : d.prof,
    });
    if (isDone.has(d.id)) shut.push({ ...t, done: true });
    else open.push(t);
  }
  const chores = repeats.filter(q => q.prof === 'hearth'),
    other = repeats.filter(q => q.prof !== 'hearth');
  for (const q of chores) open.push(tile('rep', q.id, q.prof, q.n, q.id, { qid: q.id, icon: q.prof }));
  for (const c of chains)
    open.push(
      tile('step', `${c.q.id}:${c.step.i}`, c.q.prof, (c.boss ? 'Boss: ' : '') + c.step.s.n, c.q.id, {
        qid: c.q.id,
        icon: c.boss ? 'boss' : c.q.prof,
        of: c.q.n,
      }),
    );
  for (const q of other) open.push(tile('rep', q.id, q.prof, q.n, q.id, { qid: q.id, icon: q.prof }));
  return [...open, ...shut];
}
