# Claude pixel-art trial: dragon stages

An experiment comparing Claude-drawn sprites with the Pixel Lab workflow. Not wired into the game.

- `dragon_0.png` … `dragon_4.png`: 80×80, transparent, reference palette (orange body, cream belly/wings, teal accents) so `heroPaint()`-style recolouring works.
- `preview.png`: the Pixel Lab reference next to all five stages in four palettes, plus actual size.
- `src/`: the Python that draws them (`python3 src/preview.py preview.png .`). Needs numpy, scipy, pillow, matplotlib.
