# Check sheet for pass 11: the sill in each sky with five pots and plants at the page's spots (x 40..280), then every sprite.
from PIL import Image, ImageDraw
O = '../../art/lofi/'
def L(k): return Image.open(O + k + '.png').convert('RGBA')
import json; SOIL = json.load(open(O + 'pots.json'))
room = L('sill_room'); FLOOR = 137  # pot bottoms stand here on the sill top
pots = ['pot_clay', 'pot_painted', 'pot_carved', 'pot_glazed', 'pot_clay']
sets = [['succulent_4', 'snake_4', 'aloe_4', 'philodendron_4', 'fern_4'], ['daisy_4', 'mint_4', 'sprout', 'snake_3', 'aloe_2'],
        ['succulent_3', 'philodendron_3', 'fern_3', 'daisy_3', 'mint_3'], ['succulent_2', 'snake_2', 'philodendron_2', 'fern_2', 'mint_2']]
scenes = []
for sky, pl in zip(['sky_morning', 'sky_day', 'sky_sunset', 'sky_night'], sets):
    S = L(sky); S.alpha_composite(room)
    for i, x in enumerate((40, 100, 160, 220, 280)):
        p = L(pots[i]); px, py = x - 20, FLOOR - 28
        S.alpha_composite(L(pl[i]), (px + 20 - 24, py + SOIL[pots[i]]['soil'][1] - 63)); S.alpha_composite(p, (px, py))
    scenes.append(S)
W = 2 * 320 * 2 + 12; sh = Image.new('RGB', (W, 2 * 360 + 12 + 440), (60, 56, 64))
for i, S in enumerate(scenes): sh.paste(S.convert('RGB').resize((640, 360), Image.NEAREST), (4 + (i % 2) * 644, 4 + (i // 2) * 364))
d = ImageDraw.Draw(sh); y0 = 740; x = 6
for k in ['succulent', 'snake', 'aloe', 'philodendron', 'fern', 'daisy', 'mint']:
    for s in (2, 3, 4):
        im = L(f'{k}_{s}'); bg = Image.new('RGBA', im.size, (236, 217, 184, 255)); bg.alpha_composite(im)
        sh.paste(bg.convert('RGB').resize((96, 128), Image.NEAREST), (x, y0)); x += 100
    x += 8
    if x > W - 300: x = 6; y0 += 140
x = 6; y0 += 140
for k in ['sprout', 'pot_clay', 'pot_painted', 'pot_carved', 'pot_glazed']:
    im = L(k); bg = Image.new('RGBA', im.size, (236, 217, 184, 255)); bg.alpha_composite(im); sh.paste(bg.convert('RGB').resize((im.width * 3, im.height * 3), Image.NEAREST), (x, y0)); x += im.width * 3 + 8
sh.save('/mnt/project-files/home-quests/previews/art-requests-11/lofi-sill-sheet.png')
