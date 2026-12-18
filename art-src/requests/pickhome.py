# Pass 4: copy the chosen home candidates (cand/home/<key>/NN.png) to their real paths.
# Pieces are trimmed and padded onto the requested canvas: floor and top pieces bottom-centred,
# wall pieces centred with 3 px clear. Backdrops are lifted so the wall meets the floor at y = 168.
# Run from art-src/requests: python3 pickhome.py [check]
import sys, os
from PIL import Image
sys.path.insert(0, '.')
from home import S1, S2, S3, S4, S6G, S7, S6
OUT = '../home/straight'  # the straight-on set, replaced by the isometric one (docs/ART-REQUESTS-HOME.md)
# key: (candidate folder, index)
PICK = {
 'bed_plain': ('bed_plain', 9), 'table_plain': ('table_plain_r3', 0), 'chair_plain': ('chair_plain', 0), 'wall_picture': ('wall_picture', 0),
 'stool': ('stool', 7, 'main'), 'shelf_plain': ('shelf_plain', 15), 'chest_plain': ('chest_plain', 11), 'candle': ('candle', 0),
 'plant_pot': ('plant_pot', 3), 'wall_shelf': ('wall_shelf', 0),
 'bed_carved': ('bed_carved', 1), 'table_oak': ('table_oak', 4), 'bookcase': ('bookcase', 0), 'wardrobe': ('wardrobe', 3),
 'rocking_chair': ('rocking_chair', 0), 'toy_chest': ('toy_chest', 0), 'desk': ('desk', 0), 'tapestry': ('tapestry', 10),
 'rug_plain': ('rug_plain', 0, 'main'), 'rug_woven': ('rug_woven', 20), 'banner': ('banner', 7), 'armchair': ('armchair', 0),
 'stove': ('stove', 0), 'lantern_iron': ('lantern_iron', 7), 'weapon_rack': ('weapon_rack', 0), 'candelabra': ('candelabra', 0),
 'mirror': ('mirror', 0), 'lamp_glass': ('lamp_glass', 9), 'fishbowl': ('fishbowl', 0), 'window_stained': ('window_stained', 0),
 'fruit_bowl': ('fruit_bowl', 2), 'pie': ('pie', 1), 'herb_bundle': ('herb_bundle', 0), 'potion_shelf': ('potion_shelf', 3),
 'deco_vale': ('deco_vale', 0), 'deco_coast': ('deco_coast', 1), 'deco_plains': ('deco_plains', 1),
 'deco_wood': ('deco_wood', 0), 'deco_crag': ('deco_crag', 0), 'deco_ash': ('deco_ash', 0), 'deco_peaks': ('deco_peaks', 0),
 'plaque': ('plaque', 0), 'armour_stand': ('armour_stand', 0),
 'trophy_cup': ('trophy_cup', 0), 'family_dish': ('family_dish', 0), 'ribbon_frame': ('ribbon_frame', 1), 'reward_frame': ('reward_frame', 17),
 'sill_plant_1': ('sill_plant_1', 1), 'star_shelf': ('star_shelf', 2),
 'books_2': ('books_2', 0), 'books_3': ('books_3', 16), 'g_flowers': ('g_flowers', 0), 'g_veg': ('g_veg', 0), 'g_tree': ('g_tree', 0),
 'g_bench': ('g_bench', 0), 'g_birdbath': ('g_birdbath', 0), 'g_scarecrow': ('g_scarecrow', 0), 'g_lamp': ('g_lamp', 1), 'g_pond': ('g_pond', 0, 'main'),
 'pet_bed': ('pet_bed', 0), 'pet_toy': ('pet_toy_r', 0), 'cushions': ('cushions_r', 0), 'pet_bowl': ('pet_bowl', 0),
 'sill_plant_2': ('sill_plant_2_e1', 0), 'sill_plant_3': ('sill_plant_3_e1', 0), 'sill_plant_4': ('sill_plant_4_e2', 0),
}
# Backdrops: (candidate folder, index, y of the top of the floor in the candidate, rows of boards to repeat for the gap)
ROOMS = {'room_main': ('room_main_r3', 0, 177, (186, 196)), 'room_kitchen': ('room_kitchen', 0, 177, (196, 216)),
         'room_bed': ('room_bed', 0, 183, (198, 216)), 'room_study': ('room_study', 0, 169, (200, 216)),
         'room_tower': ('room_tower', 0, 183, (198, 216)), 'garden': ('garden', 0, 170, (200, 216))}
