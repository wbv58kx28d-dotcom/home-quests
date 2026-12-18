# Check sheets for the isometric home (docs/ART-REQUESTS-HOME.md "Check sheet"): pieces laid on the rooms,
# some mirrored onto the right wall, with a hero. python3 isocheck.py. Run from art-src/requests.
# Floor point (a tiles out along the left wall from the back corner, b along the right wall) = (BX - 16a + 16b, BY + 8a + 8b).
from PIL import Image, ImageOps, ImageDraw
A = '../../art/home/'
BX, BY = 192, 97
L = lambda n: Image.open(A + n + '.png').convert('RGBA')
HERO = Image.open('../../art/heroes.png').convert('RGBA').crop((0, 0, 48, 76))
def pt(a, b): return round(BX - 16 * a + 16 * b), round(BY + 8 * a + 8 * b)
def floor(r, n, a, b, mirror=False):  # (a, b) = the footprint's lowest corner
    p = L(n) if isinstance(n, str) else n
    if mirror: p = ImageOps.mirror(p)
    x, y = pt(a, b); r.alpha_composite(p, (x - p.width // 2, y - p.height)); return (x, y, p)
def wall(r, n, along, up, right=False):  # centre of the piece, `along` tiles from the back corner, `up` px above the floor line
    p = L(n)
    if right: p = ImageOps.mirror(p); x, y = pt(0, along)
    else: x, y = pt(along, 0)
    r.alpha_composite(p, (x - p.width // 2, y - up - p.height // 2))
def ontop(r, n, base, dy):  # a top piece centred on a floor piece placed by floor(), its bottom `dy` px below the piece's top
    x, y, p = base; q = L(n); top = y - p.height + p.getbbox()[1]
    r.alpha_composite(q, (x - q.width // 2, top + dy - q.height))
def hero(r, a, b): x, y = pt(a, b); r.alpha_composite(HERO, (x - 24, y - 74))
def sheet(rooms, out):
    W = 384 * 2 + 12; H = (len(rooms) + 1) // 2 * 236
    s = Image.new('RGBA', (W, H), (20, 18, 22, 255)); d = ImageDraw.Draw(s)
    for i, (t, r) in enumerate(rooms):
        x, y = (i % 2) * 396, (i // 2) * 236; s.paste(r, (x, y + 18)); d.text((x + 3, y + 4), t, fill=(255, 210, 140))
    s.save(out); s.resize((W * 2, H * 2), Image.NEAREST).save(out.replace('.png', '@2.png'))
if __name__ == '__main__':
    out = []
    # check-1: the main room
    r = L('room_main')
    floor(r, 'rug_plain', 5, 4)
    floor(r, 'bed_plain', 2, 4)
    floor(r, 'shelf_plain', 5, 1); ontop_shelf = floor(r, 'shelf_plain', 1, 5, mirror=True)
    t = floor(r, 'table_plain', 6, 7); ontop(r, 'candle', t, 10)
    floor(r, 'chair_plain', 6, 5)
    floor(r, 'stool', 7, 3); floor(r, 'chest_plain', 1, 7, mirror=True)
    wall(r, 'wall_picture', 2.5, 48); wall(r, 'wall_picture', 2.5, 48, right=True)
    wall(r, 'wall_shelf', 4.2, 50)
    hero(r, 4, 3)
    out.append(('check-1: main room, plain set (shelf, chest, picture also mirrored)', r))
    # crafted, in the study
    r = L('room_study')
    floor(r, 'rug_woven', 5, 4)
    floor(r, 'bookcase', 3, 1); floor(r, 'wardrobe', 1, 4, mirror=True)
    d = floor(r, 'desk', 6, 1); ontop(r, 'lamp_glass', d, 9)
    floor(r, 'armchair', 1, 7, mirror=True); floor(r, 'rocking_chair', 6, 6)
    floor(r, 'candelabra', 1, 1)
    wall(r, 'tapestry', 4.5, 50); wall(r, 'mirror', 4.5, 50, right=True); wall(r, 'plaque', 6.5, 46)
    hero(r, 4, 3)
    out.append(('study: crafted pieces', r))
    r = L('room_kitchen') if __import__('os').path.exists(A + 'room_kitchen.png') else L('room_main')
    floor(r, 'stove', 2, 1); t = floor(r, 'table_oak', 5, 6); ontop(r, 'pie', t, 9)
    floor(r, 'toy_chest', 1, 6, mirror=True); floor(r, 'cushions', 7, 2); floor(r, 'pet_bed', 6, 8); floor(r, 'pet_bowl', 7, 5)
    floor(r, 'pet_toy', 7, 7)
    wall(r, 'herb_bundle', 4, 50); wall(r, 'potion_shelf', 3, 50, right=True); wall(r, 'star_shelf', 5.5, 46, right=True)
    hero(r, 4, 3)
    out.append(('kitchen: stove, table, pet things, wall pieces', r))
    r = L('room_bed')
    floor(r, 'bed_carved', 2, 4); floor(r, 'weapon_rack', 5, 1); floor(r, 'books_1', 1, 6, mirror=True); floor(r, 'books_2', 1, 7, mirror=True)
    floor(r, 'books_3', 1, 8, mirror=True); floor(r, 'armour_stand', 7, 2)
    wall(r, 'ribbon_frame', 4, 50); wall(r, 'reward_frame', 5.5, 50); wall(r, 'banner', 2.5, 52, right=True); wall(r, 'window_stained', 6.5, 54)
    hero(r, 5, 4)
    out.append(('bedroom: carved bed, rack, the bookshelf filling up', r))
    r = L('room_tower')
    for i, n in enumerate(('deco_vale', 'deco_wood', 'deco_crag', 'deco_ash')): floor(r, n, 1 + i * 1.6, 1)
    floor(r, 'deco_coast', 1, 6, mirror=True); floor(r, 'deco_peaks', 1, 7.5, mirror=True); floor(r, 'trophy_cup', 7, 6)
    wall(r, 'deco_plains', 3, 52, right=True)
    hero(r, 5, 4)
    out.append(('tower: region decorations', r))
    r = L('garden') if __import__('os').path.exists(A + 'garden.png') else L('room_main')
    floor(r, 'g_pond', 6, 6); floor(r, 'g_tree', 1, 1); floor(r, 'g_flowers', 4, 1); floor(r, 'g_veg', 1, 5, mirror=True)
    floor(r, 'g_bench', 7, 1); floor(r, 'g_birdbath', 3, 7); floor(r, 'g_scarecrow', 2, 8); floor(r, 'g_lamp', 6, 3)
    hero(r, 4, 4)
    out.append(('garden', r))
    sheet(out, '../home/check-1.png'); print('ok')
