# Check sheet for the other 16 lo-fi kinds: _2/_3/_4 on the sill (day sky) and on plain cream.
from PIL import Image
O = '../../art/lofi/'
def L(k): return Image.open(O + k + '.png').convert('RGBA')
K = ['sunflower', 'peacelily', 'scindapsus', 'rubber', 'prayer', 'pearls', 'lavender', 'pine', 'thrift', 'monstera', 'fiddle', 'paradise', 'moonflower', 'ember', 'starlily', 'heartwood']
import json; SOIL = json.load(open(O + 'pots.json')); pots = ['pot_clay', 'pot_painted', 'pot_carved', 'pot_glazed', 'pot_clay']
scenes = []
for n, sky in enumerate(['sky_day', 'sky_sunset', 'sky_morning', 'sky_night'][:4]):
    for half in (0,):
        S = L(sky); S.alpha_composite(L('sill_room'))
        for i, x in enumerate((40, 100, 160, 220, 280)):
            j = n * 4 + i
            if i == 4 or j >= 16: continue
            p = pots[i]; px, py = x - 20, 137 - 28
            S.alpha_composite(L(K[j] + '_4'), (px - 4, py + SOIL[p]['soil'][1] - 63)); S.alpha_composite(L(p), (px, py))
        scenes.append(S)
sh = Image.new('RGB', (1292, 732 + 4 * 140), (60, 56, 64))
for i, S in enumerate(scenes): sh.paste(S.convert('RGB').resize((640, 360), Image.NEAREST), (4 + (i % 2) * 644, 4 + (i // 2) * 364))
x, y0 = 6, 740
for k in K:
    for s in (2, 3, 4):
        im = L(f'{k}_{s}'); bg = Image.new('RGBA', im.size, (236, 217, 184, 255)); bg.alpha_composite(im)
        sh.paste(bg.convert('RGB').resize((96, 128), Image.NEAREST), (x, y0)); x += 100
    x += 8
    if x > 1292 - 300: x = 6; y0 += 140
sh.save('/mnt/project-files/home-quests/previews/art-requests-11/lofi-sill-sheet-2.png')
