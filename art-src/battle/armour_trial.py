# Armour trial (docs/ART-REQUESTS-GEAR.md section 4): cut the chest and helm layers out of the s6_armour.py edits
# (pixels that changed from the plain body) and lay them over the standing hero and the 8 battle idle frames.
# The helm follows the head offset and the breastplate the mean of the head and hand offsets (out/battleart.json).
import numpy as np, json, os
from PIL import Image
from scipy import ndimage
PICK = json.load(open('pick.json')); A = json.load(open('out/battleart.json'))
USE = {('chest', 'stand'): 1, ('helm', 'stand'): 1, ('chest', 'battle'): 1, ('helm', 'battle'): 2}
SRC = {'stand': '../heroes/bases/bald_human_heroic.png', 'battle': PICK['human_heroic']}
load = lambda f: np.array(Image.open(f).convert('RGBA')).astype(int)
def cut(a, v):
    o = load(SRC[v]); e = load(f'armour/{a}__{v}_s{USE[(a, v)]}/00.png')
    ch = (e[..., 3] > 0) & ((o[..., 3] == 0) | (np.abs(e[..., :3] - o[..., :3]).sum(-1) > 45))
    lab, n = ndimage.label(ch, structure=np.ones((3, 3)))
    if n: sz = ndimage.sum(ch, lab, range(1, n + 1)); ch = np.isin(lab, [q + 1 for q, s in enumerate(sz) if s >= 6])
    out = np.zeros_like(e); out[ch] = e[ch]; return out.astype(np.uint8)
def over(base, layer, dx=0, dy=0):
    L = Image.fromarray(layer); b = base.copy(); b.alpha_composite(L, (dx, dy)); return b
os.makedirs('armour-trial', exist_ok=True)
lay = {(a, v): cut(a, v) for a, v in USE}
for (a, v), l in lay.items(): Image.fromarray(l).save(f'armour-trial/{a}_{v}.png')
stand = Image.open(SRC['stand']).convert('RGBA')
stand = over(over(stand, lay[('chest', 'stand')]), lay[('helm', 'stand')]); stand.save('armour-trial/stand.png')
atlas = Image.open('../../art/heroes_battle.png').convert('RGBA'); r = A['bases'].index('human_heroic'); C = A['w']
strip = Image.new('RGBA', (C * 8, C))
for f in range(8):
    fr = atlas.crop((f * C, r * C, (f + 1) * C, (r + 1) * C)); hx, hy, ax, ay = A['off']['human_heroic'][f]
    fr = over(fr, lay[('chest', 'battle')], round((hx + ax) / 2), round((hy + ay) / 2)); fr = over(fr, lay[('helm', 'battle')], hx, hy)
    strip.paste(fr, (f * C, 0))
strip.save('armour-trial/battle_idle.png')
S = 3; pv = Image.new('RGBA', ((C * 9 + 8) * S, C * S), (46, 43, 51, 255))
pv.alpha_composite(stand.resize((stand.width * S, stand.height * S), 0), (0, 0))
pv.alpha_composite(strip.resize((strip.width * S, C * S), 0), ((C + 8) * S, 0)); pv.save('armour-trial/preview.png'); print('ok')
