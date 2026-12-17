# Map art source

All art here was generated with Pixel Lab in the "Storybook detail" style (anchor: `style-anchor.png`).

- `tiles/`: nine chained 16 px Wang tilesets (sheet PNG + metadata JSON): ocean, sand, grass, wheat, forest, rock, ash, snow.
- `sprites/`: landmarks (`<place>_<take>.png`) and decorations (trees, rocks, mountains...). `build.py` lists which take each place uses (`PICK`).
- `grounded/`: cached Pixel Lab repaints of each landmark base (re-made only when the area around it changes).
- `vary/`: Pixel Lab sources for the tidy look: `raw/tex_*` 128 px ground textures (made seamless and colour-matched to the tiles at build time) and `raw/leaf_*`/`raw/pine_*` forest trees in three heights. `gen.py` queues them, `fetch.py` downloads them.
- `pl.py`: minimal Pixel Lab MCP client used for grounding (set PIXELLAB_TOKEN).
- `build.py`: paints the world from `../map.js` (regions), `../world.js` (places, trails and hand-placed props, written by the site's owner-only Map editor; read with `world.py`) and `../mapart.js` (rivers) into `world.png`, writes `../roads.js` (winding road paths the site follows) and `../art/fog-<region>.png`. Lakes and rivers are set in `LAKES` and `RIV`; outlying farms per place in `SPRAWL`.

Rebuild: `cd art-src && python3 build.py` (needs numpy, scipy, Pillow). It also writes `../art/world.webp` (256 colours, lossless).
Size and style: `S` (world px per map unit, default 4 = 4000x2560; the site's `WORLD_S` in app.js must match) and `TIDY` (default 1:
sea-only beaches, patchwork wheat fields with their own shades, big ground textures instead of repeated tiles, forests as packed trees of mixed heights, dotted trails instead of dirt roads, shallows and foam along the shore, river water (`raw/tex_river_1`) that fades into the sea, cliffs on the Ironcrag and Starfall plateaus and rocky coasts (`raw/cliff_3`), calmer sea and ground, fewer scattered props).
`S=2 TIDY=0` reproduces the old 2000x1280 map. Noise, widths and prop counts scale with `S`, and place coordinates stay in map units.
Roads use the same curve math as the site, so the SVG travel line stays on the painted road.

The painting pass from `docs/MAP-REVIEW.md` (V1 to V7, V11), all under `TIDY`. Each has its knobs at the top of the "organic continent" block in `build.py`:
- Coast (V11): the land grows past the region shapes with capes and inlets (`COAST_GROW`, `COAST_RAG`), islands are listed in `ISLES`, and `SEA_PULL` / `LAND_PUSH` keep a place out at sea or well inland.
- Bridges: `bridge_piece` picks one per crossing: ice (`icebridge`) or basalt (`ashbridge`) by the ground at its ends, else footbridge, timber or stone by the span (`FOOT_MAX`, `WOOD_MAX`), and stepping stones (`ford_1/2`) for a brook far from any place (`FORD_WET`, `FORD_FAR`). A piece is drawn near its own scale (`BRIDGE_FIT`); a span outside that falls back to the old plank deck, which stretches. A trail may also cross a river at the slant the diagonal pieces are drawn at, two across for one up or down (`stonebridge_d1/d2`, `woodbridge_d1/d2`; `d1` rises to the right): the router prices a crossing by how square it sits to the river (`BRIDGE_SQUARE`), and takes a slanted one only where a timber or stone piece fits it (`diag_piece`, `DIAG_WOOD`); snow, ash and sea crossings stay straight. `DIAG=0` switches slanted crossings off. The site's map only changes when the Map editor publishes (below); to look first, `DRAFT=1 python3 build.py`, and `WORLD_JS=/path/to/world.js` paints a scratch copy of the world.
- Rivers and lakes (V4) are painted at pixel level, not as terrain cells: `RIV` gives each river's control points, its half width at the source and at the end, and how far it meanders. Rivers step round every place. Roads, bridges and props read the same pixel masks (`RIVPX`, `LAKEPX`).
- Land borders (V1): every tile whose four corners are land is repainted from the big textures with a wandering edge (`EDGE_WANDER`) and a band where one ground breaks up into the next (`BANDS`, `BAND_REACH`). Tiles that touch the sea are still Wang tiles.
- Grass (V6): `GRASS_TINT` per region; Saltreach gets dunes.
- Wheat (V5): plots are Voronoi cells with bent edges (`PLOT_SIZE`, `PLOT_LANE`, `WHEAT_SAT`), with hedges (coloured from `vary/raw/hedge_1.png`), clear of water, places and trails.
- Smaller pieces (plan 13): marsh on grassy lake shores and river mouths (`MARSH`); glacier ice in Starfall's snow (`GLACIER`) and frozen rivers and lakes there; an earth-and-turf cliff face where grass tops a cliff (`cliff_grass_1`); lava pools scattered in the Wastes; up to `JETTIES` jetties on beaches near Saltreach's places (`JETTY_NEAR`); rock meets the sea with the `ocean_cliff` tiles (`SEACLIFF=0` for the old `ocean_rock` wall). The `ocean_reef` tiles are wired but off (`REEF=1` to look): the set has a single full reef tile, so a patch reads as a slab.
- Ash (V7): `ASH_LIFT` lightens the ground; lava follows contour lines of a noise field (`LAVA_W`, `LAVA_POOLS`) and nothing is placed in it.
- Mountains (V2): ranges along crest lines (`RANGE_SCALE`, `RANGE_HALF`, `RANGE_OVERLAP`), great peaks doubled with Scale2x, a second terrace inside Ironcrag (`TERRACE_SHARE`).
- Summit (V3): `SUMMITS` lists the places that stand on stepped high ground with a massif behind; their sprite is doubled until a larger one exists (`docs/ART-REQUESTS.md`).
- Extra grounds: `xtex(name, like, ...)` loads `vary/raw/tex_<name>.png` and gives it a base ground's colour; the list of which texture goes where is in the border painter ("grounds of their own"). `TEXALT` mixes a second take into each base ground. `ART_UP` paints a place from its full-size sprite when the editor still names the small take. Every one of these is skipped if its file is missing.
- Seeds: `SEED=<n> python3 build.py` makes the coast detail, the islands, the rivers and the lakes by rule from that number (`gen_water`, `WATER`); the default is seed 2, the live map, whose rolled water is kept in `water-2.json` (`REROLL=1` rolls it again); `SEED=0` is the hand-set water and islands (`RIV`, `LAKES`, `ISLES`). Region shapes and places do not change with the seed. `DRAFT=1` writes only `/tmp/world_draft_<seed>.png` (no `roads.js`, fog or site art), for comparing seeds: `for s in 1 2 3; do DRAFT=1 SEED=$s python3 build.py; done`. The live build (`build-map.yml`) sets no seed, so it stays on 0 until one is chosen and added there.
The site copy is cut to 256 colours by `reduce_colours` (k-means weighted toward hue), which keeps small bright things from drifting.

Map editor publishing: the site's Map editor commits `world.js` to the `map-publish` branch; `.github/workflows/build-map.yml` runs `build.py` on it and commits
`world.js`, `roads.js`, `art/world.webp`, the fog and the grounding cache to `main`. Grounding new spots needs the `PIXELLAB_TOKEN` repository secret; without it
a landmark whose surroundings changed is painted without the blended ring. Every random step in `build.py` draws from its own seed, so an edit only changes its own area.
Terrain painting: `world.js` may hold `paint` {cell, w, h, ter, hi}, run-length coded letters per `cell` map units. `ter`: O sea, W lake/river,
S sand, G grass, M wheat, F forest, R rock, A ash, N snow. `hi`: H high ground (cliffs where it drops), L low ground (no cliffs). Painted land rises
from the sea and joins the nearest region; the painting wins over the random terrain, except beaches the shore adds to painted grass.
