# Map art source

All art here was generated with Pixel Lab in the "Storybook detail" style (anchor: `style-anchor.png`).

- `tiles/`: nine chained 16 px Wang tilesets (sheet PNG + metadata JSON): ocean, sand, grass, wheat, forest, rock, ash, snow.
- `sprites/`: landmarks (`<place>_<take>.png`) and decorations (trees, rocks, mountains...). `build.py` lists which take each place uses (`PICK`).
- `grounded/`: cached Pixel Lab repaints of each landmark base (re-made only when the area around it changes).
- `pl.py`: minimal Pixel Lab MCP client used for grounding (set PIXELLAB_TOKEN).
- `build.py`: paints the world from `../map.js` (regions, places, roads) and `../mapart.js` (rivers) into `world.png`, writes `../roads.js` (winding road paths the site follows) and `../art/fog-<region>.png`. Lakes and rivers are set in `LAKES` and `RIV`; outlying farms per place in `SPRAWL`.

Rebuild: `cd art-src && python3 build.py` (needs numpy, scipy, Pillow), then
`python3 -c "from PIL import Image; Image.open('world.png').save('../art/world.webp','WEBP',lossless=True,method=6)"`.
Roads use the same curve math as the site, so the SVG travel line stays on the painted road.
