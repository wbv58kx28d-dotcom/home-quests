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
//   full(quest) gives the words for a repeatable nobody can do again today (the shared board's daily limit),
//   '' when it is open. Such a tile sits with the done ones and is not a button.
export function kidTiles({
  dailies = [],
  repeats = [],
  chains = [],
  done = [],
  stars = () => 0,
  check = () => false,
  full = () => '',
  note = () => '',
}) {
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
      ...(d.emoji ? { emoji: d.emoji } : {}), // a routine's own picture until its art is drawn
      ...(d.note ? { note: d.note } : {}), // a part-done list: "2 of 3 done · keep going!"
      ...(d.routine ? { routine: d.routine } : {}), // a tick list: its items, for ticking on the board
    });
    if (isDone.has(d.id)) shut.push({ ...t, done: true });
    else open.push(t);
  }
  const chores = repeats.filter(q => q.prof === 'hearth'),
    other = repeats.filter(q => q.prof !== 'hearth');
  const rep = q => {
    // note(q): words in place of the Stars line (the reading quest's "4 of 15 minutes to your next ★")
    const nt = String(note(q) || '');
    const t = {
        ...tile('rep', q.id, q.prof, q.n, q.id, { qid: q.id, icon: q.prof }),
        ...(nt ? { note: nt, n: 'Reading' } : {}),
      },
      f = String(full(q) || '');
    if (f) shut.push({ ...t, full: f });
    else open.push(t);
  };
  for (const q of chores) rep(q);
  for (const c of chains)
    open.push(
      tile('step', `${c.q.id}:${c.step.i}`, c.q.prof, (c.boss ? 'Boss: ' : '') + c.step.s.n, c.sk || c.q.id, {
        qid: c.q.id,
        icon: c.boss ? 'boss' : c.q.prof,
        of: c.q.n,
      }),
    );
  for (const q of other) rep(q);
  return [...open, ...shut];
}

// ---------- secret pictures (the kid's sign-in) ----------
// On a shared device a grown-up signs in once; then a kid picks her tile on "Who's playing?" and taps her 3
// secret pictures. Like the PIN, this is a speed bump between siblings, not security (729 combinations, and
// the hash sits in meta/settings). The order counts and a picture may repeat.
// Each picture: [id, name read out to a screen reader, fallback icon in art/icons/]. Its own 64 px art
// (art/kid/pin-<id>.png, docs/KID-MODE-ART.md section D) wins once it is listed in KID_ART.
export const PICS = [
  ['heart', 'Heart', 'heart'],
  ['boots', 'Boots', 'boots'],
  ['potion', 'Potion', 'potion'],
  ['star', 'Star', 'star'],
  ['sun', 'Sun', 'sun'],
  ['fish', 'Fish', 'fish'],
  ['feather', 'Feather', 'feather'],
  ['crystal', 'Crystal', 'crystal'],
  ['compass', 'Compass', 'compass'],
];
export const PICS_LEN = 3;
const PIC_IDS = new Set(PICS.map(p => p[0]));
export const picsValid = seq => Array.isArray(seq) && seq.length === PICS_LEN && seq.every(p => PIC_IDS.has(p));
// the hash is salted with the hero's id, so two kids with the same pictures don't share a hash
export async function hashPics(cid, seq) {
  const data = new TextEncoder().encode(`hq-kid-pics:${cid}:${seq.join(',')}`);
  const buf = await globalThis.crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// true when the tapped pictures match; a kid with no pictures set comes straight in
export async function picsMatch(cid, seq, hash) {
  if (!hash) return true;
  if (!picsValid(seq)) return false;
  return (await hashPics(cid, seq)) === hash;
}
// the "Who's playing?" tiles: every hero this sign-in may play (its own, and heroes with no login of their
// own, like a kid's), the grown-up who signed in first, then kids, then the rest by name.
//   chars: {id: {name, email, kid, level, look}}  email: who signed in
export function whoTiles(chars, email) {
  return Object.entries(chars || {})
    .filter(([, c]) => c && (c.email === email || !c.email))
    .map(([id, c]) => ({
      id,
      name: String(c.name || 'Adventurer'),
      level: Number(c.level) || 1,
      kid: !!c.kid,
      mine: c.email === email,
    }))
    .sort((a, b) => b.mine - a.mine || b.kid - a.kid || a.name.localeCompare(b.name));
}
// the picker opens on a fresh visit when kid mode is on and a kid's hero can be played here
export const whoNeeded = ({ kidFlag, tiles, picked }) => !!kidFlag && !picked && tiles.some(t => t.kid);
