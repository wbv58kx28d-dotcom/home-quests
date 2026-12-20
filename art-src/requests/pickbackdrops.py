# Pass 10d picks: the chosen backdrop takes to art/plants/screen/bg_<layout>_<wall>.png (opaque 192x256).
# Pot places per layout are in art/plants/screen/places.json (written by backdrops.py): [pot middle x, feet row y].
# python3 pickbackdrops.py [sheet.png] writes the files and, with a path, a check sheet with pots and plants on every place.
import sys, json
from PIL import Image
sys.path.insert(0, '.')
from backdrops import LAYOUTS, WALLS, PLACES
PICK = {('shelves', 'plaster'): 2, ('window', 'plaster'): 2, ('stagger', 'plaster'): 1,
        ('shelves', 'stone'): 1, ('window', 'stone'): 2, ('stagger', 'stone'): 2,
        ('shelves', 'green'): 1, ('window', 'green'): 1, ('stagger', 'green'): 1}
A = '../../art/'
PL = [('succulent_4', 'pot_clay'), ('monstera_4', 'pot_glazed'), ('sunflower_4', 'pot_painted'), ('pearls_4', 'pot_carved'), ('snake_4', 'pot_clay'),
      ('peacelily_4', 'pot_glazed'), ('fiddle_3', 'pot_painted'), ('sprout', 'pot_clay'), ('aloe_4', 'pot_carved')]
def L(p): return Image.open(p).convert('RGBA')
if __name__ == '__main__':
    out = {}
    for (lay, wall), s in PICK.items():
        im = Image.open(f'cand/p10/bg_{lay}_{wall}_s{s}/00.png').convert('RGB'); p = f'{A}plants/screen/bg_{lay}_{wall}.png'; im.save(p); out[(lay, wall)] = im; print('wrote', p)
    if len(sys.argv) > 1:
        S = Image.new('RGB', (3 * 196 + 4, 3 * 260 + 4), (37, 35, 42))
        for j, wall in enumerate(WALLS):
            for i, lay in enumerate(LAYOUTS):
                c = out[(lay, wall)].convert('RGBA')
                for k, (x, y) in enumerate(PLACES[lay]):
                    plant, pot = PL[k % len(PL)]; pt = L(f'{A}plants/{pot}.png'); pl = L(f'{A}plants/{plant}.png'); top = y - 23
                    c.alpha_composite(pt, (x - 16, top)); c.alpha_composite(pl, (x - pl.width // 2, top + 6 - pl.height + 1))
                S.paste(c.convert('RGB'), (4 + i * 196, 4 + j * 260))
        S.resize((S.width * 2, S.height * 2), Image.NEAREST).save(sys.argv[1])
