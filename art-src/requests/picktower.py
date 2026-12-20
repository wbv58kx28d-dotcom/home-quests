# Pass 9b picks: Cloudclimb Tower (docs/ART-REQUESTS-TOWER.md). Run from art-src/requests: python3 picktower.py
import sys
from PIL import Image
sys.path.insert(0, '.')
from picknursery import clean
ICON = {'cloudclimb': ('cloudclimb', 9, 48), 'tower_chest': ('tower_chest', 15, 48), 'tower_chest_guard': ('tower_chest_guard', 12, 48),
        'tower_stairs': ('tower_stairs', 1, 48), 'trophy': ('trophy', 0, 48), 'tower_guard': ('tower_guard', 2, 24)}
# Backdrops (256x144, opaque). Pro returned them half transparent: tower_1 is an edit of take s2 with a clean floor (f2), which also filled it in; tower_3's first sky came out black, so it was redrawn (r3);
# tower_2 is an edit of the picked tower_1, so the hall matches.
BD = {'tower_1': 'tower_1_f2/00', 'tower_2': 'tower_2_e4/00', 'tower_3': 'tower_3_r3/00'}
def sky(src):
    # Pro left tower_3's sky transparent: fill it with a banded sunset (violet at the top to warm orange at the clouds) and a few stars.
    import random
    im = Image.open(src).convert('RGBA'); W, H = im.size
    bands = [(58, 44, 92), (84, 56, 112), (118, 70, 120), (160, 86, 118), (204, 110, 108), (236, 146, 102), (248, 184, 120)]
    bg = Image.new('RGBA', (W, H)); px = bg.load(); rnd = random.Random(3)
    for y in range(H):
        t = min(1, y / (H * 0.55)) * (len(bands) - 1); i = int(t); f = t - i
        for x in range(W):
            j = i + (1 if i + 1 < len(bands) and f > ((x * 7 + y * 13) % 16) / 16 + 0.25 and f > 0.5 else 0)  # light 2-colour dither at band edges
            px[x, y] = bands[min(j, len(bands) - 1)] + (255,)
    for _ in range(18):
        x, y = rnd.randrange(W), rnd.randrange(int(H * 0.3))
        px[x, y] = (255, 240, 210, 255)
    bg.alpha_composite(im); return bg.convert('RGB')
def windows():
    # Where tower_1's windows are (sky and hills: saturated, not red banners), so tower_2's white clouds keep their white.
    import numpy as np
    from scipy import ndimage
    a = np.array(Image.open('cand/p9/tower_1_f2/00.png').convert('RGB')).astype(int)
    sat = a.max(2) - a.min(2); m = (sat > 40) & (a[..., 0] < a[..., 1] + 10)
    m[95:] = False
    lab, n = ndimage.label(m); keep = np.zeros_like(m)
    for i in range(1, n + 1):
        b = lab == i
        if b.sum() > 150: keep |= b
    return ndimage.binary_fill_holes(ndimage.binary_closing(keep, iterations=6))
def stone(src, tone, skip=None):
    # The edits filled the see-through walls with near-white: tint those pixels to a stone colour, keeping their light and dark.
    import numpy as np
    a = np.array(Image.open(src).convert('RGB')).astype(float); m = a.min(2) > 215
    if skip is not None: m &= ~skip
    v = a[m].mean(1, keepdims=True) / 255; a[m] = np.array(tone) * (0.86 + 0.14 * v)
    return Image.fromarray(a.clip(0, 255).astype('uint8'))
TONE = {'tower_1': (214, 200, 180), 'tower_2': (196, 204, 214)}
if __name__ == '__main__':
    for k, (d, i, s) in ICON.items():
        im = clean(f'cand/p9/{d}/{i:02d}.png')
        if im.width > s or im.height > s: im.thumbnail((s, s), Image.NEAREST); print('  shrunk', k)
        c = Image.new('RGBA', (s, s)); c.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); c.save(f'../../art/icons/{k}.png'); print('wrote', k)
    for k, f in BD.items():
        (sky(f'cand/p9/{f}.png') if k == 'tower_3' else stone(f'cand/p9/{f}.png', TONE[k], windows() if k == 'tower_2' else None)).save(f'../../art/battle/{k}.png'); print('wrote', k)
    im = clean('cand/p9/kid_tower/00.png'); c = Image.new('RGBA', (128, 128)); c.paste(im, ((128 - im.width) // 2, 128 - im.height)); c.save('../../art/kid/tower.png'); print('wrote kid/tower')
