# Art requests: the map

All art requests are indexed in `docs/ART-REQUESTS-INDEX.md`. **Status 2026-12-17:** Bridges and New places were delivered in the second Pixel Lab pass (`art-src/requests/gen.py` `bridge`, `place`, `foot2`; picks in `pick2.py`, every take in `cand/bridge/` and `cand/place/`). Nothing in this file is open; the bridges need the `build.py` bridge loop and the places need adding to `ART` in `editor.js`.

**Status, 2026-12-15:** everything below was delivered in PR 43. In use by `build.py` now: the Sky Citadel (`sky_3`/`sky_4`), great peaks, ridges, dunes, palms, boats, sea stacks, the `ocean_snow` and `ocean_ash` tile sets, the snow and ash cliff faces, and these textures: dry grass, meadow, forest floor, dune grass, scree, frost, scorched, crust, mud, crop, furrow, and the third takes of grass, rock, snow and ash. `moon_3` and `rift_3` are in the Map editor's art picker. Wired 2026-12-17 (`docs/plans/13-map-build-catchup.md`): `jetty_1`, `lavapool_1`, `hedge_1`, `cliff_grass_1`, `tex_ice_1`, `tex_marsh_1` and the `ocean_cliff` tile set. Delivered but not used yet: `tex_cobble_1` (for V8 roads) and the `ocean_reef` tile set (wired, but off: see the plan).

Artwork the map needs that has to be generated in Pixel Lab. Each request says what it is for, the file to save, the size, and a prompt to start from. Style for all of them: the "Storybook detail" look of the existing sprites (anchor: `art-src/style-anchor.png`), three-quarter top-down view, transparent background, no ground plate unless asked for, light from the upper left.

When a file is added, tick it here. The first Pixel Lab pass (2026-12-16, stream G) made every file below; scripts and all candidate takes are in `art-src/requests/` (`gen.py`, `fetch.py`, `pick.py`, `tiles.py`). `hedge_1` was cleaned of the pink flowers Pixel Lab added. `build.py` picks up sprites by file name; the note under each request says whether a code change is needed too.

## From the map painting pass (MAP-REVIEW V1 to V7, V11)

| Done | File (in `art-src/sprites/`) | Size | What | Prompt to start from |
|---|---|---|---|---|
| [x] | `sky_3.png`, `sky_4.png` | 256×256 | Sky Citadel at its real size. Today `build.py` doubles the 128 px sprite (`SUMMITS`), which is a stand-in. | A grand white castle with gold spires and blue banners on a snowy mountain summit, ringed by clouds, many towers, a stair climbing to the gate. The end of every great journey. |
| [x] | `greatpeak_1.png`, `greatpeak_2.png` | 128×128 | Great rock peak for the heart of an Ironcrag range. Today the 64 px `rk1`/`rk3` are doubled. | A single tall jagged brown-grey mountain with two lower shoulders, bare rock, sharp ridges, uneven foot. |
| [x] | `greatsnow_1.png`, `greatsnow_2.png` | 128×128 | Great snow peak for Starfall and the summit massif. Today `sn1`/`sn3` are doubled. | A single tall snow-covered mountain with blue-violet shadows and bare rock showing on the steep faces, uneven foot. |
| [x] | `ridge_1.png` to `ridge_3.png` | 160×64 | A run of joined peaks, so a range reads as one ridge and not a row of cones. Rock version. | A long mountain ridge of four or five joined brown-grey peaks of different heights, seen from the south, uneven foot. |
| [x] | `snowridge_1.png` to `snowridge_3.png` | 160×64 | The same, snow-covered. | A long snowy mountain ridge of four or five joined peaks, blue-violet shadows, uneven foot. |
| [x] | `dune_1.png`, `dune_2.png` | 48×32 | Dune with marram grass for Saltreach. | A low pale sand dune with tufts of dry beach grass. |
| [x] | `palm_1.png`, `palm_2.png` | 32×48 | Coast tree for Saltreach. | A small windswept palm tree. |
| [x] | `boat_1.png`, `boat_2.png` | 32×32 | Small boat drawn up on a beach. | A small wooden rowing boat pulled up on sand, oars inside. |
| [x] | `jetty_1.png` | 64×32 | Short jetty for beaches. | A short weathered wooden jetty on posts. |
| [x] | `seastack_1.png`, `seastack_2.png` | 32×48 | Rock standing in the sea off the rocky coasts. | A dark sea stack rock rising from the water with white foam at its foot. |
| [x] | `lavapool_1.png` | 64×48 | A lava pool with a crust rim, to mix with the painted flows. | A pool of glowing orange lava with a dark cracked rock rim. |
| [x] | `hedge_1.png` (texture, `art-src/vary/raw/`) | 128×16, tiles left to right | A hedge strip for the field edges. Today hedges are painted from two greens. | A dense dark-green hedgerow seen from above, bumpy top, tiling horizontally. |

