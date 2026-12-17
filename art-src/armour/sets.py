"""Recolour the 12 grey armour icons into the 7 region sets (docs/plans/16-armour-sets.md).

Each icon in art/icons/armour/ has a mask (white where the set colour goes). The masked pixels keep their
shading and take the set's colour; the rest stays as drawn. Writes art/icons/set_<region>_<type>_<slot>.png.
The colours must match SET_REGIONS in sets-rules.js. Run: python3 sets.py (needs pillow and numpy).
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', 'art', 'icons')
COLOURS = {
    'vale': '#d9713a',
    'wood': '#5c8f3f',
    'coast': '#2f9fb0',
    'plains': '#d9a528',
    'crag': '#5d6f8f',
    'ash': '#8c2f2f',
    'peaks': '#8f7be0',
}
TYPES = ['cloth', 'leather', 'metal']
SLOTS = ['head', 'chest', 'hands', 'feet']


def paint(base, mask, hexc):
    a = np.array(base.convert('RGBA')).astype(np.float32)
    m = np.array(mask.convert('L')) > 127
    m &= a[..., 3] > 0
    if not m.any():
        return base
    lum = a[..., :3].mean(axis=2)
    ref = max(1.0, float(np.median(lum[m])))  # the mid tone of the painted part becomes the set colour
    col = np.array([int(hexc[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)
    k = (lum / ref)[..., None]
    # darker than the mid tone: scale the colour down; lighter: move it toward white, so highlights stay light
    dark = col * np.minimum(k, 1.0)
    light = col + (255 - col) * np.clip((k - 1.0) / max(1e-6, 255.0 / ref - 1.0), 0, 1)
    out = np.where(k <= 1.0, dark, light)
    a[..., :3][m] = out[m]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')


def main():
    n = 0
    for t in TYPES:
        for s in SLOTS:
            base = Image.open(os.path.join(ART, 'armour', f'{t}_{s}.png'))
            mask = Image.open(os.path.join(ART, 'armour', f'{t}_{s}_mask.png'))
            for region, c in COLOURS.items():
                paint(base, mask, c).save(os.path.join(ART, f'set_{region}_{t}_{s}.png'))
                n += 1
    print(n, 'icons written')


if __name__ == '__main__':
    main()
