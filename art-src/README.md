# Map art source

All art here was generated with Pixel Lab in the "Storybook detail" style (anchor: `style-anchor.png`).

- `tiles/`: nine chained 16 px Wang tilesets (sheet PNG + metadata JSON): ocean, sand, grass, wheat, forest, rock, ash, snow.
- `sprites/`: landmarks (`<place>_<take>.png`) and decorations (trees, rocks, mountains...). `build.py` lists which take each place uses (`PICK`).
- `grounded/`: cached Pixel Lab repaints of each landmark base (re-made only when the area around it changes).
- `pl.py`: minimal Pixel Lab MCP client used for grounding (set PIXELLAB_TOKEN).
- `build.py`: paints the world from `../map.js` (regions, places, roads) and `../mapart.js` (rivers) into `world.png`, writes `../roads.js` (winding road paths the site follows) and `../art/fog-<region>.png`. Lakes and rivers are set in `LAKES` and `RIV`; outlying farms per place in `SPRAWL`.

Rebuild: `cd art-src && python3 build.py` (needs numpy, scipy, Pillow). It also writes `../art/world.webp` (256 colours, lossless).
Size and style: `S` (world px per map unit, default 4 = 4000x2560; the site's `WORLD_S` in app.js must match) and `TIDY` (default 1:
sea-only beaches, patchwork wheat fields in Goldmeadow, calmer sea and ground texture, fewer scattered props, merged roads).
`S=2 TIDY=0` reproduces the old 2000x1280 map. Noise, widths and prop counts scale with `S`, and place coordinates stay in map units.
Roads use the same curve math as the site, so the SVG travel line stays on the painted road.