Code needed after the art lands: the two-file castle needs no change beyond choosing `sky_3` in the Map editor and removing `sky` from the doubling in `SUMMITS`. The great peaks and ridges need a few lines in `mountain_ranges`. Dunes, palms, boats, jetties and sea stacks need a `scatter` line each (and sea stacks a rule that lets them stand in water).

## Ground textures and tile sets, for more fidelity and variety

The painter now fills all land from 128×128 ground textures (`art-src/vary/raw/tex_*.png`) and uses the 16 px Wang tile sets only where land meets the sea. So textures buy the most: each one below gives a border band or a region its own ground in place of a tint. All textures: 128×128, top-down, flat, no objects taller than a tuft, no border, made to tile.

In order of how much each would show:

| Done | File (in `art-src/vary/raw/`) | What it replaces | Prompt to start from |
|---|---|---|---|
| [x] | `tex_scree_1.png` | Foothills: today rock patches on tinted grass | Loose grey stones and gravel scattered over thin dry grass. |
| [x] | `tex_drygrass_1.png` | Goldmeadow and the eastern lawn: today the Vale's grass tinted warm | Dry summer grass, straw-yellow and olive, a few seed heads, no flowers. |
| [x] | `tex_meadow_1.png` | The Vale: a lusher ground of its own | Lush green meadow thick with small white, yellow and pink wildflowers. |
| [x] | `tex_forestfloor_1.png` | Under Whisperwood, and its clearings | Dark mossy forest floor with fallen leaves, roots and small ferns. |
| [x] | `tex_dunegrass_1.png` | Saltreach: today sand with grass patches | Pale sand with clumps of blue-green beach grass and a few shells. |
| [x] | `tex_scorched_1.png` | The band before the ash: today grass tinted brown | Burnt black-brown earth with ash, charred stubble and a few embers. |
| [x] | `tex_crust_1.png` | Around lava flows | Cooled black lava crust with glowing orange cracks. |
| [x] | `tex_frost_1.png` | Below the snow line: today rock tinted pale | Grey rock dusted with frost and thin snow in the hollows. |
| [x] | `tex_ice_1.png` | Frozen lakes and glacier patches in Starfall | Blue-white glacier ice with fine cracks. |
| [x] | `tex_marsh_1.png` | River mouths and lake shores | Wet marsh: dark mud, reeds and small pools. |
| [x] | `tex_mud_1.png` | River banks: today a darkened strip | Wet brown riverbank mud with pebbles. |
| [x] | `tex_furrow_1.png`, `tex_crop_1.png` | Ploughed and green plots: today flat colour with stripes | Ploughed brown soil in neat straight furrows. / Rows of low leafy green crops in straight lines. |
| [x] | `tex_cobble_1.png` | Main roads (V8) | Worn cobblestone road surface, warm grey. |
| [x] | `tex_grass_3.png`, `tex_rock_3.png`, `tex_snow_3.png`, `tex_ash_3.png` | A third take of each base ground, mixed in by noise so big areas stop repeating | Same as the existing takes, new seed. |
| [x] | `cliff_snow_1.png`, `cliff_ash_1.png`, `cliff_grass_1.png` (128×32, tiles left to right) | Cliff faces: today one rock face, tinted | A vertical cliff face seen from the front: icy blue-white rock / black basalt with red cracks / earthy rock with grass hanging over the top. |

Wang tile sets (16 px, same chained format as `art-src/tiles/`, see `tilesets.json` for the base tile ids):

