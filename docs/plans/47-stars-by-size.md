# 47. Stars by size, and short chores that pay Stars once a day (switch `starsize`)

Asked 2026-12-21: a balance pass over every quest that pays Stars. Josh picked "Stars by size, short ones once a
day". Everything sits behind the switch `starsize`; with it off every quest pays as before.

## What the pass found

Treasure prices (plan 42) assume about 6.5 Stars a day for a kid and 9 for a grown-up.

- Her must-do day (four tick lists, the road quest, 15 minutes of reading, one lesson, the Good Day streak) pays
  about 7.5 Stars: on target.
- Each kid built-in done once adds 17 more, about 24 a day, so a 45-Star reward meant for every two weeks comes
  in two or three days. The daily cap that softens this (`pace`) is off by default.
- Time per Star varies about six times over: Water the plants (5 min) pays the same 1 Star as Play outside
  (30 min) or a 45-minute library job, and a 5-tick routine pays the same as one 5-minute chore.
- A short repeatable pays a Star every time with no limit, and the library has 19 five-minute ones.
- A finished book pays twice (5 from reading, 10 from the "Finish a chapter book" boss), and a chore that is on
  the board twice (plan 46's doubles) pays twice. Not changed here.

## The rules

1. **Stars by size.** Until a grown-up sets a number for it, a quest pays about a Star per 15 minutes of its
   step, from 1 to 4 (`sizeStars`: up to 20 min 1, 25 to 35 min 2, 40 to 50 min 3, an hour or more 4). A chain is
   sized by its usual (median) step that is not the boss; each step pays that.
2. **Tick lists pay by ticks.** A list of four or more ticks pays 2 Stars, a shorter one 1 (`tickStars`), still
   only when every box is ticked. It follows the hero's own list.
3. **What a grown-up set always wins.** A number typed in Quest boards, the Quest Creator or Admin is used as it
   is. So are the built-in numbers in `STAR_DEFAULTS` for everything that is not a tick list (Help make dinner 2,
   the boss steps, reading, lessons, paths and the rest).
4. **Short chores pay their Stars once a day.** A repeatable of 10 minutes or less (`SHORT_MIN`) pays its Stars
   the first time each day and XP every time. Its row says "1 ★ once a day", then "★ again tomorrow"; the kid
   tile drops its Star. Kept in `state.daily.star` (ids), which goes with the rest of `state.daily` at the reset
   hour, like `state.daily.part`: no new save key, no `STATE_V` change. Reading, lessons and longer chores are
   untouched, so doing more of those always pays.

## What it does to a day

| | Before | With `starsize` |
| --- | --- | --- |
| Kid, must-do day | about 7.5 | about 9.5 (both routines pay 2) |
| Kid, every built-in once on top | +17 | +19 (Play outside and Board game pay 2) |
| Water the plants five times | 5 | 1 |
| Grown-up: Clean the kitchen (30 min) | 1 | 2 |
| Grown-up: Garage push (45 min) | 1 | 3 |

So this fixes the spread in time per Star and the farming of short chores. It does not lower the total: a full
day pays a little more than before. Bringing the total back to the prices is a separate call (raise the prices'
Stars-a-day figure, or turn on `pace`).

## Files

`rules.js` (`sizeStars`, `tickStars`, `starsSized`, `questMin`, `starOnce`; `tests/plan47.test.js`), `core.js`
(`stars(key, hero)` sizes when the switch is on; `starsNow`, `starTaken`), `board.js` (a repeatable's payout and
its row), `kid.js` (the switch; the tile's Star), `questboards.js` (the row says "Stars once a day").
