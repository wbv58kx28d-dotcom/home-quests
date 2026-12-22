"""Recolours the delivered icons for plan 68: tools in tiers 2 and 3, and the twelve stat gems.

    python3 art-src/gear/tools_gems.py      (from the repo root)

Reads art/icons/axe|pick|rod|sickle|crystal.png, writes <tool>_2, <tool>_3 and gem_<stat>1|2 beside them.
"""
import colorsys
from PIL import Image

D = 'art/icons/'
# the colours the stats have on the Me tab (STAT_C in hero.js), as (hue, saturation of the gem)
STATS = {'str': (14, .85), 'end': (128, .7), 'flx': (205, .75), 'int': (268, .7), 'cre': (44, .9), 'cha': (345, .8)}
# metal by tier: (hue, saturation, brightness)
METAL = {2: (212, .45, 1.18), 3: (276, .55, 1.12)}


def each(im, fn):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a:
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                h, s, v = fn(h * 360, s, v, x, y)
                px[x, y] = (*(round(c * 255) for c in colorsys.hsv_to_rgb(h / 360 % 1, min(1, s), min(1, v))), a)
    return im


def metal(kind, tier):
    H, S, V = METAL[tier]

    def fn(h, s, v, x, y):
        if kind == 'rod':  # no blade: the wood itself, but not the red float or the pale line
            return (H, S * 1.1, v * V) if 15 < h < 60 and s > .3 and v > .2 else (h, s, v)
        return (H, S * (1.15 - v * .6), v * V) if s < .3 and v > .22 else (h, s, v)
    return fn


for kind in ('axe', 'pick', 'rod', 'sickle'):
    for tier in (2, 3):
        each(Image.open(f'{D}{kind}.png').convert('RGBA'), metal(kind, tier)).save(f'{D}{kind}_{tier}.png')

for stat, (hue, sat) in STATS.items():
    base = Image.open(D + 'crystal.png').convert('RGBA')
    gem = each(base, lambda h, s, v, x, y: (hue + (h - 205) * .25, s * sat, v))
    # a plain gem is a small one; a bright one is full size with a glint
    small = Image.new('RGBA', gem.size)
    small.paste(gem.resize((36, 36), Image.NEAREST), (6, 9))
    small.save(f'{D}gem_{stat}1.png')
    px = gem.load()
    for cx, cy, n in ((37, 9, 4), (9, 36, 3)):
        for i in range(-n, n + 1):
            for x, y in ((cx + i, cy), (cx, cy + i)):
                px[x, y] = (255, 255, 255, 255 if abs(i) < n else 170)
    gem.save(f'{D}gem_{stat}2.png')

# stand-in until the ferry has its own picture (docs/ART-REQUESTS-CRAFT.md section 4)
boat = Image.open('art-src/sprites/boat_2.png').convert('RGBA')
boat = boat.crop(boat.getbbox())
k = max(1, 44 // max(boat.size))
boat = boat.resize((boat.width * k, boat.height * k), Image.NEAREST)
boat.thumbnail((48, 48), Image.NEAREST)
out = Image.new('RGBA', (48, 48))
out.paste(boat, ((48 - boat.width) // 2, (48 - boat.height) // 2))
out.save(D + 'ferry.png')