| Done | File (in `art-src/tiles/`) | Why |
|---|---|---|
| [x] | `ocean_snow` | Snow coasts are ringed with dark rock today because snow can only meet the sea through rock. |
| [x] | `ocean_ash` | The same for the Ashen coast. |
| [x] | `ocean_cliff` | A tall sea cliff edge for rocky coasts, in place of the short wall. |
| [x] | `ocean_reef` | Shallow reef and sandbar edge, for islands and Saltreach. |

Each texture needs about five lines in `build.py` to use (a new ground in the border painter). The four tile sets need an entry in `PAIRS`. They are in `tiles/` and `tilesets.json` (pro mode, chained to the existing ocean, rock, snow and ash base tiles; `art-src/requests/tiles.py`). `ocean_snow`, `ocean_ash` and `ocean_cliff` are 25-tile cliff sets like `ocean_rock`; `ocean_reef` is a flat 16-tile set whose upper terrain is a new reef-and-sandbar ground (its base tile id is in `tilesets.json`, ready to chain to sand).

## Bridges (delivered 2026-12-17; all wired)

The bridges are the weakest pieces on the map. There are only two, `bridgeh_31` (64×32) and `bridgev_31` (32×64): flat plank decks seen from straight above, one length, east-west or north-south only. Rivers run at every angle and from 14 to 90 px wide, so a bridge often sits askew on a slanting river or overshoots a narrow one. `build.py` now makes trails cross a river square-on where they can, and paints a shadow on the water and stone footings on the banks, but the art is the limit.

Style as above. Every bridge: three-quarter top-down view like the buildings (so the near side shows its arches or posts and it reads as raised, not as a plank lying on the water), transparent background, no water and no ground painted in, the trail surface along the deck in the trail's pale stone colour, both ends finishing in a short ramp that fades into a dirt path.

| Done | File (in `art-src/sprites/`) | Size | What | Prompt to start from |
|---|---|---|---|---|
| [x] || `stonebridge_h_1.png`, `stonebridge_v_1.png` | 96×48, 48×96 | Stone arch bridge for wide rivers (east-west and north-south). | An old grey stone bridge with two low arches over a river, low parapet walls, worn paving on top, moss at the feet, a small ramp at each end. |
| [x] || `stonebridge_d1_1.png`, `stonebridge_d2_1.png` | 96×96 | The same bridge on the diagonals: `d1` runs from lower left to upper right, `d2` from upper left to lower right. This is the piece that is missing most. | The same stone arch bridge, running diagonally across the picture from the lower left corner to the upper right corner. |
| [x] || `woodbridge_h_1.png`, `woodbridge_v_1.png` | 64×32, 32×64 | Timber bridge for middling rivers, to replace `bridgeh_31`/`bridgev_31`. | A sturdy timber bridge on thick posts, plank deck, rope-and-post handrails, slightly humped. |
| [x] || `woodbridge_d1_1.png`, `woodbridge_d2_1.png` | 64×64 | The timber bridge on the two diagonals. | The same timber bridge, running diagonally from the lower left corner to the upper right corner. |
| [x] || `footbridge_h_1.png`, `footbridge_v_1.png` | 32×24, 24×32 | Small footbridge for brooks and the thin upper reaches. | A tiny humped wooden footbridge, three planks wide, one handrail. |
| [x] || `ford_1.png`, `ford_2.png` | 48×48 | Stepping stones, for trails that cross a brook far from any town. Reads the same at any angle. | A line of five flat grey stepping stones across shallow water, small white ripples round each stone, seen from above. |
| [x] || `ashbridge_h_1.png`, `ashbridge_v_1.png` | 64×32, 32×64 | Bridge for the Ashlands, where timber looks wrong. | A black basalt slab bridge with iron chains for rails, faint orange glow underneath. |
| [x] || `icebridge_h_1.png`, `icebridge_v_1.png` | 64×32, 32×64 | Bridge for Starfall. | A stone bridge covered in snow with icicles hanging from the arch, blue-violet shadows. |