# Scenes, copied as they are: (candidate folder, index, path from the repo root)
SCENES = {'landoffice': ('landoffice_s1', 0, 'art/town/landoffice.png'), 'home_1': ('home_1_s1', 0, 'art/home/home_1.png'),
          'home_2': ('home_2_e2', 0, 'art/home/home_2.png'), 'home_3': ('home_3_e2', 0, 'art/home/home_3.png'), 'home_4': ('home_4_e1', 0, 'art/home/home_4.png')}
KIND = {k: v[0] for D in (S1, S2, S3, S4, S6G, S7) for k, v in D.items()}
SIZE = {k: (v[1], v[2]) for D in (S1, S2, S3, S4, S6G, S7) for k, v in D.items()}
for k in ('sill_plant_2', 'sill_plant_3', 'sill_plant_4'): KIND[k] = 'top'; SIZE[k] = (32, 32)
def main_part(im):
    # Pro sometimes tiles a small canvas (bits of the next take at the edges): keep the biggest blob
    # and anything that touches it within 2 px.
    import numpy as np
    from scipy import ndimage
    a = np.array(im.getchannel('A')) > 24
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=2))
    if n < 2: return im
    sizes = ndimage.sum(a, lab, range(1, n + 1)); keep = lab == (1 + int(np.argmax(sizes)))
    arr = np.array(im); arr[~keep] = 0; return Image.fromarray(arr)
def piece(src, kind, size, main=False):
    im = Image.open(src).convert('RGBA')
    if main: im = main_part(im)
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0); im.putalpha(Image.composite(im.getchannel('A'), a, a))
    im = im.crop(a.getbbox()); W, H = size
    if im.width > W or im.height > H: raise SystemExit(f'{src} is {im.size}, bigger than {size}')
    c = Image.new('RGBA', size)
    if kind == 'wall': c.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    else: c.paste(im, ((W - im.width) // 2, H - im.height))
    return c
def room(src, floor_top, band):
    r = Image.open(src).convert('RGBA'); lift = floor_top - 168; n = Image.new('RGBA', r.size)
    n.paste(r.crop((0, lift, 384, 216)), (0, 0))
    y = 216 - lift
    while y < 216:
        b = r.crop((0, band[0], 384, band[1])); n.paste(b, (0, y)); y += b.height
    return n
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, (c, i, *m) in PICK.items():
        piece(f'cand/home/{c}/{i:02d}.png', KIND[k], SIZE[k], bool(m)).save(f'{OUT}/{k}.png'); print('wrote', k)
    for k, (c, i, ft, band) in ROOMS.items():
        room(f'cand/home/{c}/{i:02d}.png', ft, band).save(f'{OUT}/{k}.png'); print('wrote', k)
    for k, (c, i, p) in SCENES.items():
        Image.open(f'cand/home/{c}/{i:02d}.png').convert('RGB').save(f'../../{p}'); print('wrote', p)
    # home icon: the house without the sparkle Pixel Lab drew beside it
    ic = Image.open('cand/home/icon_home/00.png').convert('RGBA'); px = ic.load()
    for y in range(0, 20):
        for x in range(26, 48):
            r, g, b, a = px[x, y]
            if a and (r + g > 300 or (r > 150 and b < 90) or x > 33): px[x, y] = (0, 0, 0, 0)
    ic.save('/tmp/icon_raw.png'); piece('/tmp/icon_raw.png', 'wall', (48, 48), True).save('../../art/icons/home.png'); print('wrote icons/home.png')
    # books_1: the first three spines of the books_2 take, standing at the left of the row
    b = Image.open('cand/home/books_2/00.png').convert('RGBA').crop((0, 0, 18, 16)); c = Image.new('RGBA', (48, 16)); c.paste(b, (0, 0))
    c.save(f'{OUT}/books_1.png'); print('wrote books_1')
