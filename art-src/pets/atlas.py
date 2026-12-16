# Pet atlas: colour masks + one sheet for the game (docs/PETS.md, art list B and C).
# Every stage sprite was made in one reference palette: orange body, cream second zone, teal accent.
# This cuts those three zones by colour into a mask (red, green, blue) and packs body + mask for each
# kind and stage into ../../art/pets.png. ../../art/pets.json (PET_ART) holds the cell size, the layout and
# each sprite's reference colours (hue, saturation, lightness per zone), which pets.js recolours from.
# Run from this folder: python3 atlas.py   (needs numpy, scipy, pillow). PREVIEW=1 also writes /tmp/pet-masks.png.
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

KINDS = ['dragon', 'wolf', 'cat']
STAGES = 5
W = H = 80
ZONES = ['body', 'second', 'accent']
# where the creature is in each stage 0 sprite (x0, y0, x1, y1); the rest is nest, log or basket
BOX0 = {'dragon': (16, 12, 62, 58), 'wolf': (33, 33, 57, 66), 'cat': (23, 24, 49, 41)}


def hls(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    l, d = (mx + mn) / 2, mx - mn
    dd = np.maximum(d, 1e-6)
    s = np.where(d == 0, 0, np.where(l > .5, d / np.maximum(1e-6, 2 - mx - mn), d / np.maximum(1e-6, mx + mn)))
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return np.where(d == 0, 0, h), l, s


def cut(a, stage, kind):
    A = a[..., 3] > 0
    h, l, s = hls(a)
    warm = A & (h >= 4) & (h <= 40)
    body = warm & (s >= .3) & (l >= .13) & (l < .6)
    second = A & ~body & (h >= 14) & (h <= 58) & (l >= .58) & (s >= .18)
    accent = A & (h >= 150) & (h <= 215) & (s >= .15) & (l >= .1)
    if stage == 0:
        # the egg's nest, the log and the basket stay as drawn: only the egg, or the face peeking out, recolours
        x0, y0, x1, y1 = BOX0[kind]
        keep = np.zeros_like(A)
        keep[y0:y1, x0:x1] = True
        body, second, accent = body & keep, second & keep, accent & keep
    # drop single specks
    out = []
    for m in (body, second, accent):
        lab, n = ndimage.label(m, np.ones((3, 3)))
        if n:
            sz = ndimage.sum(m, lab, range(1, n + 1))
            m = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 2])
        out.append(m)
    return out, (h, l, s)


def ref(m, hl):
    h, l, s = hl
    if not m.any():
        return None
    w = s[m] + 1e-3
    a = np.radians(h[m])
    hue = float(np.degrees(np.arctan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)
    return [round(hue, 2), round(float(s[m].mean()), 3), round(float(l[m].mean()), 3)]


sheet = Image.new('RGBA', (2 * STAGES * W, len(KINDS) * H), (0, 0, 0, 0))
refs = {}
prev = []
for r, k in enumerate(KINDS):
    refs[k] = []
    for st in range(STAGES):
        im = Image.open(f'{k}_{st}.png').convert('RGBA')
        assert im.size == (W, H), (k, st, im.size)
        a = np.asarray(im).astype(float) / 255
        zones, hl = cut(a, st, k)
        mask = np.zeros((H, W, 4), np.uint8)
        for i, m in enumerate(zones):
            mask[..., i] = m * 255
        mask[..., 3] = np.asarray(im)[..., 3] > 0
        mask[..., 3] *= 255
        sheet.paste(im, (st * W, r * H))
        sheet.paste(Image.fromarray(mask), ((STAGES + st) * W, r * H))
        refs[k].append({z: ref(m, hl) for z, m in zip(ZONES, zones)})
        prev.append(np.concatenate([np.asarray(im)[..., :3], mask[..., :3]], 1))

os.makedirs('../../art', exist_ok=True)
sheet.save('../../art/pets.png')
meta = {'w': W, 'h': H, 'kinds': KINDS, 'stages': STAGES, 'zones': ZONES,
        'layout': 'row per kind; columns 0-4 = stage sprites, 5-9 = their masks (red body, green second, blue accent)',
        'ref': refs}
open('../../art/pets.json', 'w').write(json.dumps(meta, separators=(',', ':')) + '\n')
if os.environ.get('PREVIEW'):
    rows = [np.concatenate(prev[i * STAGES:(i + 1) * STAGES], 1) for i in range(len(KINDS))]
    Image.fromarray(np.concatenate(rows, 0)).resize((STAGES * 160 * 2, len(KINDS) * 160), Image.NEAREST).save('/tmp/pet-masks.png')
print('art/pets.png', sheet.size)