**Wired 2026-12-17 (`docs/plans/12-wire-delivered-art.md`):** `build.py` picks ice or basalt by the ground at the ends, then footbridge, timber or stone by the span, and stepping stones for a brook far from any place. The map changes at the next Map editor publish. The four diagonal pieces are wired too (`docs/plans/13-map-build-catchup.md`): a trail may cross a river at their slant, and does where that sits squarer to the river and a timber or stone piece fits.

## New places (delivered 2026-12-17, in the art picker)

For the 14 places in `docs/MAP-PLACES.md`. Four already have a good sprite to pick in the Map editor: Deepvein Mine (`mine`), Stormwatch Tower (`tower`), Windmill Row (`windmill`), The Sleeping Caldera (`volcano`). The other ten need their own. 96×96 like `moon_3`, a silhouette that reads at thumbnail size, in `art-src/sprites/`; once added they appear in the Map editor's art picker.

| Done | File (in `art-src/sprites/`) | Place | Prompt to start from |
|---|---|---|---|
| [x] || `gearlock_1.png` | Gearlock Pass (camp, Ironcrag) | A narrow rocky mountain saddle with a wooden gate, a windsock and a small stone hut. |
| [x] || `stair_1.png` | Giant's Stair (camp, Ironcrag) | Huge stone steps cut into a grey mountainside, each step taller than a person, a tiny tent at the bottom. |
| [x] || `cinderford_1.png` | Cinderford (camp, Ashen edge) | A small stone bridge over a dark stream, green grass on one bank and grey ash on the other, a campfire. |
| [x] || `glasswalk_1.png` | Glasswalk (landmark, Ashen) | A flat field of shiny black volcanic glass with sharp cracks and red reflections. |
| [x] || `ashfall_1.png` | Ashfall Camp (camp, Ashen) | Three canvas tents under falling grey ash, a lantern on a pole. |
| [x] || `frostgate_1.png` | Frostgate (camp, Starfall) | A tall arch of glowing blue ice at the foot of a snowy slope. |
| [x] || `stargazer_1.png` | Stargazer's Rest (landmark, Starfall) | A snowy rock ledge with a brass telescope on a tripod and a little bench. |
| [x] || `gullwing_1.png` | Gullwing Sands (camp, Saltreach) | A sandy beach with a driftwood fire and white gulls standing around it. |
| [x] || `cove_1.png` | Smuggler's Cove (landmark, Saltreach) | A small hidden cove between dark rocks, a cave mouth and a few wooden crates. |
| [x] || `wayfarer_1.png` | Wayfarer's Rest (camp, Goldmeadow) | A stone well with a wooden bench and a carved signpost beside it. |

## Things to do at places (2.6, built behind the `places` switch)

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** All nine are in `art/place/`.

Each landmark and camp has one thing to do, once a day (`docs/plans/05-landmark-activities.md`). The card on the Map tab shows the compass icon for every landmark and the flame for the camp. One picture per activity makes each place feel different and tells a 7-year-old what she'll be doing.

64×64, the kid board brief (`docs/KID-MODE-ART.md` "Style"). Files: `art/place/<id>.png`, the id being the place's id in `places-rules.js`.

| File | Activity | Describe it as |
|---|---|---|
| `mill.png` | Mend the waterwheel | A wooden waterwheel with one paddle missing and a mallet beside it |
| `moon.png` | Read the moonwell runes | A round stone well glowing pale blue with three runes floating above it |
| `tide.png` | Sort the catch at low tide | A wicker basket of fish, a crab and a shell on wet sand |
| `stones.png` | Drum with the stones | A hand drum in front of two standing stones, music notes rising |
| `tooth.png` | Crack the dragon's lock | A big brass padlock shaped like a dragon's head with a rune dial |
| `rift.png` | Count the embers | A handful of glowing embers floating up from a dark crack |
| `sky.png` | Finish the sky verse | A scroll with a feather quill on a cloud, a star at the end of the line |
| `bramble.png` | Rest by the fire | A small campfire with a bedroll and a steaming mug |
| `explore.png` | Any new landmark with no row of its own | A spyglass and a folded map with a dotted trail |

**Wired 2026-12-17:** `places.js` shows `art/place/<id>.png` on the card and at the top of the game screen; a camp with no picture of its own gets the campfire, any other place `explore.png`.

## Story pictures (3.2, built behind the `story` switch)

