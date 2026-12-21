# 44. Real-life stats on the Me tab

Switch `lifestats` (off), group Family. `STATE_V` 22.

## Ask

Josh, 2026-12-21: "a summary page for steps and other real-life stats ... as part of the Me tab."

## What it shows

A **Real life** pane beside Bars, Radar, Look, Gear and Titles:

- Four tiles: steps today, steps this week, real-life quests done, Stars earned.
- Steps for the last two weeks (a bar a day, today marked), with the recent daily average, the best day and the total counted.
- Steps by month for the last six months.
- Real-life quests by profession (same bars as the stat bars, in the profession colours).
- Days with something real done (all, this week), the best week, real-life XP, Stars earned and saved, treats handed over, books finished, recipes cooked.
- "Counting since" the first day in the tally.

No streaks: the kid rule (roadmap 5.6) is days and best weeks, never a streak that can break.

## The tally (`state.life`, `life-rules.js`)

The save only held the last 60 days of steps (`state.map.steps`) and the last 300 rewards (`state.log`), so a
lifetime page needs its own tally. Josh's two-recs rule: easy = add up what's saved; long-term = this tally.

- `q` real-life quests by profession, `xp`, `stars` (a grown-up's checked Stars too, `starsIn`), `claims` (`claim`).
- `steps` by month, `best` day. Fed by the new `steps` event from `travel.js` `logSteps`: each day's new steps only, so a Shortcut re-run never counts twice.
- `days` by month, `wk` this week, `topWk` best week: one count per game day with a real-life reward.
- A reward is real life when it has a profession and pays XP; a quiet award (battle, landmark activity) only counts when it says `real` (the kitchen helper).
- Kept whether the switch is on or not. Seeded once (`since` = '') from the log and the step days the save already holds.
- Reset: its own group in Admin > Reset, unticked by default (real life happened).

## Later

- Reading minutes and lesson counts as their own rows.
- A family view (everyone's steps side by side, no ranking).
