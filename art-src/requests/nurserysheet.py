# Pass 9 check sheet: every kind at sprout, young, grown and best in a clay pot, then the shelf, pieces and icons.
# python3 nurserysheet.py <out.png>
import sys
from PIL import Image, ImageDraw
sys.path.insert(0, '.')
from nursery import KINDS
A = '../../art/'; BG = (46, 43, 51, 255); sc = 2
def L(p): return Image.open(A + p).convert('RGBA')
pot = L('plants/pot_clay.png'); kinds = list(KINDS); cw = 40
S = Image.new('RGBA', (12 * cw + 8, 2 * (4 * 68 + 14) + 200), BG); d = ImageDraw.Draw(S)
for i, k in enumerate(kinds):
    bx = (i % 12) * cw + 4; by = (i // 12) * (4 * 68 + 14) + 12
    d.text((bx, by - 11), k[:8], fill=(240, 180, 90, 255))
    for r, n in enumerate(['sprout', f'{k}_2', f'{k}_3', f'{k}_4']):
        pl = L(f'plants/{n}.png'); y = by + r * 68 + 44; x = bx + 4
        S.alpha_composite(pot, (x, y)); S.alpha_composite(pl, (x + 16 - pl.width // 2, y + 6 - pl.height + 1))
y0 = 2 * (4 * 68 + 14) + 4; x = 4
for p in ['home/plant_shelf.png', '../art-src/plants/home/g_planter.png', '../art-src/plants/home/gardener_hat.png', '../art-src/plants/home/watering_can_deco.png', '../art-src/plants/home/watering_can_gold.png',
          'plants/pot_clay.png', 'plants/pot_painted.png', 'plants/pot_carved.png', 'plants/pot_glazed.png',
          'icons/watering_can.png', 'icons/seed_packet.png', 'icons/plant_food.png', 'icons/plant_tonic.png', 'icons/plant_book.png',
          'plants/thirsty.png', 'plants/sick.png', 'plants/fallen_leaves.png']:
    im = L(p)
    if x + im.width > S.width - 4: x = 4; y0 += 96
    S.alpha_composite(im, (x, y0 + 88 - im.height)); x += im.width + 6
S = S.resize((S.width * sc, S.height * sc), Image.NEAREST)
S.save(sys.argv[1])
