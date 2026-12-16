# Art requests

Artwork the map needs that has to be generated in Pixel Lab. Each request says what it is for, the file to save, the size, and a prompt to start from. Style for all of them: the "Storybook detail" look of the existing sprites (anchor: `art-src/style-anchor.png`), three-quarter top-down view, transparent background, no ground plate unless asked for, light from the upper left.

When a file is added, tick it here. `build.py` picks up sprites by file name; the note under each request says whether a code change is needed too.

## From the map painting pass (MAP-REVIEW V1 to V7, V11)

| Done | File (in `art-src/sprites/`) | Size | What | Prompt to start from |
|---|---|---|---|---|
| [ ] | `sky_3.png`, `sky_4.png` | 256×256 | Sky Citadel at its real size. Today `build.py` doubles the 128 px sprite (`SUMMITS`), which is a stand-in. | A grand white castle with gold spires and blue banners on a snowy mountain summit, ringed by clouds, many towers, a stair climbing to the gate. The end of every great journey. |
| [ ] | `greatpeak_1.png`, `greatpeak_2.png` | 128×128 | Great rock peak for the heart of an Ironcrag range. Today the 64 px `rk1`/`rk3` are doubled. | A single tall jagged brown-grey mountain with two lower shoulders, bare rock, sharp ridges, uneven foot. |
| [ ] | `greatsnow_1.png`, `greatsnow_2.png` | 128×128 | Great snow peak for Starfall and the summit massif. Today `sn1`/`sn3` are doubled. | A single tall snow-covered mountain with blue-violet shadows and bare rock showing on the steep faces, uneven foot. |
| [ ] | `ridge_1.png` to `ridge_3.png` | 160×64 | A run of joined peaks, so a range reads as one ridge and not a row of cones. Rock version. | A long mountain ridge of four or five joined brown-grey peaks of different heights, seen from the south, uneven foot. |
| [ ] | `snowridge_1.png` to `snowridge_3.png` | 160×64 | The same, snow-covered. | A long snowy mountain ridge of four or five joined peaks, blue-violet shadows, uneven foot. |
| [ ] | `dune_1.png`, `dune_2.png` | 48×32 | Dune with marram grass for Saltreach. | A low pale sand dune with tufts of dry beach grass. |
| [ ] | `palm_1.png`, `palm_2.png` | 32×48 | Coast tree for Saltreach. | A small windswept palm tree. |
| [ ] | `boat_1.png`, `boat_2.png` | 32×32 | Small boat drawn up on a beach. | A small wooden rowing boat pulled up on sand, oars inside. |
| [ ] | `jetty_1.png` | 64×32 | Short jetty for beaches. | A short weathered wooden jetty on posts. |
| [ ] | `seastack_1.png`, `seastack_2.png` | 32×48 | Rock standing in the sea off the rocky coasts. | A dark sea stack rock rising from the water with white foam at its foot. |
| [ ] | `lavapool_1.png` | 64×48 | A lava pool with a crust rim, to mix with the painted flows. | A pool of glowing orange lava with a dark cracked rock rim. |
| [ ] | `hedge_1.png` (texture, `art-src/vary/raw/`) | 128×16, tiles left to right | A hedge strip for the field edges. Today hedges are painted from two greens. | A dense dark-green hedgerow seen from above, bumpy top, tiling horizontally. |

Code needed after the art lands: the two-file castle needs no change beyond choosing `sky_3` in the Map editor and removing `sky` from the doubling in `SUMMITS`. The great peaks and ridges need a few lines in `mountain_ranges`. Dunes, palms, boats, jetties and sea stacks need a `scatter` line each (and sea stacks a rule that lets them stand in water).

## Already asked for in MAP-REVIEW (V10)

| Done | File | Size | What |
|---|---|---|---|
| [ ] | `moon_3.png` | 96×96 | Moonwell Ruins with a silhouette that reads at thumbnail size: a bright round pool inside tall broken arches. |
| [ ] | `rift_3.png` | 96×96 | The Ember Rift, same aim: one long glowing crack with tall dark rocks either side. |
