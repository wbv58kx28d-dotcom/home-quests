# 75. The active play timer

Switch `playtime` (off), group Quests. For kids' heroes. No `STATE_V` bump, no Firestore rule change.

## Why

Kids and grown-ups earn AP by the same rules, and the best sources fit a grown-up better: steps need a phone in the pocket, and the Road quest is a 20-minute march. Riding a bike or playing tag is real movement a kid already does.

## What it does

- **A line on her board:** "Active play", with the rate and the minutes left today. It opens a box where she picks what she is playing (bike or scooter, running and tag, ball games, swimming, playground, dancing) and taps **Start**.
- **While it runs** the line shows a clock and the AP so far. Closing the box or the app leaves it running. **Stop** pays, with Undo, which sets it running again.
- **Pay:** 1 AP for every 5 minutes, by the whole minute (12 minutes is 2.4 AP), up to **30 minutes a day** (6 AP). Admin > Game settings has both numbers.
- **AP only.** No XP, no Stars and no skill, so there is nothing for a grown-up to check. Each play is a line in her log.
- The AP go in like any others: into the journey when she is on the road, at half into a full pool, with gear and pet bonuses. The XP and AP lean doesn't touch them.

## Left running

It stops by itself when the day's minutes are used up, or the next time the game is opened after that. A forgotten timer pays at most what was left of the day it started on, and takes nothing from the next day.

## How it works

`state.map.play = { day, min, k, t0 }`: the game day, the minutes paid that day, what she is playing and when she started (`t0` only while it runs). It is inside `map`, so older code keeps it, a timer started on the tablet can be stopped on a phone, and the Map group of Admin's reset clears it.

## Files

`playtime-rules.js` (pure), `playtime.js`, `playtime.css`; `playLine()` in `kid.js`; the Earn AP card in `travel.js`; `playMin` and `playDay` in `meta/settings`. Tests: `tests/plan75.test.js`. Two pictures are asked for in `docs/ART-REQUESTS-REALLIFE.md`; stand-ins cover them.