**Delivered 2026-12-18 (seventh Pixel Lab pass, `art-src/requests/later7.py`):** all seven are in `art/story/`, not wired. One picture per region's story, shown on the Story card and over its ending. Until they land the ending shows the landmark's activity picture (`art/place/<place>.png`) and the card shows the book icon. 96×96, the same style and view as the place activity pictures above, each a single moment from the story.

| File | Story | What |
|---|---|---|
| `art/story/vale.png` | The Mill That Stopped | A big wooden waterwheel turning again, water splashing, a tiny cheering figure |
| `art/story/wood.png` | The Light in the Well | A stone well in dark woods glowing silver, stars falling into it |
| `art/story/coast.png` | The Lamp That Went Dark | A lighthouse beam sweeping over small boats at dusk |
| `art/story/plains.png` | The Song of the Stones | A ring of standing stones in wheat, rings of bowed wheat around them |
| `art/story/crag.png` | The Tooth of the Mountain | A very small old dragon asleep under a sharp peak, a bandage round its jaw |
| `art/story/ash.png` | The Ember Below | A great glowing ember like a sleepy eye deep in a dark rift |
| `art/story/peaks.png` | The Road to the Sky | Tall gates open above the clouds, a crowd of small friendly figures waving |

## Route markers (2.8, built behind the `routes` switch)

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** All three are in `art-src/sprites/`.

A route to a far-off place is planned in words on the place card (`docs/plans/04-route-planning.md`); the map shows nothing. Three small markers let her see the trip on the map. 32×32, top-down like the map sprites, readable over any ground, with a 1 px dark outline.

| File | What |
|---|---|
| `art-src/sprites/route_flag_1.png` | A red pennant on a short pole, planted: where the route ends |
| `art-src/sprites/route_stop_1.png` | A small white waystone with a gold dot: a place the route passes through |
| `art-src/sprites/route_wait_1.png` | A tiny tent with a "!" flag drawn as a shape: the route is waiting at a newly found place |

**Wired 2026-12-17:** copied to `art/icons/route_*.png`; `travel.js` draws them over the places in `state.map.route`.

## Already asked for in MAP-REVIEW (V10)

| Done | File | Size | What |
|---|---|---|---|
| [x] | `moon_3.png` | 96×96 | Moonwell Ruins with a silhouette that reads at thumbnail size: a bright round pool inside tall broken arches. |
| [x] | `rift_3.png` | 96×96 | The Ember Rift, same aim: one long glowing crack with tall dark rocks either side. |

## Towns and villages (plan 69)

Asked for 2026-12-22. The places are on the map with stand-ins, so none of these blocks anything. Map pictures are like the others in `art-src/sprites/`: from above at a slant, transparent, readable at half size. Scenes are like `art/scene/*.png`: 256×144, opaque, with dry ground along the bottom for the hero to stand on.

| Done | File | Size | What |
|---|---|---|---|
| [ ] | `art-src/sprites/timber_1.png` | 96×96 | Timber Hollow: a loggers' camp, one long open sawmill shed with a big round saw, stacks of logs, stumps, a tent |
| [ ] | `art-src/sprites/glimmer_1.png` | 96×96 | Glimmer Cove: a hollow with blue crystals in the rock and a small glassblower's hut, its furnace glowing orange |
| [ ] | `art-src/sprites/frostgate_2.png` | 128×128 | Frostgate as a town: the same arch of blue ice, now with snowy timber houses round its foot and warm windows |
| [ ] | `art/scene/timberholl.png` | 256×144 | Timber Hollow from the ground: the shed and its saw, log stacks, tall dark forest behind |
| [ ] | `art/scene/glimmercov.png` | 256×144 | Glimmer Cove from the ground: crystals glowing among roots, the hut and its furnace |
| [ ] | `art/town/frostgate.png` | 256×144 | Frostgate's main street, like the other `art/town/` pictures: snowy roofs, lanterns, the ice arch at the far end |

To wire: the map pictures in `NAME_ART` (`editor-rules.js`) and in each place's art picker, the scenes in `PLACE_ART` (`scene-rules.js`), and Frostgate's `scene` line in `TOWNS` (`shop.js`) goes away.
