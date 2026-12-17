# 13. Map build catch-up: the delivered map art nothing uses yet

## What and why

`docs/ART-REQUESTS-INDEX.md` section 3 lists map art that is in the repo but that `art-src/build.py` never reads: the diagonal bridges, the jetty, the lava pool, the hedge strip, the grass cliff face, three ground textures and two sea tile sets. This build wires them in, so the next Map editor publish (the 28-place paste) paints with all of it.

Only `art-src/build.py` and docs change. `world.js`, `roads.js` and `art/world.webp` are written by the publish, not here.

## The pieces

### 1. Trails may cross a river at a slant (diagonal bridges)

Today the router lets a trail cross water only east-west or north-south, and it pays up to 8 times more to cross a river that runs at a slant to the bridge. So on a slanting river the trail walks along the bank to find a square spot, or the bridge sits askew.

- The four diagonal pieces (`stonebridge_d1/d2`, `woodbridge_d1/d2`) are drawn at the usual pixel-art slant: two across for one up. `d1` rises to the right, `d2` falls to the right.
- The router gets four more ways to step, used only on water: 2 cells across and 1 up or down. As with the straight crossings, a trail keeps its direction from bank to bank.
- The "cross square to the river" price needs the sign of the river's direction, which `RTAN` drops today. It gains a third layer, the product of the two components with its sign, so a slanted crossing is priced by how much the river runs along it.
- Only timber and stone have slanted pieces. After routing a trail, each slanted crossing is checked: ends not on snow or ash (those get the ice and basalt bridges, straight only), and the span fits the piece within `BRIDGE_FIT`. If any crossing fails, that trail is routed again with straight crossings only. Timber up to `WOOD_MAX`, stone above.
- Drawing: the piece is centred on the crossing, scaled to the span, with the same shadow on the water. `BRIDGES` entries gain `diag` (`''`, `'d1'`, `'d2'`).
- `DIAG=0` in the environment switches the slanted crossings off, for a side-by-side look.

**Effect on `roads.js`:** at the next publish, trails near rivers can move, because a cheaper crossing changes the best path. That is the same thing that happens whenever places are added. Nothing reads trail shapes from a save (a trip stores how far along it is, not points), and there is no live play yet.

### 2. Grass cliff face (`cliff_grass_1`)

`cliffs()` already swaps in the snow and ash faces by the ground at the top. The grass face joins `CLX` and is used where the ground above the face is grass.

### 3. Hedge strip (`hedge_1`)

Goldmeadow's hedges are a noisy ring painted in two greens. The ring stays (its shape is right); its pixels take their colour from the hedge strip, read across by x and down by depth into the hedge, toned to the map's greens.

### 4. Marsh and ice ground (`tex_marsh_1`, `tex_ice_1`)

- Marsh: patches on grassy lake shores and near river mouths, placed like the mud strip (noise-picked, never under a place or trail).
- Ice: lakes in Starfall are painted as ice instead of river water, with a darker rim so they read as frozen.
- `tex_cobble_1` stays unused. It is for main roads, which is V8 (a rules change to what a road is), not this build.

### 5. Jetty and lava pool

- `lavapool_1`: scattered in the Ashen Wastes with the vents and dead trees (a few).
- `jetty_1`: up to three, each on a beach near a coastal place, standing half in the sea, placed like the sea stacks.

### 6. Sea cliff and reef tile sets

- `ocean_cliff` replaces `ocean_rock` where rock meets the sea. Both are the same two grounds with the same tile patterns, so it is a swap in `PAIRS`.
- `ocean_reef` is sea to shallow reef. Reef is not a ground on the map, so it is laid as patches over open sea near Saltreach's shore after the tiles are chosen, picked by the corner pattern.
- Both are judged on a draft picture. If one fights with the painted cliffs or the shallows band, it stays out and the index says why.

## Not in this build

- Cobbled main roads (V8).
- Any change to `world.js`, `roads.js`, `art/world.webp`, the game code, saves or flags.

## Checks

- `DRAFT=1 WORLD_JS=<scratch 28-place world> python3 build.py` before and after; compare the pictures and the trail list.
- The build's own audits stay clean: no trail pixels on open water, no object problems, no bad tile cells.
- `DIAG=0` gives the same trails as before this change.
- `npm test`, lint and format (docs and no JS change, but the art test reads paths).

## What the build found

Checked with draft builds of the live map (14 places) and of a scratch world with the 28 places pasted and the four old trails removed.

- **Slanted crossings are for rivers only.** The first try also let a trail leave a beach at a slant (the lighthouse causeway), which looked like a pier going nowhere, so a slanted step now needs river under it.
- **No trail on either map takes a slanted crossing today.** Every river crossing there already has a square spot nearby, so `roads.js` comes out byte for byte the same as before this build (`DIAG=0` and `DIAG=1` agree). The pieces are in place for the next trail that meets a slanting river: on a scratch world with two test trails laid across slanting rivers, a wide one got `woodbridge_d1` sitting square on the water; a narrow brook stayed straight, because the timber piece would have to shrink below `BRIDGE_FIT`.
- **Sea cliffs:** the `ocean_cliff` tiles are on. Because the build finds water by colour, the new tiles nudge the painted cliff faces near rocky coasts, and a few mountains in Ironcrag stand a little differently. Places and trails don't move.
- **Reef: off.** `ocean_reef` has a single full reef tile, so any patch bigger than its border is a slab of the same 16 px tile, and it looked pasted on. It is wired behind `REEF=1`; it needs either a few more interior tiles or a reef ground texture from Pixel Lab before it goes on the map. Not asked for yet.
- **Counts on the 28-place draft:** 3 jetties, 6 lava pools, marsh on the shores of all four lakes, glacier patches across Starfall with its river frozen, grass-topped cliff faces along the highland edge.
- Audits clean on all three builds: no trail pixels on open water, no object problems, no bad tile cells.
