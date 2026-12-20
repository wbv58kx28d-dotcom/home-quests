# 41. Slower leveling, especially levels 1 to 20

> Changed 2026-12-20 by [43-difficulty.md](43-difficulty.md): the grown-up XP rate is replaced by difficulty
> settings, and the curve below is now ×1.5 (105,000 XP to 60) so a kid on Easy keeps this pace.

Asked 2026-12-20: "In one day I've nearly gotten to level 10 without trying." The goal is to slow leveling down
across the board, and most of all in the first 20 levels, so nobody out-levels the starting area before they
know the game.

## What was wrong

- The year curve ([00-leveling.md](00-leveling.md)) was sized for 635 XP a week (30 minutes a day, 5 days).
- The playthrough sim (lean model, main fe30a1f) measures real weeks, real-life XP plus battle XP:

| Player | XP a week | Old curve: level at week 2 | Old curve: level 60 |
| --- | --- | --- | --- |
| Light kid (the 4 daily lists, 5 days) | ~800 | 16 | week 41 |
| Regular kid (lists + a chore + reading, 5 days) | ~1,350 | 20 | week 24 |
| Steady kid (lists + 2 chores + reading + a lesson, 6 days) | ~2,100 | 25 | week 16 |
| Grown-up (3 lists + walk + a chore, 6 days) | ~3,000 | 29 | week 11 |

- The old curve's shape also made levels 2 to 10 almost free (level 10 was 560 XP).

## The calls

1. Pace for a regular player: **level 10 in about 2 weeks, level 20 in about 6 weeks** (over the old plan's 1 and 4
   weeks, or a slower 3-4 weeks and 3 months).
2. Grown-ups: **level at the kid's pace, grown-up XP at 50%** (over the same XP as kids).
3. Admin can reset XP and levels for every hero at once.

## The new curve (rules.js LEVEL_XP)

Each level costs 260 + k·(n−2)^1.5 more than the one before, k sized so level 60 is 70,000 XP (≈52 weeks of the
regular kid's 1,350). Level 2 is 260 XP (about a day), level 10 is 2,780, level 20 is 8,010, level 45 is about 54% of
the total (the old "half the XP at level 45" shape, slightly flattened so the early levels can be slower).

Weeks to reach a level:

| Player | Lv 10 | Lv 20 | Lv 34 (Ironcrag) | Lv 60 |
| --- | --- | --- | --- | --- |
| Light kid | 3.5 | 10 | 26 | 88 |
| Regular kid | 2.1 | 5.9 | 15.7 | 52 |
| Steady kid | 1.3 | 3.8 | 10 | 33 |
| Grown-up at 50% | ~1.9 | ~5.3 | ~14 | ~47 |

CONTENT_AT is unchanged, so the map stretches with the curve. On the regular week the regions now open at weeks
0, 2, 5, 8 (the four starters fill about four months), then Ironcrag 16, Ashen Wastes 26, Starfall 41: the later
regions land where [10-map-pacing.md](10-map-pacing.md) put them, the starters last longer.

The dailies lean in [35-quest-types.md](35-quest-types.md) (Dailies XP x0.5, AP x2) is not built yet. If it lands,
every row above gets a little slower (the model put the regular kid at about +10%).

## Grown-up XP rate

- `settings.grownXP` (Admin > Game settings, "Grown-up XP, as a share of a kid's (%)"), default 50, 0 to 200.
- Applied in core.js `award()` to every award for a hero without the kid tick, on the year curve (switch `levels`)
  only: quests, battles, places, story. The toast says "grown-up pace". Gold is paid on the full XP, so the gold
  economy is unchanged. Admin's "Give or take XP" is not cut.
- Quest tiles still quote the kid's number.

## Reset every hero

Admin > Characters > "Reset every hero…": the same part ticks as one hero's reset (RESET_GROUPS), a two-click
button, then each hero is reset in turn (admin.js `resetHero`, shared with the one-hero reset).

## After merging

- Heroes keep their XP, so their shown level drops on the new curve (e.g. 560 XP was level 10, now level 3).
  Use "Reset every hero…" with only "Level, XP and stats" ticked for a clean start.
- No STATE_V bump, no new save key, no switch.
