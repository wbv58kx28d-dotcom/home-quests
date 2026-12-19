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


## Quest types (plan 35, switch `questtypes`)

**Requested 2026-12-19. Delivered 2026-12-19 (eighth Pixel Lab pass, `art-src/requests/pass8.py` groups `qt` and `rw`, picks in `pick8.py`). The six type pictures are wired (`TYPES` in `questtypes-rules.js`); the reward symbols and `qt-battle` wait for plan 35 steps 3 and 4, which aren't built.** Before that, existing icons stood in (`star`, `levelup`, `boots`, `coin`, `sword`, `abil_battle`, `paw`, `laurel`, and `art/kid/` pictures for the types).

Reward symbols, shown small on every quest type header and on the "I need" filter chips. They must read at 20 px, so one bold shape each, a dark outline, no fine detail.

| Path | Size | What |
|---|---|---|
| `art/icons/rw_star.png` | 32x32 | Stars: one gold five-point star. |
| `art/icons/rw_xp.png` | 32x32 | XP: a small upward arrow or chevron in bright green. |
| `art/icons/rw_ap.png` | 32x32 | AP: a brown walking boot, side on. |
| `art/icons/rw_gold.png` | 32x32 | Gold: a single gold coin. |
| `art/icons/rw_gear.png` | 32x32 | Gear: a short sword crossed over a round shield. |
| `art/icons/rw_abil.png` | 32x32 | Abilities: a purple spark or rune. |
| `art/icons/rw_pet.png` | 32x32 | Pet: a paw print, light blue. |

A picture for each quest type's header, in the style of the `art/kid/` tiles.

| Path | Size | What |
|---|---|---|
| `art/kid/qt-daily.png` | 64x64 | Dailies: a sun rising over a small calendar page. |
| `art/kid/qt-fest.png` | 64x64 | Festival quests: a string of flags and a lantern. |
| `art/kid/qt-rep.png` | 64x64 | Repeatables: a broom with two arrows circling it. |
| `art/kid/qt-chain.png` | 64x64 | Quest chains: three linked scroll pieces ending in a small skull badge. |
| `art/kid/qt-path.png` | 64x64 | Paths: a winding trail to a banner on a hill. |
| `art/kid/qt-offer.png` | 64x64 | Offers: a sealed letter with a quill. |
| `art/kid/qt-battle.png` | 64x64 | The Battle button: two crossed swords over a shield. |

Reading, Lessons, Songbook, Recipes and Pet quest use pictures that exist (`lore`, `lesson-math`, `song-book`, `recipebook`, `egg_dragon`).
