// Home Quests: the "Do this next" card's rules (docs/plans/59-do-this-next.md, switch `dofirst`).
// Pure: no DOM, no Firebase, so the tests can load it.

// Which open quest the card offers first. rows: the kid board's tiles still to do, in the board's order.
// A tick list she has started comes first, then the routine that fits the hour, then today's other dailies,
// then everything else as the board has it. A morning routine still open in the afternoon waits behind the other
// dailies, and so does the evening one before 4 PM: neither is hidden, "Something else" reaches them all.
const MORNING_END = 12,
  EVENING_START = 16;
const rank = (t, hour, ticked) => {
  if (t.kind !== 'daily') return 5;
  const early = hour < 4; // up past midnight is still last evening
  const am = t.id === 'd-morning',
    pm = t.id === 'd-evening';
  const morning = !early && hour < MORNING_END,
    evening = early || hour >= EVENING_START;
  if (am && !morning) return 4;
  if (pm && !evening) return 4;
  if (ticked(t) > 0) return 0;
  return am || pm ? 1 : 2;
};
export const nextOrder = (rows, hour, ticked = () => 0) =>
  (rows || [])
    .map((t, i) => ({ t, i, r: rank(t, hour, ticked) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map(x => x.t);

export const tileKey = t => `${t.kind}:${t.id}`;
// The quest on the card: the one she asked for while it is still open, else the first in order.
export const nextPick = (order, key) => order.find(t => tileKey(t) === key) || order[0] || null;
// "Something else": the one after the quest on the card, round to the start again.
export function nextAfter(order, key) {
  const i = order.findIndex(t => tileKey(t) === key);
  return order.length ? order[(i + 1) % order.length] : null;
}

const plain = s =>
  String(s ?? '')
    .replace(/\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|★/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const list = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
// What "Read to me" says: the quest, what is left to tick in a list, and the Stars it pays.
// ticked: item ids already ticked
export function readWords(t, ticked = []) {
  const out = [plain(t.n)];
  if (t.routine?.length) {
    const left = t.routine.filter(i => !ticked.includes(i[0])).map(i => plain(i[1]));
    if (left.length) out.push(`${ticked.length ? 'Still to do' : 'To do'}: ${list(left)}`);
  }
  if (t.kind === 'step' && t.of && t.of !== t.n) out.push(`This is part of ${plain(t.of)}`);
  if (t.note && !t.routine) out.push(plain(String(t.note).replace(/★/g, 'Star')));
  else if (t.say) out.push(plain(t.say));
  else if (t.stars)
    out.push(
      `${t.routine?.length ? 'When it is all done, you' : 'You'} get ${t.stars} Star${t.stars === 1 ? '' : 's'}${t.check ? ' after a grown-up checks' : ''}`,
    );
  return out.map(s => (/[.!?]$/.test(s) ? s : s + '.')).join(' ');
}
