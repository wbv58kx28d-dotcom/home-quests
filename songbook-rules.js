// Home Quests: the Bardcraft songbook (docs/plans/24-real-life-bridges.md, roadmap 2.19). Pure rules.
// A song in state.songs: {id, t, inst, lvl, st, min, n}
//   t title, inst instrument, lvl how hard it is for this player ('' easy, 'right', 'stretch': a book's three
//   reading levels), st status ('learn' -> 'can' -> 'perf'), min minutes practised, n practice sessions.
export const SONG_INSTRUMENTS = ['Ocarina', 'Guitar', 'Piano', 'Voice', 'Recorder', 'Drums'];
export const SONG_LEVELS = { '': 'Easy', right: 'Just right', stretch: 'A stretch' };
export const SONG_STATUS = { learn: 'Learning', can: 'Can play it', perf: 'Performed' };
export const SONG_MIN = { lo: 5, hi: 120, start: 15 };
export const SONG_MAX = 60; // songs kept in a songbook

const text = (v, n) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
// a new song from the form, or null when it has no title
export function songNew({ t, inst, lvl, id } = {}) {
  const title = text(t, 60);
  if (!title) return null;
  return {
    id: String(id || 's' + Date.now()),
    t: title,
    inst: text(inst, 24) || 'Voice',
    lvl: lvl in SONG_LEVELS ? lvl : 'right',
    st: 'learn',
    min: 0,
    n: 0,
  };
}
// the minutes a practice session is logged with
export const songMinutes = v => Math.min(SONG_MIN.hi, Math.max(SONG_MIN.lo, Math.round(+v) || SONG_MIN.start));
// difficulty of a song for this player's Bardcraft skill: easy sits at the skill, a stretch well above it
export function songDiff(song, skill) {
  const sk = Math.max(1, +skill || 1);
  const up = song?.lvl === 'stretch' ? 12 : song?.lvl === 'right' ? 3 : 0;
  return Math.min(100, Math.max(1, Math.round(sk + up)));
}
// log a practice session on a song (changes it): more minutes, one more session
export function songLog(song, minutes) {
  if (!song) return null;
  song.min = Math.min(99999, (+song.min || 0) + songMinutes(minutes));
  song.n = (+song.n || 0) + 1;
  return song;
}
// Stars for a practice session: the price on the first practice of the day, nothing after (no farming)
export const songStar = (price, lastDay, today) => (lastDay === today ? 0 : Math.max(0, Math.round(+price || 0)));
// the next status step she may take: learning -> "I can play it" (after one practice) -> performing it (the boss)
export function songNext(song) {
  if (!song) return '';
  if (song.st === 'learn') return (+song.n || 0) > 0 ? 'can' : '';
  if (song.st === 'can') return 'perf';
  return '';
}
// The songbook for drawing: songs still being worked on (learning first), the performed ones, and the totals
export function songbook(songs) {
  const all = (Array.isArray(songs) ? songs : []).filter(s => s && s.t);
  const rank = { learn: 0, can: 1 };
  return {
    open: all.filter(s => s.st !== 'perf').sort((a, b) => (rank[a.st] ?? 0) - (rank[b.st] ?? 0)),
    done: all.filter(s => s.st === 'perf'),
    minutes: all.reduce((n, s) => n + (+s.min || 0), 0),
    full: all.length >= SONG_MAX,
  };
}
