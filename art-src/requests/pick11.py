# Pass 11 picks: python3 pick11.py <best|grow|room|all>. Writes art/lofi/*.png, all snapped to art-src/lofi/palette.png.
import sys, os
from PIL import Image
O = '../../art/lofi/'; os.makedirs(O, exist_ok=True)
PAL = []
for c in Image.open('../lofi/palette.png').convert('RGB').getdata():
    if c not in PAL: PAL.append(c)
def near(c): return min(PAL, key=lambda p: (p[0]-c[0])**2*3 + (p[1]-c[1])**2*4 + (p[2]-c[2])**2*2)
def snap(im, opaque=False):
    im = im.convert('RGBA'); px = im.load(); cache = {}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not opaque and a < 128: px[x, y] = (0, 0, 0, 0); continue
            k = (r, g, b)
            if k not in cache: cache[k] = near(k)
            px[x, y] = cache[k] + (255,)
    return im
def cand(k, i): return Image.open(f'cand/p11/{k}/{i:02d}.png').convert('RGBA')
BEST = {'pot_clay_c': 3, 'pot_painted_c': 2, 'pot_carved_c': 19, 'pot_glazed_c': 10, 'succulent_4': 2, 'snake_4': 8, 'aloe_4': 0, 'philodendron_4': 11,
        'fern_4': 2, 'daisy_4': 2, 'mint_4': 7, 'sprout': 0,
        'sunflower_4': 1, 'peacelily_4': 2, 'scindapsus_4': 4, 'rubber_4': 3, 'prayer_4': 1, 'pearls_4': 3, 'lavender_4': 6, 'pine_4': 2,
        'thrift_4': 0, 'monstera_4': 3, 'fiddle_4': 0, 'paradise_4': 0, 'moonflower_4': 3, 'ember_4': 4, 'starlily_4': 2, 'heartwood_4': 0}
GROW = {'succulent_3': 2, 'snake_3': 6, 'aloe_3': 2, 'philodendron_3': 8, 'fern_3': 0, 'daisy_3': 0, 'mint_3': 3,
        'sunflower_3': 2, 'peacelily_3': 8, 'scindapsus_3': 0, 'rubber_3': 4, 'prayer_3': 0, 'pearls_3': 0, 'lavender_3': 3, 'pine_3': 3,
        'thrift_3': 0, 'monstera_3': 3, 'fiddle_3': 0, 'paradise_3': 8, 'moonflower_3': 1, 'ember_3': 6, 'starlily_3': 6, 'heartwood_3': 1,
        'peacelily_2': 2, 'scindapsus_2': 0, 'rubber_2': 6, 'prayer_2': 1, 'pearls_2': 5, 'lavender_2': 2, 'pine_2': 4, 'thrift_2': 0,
        'monstera_2': 11, 'fiddle_2': 3, 'paradise_2': 0, 'ember_2': 4, 'starlily_2': 2, 'heartwood_2': 7, 'sunflower_2b': 1, 'moonflower_2b': 6,
        'succulent_2': 9, 'snake_2': 2, 'aloe_2': 3, 'philodendron_2': 4, 'fern_2': 3, 'daisy_2': 6, 'mint_2': 4}
def stem_x(im):
    a = im.getchannel('A'); bb = a.getbbox(); y = bb[3] - 1
    xs = [x for x in range(im.width) if a.getpixel((x, y)) > 0]
    return (min(xs) + max(xs)) / 2, bb
def plant(im, W=48, H=64):
    """Stand the stem on the bottom row at x 23-24, 4 px clear each side (cut stray pixels there)."""
    cx, bb = stem_x(im); c = im.crop(bb); out = Image.new('RGBA', (W, H))
    x = round(23.5 - (cx - bb[0])); y = H - c.height
    out.alpha_composite(c, (x, max(0, y)) if y >= 0 else (x, 0))
    if y < 0: out = Image.new('RGBA', (W, H)); out.alpha_composite(c.crop((0, -y, c.width, c.height)), (x, 0))
    px = out.load()
    for yy in range(H):
        for xx in list(range(4)) + list(range(W - 4, W)): px[xx, yy] = (0, 0, 0, 0)
    return out
def pot(im):
    """Bottom on the last row, centred at x 20."""
    bb = im.getchannel('A').getbbox(); c = im.crop(bb); out = Image.new('RGBA', (40, 28))
    out.alpha_composite(c, (20 - c.width // 2, 28 - c.height)); return out
def best():
    for k, i in BEST.items():
        im = cand(k, i)
        if k.startswith('pot_'): im = pot(im)
        else: im = plant(im)
        k = k[:-2] if k.endswith('_c') else k; snap(im).save(O + k + '.png'); print(k, im.getchannel('A').getbbox())
def soil():
    """Write art/lofi/pots.json: where the plant's bottom centre stands on each pot (middle of the soil line)."""
    import json; out = {}
    for k in ('pot_clay', 'pot_painted', 'pot_carved', 'pot_glazed'):
        im = Image.open(O + k + '.png').convert('RGBA'); px = im.load(); top = im.getchannel('A').getbbox()[1]
        dark = [bool(px[20, y][3]) and sum(px[20, y][:3]) < 330 for y in range(top, top + 10)]
        i = 0
        while i < 10 and dark[i]: i += 1          # the rim's own outline
        while i < 10 and not dark[i]: i += 1      # the lit rim
        j = i
        while j < 10 and dark[j]: j += 1          # the soil
        out[k] = {'soil': [20, {'pot_carved': 14, 'pot_glazed': 15}.get(k, top + i + 1)]}  # one row into the soil line (two checked by eye)
    json.dump(out, open(O + 'pots.json', 'w'), indent=1); print(out)
def grow():
    for k, i in GROW.items(): im = snap(plant(cand(k, i))); k = k[:-1] if k.endswith('_2b') else k; im.save(O + k + '.png'); print(k, im.getchannel('A').getbbox())
if __name__ == '__main__':
    w = sys.argv[1:]
    if 'best' in w or 'all' in w: best()
    if 'grow' in w or 'all' in w: grow()
    if 'best' in w or 'all' in w: soil()
    if 'room' in w or 'all' in w: import room11; room11.main(snap)
