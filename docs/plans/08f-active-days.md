# Plan 8f: active days (wave 3)

**Goal:** showing up counts, and she can see it. Every day with something done gets a stamp, the count only ever goes up, and nothing on her screen can be lost by taking a day off.

**From:** `docs/ROADMAP.md` 2.5 (as revised) and guardrail 5.6 ("No streak that breaks"), `docs/PARALLEL-PLAN.md` stream A. Checked against `main` after PR 78.

## How it works today

- `award()` has always counted what a hero does per game day in `state.days` (`{'2026-12-17': 3}`). Nothing is ever removed from it.
- The only thing that reads it is the weekly cache line under Today ("active on 3 of 5 days this week").

## The design

Behind a new switch, `activedays` (off). The art is already delivered (`art/kid/day-on.png`, `day-off.png`, `day-today.png`, `bestweek.png`, `days-100.png`). Nothing new is saved.

### 1. "My days" on the Quest board

A card under Today:

- **This week**, Monday to Sunday, one stamp a day: a sun for a day she played, the sun peeking over the hill for today while it is still open, a sleeping moon for a day off, a dashed ring for days still to come.
- **The count:** "13 active days" beside the medal, with the next medal to aim for ("12 more to the 25 medal"). Medals at 5, 10, 25, 50, 100, 200 and 365 days. The medal is grey until the first one is earned.
- **The best week:** "Best week: 4 days" with this week's count under it. When this week beats every week before it, the line reads "This is your best week yet!". A tie does not count, so the line means something.

### 2. A kid's hero and a grown-up's

- A **kid's hero** sees exactly the three things above, on the full board and as a card on the big-picture kid board (below her quests, above Play). There is no "days in a row" anywhere on it, so there is nothing to break. A day off is a friendly moon.
- A **grown-up's hero** also gets one quiet line ("4 days in a row · longest 5 days · last week 4 days") and a grid of the last twelve weeks, one square a day, brighter for a busier day. The "in a row" part only shows while there is a run of two or more; when it ends the line just drops back to "longest".

### 3. What counts as an active day

Anything that gives XP, as `state.days` has always counted it and as the weekly cache already reads it: a real-life quest, but also a battle or a trip on the map. Since a fight or a trip costs AP and AP comes from real-life quests, a game-only day is rare and is paid for by real-life work on a day before it. Counting only real-life quests would need a second per-day record (a new save key); it is left for after the playtest, if game-only days turn out to matter.

### 4. Code

- `rules.js`: `DAY_MEDALS`, `dayAdd`, `weekOf`, `activeDays(days, today)` (week row, total, this week, last week, best week, medal, next medal, run, longest) and `dayGrid(days, today, weeks)`. Pure, tested.
- `days.js` (new): the card (`#daysCard` in `index.html`, drawn only while the board shows) and `daysKid()` for the kid board.
- `kid.js`: one line to place `daysKid()`.

## Left for later

- **The weekly family summary** (the other half of 2.5): one feed line per hero on Mondays. It needs each hero's week on a shared record, which is a rules add and a place in the family feed; its own PR.
- **Titles** for day medals, in the achievement titles list.
- **Real-life-only days**, see 3 above.

## Tests

`tests/days.test.js`: day and week maths across months and years; an empty save; this week, best week and total; a tie is not a new best; days in a row while today is open and the day after; medals; the grid.

Headless: the card on and off, as a grown-up and as a kid, pictures load, and doing a quest stamps today and moves the counts (also with `fastdraw` on).
