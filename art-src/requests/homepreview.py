# Preview of the home art: rooms laid out with pieces and a hero, and every piece at full and half size.
# python3 homepreview.py outdir. Run from art-src/requests.
import sys, os
from PIL import Image, ImageDraw
A = '../../art/home/'; out = sys.argv[1]; os.makedirs(out, exist_ok=True)
L = lambda n: Image.open(A + n + '.png').convert('RGBA')
hero = Image.open('../../art/heroes.png').convert('RGBA').crop((0, 0, 48, 76))
FL = 168
def floor(room, n, x, dy=0): p = L(n); room.alpha_composite(p, (x, FL - p.height + dy)); return p
def wall(room, n, x, y): room.alpha_composite(L(n), (x, y))
def ontop(room, n, x, surface_y): p = L(n); room.alpha_composite(p, (x, surface_y - p.height))
def top_y(n):  # y of the top surface of a floor piece placed on the floor line
    p = L(n); bb = p.getbbox(); return FL - p.height + bb[1]
rooms = []
r = L('room_main')
floor(r, 'rug_plain', 150, 6); floor(r, 'bed_plain', 70); floor(r, 'table_plain', 196); floor(r, 'chair_plain', 238)
floor(r, 'stool', 176); floor(r, 'chest_plain', 290); floor(r, 'shelf_plain', 328 - 4)
wall(r, 'wall_picture', 120, 70); wall(r, 'wall_shelf', 200, 76)
ontop(r, 'candle', 204, top_y('table_plain') + 1); ontop(r, 'plant_pot', 210, 76 + 14)
r.alpha_composite(hero, (140, FL - 76 + 2)); rooms.append(('room_main: plain set', r))
r = L('room_study')
floor(r, 'rug_woven', 150, 6); floor(r, 'bookcase', 66); floor(r, 'desk', 150); floor(r, 'rocking_chair', 210); floor(r, 'armchair', 250)
floor(r, 'candelabra', 300); floor(r, 'weapon_rack', 330 - 10)
r.alpha_composite(L('books_3'), (74, top_y('bookcase') + 13)); r.alpha_composite(L('books_2'), (74, top_y('bookcase') + 27))
wall(r, 'tapestry', 130, 50); wall(r, 'plaque', 190, 60); wall(r, 'mirror', 250, 54)
ontop(r, 'lamp_glass', 160, top_y('desk') + 1); ontop(r, 'deco_peaks', 176, top_y('desk') + 1)
r.alpha_composite(hero, (120, FL - 76 + 2)); rooms.append(('room_study: crafted pieces, books, decorations', r))
r = L('room_kitchen')
floor(r, 'stove', 70); floor(r, 'table_oak', 160); floor(r, 'chair_plain', 214); floor(r, 'cushions', 134); floor(r, 'toy_chest', 270)
floor(r, 'pet_bed', 320); floor(r, 'pet_bowl', 300)
wall(r, 'herb_bundle', 150, 70); wall(r, 'potion_shelf', 200, 60); wall(r, 'star_shelf', 260, 56)
ontop(r, 'pie', 166, top_y('table_oak') + 1); ontop(r, 'fruit_bowl', 186, top_y('table_oak') + 1); ontop(r, 'family_dish', 166 + 28, top_y('table_oak') + 1)
r.alpha_composite(hero, (110, FL - 76 + 2)); rooms.append(('room_kitchen: stove, table, keepsakes, pet things', r))
r = L('room_bed')
floor(r, 'bed_carved', 60); floor(r, 'wardrobe', 140); floor(r, 'deco_vale', 210); floor(r, 'deco_wood', 250); floor(r, 'armour_stand', 300)
wall(r, 'ribbon_frame', 210, 70); wall(r, 'reward_frame', 260, 70); wall(r, 'window_stained', 140, 40)
r.alpha_composite(hero, (110, FL - 76 + 2)); rooms.append(('room_bed: carved bed, wardrobe, region decorations', r))
r = L('room_tower')
floor(r, 'deco_ash', 70); floor(r, 'deco_crag', 120); floor(r, 'desk', 220)
for i, n in enumerate(('sill_plant_1', 'sill_plant_2', 'sill_plant_3', 'sill_plant_4')): ontop(r, n, 218 + i * 12 - 6, top_y('desk') + 1)
wall(r, 'banner', 300, 60); wall(r, 'deco_plains', 60, 50); ontop(r, 'trophy_cup', 160, FL)
ontop(r, 'lantern_iron', 172, FL); ontop(r, 'fishbowl', 186, FL); ontop(r, 'deco_coast', 300, FL)
r.alpha_composite(hero, (150, FL - 76 + 2)); rooms.append(('room_tower: brazier, geode, the plant growing', r))
r = L('garden')
floor(r, 'g_pond', 180, 8); floor(r, 'g_tree', 60); floor(r, 'g_flowers', 110); floor(r, 'g_veg', 240); floor(r, 'g_bench', 300)
floor(r, 'g_birdbath', 200); floor(r, 'g_scarecrow', 340 - 20); floor(r, 'g_lamp', 30); floor(r, 'pet_toy', 160)
r.alpha_composite(hero, (140, FL - 76 + 4)); rooms.append(('garden', r))
for i, (t, im) in enumerate(rooms):
    big = im.resize((im.width * 3, im.height * 3), Image.NEAREST); big.save(f'{out}/room-{i + 1}.png')
sheet = Image.new('RGBA', (384 * 2 + 10, 236 * 3), (20, 18, 22, 255)); d = ImageDraw.Draw(sheet)
for i, (t, im) in enumerate(rooms):
    x, y = (i % 2) * 394, (i // 2) * 236; sheet.paste(im, (x, y + 18)); d.text((x + 2, y + 3), t, fill=(255, 210, 140))
sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(f'{out}/rooms.png')
# every piece, full size and half size on the dark panel
ps = sorted(f[:-4] for f in os.listdir(A) if not f.startswith(('room_', 'garden', 'home_')))
cw, ch = 100, 96; per = 10; rows = (len(ps) + per - 1) // per
s = Image.new('RGBA', (per * cw, rows * ch), (46, 43, 51, 255)); d = ImageDraw.Draw(s)
for i, n in enumerate(ps):
    p = L(n); x, y = (i % per) * cw, (i // per) * ch
    s.alpha_composite(p, (x + 4, y + 14 + 64 - p.height)); h = p.resize((max(1, p.width // 2), max(1, p.height // 2)), Image.NEAREST)
    s.alpha_composite(h, (x + 72, y + 14 + 64 - h.height)); d.text((x + 3, y + 2), n[:16], fill=(210, 210, 210))
s.resize((s.width * 2, s.height * 2), Image.NEAREST).save(f'{out}/pieces.png')
o = [Image.open(f'../../art/home/home_{i}.png').convert('RGBA') for i in (1, 2, 3, 4)] + [Image.open('../../art/town/landoffice.png').convert('RGBA')]
s = Image.new('RGBA', (256 * 3 + 20, 144 * 2 + 10), (20, 18, 22, 255))
for i, im in enumerate(o): s.paste(im, ((i % 3) * 266, (i // 3) * 154))
ic = Image.open('../../art/icons/home.png').convert('RGBA'); s.alpha_composite(ic.resize((96, 96), Image.NEAREST), (266 * 2 + 80, 154 + 24))
s.resize((s.width * 2, s.height * 2), Image.NEAREST).save(f'{out}/outside.png')
print('ok')
