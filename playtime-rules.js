// Home Quests: the active play timer (docs/plans/75-active-play.md, switch `playtime`). Pure rules.
// A kid's hero taps Start, plays outside or dances, and taps Stop: AP by the minute, up to a daily number of minutes.
// The record is state.map.play = {day, min, k, t0}: the game day it counts for, the minutes paid that day, and while
// the timer runs what she is playing and when she started. It sits inside map, so older code keeps it (no STATE_V).
const r1 = n => Math.round(n * 10) / 10;
export const PLAY_PER = 5; // minutes of play for 1 AP (the starting value)
export const PLAY_DAY = 30; // the most minutes a day that pay (the starting value)
// what she can pick: [id, name, picture]. The last two borrow a picture until their own is drawn
export const PLAYS = [
  ['bike', 'Bike or scooter', 'art/kid/g-bike.png'],
  ['tag', 'Running and tag', 'art/kid/g-shoes.png'],
  ['ball', 'Ball games', 'art/kid/g-ball.png'],
  ['swim', 'Swimming', 'art/kid/g-swim.png'],
  ['park', 'Playground', 'art/kid/walk.png'],
  ['dance', 'Dancing', 'art/icons/note.png'],
];
export const playOf = id => PLAYS.find(p => p[0] === id) || PLAYS[0];
const clampInt = (v, lo, hi, d) =>
  v === '' || v == null || !Number.isFinite(+v) ? d : Math.max(lo, Math.min(hi, Math.round(+v)));
// what Admin has set, cleaned
export const playCfg = s => ({
  per: clampInt(s?.playMin, 1, 60, PLAY_PER),
  day: clampInt(s?.playDay, 1, 240, PLAY_DAY),
});
// the AP a number of minutes in one day comes to
export const playAP = (min, cfg) => r1(min / cfg.per);
const paidOn = (rec, day) => (rec?.day === day ? Math.max(0, +rec.min || 0) : 0);
export const playing = rec => +rec?.t0 > 0;
// minutes that can still pay on `day`
export const playLeft = (rec, day, cfg) => Math.max(0, cfg.day - paidOn(rec, day));
// Start: the new record, or null when it is running already or the day is full
export const playStart = (rec, k, t, day, cfg) =>
  playing(rec) || !playLeft(rec, day, cfg) ? null : { day, min: paidOn(rec, day), k: playOf(k)[0], t0: t };
// The running timer at time t. min: whole minutes so far, never past what the day it started on can still pay, so
// one left running costs at most that day's number. full: it got there, and stops by itself.
export function playNow(rec, t, cfg) {
  if (!playing(rec)) return { ms: 0, min: 0, ap: 0, full: false };
  const left = playLeft(rec, rec.day, cfg),
    ms = Math.max(0, Math.min(left * 60000, t - rec.t0)),
    min = Math.floor(ms / 60000),
    had = +rec.min || 0;
  // measured on the day's total, so many short plays lose nothing to rounding
  return { ms, min, ap: r1(playAP(had + min, cfg) - playAP(had, cfg)), full: min >= left };
}
// Stop: {rec, k, min, ap}
export function playStop(rec, t, cfg) {
  const { min, ap } = playNow(rec, t, cfg);
  return { rec: { day: rec.day, min: (+rec.min || 0) + min, k: rec.k }, k: rec.k, min, ap };
}
// "4:07"
export const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
