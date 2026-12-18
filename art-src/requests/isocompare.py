# art-src/home/iso-trial/compare.png: the straight-on first check (left) beside the isometric trial (right).
# Run from art-src/requests after pickhome.py and the iso-trial files exist.
from PIL import Image, ImageDraw
A, I = '../../art/home/', '../home/iso-trial/'
L = lambda p: Image.open(p).convert('RGBA')
hero = L('../../art/heroes.png').crop((0, 0, 48, 76))
s = L(A + 'room_main.png')
for n, x, y in (('bed_plain', 70, 168), ('table_plain', 196, 168), ('chair_plain', 238, 168)):
    p = L(A + n + '.png'); s.alpha_composite(p, (x, y - p.height))
s.alpha_composite(L(A + 'wall_picture.png'), (120, 70)); s.alpha_composite(hero, (140, 168 - 76 + 2))
r = L(I + 'room_main.png')
def put(n, cx, by): p = L(I + n + '.png'); r.alpha_composite(p, (cx - p.width // 2, by - p.height))
put('wall_picture', 140, 112)          # on the left wall
put('bed_plain', 122, 186)             # along the left wall
put('table_plain', 262, 178)           # near the right wall
put('chair_plain', 222, 186)           # beside the table
r.alpha_composite(hero, (166, 196 - 76))
W = 384 * 2 + 12; c = Image.new('RGBA', (W, 216 + 18), (20, 18, 22, 255)); d = ImageDraw.Draw(c)
c.paste(s, (0, 18)); c.paste(r, (396, 18))
d.text((4, 4), 'Straight-on (art/home)', fill=(255, 210, 140)); d.text((400, 4), 'Isometric trial (art-src/home/iso-trial)', fill=(255, 210, 140))
c.save(I + 'compare.png'); c.resize((W * 2, c.height * 2), Image.NEAREST).save('/tmp/compare2x.png'); print('ok')
