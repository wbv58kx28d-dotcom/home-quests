# Art requests from the UI review

Art the picked UI mockups (see `docs/UI-STYLE.md`) need that isn't in the repo yet. For Josh's Pixel Lab Claude.
Pixel art, transparent background, same style as the existing `art/icons/` set. Put finished files at the paths
listed.

| Path                         | Size  | What                                                                                                   |
| ---------------------------- | ----- | ------------------------------------------------------------------------------------------------------ |
| `art/icons/paw.png`          | 32x32 | A single paw print, light blue (#8fc8ff) with a darker outline. The pets screen's "adventure" symbol. |
| `art/icons/paw_empty.png`    | 32x32 | The same paw print as an empty slot: dark grey (#3b3741) fill, no shine.                              |

**Status 2026-12-17:** the two paw icons are delivered (`art/icons/paw.png`, `paw_empty.png`; takes in `art-src/requests/cand/paw/`). `pets.js` uses them for the adventure row (wired 2026-12-17). The hearts are done: the Pets screen uses `art/icons/heart_full.png` and `heart_empty.png` (the 48×48 pet icons), so the 32 px empty heart asked for here is no longer needed.

## Levels (the one-year curve to level 60, built behind the `levels` switch)

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** `rank_1` to `rank_6` and the `levelup.png` strip are in `art/icons/`. The badges are the same round shape but not pixel-identical in size; check the 28 px middle once the number is drawn in.

A level is a number in a ring. With sixty levels across a year, the late ones come slowly (`docs/plans/00-leveling.md`), so each ten levels should feel like a new rank she can see.

| Path | Size | What |
|---|---|---|
| `art/icons/rank_1.png` | 64x64 | Levels 1 to 9: a plain wooden round badge with a small green leaf. |
| `art/icons/rank_2.png` | 64x64 | Levels 10 to 19: the same badge in copper with one star. |
| `art/icons/rank_3.png` | 64x64 | Levels 20 to 29: silver with two stars and a small ribbon. |
| `art/icons/rank_4.png` | 64x64 | Levels 30 to 39: gold with three stars and a ribbon. |
| `art/icons/rank_5.png` | 64x64 | Levels 40 to 49: gold with a blue gem and small wings. |
| `art/icons/rank_6.png` | 64x64 | Levels 50 to 60: gold with a glowing gem, wings and a crown. |
| `art/icons/levelup.png`  | 384x64 | A 6-frame strip at 64x64: a burst of gold stars opening outward and fading. Played once behind the new level number. |

Keep the middle of each badge clear (a 28 px circle): the game writes the level number there. Same badge shape and size across all six so they swap cleanly.

**Wired 2026-12-17:** the Hero screen's level ring holds `rank_<n>.png` with the number in its middle (`rankBadge` in `core.js` nudges each badge so its middle is centred), and a level-up shows the new badge with `levelup.png` played once (not when the device asks for less motion).

### Level badges, take 2 (open, 2026-12-19)

Josh couldn't tell the badge was a level: it reads as a coin or a medal, and the stars on `rank_2` to `rank_4` look like the real-life Stars she earns. The code now writes a small "LV" over the number and says "Level 4" beside it, but the badge itself should say "level" at a glance.

Redo `rank_1` to `rank_6` (same files, 64x64, same six tiers and colours) with:

- A small blank scroll or banner across the top of the middle where "LV" would sit, or "LV" drawn into the art in dark brown pixel letters. The number still goes in a clear middle circle, now 28 px wide and sitting a little low (centre at about y 36).
- No five-point star shapes. Use gems, leaves, studs, wings or a crown to show the tier, so nothing looks like a Star.
- Same outer size and centre on all six so they swap cleanly.

Once delivered, drop the code's "LV" text if the art carries it (`rankBadge` in `core.js`) and update `RANK_MID` for the new centres.

