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

Map editor publishing: the site's Map editor commits `world.js` to the `map-publish` branch; `.github/workflows/build-map.yml` runs `build.py` on it and commits
`world.js`, `roads.js`, `art/world.webp`, the fog and the grounding cache to `main`. Grounding new spots needs the `PIXELLAB_TOKEN` repository secret; without it
a landmark whose surroundings changed is painted without the blended ring. Every random step in `build.py` draws from its own seed, so an edit only changes its own area.
Terrain painting: `world.js` may hold `paint` {cell, w, h, ter, hi}, run-length coded letters per `cell` map units. `ter`: O sea, W lake/river,
S sand, G grass, M wheat, F forest, R rock, A ash, N snow. `hi`: H high ground (cliffs where it drops), L low ground (no cliffs). Painted land rises
from the sea and joins the nearest region; the painting wins over the random terrain, except beaches the shore adds to painted grass.
