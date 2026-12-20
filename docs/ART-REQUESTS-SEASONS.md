# Art requests: seasonal festivals

For the Pixel Lab session. Plan 31 (`docs/plans/31-seasons-weather.md`, switch `seasons`) runs four festivals a year, each about two weeks with five real-life quests. Doing three of the five earns that year's keepsake. All of the snow, rain, night and wind on the map is drawn in code and needs no art. These pictures are only for the festivals.

None of this blocks anything. Until the art lands, each festival uses an emoji (❄ 🌸 🏮 🎃) and the map shows no decorations.

**Asked 2026-12-19 (Josh: "Add art requests"). All 8 delivered 2026-12-20 in the tenth Pixel Lab pass and wired the same day.**

## Style

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`.
- Warm and cheerful. No text, no real holiday symbols (no trees with presents, no religious signs, no national flags). These are the game's own festivals.
- Sources, prompts and takes go in `art-src/requests/fest/`, like the earlier passes.

## 1. Keepsake badges (4)

**Today:** the festival card and the kid board show an emoji, and the keepsake is just a line of text ("Frostfire Friend 2026").

**Files:** `art/fest/badge_<id>.png`, **64×64**, with the object filling about 52 px, centred. It's a round medal or rosette she'd be proud to pin on, sitting on a dark panel (`#25232a`).

| # | File | Festival | Describe it as |
|---|---|---|---|
| 1 | `badge_frostfire.png` | Frostfire Nights (Dec 15 to Jan 5) | A round medal with a snowflake over a small warm flame, on a blue-and-orange ribbon |
| 2 | `badge_blossom.png` | Blossom Fair (Mar 20 to Apr 5) | A rosette of pink blossom petals around a little green sprout, on a pink ribbon |
| 3 | `badge_midsummer.png` | Lantern Midsummer (Jun 21 to Jul 5) | A round medal with a glowing paper lantern and a tiny sun, on a gold ribbon |
| 4 | `badge_harvest.png` | Harvest Moon (Oct 10 to Oct 31) | A round medal with a smiling pumpkin under a big orange moon, on a russet ribbon |

## 2. Map decorations for Hearthstead (4)

**Today:** nothing on the map changes during a festival.

**Files:** `art/fest/deco_<id>.png`, **160×128**, in the same top-down three-quarter view and pixel scale as the town sprites in `art-src/sprites/` (the world map draws 4 px per map unit). Each one goes over Hearthstead's square, so keep the middle third clear and put the pieces around the edges: posts, strings and small things on the ground. Don't draw buildings.

| # | File | Describe it as |
|---|---|---|
| 5 | `deco_frostfire.png` | Strings of small warm lanterns on four wooden posts around a square, a little bonfire in a stone ring at one edge, and snow on the posts |
| 6 | `deco_blossom.png` | Garlands of pink and white blossom strung between four posts, flower pots and a small maypole with ribbons at one edge |
| 7 | `deco_midsummer.png` | Round paper lanterns in yellow, orange and red on strings between four posts, and a picnic blanket at one edge |
| 8 | `deco_harvest.png` | Pumpkins and a haystack at the corners, a string of autumn leaves and small lanterns between posts, and a basket of apples |

The code draws a soft glow behind the lanterns at night, so draw them unlit (no baked glow).

## Wiring (for the coding thread, after delivery)

- Badges: `festival.js` swaps the emoji for `<img src="art/fest/badge_<id>.png">` on the festival card, in the kid board's festival heading and in the keepsake toast. The kept keepsakes can also line up as a shelf on the Character screen.
- Decorations: `livemap.js` adds an `<image>` over Hearthstead (centred on its `LMBOX`) in the map's SVG layer while a festival runs, with the night glow from `drawGlows` at the lantern spots. It only shows when both `livemap` and `seasons` are on.
