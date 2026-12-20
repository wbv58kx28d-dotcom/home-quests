# Pass 10 check sheet: the My plants screen built from the delivered layers (window layout and three-shelf layout), plus the festival art.
# python3 sheet10.py <out.png>
import sys
from PIL import Image
A = '../../art/'; S = A + 'plants/screen/'
def L(p): return Image.open(p).convert('RGBA')
def pot(c, x, feet, plant, pt='pot_clay'):
    p = L(A + f'plants/{pt}.png'); pl = L(A + f'plants/{plant}.png'); top = feet - 23
    c.alpha_composite(p, (x - 16, top)); c.alpha_composite(pl, (x - pl.width // 2, top + 6 - pl.height + 1))
def scene(wall, win, boards, light=''):
    c = L(S + wall + '.png').copy(); c.alpha_composite(L(S + 'floor.png'), (0, 232))
    if win:
        c.alpha_composite(L(S + win + '.png'), (40, 20)); c.alpha_composite(L(S + 'window_curtain.png'), (40, 20))
        pot(c, 40 + 30, 20 + 105, 'succulent_4'); pot(c, 40 + 82, 20 + 105, 'monstera_4', 'pot_glazed')
    plants = ['sunflower_4', 'pearls_4', 'snake_4', 'peacelily_4', 'fiddle_4', 'aloe_4', 'philodendron_3', 'prayer_4', 'sprout']
    pots = ['pot_painted', 'pot_carved', 'pot_clay', 'pot_glazed']
    n = 0
    for (b, x, y) in boards:
        c.alpha_composite(L(S + b + light + '.png'), (x, y))
        for px in {'board_3': (34, 84, 134), 'board_2': (34, 84), 'board_1': (32,)}[b]:
            pot(c, x + px, y + 5, plants[n % 9], pots[n % 4]); n += 1
    return c
a = scene('wall_evening', 'window', [('board_3', 12, 200)])
b = scene('wall_morning', 'window_day', [('board_2', 0, 196), ('board_1', 128, 196)], '_light')
c = scene('wall_sage', None, [('board_3', 12, 70), ('board_3', 12, 140), ('board_3', 12, 210)], '_light')
d = Image.new('RGBA', (192, 256), (37, 35, 42, 255)); d.alpha_composite(L(A + 'plants/pot_clay.png'), (80, 78)); d.alpha_composite(L(A + 'plants/pearls_4.png'), (80, 78 + 6 - 39)); d.alpha_composite(L(S + 'hanger.png'), (80, 30))
for i, k in enumerate(['frostfire', 'blossom', 'midsummer', 'harvest']): d.alpha_composite(L(A + f'fest/badge_{k}.png'), ((i % 2) * 96 + 16, 140 + (i // 2) * 56))
out = Image.new('RGBA', (4 * 196 + 4, 256 + 2 * 132 + 8), (37, 35, 42, 255))
for i, im in enumerate((a, b, c, d)): out.alpha_composite(im, (4 + i * 196, 4))
for i, k in enumerate(['frostfire', 'blossom', 'midsummer', 'harvest']):
    bg = Image.new('RGBA', (160, 128), (120, 150, 90, 255)); bg.alpha_composite(L(A + f'fest/deco_{k}.png')); out.alpha_composite(bg, (4 + i * 196, 264 + 132 * 0 + 0))
out.resize((out.width * 2, out.height * 2), Image.NEAREST).save(sys.argv[1])
