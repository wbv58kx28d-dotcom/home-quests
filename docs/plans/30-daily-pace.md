# 30. Daily pace for kid heroes (switch `pace`)

A simulated playthrough (2026-12-18) had a kid hero doing 8 board tiles a day earn about 470 XP and 14 Stars a
day. The year plan (plan 00) is 635 XP a week, about 90 a day, and the Treasure Shop prices assume 4 to 5 Stars a
day. At the simulated rate she reaches level 60 in about 10 weeks. The cause is simple: XP is 2 per listed
minute and her board offers about 5 hours of listed minutes a day.

Decisions (Josh, 2026-12-18): a daily soft cap on XP rather than lower XP per quest, a pick-5 board or a longer
curve; a daily Star cap rather than higher shop prices; and non-daily quests do not count toward the limit.

## What it does

- **Counted quests**: built-in dailies, routines, repeatable chores, lessons and reading sessions.
- **Never counted or cut**: chain and one-off quest steps, bosses (a finished book, Iron Path and chain bosses),
  rank trials, paths, battles, travel, stories, thank-yous and anything else.
- **XP**: counted quests pay in full until the day's counted XP reaches `settings.paceXP` (200 to start). A quest
  that crosses the line pays the part under it in full. Past the line a quest pays `settings.pacePct` percent
  (50 to start), never less than 1. Skill gains and AP are untouched; gold follows the XP paid.
- **Stars**: counted quests pay Stars in full until the day's counted Stars reach `settings.paceStars` (8 to
  start). Past the line they pay the same percent in whole Stars: at 50%, every second Star. Stars waiting for a
  grown-up's check count the moment the quest is done.
- **Why half and not a trickle** (Josh, 2026-12-18): if the common dailies fill the day, the reason to do more
  than the basics goes away. The aim is to stop easy quests being spammed, not to stop extra effort. Prices in
  the Treasure Shop go up a little instead if Stars run ahead.
- **Kid heroes only.** Grown-up heroes are untouched.
- Her board shows a line once Stars or XP are full for the day, and the reward toast says so.
- Admin > Game settings has all three numbers. 0 means no limit on that side.

## How it fits

- `rules.js`: `PACE`, `paceCfg`, `paceUsed`, `paceAward` (pure, tested in `tests/rules.test.js`).
- `core.js` `award({ day: true })` marks a counted quest. The day's total is read from `state.log` (entries now
  carry `d: 1` plus `dx` and `ds`, what the quest was worth before any cut, when counted), so there is no new save key and Undo puts the allowance back with the rest.
- No Firestore rules change. `paceXP` and `paceStars` live in `meta/settings` like the other game settings.

## Numbers to watch in playtest

With 8 tiles a day (about 400 counted XP, 14 Stars) she gets about 300 XP and 11 Stars a day from daily quests,
plus whatever chains and battles pay. That is still about three times the year plan's 90 XP a day, so a kid who
does all 8 every day reaches level 60 in roughly four months; a kid who does 3 or 4 is close to the plan. Tune
the three numbers in Admin as the first weeks show how she plays, and size shop prices for about 8 to 11 Stars
on a full day.
