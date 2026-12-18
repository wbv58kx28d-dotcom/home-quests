# Pass 5: copy the chosen isometric takes (cand/home/iso/<key>/NN.png) to art/home/, trimmed and padded:
# floor, free and rug pieces with the lowest point at the bottom centre, wall pieces centred.
# Run from art-src/requests: python3 pickiso.py
import sys
from PIL import Image, ImageOps
sys.path.insert(0, '.')
from pickhome import piece
from isohome import P
OUT = '../../art/home/'
PICK = {   # key: (index, 'main' to keep only the biggest blob, 'mirror' when drawn for the right wall)
 'stool': (0, 'main'), 'shelf_plain': (0, 'mirror'), 'chest_plain': (0,), 'rug_plain': (2,), 'wall_shelf': (1, 'main'), 'bed_carved': (2,),
 'table_oak': (0,), 'bookcase': (0, 'mirror'), 'wardrobe': (0, 'mirror'), 'rocking_chair': (1,), 'toy_chest': (0, 'mirror'), 'desk': (0, 'mirror'),
 'rug_woven': (2,), 'tapestry': (0,), 'banner': (1,), 'armchair': (0, 'mirror'), 'stove': (0, 'mirror'), 'weapon_rack': (0, 'mirror'), 'candelabra': (2,),
 'cushions': (0,), 'mirror': (7,), 'window_stained': (1,), 'herb_bundle': (0,), 'potion_shelf': (0, 'mirror'),
 'deco_vale': (1,), 'deco_wood': (6,), 'deco_plains': (2,),
 'deco_crag': (0,), 'deco_ash': (2,), 'plaque': (0,), 'armour_stand': (9,), 'books_1': (1,), 'ribbon_frame': (1,), 'reward_frame': (10,), 'star_shelf': (0,),
 'g_flowers': (3,), 'g_veg': (0,), 'g_tree': (5,), 'g_bench': (0,), 'g_birdbath': (0,), 'g_scarecrow': (4,), 'g_lamp': (0,), 'g_pond': (5,),
 'pet_bed': (0,), 'pet_bowl': (0,), 'pet_toy': (6,),
}
ROOMS = {'room_bed': 0, 'room_study': 0, 'room_tower': 0, 'room_kitchen_r3': 0, 'garden': 0}  # key: index
BOOKS = {'books_2': 'h_books_2_e1', 'books_3': 'h_books_3_e1'}  # edits of books_1
KIND = {'floor': 'floor', 'free': 'floor', 'rug': 'floor', 'wall': 'wall'}
if __name__ == '__main__':
    for k, (i, *f) in PICK.items():
        w, h, kind, _ = P[k]
        im = piece(f'cand/home/iso/h_{k}/{i:02d}.png', KIND[kind], (w, h), 'main' in f)
        if 'mirror' in f: im = ImageOps.mirror(im)  # drawn facing the other wall
        im.save(OUT + k + '.png'); print('wrote', k)
    for k, i in ROOMS.items():
        Image.open(f'cand/home/iso/h_{k}/{i:02d}.png').convert('RGB').save(OUT + k.replace('_r3', '') + '.png'); print('wrote', k)
    for k, c in BOOKS.items():
        piece(f'cand/home/iso/{c}/00.png', 'floor', (48, 48)).save(OUT + k + '.png'); print('wrote', k)
