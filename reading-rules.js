// Home Quests: reading by the minute (docs/plans/25-reading-minutes.md, switch `readtime`). Pure rules.
// A reading session is logged with a timer, as minutes, or as pages. Everything becomes reading minutes: XP is
// paid by the minute like any quest, and a Star is paid for every `starMin` reading minutes (15 to start), banked across
// sessions and days (state.read.bank). Pages count as minutes by the kind of book, because a graphic novel's
// pages go by much faster than a chapter book's.
const r1 = n => Math.round(n * 10) / 10;
// the kinds of book: [name, pages that count as one Star's worth of minutes (the starting value)]
export const BOOK_KINDS = { chapter: ['Chapter book', 8], graphic: ['Graphic novel', 22] };
export const READ_STAR_MIN = 15; // reading minutes for a Star (the starting value; Josh: in line with her chores)
export const READ_MAX = 180; // the most minutes one session can log
const clampInt = (v, lo, hi, d) => Math.max(lo, Math.min(hi, Math.round(+v) || d));
// what Admin has set, cleaned: {starMin, pages: {chapter, graphic}}
export function readCfg(settings) {
  const p = settings?.readPages || {};
  return {
    starMin: clampInt(settings?.readStarMin, 5, 120, READ_STAR_MIN),
    pages: Object.fromEntries(Object.entries(BOOK_KINDS).map(([k, v]) => [k, clampInt(p[k], 1, 500, v[1])])),
  };
}
export const bookKind = b => (b && BOOK_KINDS[b.kind] ? b.kind : 'chapter');
// pages of a kind of book as reading minutes
export const pagesToMin = (pages, kind, cfg) =>
  r1((Math.max(0, +pages || 0) * cfg.starMin) / cfg.pages[BOOK_KINDS[kind] ? kind : 'chapter']);
// One session's reading minutes. Minutes given (typed or from the timer) count as they are, and any pages then
// only move the bookmark; with no minutes, the pages are turned into minutes.
export function readSession({ min, pages, kind }, cfg) {
  const m = Math.max(0, Math.round(+min || 0));
  const got = m > 0 ? m : pagesToMin(pages, kind, cfg);
  return { min: Math.min(READ_MAX, got), by: m > 0 ? 'min' : 'pages' };
}
// Add a session's minutes to the bank: {stars: Stars earned now, bank: minutes kept toward the next one}
export function bankRead(bank, min, cfg) {
  const all = Math.max(0, +bank || 0) + Math.max(0, +min || 0);
  const stars = Math.floor(all / cfg.starMin + 1e-9);
  return { stars, bank: r1(all - stars * cfg.starMin) };
}
// whole minutes on a running timer, at least 1 once it has been started
export const timerMin = (t0, now) => Math.max(1, Math.min(READ_MAX, Math.round((now - t0) / 60000)));
// ---------- a finished book pays once (docs/plans/49-star-cap.md) ----------
// A real book can finish in two places: on the reading log (book-done) and as the boss of the built-in chain
// "Finish a chapter book" (Tell the family the story). For one book the two together pay the larger number, in
// whichever order they come: the second pays only what is left. One book goes with one telling, within two weeks.
export const TELL = 'k-book';
const NEAR = 14 * 864e5;
const left = (worth, paid) => Math.max(0, (+worth || 0) - Math.max(0, +paid || 0));
const near = (at, t) => Number.isFinite(+at) && Math.abs(t - at) <= NEAR;
// the finished book a telling now would be about: the newest one no telling has used
const toldBook = (books, t) =>
  (books || []).filter(b => b?.done && !b.told && near(b.fin, t)).sort((a, b) => b.fin - a.fin)[0] || null;
// What the telling pays. was: what book-done pays, for a book finished before this was kept. {stars, paid, book}
export function tellStars(books, worth, was, t) {
  const book = toldBook(books, t),
    paid = book ? (book.paid ?? was) : 0;
  return { stars: left(worth, paid), paid: Math.min(+paid || 0, +worth || 0), book };
}
// The telling is done: its book is used, or (told before the last pages were logged) state.read.told waits for it
export function tellDone(read, books, worth, t) {
  const b = toldBook(books, t);
  if (b) b.told = 1;
  else read.told = { at: t, paid: +worth || 0 };
}
// Book b is finished: the Stars it pays, less what an earlier telling already paid. Marks b and clears read.told.
export function bookStars(read, b, worth, t) {
  const told = read?.told;
  if (read) delete read.told;
  if (told && near(told.at, t)) {
    b.told = 1;
    return left(worth, told.paid);
  }
  b.paid = +worth || 0;
  return b.paid;
}
// "12 of 15 minutes to your next ★"
export const bankLine = (bank, cfg) =>
  `${Math.floor(Math.max(0, +bank || 0))} of ${cfg.starMin} minutes to your next ★`;
