# Pass 9 picks: copy the chosen takes (cand/p9/<key>/NN.png) to their paths, padded to the brief's canvases.
# Plants: stem centre at x 15-16 on the bottom row, 3 px clear left and right. Pots: bottom-centred on 32x24.
# Run from art-src/requests: python3 picknursery.py [key...]
import sys, os
import numpy as np
from PIL import Image, ImageOps
sys.path.insert(0, '.')
from pickhome import piece, main_part
from nursery import KINDS, ICONS, POTS
PICK = {}  # key: index or (index, 'main'|'mirror')
PICK.update({'pot_clay': 0, 'pot_painted': 0, 'pot_carved': 7, 'pot_glazed': 0, 'thirsty': 0, 'sick': 3, 'fallen_leaves': (2, 'main'),
             'watering_can': 0, 'seed_packet': 11, 'plant_food': 2, 'plant_tonic': 0, 'plant_book': 0,
             'plant_shelf': (4, 'mirror'), 'g_planter': 4, 'watering_can_deco': 4, 'gardener_hat': 10})
PICK.update({'sprout': 0, 'succulent_4': 9, 'snake_4': 2, 'aloe_4': 0, 'philodendron_4': 0, 'fern_4': 0, 'daisy_4': 4, 'mint_4': 6,
 'sunflower_4': 5, 'peacelily_4': 6, 'scindapsus_4': 4, 'rubber_4': 5, 'prayer_4': 1, 'pearls_4': 9, 'lavender_4': (2, 'main'), 'pine_4': 6, 'thrift_4': 12,
 'monstera_4': 2, 'fiddle_4': 0, 'paradise_4': 12, 'moonflower_4': 2, 'ember_4': 4, 'starlily_4': 4, 'heartwood_4': 2})
PICK.update({'succulent_3': 5, 'succulent_2': 57, 'snake_3': 27, 'snake_2': 20, 'aloe_3': 28, 'aloe_2': 55, 'philodendron_3': 3, 'philodendron_2': 16, 'fern_3': 0, 'fern_2': 37, 'daisy_3': 15, 'daisy_2': 30, 'mint_3': 50, 'mint_2': 7, 'sunflower_3': 32, 'sunflower_2': 4, 'peacelily_3': 63, 'peacelily_2': 1, 'scindapsus_3': 13, 'scindapsus_2': 12, 'rubber_3': 10, 'rubber_2': 32, 'prayer_3': 57, 'prayer_2': 24, 'pearls_3': 21, 'pearls_2': 46, 'pine_3': 41, 'pine_2': 11, 'thrift_3': 41, 'thrift_2': 44, 'monstera_3': 31, 'monstera_2': 59, 'fiddle_3': 39, 'fiddle_2': 43, 'paradise_3': 46, 'paradise_2': 33, 'moonflower_3': 1, 'moonflower_2': 22, 'ember_3': 10, })  # from autopick9.py, then checked by eye
PICK.update({'ember_3': 10, 'ember_2': 1, 'starlily_3': 26, 'starlily_2': 37, 'heartwood_3': 34, 'heartwood_2': 24})
PICK.update({'fern_3': 8, 'sunflower_3': 0, 'sunflower_2': (2, 'src=sunflower_2_r'), 'lavender_3': 0, 'lavender_2': 25})
# By eye: the first lavender takes came out tiled (redrawn as lavender_4_s2); the aloe's first best take is short and flowerless, so it is the grown size and a tall _3 take is the best.
PICK.update({'lavender_4': (3, 'src=lavender_4_s2'), 'aloe_4': (0, 'src=aloe_3'), 'aloe_3': (1, 'src=aloe_4')})
EPICK = {'watering_can_gold': 2}  # edits: key -> seed of the chosen edit
def clean(src, f=()):
    im = Image.open(src).convert('RGBA')
    if 'main' in f: im = main_part(im)
    if 'mirror' in f: im = ImageOps.mirror(im)
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0); im.putalpha(Image.composite(im.getchannel('A'), a, a))
    return im.crop(a.getbbox())
def plant(src, size, f=()):
    im = clean(src, f); W, H = size; a = np.array(im.getchannel('A')) > 0
    xs = np.nonzero(a[-2:].any(0))[0]; stem = (xs.min() + xs.max()) / 2  # centre of what touches the bottom
    x = int(round(W / 2 - 0.5 - stem))
    x = max(3, min(W - 3 - im.width, x))  # keep 3 px clear each side
    if im.width > W - 6 or im.height > H: print('  !', src, im.size, 'too big for', size)
    c = Image.new('RGBA', size); c.paste(im, (x, H - im.height)); return c
def out(k):
    if k in POTS: return f'../../art/plants/{k}.png', (32, 24), 'floor'
    if k in ICONS: return f'../../art/icons/{k}.png', (48, 48), 'wall'
    if k in ('thirsty', 'sick'): return f'../../art/plants/{k}.png', (16, 16), 'wall'
    if k == 'fallen_leaves': return '../../art/plants/fallen_leaves.png', (32, 12), 'floor'
    if k == 'plant_shelf': return '../../art/home/plant_shelf.png', (64, 80), 'floor'
    # Home pieces with no code yet wait in art-src/plants/home (tests/home.test.js wants every art/home picture to be a piece);
    # the thread that adds them to PIECES (plan 39 N2/N3) moves them to art/home.
    if k == 'g_planter': return '../plants/home/g_planter.png', (64, 48), 'floor'
    if k == 'gardener_hat': return '../plants/home/gardener_hat.png', (48, 48), 'wall'
    if k.startswith('watering_can_'): return f'../plants/home/{k}.png', (32, 32), 'floor'
if __name__ == '__main__':
    os.makedirs('../../art/plants', exist_ok=True); only = sys.argv[1:]
    for k, v in list(PICK.items()) + [(k, None) for k in EPICK]:
        if only and k not in only: continue
        i, *f = v if isinstance(v, tuple) else (v,)
        d = next((x[4:] for x in f if x.startswith('src=')), k)  # a take from another folder
        src = f'cand/p9/{k}_e{EPICK[k]}/00.png' if k in EPICK else f'cand/p9/{d}/{i:02d}.png'
        if not os.path.exists(src): print('missing', src); continue
        if k == 'sprout' or k.rsplit('_', 1)[0] in KINDS:
            size = (48, 64) if k == 'heartwood_4' else (32, 40)
            p = f'../../art/plants/{k}.png'; plant(src, size, f).save(p); print('wrote', p); continue
        p, size, kind = out(k); im = clean(src, f)
        if im.width > size[0] or im.height > size[1]: im.thumbnail(size, Image.NEAREST); print('  shrunk', k)
        c = Image.new('RGBA', size); W, H = size
        c.paste(im, ((W - im.width) // 2, (H - im.height) // 2 if kind == 'wall' else H - im.height)); c.save(p); print('wrote', p)
