# Plan 10: pace the map to the year

**Goal:** the first map lasts the year of regular play. Something new opens about every week at the start and every three to five weeks at the end, and the Sky Citadel is the last thing to open.

**From:** Josh, 2026-12-17 ("the initial map should take about a year of regular playing"), and the note at the end of [00-leveling.md](00-leveling.md) section 4.

## Where the game is today

- The year curve (flag `levels`) gives a hero **two levels per content level**. Content levels come fast at the start because hero levels do, so the regions open in weeks 0, 1, 1, 2, 6, 15 and 34. The first four regions are behind her by week 6 and the last three have to fill 46 weeks.
- Region levels are in `map.js`. A place's own level is in `world.js`, which only the Map editor writes. Gear, spells, perks, pet stages and titles carry content levels too.
- AP is the other brake on the map. A regular week earns 15 AP from quests, more with steps.

## The design

### 1. One table, nothing renumbered

The fix is the step between a hero's level and her content level, not the data. `CONTENT_AT` in `rules.js` lists the hero level that opens each content level, 1 to 30. It replaces "half the hero's level".

- `world.js`, `map.js`, the places list in `MAP-PLACES.md`, gear, pets and titles keep the numbers they have. They are all stretched together, so a region's gear, monsters and pet stages still arrive with the region.
- Every shown level already goes through `showLv()` and `showLvTop()`, and every gate already reads the content level, so the screens follow with no other change.
- Hero levels are finer than content levels (60 steps, not 30), so late content levels can sit one hero level apart where the levels are slow.
- A yearly update appends to `CONTENT_AT` as it appends to `LEVEL_XP`.

### 2. The table

| Content | Hero level | Week | | Content | Hero level | Week | | Content | Hero level | Week |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 0 | | 11 | 32 | 12 | | 21 | 49 | 32 |
| 2 | 4 | 0 | | 12 | 34 | 13 | | 22 | 51 | 35 |
| 3 | 7 | 0 | | 13 | 36 | 15 | | 23 | 52 | 37 |
| 4 | 10 | 1 | | 14 | 38 | 18 | | 24 | 53 | 39 |
| 5 | 14 | 2 | | 15 | 39 | 19 | | 25 | 54 | 40 |
| 6 | 18 | 3 | | 16 | 41 | 21 | | 26 | 55 | 42 |
| 7 | 21 | 4 | | 17 | 43 | 23 | | 27 | 56 | 44 |
| 8 | 24 | 6 | | 18 | 44 | 25 | | 28 | 57 | 46 |
| 9 | 27 | 8 | | 19 | 46 | 28 | | 29 | 58 | 48 |
| 10 | 30 | 10 | | 20 | 48 | 31 | | 30 | 60 | 52 |

Weeks are regular play: 635 XP a week (5 days of about 127).

### 3. What that does to the map

| Region | Written | Shown as | Opens | The places in it open |
|---|---|---|---|---|
| Emberhollow Vale | 1 to 4 | 1 to 13 | Day 1 | Day 1 |
| Whisperwood | 4 to 8 | 10 to 26 | Week 1 | Week 1 |
| Saltreach Coast | 6 to 10 | 18 to 31 | Week 3 | Weeks 3 and 4 |
| Goldmeadow | 8 to 12 | 24 to 35 | Week 6 | Weeks 6, 8 and 10 |
| Ironcrag Highlands | 12 to 18 | 34 to 45 | Week 13 | Weeks 13, 15, 19 and 21 |
| Ashen Wastes | 18 to 25 | 44 to 54 | Week 25 | Weeks 25, 28, 32 and 37 |
| Starfall Peaks | 25 and up | 54 and up | Week 40 | Weeks 40, 44 and 48 |

- The four starter regions fill the first three months. Ironcrag has months 4 to 6, the Ashen Wastes months 7 to 9, Starfall the last three.
- With the 28 places pasted, the longest wait for a new place to open is under five weeks.
- Starfall's last row needs one thing by hand: the Sky Citadel has no level of its own, so it opens with the region in week 40 (though the road to it runs through Stargazer's Rest, week 44). Setting it to level 29 in the Map editor makes it the week 48 finale. Added to "By hand afterwards" in `MAP-PLACES.md`.

### 4. AP keeps up

A walk of all 28 places in the order they open, by the cheapest trails, takes about 530 AP up to Frostgate and about 580 to the Sky Citadel. Kept in step with the levels that is 9 to 13 AP a week all year. A regular week earns 15 AP from quests alone, before steps, and some of that goes on fights. So levels and AP pull about evenly: neither leaves her waiting long on the other. No AP number changes.

### 5. Other things on the content scale

They move with the table, which is the point:

| Thing | Written | Was (week) | Now (week) |
|---|---|---|---|
| Pet grows to Young | 4 | 1 | 1 |
| Pet grows to Grown | 10 | 4 | 10 |
| Pet grows to Elder | 18 | 15 | 25 |
| Middle gear, spells and perks | 4 to 8 | 1 to 2 | 1 to 6 |
| Top gear, spells and perks | 12 | 6 | 13 |
| Dragonscale mail | 18 | 15 | 25 |
| Title "Hero of Home Base" | 12 | 6 | 13 |
| Title "Legend" | 20 | 20 | 31 |

A hero now meets each region at the content level it was written for (before, she reached Ironcrag at 17 against its 12), so battle numbers are closer to how they were tuned on the first curve.

## Build

- `rules.js`: `CONTENT_AT`; `contentOf` reads it; `showLv` and `showLvTop` read it. Only the year curve uses it, so with `levels` off nothing changes.
- No change to `world.js`, `roads.js`, `map.js`, saves, settings or Firestore rules. No new flag: this is the `levels` switch.
- `docs/plans/00-leveling.md` section 4 and `docs/MAP-PLACES.md` brought in line.

## Tests and checks

- The table: 30 entries, starts at level 1, ends at the cap, always climbing; no content level more than four and a half weeks after the one before.
- Each region opens inside its window (starters by week 8, Ironcrag weeks 11 to 15, Ashen 24 to 28, Starfall 39 to 44). A new region fails the test until it is given a window.
- With `MAP-PLACES.md` read through the Map editor's own list reader: at least 28 places, a new one opens at least every five weeks, and the last opens no earlier than week 39.
- The level 60 work's tests still hold: the shown level for each content level really opens it and one XP less doesn't.
- Headless run with `levels` on: map labels and a locked place read the paced levels.

## Not in this plan

- Place levels for the 14 places already on the map. They open with their regions, which is enough to keep every wait under five weeks.
- Monster health and gold prices. If the playtest shows a region dragging or flying by, change one number in `CONTENT_AT`.
