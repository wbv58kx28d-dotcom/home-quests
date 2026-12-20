# Art requests: hero scene backdrops for landmarks and camps

For the scene behind the hero on every screen (`scene-rules.js`, PR 168). Today that scene shows a town's own picture in the 6 towns, the tower hall on the Cloudclimb Tower page, and the region's battle picture everywhere else. So 22 of the 28 places on the map share their region's picture. Josh chose on 2026-12-20 to give every landmark and camp its own backdrop, and to redo the two town pictures that put the hero over water or lava.

**Delivered and wired 2026-12-20 (twelfth Pixel Lab pass): all 24.** Made by `art-src/requests/pass12.py` (each drawn with its region's battle backdrop as the reference), picks in `pick12.py` (two takes each; takes with a white frame or words on a sign were dropped). All are 256×144 and fully opaque. In `PLACE_ART`; `tests/scene.test.js` checks every file is on disk.

## Style and size

- **256×144, opaque**, the same size and side-on view as the region backdrops in `art/battle/` (`vale.png`, `coast.png` and the rest). Match their palette and detail so a walk from a region picture into a place picture doesn't jump. Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, light from the upper left.
- **Daytime only.** The game tints them for dawn, dusk and night in code, so no night or sunset skies (the one exception is noted in the table).
- **A clear standing spot**: the hero stands small in the **middle of the bottom quarter** (about x 128, y 120-140). Keep that area flat, walkable ground (grass, path, sand, stone floor), never water, lava, a cliff edge or a big prop. The place's landmark sits behind or beside it, in the upper two-thirds.
- **The screen crops it**: phones show a wide strip of the lower middle (about y 70-144), the Me tab shows nearly all of it. So the landmark must still read when only the lower half shows: put it centre-left or centre-right, not only in the sky.
- No people, no text, no words on signs. Our own places, not copies of any game's.

## 1. Landmarks and camps (22)

Files go in `art/scene/<id>.png`. The id is the place's id in `world.js`.

| File | Place (region) | Look |
|---|---|---|
| `art/scene/mill.png` | The Old Mill (vale) | A big wooden waterwheel on a stone mill house by a stream, a dirt yard in front |
| `art/scene/bramble.png` | Bramble Crossing (vale) | A crooked wooden signpost where three dirt roads meet, bramble hedges with berries |
| `art/scene/moon.png` | Moonwell Ruins (wood) | Broken stone arches round a still silver pool in a forest clearing, mossy flagstones in front |
| `art/scene/tide.png` | Tidewatch Lighthouse (coast) | A white lighthouse on a sea stack out in the water, wet sand and rock pools in the foreground |
| `art/scene/stones.png` | The Standing Stones (plains) | A ring of tall grey stones on a grassy rise, wind in the long grass |
| `art/scene/tooth.png` | Dragon's Tooth (crag) | A lone black stone spire with a huge old nest of branches near its top, rocky ground |
| `art/scene/rift.png` | The Ember Rift (ash) | A glowing orange crack across dark ground off to one side, safe cracked stone to stand on |
| `art/scene/sky.png` | Sky Citadel (peaks) | A white castle on a cloud-wrapped peak, a stone courtyard floor in front, sky all round |
| `art/scene/gearlockpa.png` | Gearlock Pass (crag) | A windy mountain saddle, the road climbing out of green meadow into grey rock, a cairn |
| `art/scene/deepveinmi.png` | Deepvein Mine (crag) | A timbered mine entrance with lanterns, rails and an ore cart, packed earth in front |
| `art/scene/stormwatch.png` | Stormwatch Tower (crag) | A lonely stone watchtower on a cliff top, dark clouds rolling in from the sea |
| `art/scene/giantsstai.png` | Giant's Stair (crag) | Huge steps cut into a mountainside climbing toward snow, a flat landing in front |
| `art/scene/cinderford.png` | Cinderford (ash) | The last green riverbank with a stone bridge, ash country grey beyond it |
| `art/scene/glasswalk.png` | Glasswalk (ash) | A shining plain of black glass to the horizon, a few pale rocks, a walkable glassy floor |
| `art/scene/ashfallcam.png` | Ashfall Camp (ash) | A few canvas tents and a campfire under a grey sky with soft falling ash |
| `art/scene/sleepingca.png` | The Sleeping Caldera (ash) | The rim of an enormous crater, its far side lost in haze, thin steam rising |
| `art/scene/frostgate.png` | Frostgate (peaks) | A tall gate of blue ice at the foot of a snowy climb, packed snow in front |
| `art/scene/stargazers.png` | Stargazer's Rest (peaks) | A high rock ledge with a bench and a brass telescope. **The one exception: a clear late-evening sky with the first stars**, since that's the place's whole point |
| `art/scene/gullwingsa.png` | Gullwing Sands (coast) | A beach with a driftwood fire, lots of gulls on the sand and in the air |
| `art/scene/smugglersc.png` | Smuggler's Cove (coast) | A hidden cove between tall rocks, rope marks on the stone, a small sandy beach in front |
| `art/scene/windmillro.png` | Windmill Row (plains) | A line of windmills across rolling fields, their sails at different angles |
| `art/scene/wayfarersr.png` | Wayfarer's Rest (plains) | A stone well, a wooden bench and a signboard carved with many names, by a road |

## 2. Two town pictures to redo for the hero scene (2)

`art/town/brine.png` and `art/town/cinder.png` are fine for the town page, but in the hero scene the hero ends up standing on water (Brine) or lava (Cinder). Make a hero-scene version of each, same town, with the standing spot above. The town pages keep the old ones.

| File | Town | Look |
|---|---|---|
| `art/scene/brine.png` | Brine (coast) | The harbour town from the dockside: a wide wooden quay across the bottom, boats and the lighthouse behind |
| `art/scene/cinder.png` | Cinder (ash) | The dark fortress town from street level (not from above): a cobbled street across the bottom, lava glowing between buildings behind |

## 3. Wiring (done 2026-12-20)

Add each delivered id to `PLACE_ART` in `scene-rules.js` (`id: 'scene/<id>.png'`). `PLACE_ART` is checked before the town picture, so `brine` and `cinder` there override `art/town/`. `tests/scene.test.js` should check every listed file is on disk.
