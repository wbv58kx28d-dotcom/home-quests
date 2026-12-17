# Plan 0: the leveling pace (one year to the cap)

**Goal:** the first map takes about a year of regular play. Levels come quickly at first and slowly at the end, in the classic shape: half of all the XP is earned by three quarters of the way up. Real-life quests are where most XP comes from. Yearly updates then add map and raise the cap.

**From:** Josh, 2026-12-17. Applies to item 3's balance work and every later plan that pays XP.

## Where the game is today

- **Curve:** level `n` needs `100 × n` XP, so reaching level `n` takes `50 × n × (n − 1)` in all. No cap. Level 25 is 30,000 XP; level 30 is 43,500.
- **Shape:** half the XP to any level is earned by 71% of the way there. Already close to the classic 75%.
- **Map:** the seven regions run level 1 to 25, and the last (Starfall Peaks) is "25 and up". Place levels are in `world.js` (Map editor only).
- **Real-life XP:** 2 per minute, +10 when every objective is ticked, a boss step pays at least 150. First quest after three days away pays double.
- **Game XP:** a battle win pays about 40 to 60 for 1 AP; arriving somewhere new pays a discovery bonus, anywhere else 15; a map quest marker pays up to 120; steps pay up to 100 a day.
- **AP** comes only from real life (1 per 10 quest minutes, 1 per 1,000 steps, capped a day), so game XP is already tied to real-life effort. But 30 minutes of quests earns 3 AP, and three fights pay more XP (about 120) than the quests did (about 80). Today the game half out-earns the real half.

## The design

### 1. What "regular play" is

**30 minutes of real-life quests a day, 5 days a week** (Josh, 2026-12-17): 260 play days, 130 hours a year.

| Source, per play day | XP |
|---|---|
| Quest minutes (30 × 2) | 60 |
| All-objectives bonus (about 2 quests) | 20 |
| Boss steps, double-XP returns, reading (averaged) | 9 |
| **Real life** | **about 89** |
| **Game** (battles, discoveries, markers, steps), held to about 30% of the total | **about 38** |
| **Total** | **about 127** |

A year is then about **33,000 XP**.

### 2. The cap

**Level 60** for the first map (Josh, 2026-12-17). Each yearly update adds map and about ten levels.

At the cap the XP bar is full and reads "Top level for now". XP still pays gold, skills, stats and pet bond as before, so quests never feel wasted.

### 3. The curve

XP in all to reach level `n`:

`total(n) = 25 × (n − 1) + B × (n − 1)^2.41`, with `B` set so `total(60) = 33,000`.

- The exponent 2.41 is what puts half the XP at three quarters of the levels (`0.75^2.41 = 0.5`): level 45 of 60.
- The small straight-line part keeps level 2 at 30 XP (one short quest) instead of a minute's work.
- The table is worked out once, rounded to tens, and stored as a list (`LEVEL_XP` in `rules.js`), so the numbers a parent sees never drift with a formula change. A yearly update appends to the list.

| Level | XP for this level | XP in all | About when (regular play) |
|---|---|---|---|
| 2 | 30 | 30 | Day 1 |
| 5 | 50 | 150 | Day 2 |
| 10 | 100 | 560 | Week 1 |
| 20 | 280 | 2,530 | Week 4 |
| 30 | 490 | 6,420 | Week 10 |
| 40 | 730 | 12,600 | Week 20 |
| 45 | 870 | 16,650 | Week 26 (half the XP) |
| 50 | 1,000 | 21,370 | Week 34 |
| 55 | 1,150 | 26,820 | Week 42 |
| 60 | 1,300 | 33,000 | Week 52 |

A level takes a session or two at the start, about three days in the middle and about ten days at the end.

### 4. Content levels: why nothing in the data is renumbered

Everything the game gates or scales by level (regions, places, gear, pet stages, looks, titles, monsters) is written on a scale of 1 to 30, and the place levels live in `world.js`, which only the Map editor may write. So the data stays as it is and is now called the **content level**:

- A hero gains **two levels per content level**: content level = half the hero's level, rounded down (at least 1).
- Every level number a player sees is the hero level that opens it: content level 4 reads "level 8", a region written 4 to 8 reads "8 to 17", item level 9 reads "item level 18".
- In code: `lvlFrom(xp)` returns `l` (the hero's level, shown) and `c` (content level, used for every gate and every level-scaled number). Shown numbers go through `showLv()` / `showLvTop()`. New content is still authored in content levels.
- Level rewards a grown-up sets on the Character tab ("at level 12, a trip to the pool") are the hero's own levels and are not converted.

| Region | Content levels | Shown as | About when |
|---|---|---|---|
| Emberhollow Vale | 1 to 4 | 1 to 9 | Week 1 |
| Whisperwood | 4 to 8 | 8 to 17 | Weeks 1 to 3 |
| Saltreach Coast | 6 to 10 | 12 to 21 | Weeks 1 to 5 |
| Goldmeadow | 8 to 12 | 16 to 25 | Weeks 2 to 7 |
| Ironcrag Highlands | 12 to 18 | 24 to 37 | Weeks 6 to 18 |
| Ashen Wastes | 18 to 25 | 36 to 51 | Weeks 15 to 37 |
| Starfall Peaks | 25 to 30 | 50 to 60 | Weeks 34 to 52 |

The first four regions go by in about six weeks, which is fast. That's the classic shape doing its job (early zones are short), but if Josh wants the early map to last longer, the fix is region level ranges (Map editor and `map.js` data), not the curve. Flagged for the map threads.

### 5. Real life stays the main source

*Open question for Josh; assumed here:* the game half pays **about 30%** of all XP.

- Battle XP is cut to half on the new curve (a new Admin number, `battleXpPct`, default 50). With travel taking some of the AP, that lands the game near 30%.
- Battles keep paying gold, drops, materials and pet paw prints in full. Only XP changes, so fights stay worth it for what they're for.
- Discovery and map quest marker XP stay as they are: they're one-time and already capped.
- A test models a regular day (30 quest minutes, the 3 AP that earns, spent half on travel and half on fights) and fails if the game share leaves 25% to 35%.

## Build

- `rules.js`: `LEVEL_XP` (the table), `LEVEL_CAP`, `lvlYear(xp)`, and `lvlFrom(xp)` returning `{l, c, into, need}` (plus `cap: true` and a full bar at the top). `showLv`, `showLvTop`, `contentLv`, `xpForLevel`, `lvlLine`.
- Behind a new `levels` flag: off, `lvlFrom` is today's formula and `c` equals `l`, so nothing changes until Josh switches it on. `core.js` tells `rules.js` which curve is live before every draw and every award.
- Every gate reads `c` (travel, town shops, gear, pets, looks, titles, requirements, battle scaling); every shown level goes through `showLv`.
- `combat-rules.js`: `battleXP()` and `battleXpPct` (Admin number, used only on the new curve).
- Header XP line and Character tab: the "Top level for now" state.
- Test lab: "jump to level" works on whichever curve is live.
- No save change: XP in the save stays as it is and the level is always worked out from it. Heroes made while testing simply read a different level under the new curve.

## Tests and checks

- The table: 60 levels, ends at 33,000, every level at least as long as the one before, matches the formula, level 45 within 2% of half the XP.
- `lvlYear` at every level edge, the content level for each, and never past the cap.
- The shown level for each content level really opens it, and one XP less doesn't.
- The regular-year model lands within 10% of 33,000; the regular-day model keeps the game share between 25% and 35%.
- Flag off: `lvlFrom` matches today's values for a spread of XP, and shown levels are untouched.
- Headless run with the flag on at 0 XP, half way and the cap, and with it off: header, Character tab, Pets, Armoury, map region labels.

## Not in this plan

Gold prices, Star prices and AP rates. They don't set the leveling pace and each has its own balance notes (`docs/ECONOMY.md`).
