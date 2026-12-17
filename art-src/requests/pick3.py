# Pass 3 (2026-12-17, ART-REQUESTS-INDEX sections 1 and 1b): copy the chosen takes and build the strips.
# Run from art-src/requests after gen.py (pass 3 groups), fetch.py and anim3.py queue/redo/fetch.
import os, shutil
from PIL import Image
ICO, SPR, KID, REW, PLC, TOWN, PET = '../../art/icons', '../sprites', '../../art/kid', '../../art/reward', '../../art/place', '../../art/town', '../pets'
P = {}
def pick(group, dst, picks):
    for name, take in picks.items(): P[f'{group}/{name}_{take}'] = f'{dst}/{name}'
pick('pabil', ICO, dict(pabil_distract='s2', pabil_ember='s2', pabil_eyes='s1', pabil_guard='s1', pabil_paws='s1', pabil_used='s2'))
pick('stat', ICO, dict(stat_cha='s2', stat_cre='s1', stat_end='s1', stat_flx='s2', stat_int='s1', stat_str='s1'))
pick('rank', ICO, dict(rank_1='s1', rank_2='s1', rank_3='s1', rank_4='s1', rank_5='s2', rank_6='s1'))
pick('route', SPR, dict(route_flag_1='s1', route_stop_1='s1', route_wait_1='s1'))
pick('place', PLC, dict(bramble='s1', explore='s1', mill='s1', moon='s2', rift='s2', sky='s1', stones='s2', tide='s1', tooth='s2'))
pick('reward', REW, dict(bake='s2', bike='s2', blocks='s1', book='s1', choice='s2', coins='s2', craft='s1', gamenight='s1', handover='s1',
     icecream='s1', movie='s1', music='s2', mystery='s2', park='s2', pizza='s2', playdate='s1', plush='s2', screen='s1', sleepover='s2',
     stickers='s1', sweets='s1', swim='s2', ticket='s2', toy='s2', uplate='s2', zoo='s2'))
pick('goal', KID, {'g-ball': 's1', 'g-bike': 's1', 'g-brave': 's2', 'g-build': 's2', 'g-draw': 's1', 'g-kind': 's1', 'g-music': 's2',
     'g-plant': 's1', 'g-read': 's1', 'g-shoes': 's1', 'g-swim': 's1', 'g-write': 's1', 'mygoal': 's2', 'wish': 's1'})
pick('book', KID, {'libcard': 's2', 'stamp-book': 's1', 'stamp-empty': 's1'})
pick('cook', KID, {'grownup': 's1', 'helper': 's1', 'r-bake': 's1', 'r-breakfast': 's2', 'r-dessert': 's1', 'r-dinner': 's2', 'r-pasta': 's1',
     'r-salad': 's1', 'r-sandwich': 's2', 'r-soup': 's2', 'recipebook': 's2'})
pick('days', KID, {'bestweek': 's1', 'day-off': 's1', 'day-on': 's1', 'day-today': 's1', 'days-100': 's1'})
P['scene/library_s2'] = f'{TOWN}/library'; P['scene/kitchen_s1'] = f'{TOWN}/kitchen'; P['scene/shelf_s2'] = f'{KID}/shelf'
P['jar/jar_3_s1'] = f'{REW}/jar_3'; P['anim/jar_1_e1/00'] = f'{REW}/jar_1'
P['anim/jar_0_r1/00'] = f'{REW}/jar_0'; P['anim/jar_2_r1/00'] = f'{REW}/jar_2'; P['anim/wish-yes_r1/00'] = f'{KID}/wish-yes'
for src, dst in P.items():
    os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(f'cand/{src}.png', dst + '.png')
def fr(k, i): return Image.open(f'cand/anim/{k}/{i:02d}.png').convert('RGBA')
def shift(im, dx, dy=0):
    o = Image.new('RGBA', im.size); o.alpha_composite(im, (dx, dy)) if dx >= 0 and dy >= 0 else o.paste(im, (dx, dy), im); return o
def fade(im, a):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, al = px[x, y]; px[x, y] = (r, g, b, int(al * a))
    return im
def nodark(im, lum=70):
    """Pixel Lab's fade-out frames leave navy blobs; drop the dark pixels so the effect fades to nothing."""
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and 0.3 * r + 0.59 * g + 0.11 * b < lum: px[x, y] = (0, 0, 0, 0)
    return im
def strip(frames, dst):
    w, h = frames[0].size; s = Image.new('RGBA', (w * len(frames), h))
    for i, f in enumerate(frames): s.alpha_composite(f, (w * i, 0))
    s.save(dst)
# Pixel Lab animated the effects in place, so the travel across the frame is added here.
strip([nodark(shift(fr('fx_ember_s1', i), 3 * i - 8)) if i >= 4 else shift(fr('fx_ember_s1', i), 3 * i - 8) for i in range(6)], f'{PET}/fx_ember.png')
g2 = 'fx_guard_s2'; strip([fr(g2, 3), fr(g2, 1), fr(g2, 0), fade(fr(g2, 0), 0.45)], f'{PET}/fx_guard.png')
BOUNCE = (0, -8, -12, -8, 0, -5)
strip([shift(fr('fx_distract_s1', i), 5 * i - 14, 10 + BOUNCE[i]) for i in range(6)], f'{PET}/fx_distract.png')
strip([fr('levelup_s2', i) for i in range(6)], f'{ICO}/levelup.png')
# Two-thirds jar: Pixel Lab kept filling it to the top, so cut the full edit at two thirds over the empty jar.
j0, j1, jf = (Image.open(f'{REW}/{n}.png').convert('RGBA') for n in ('jar_0', 'jar_1', 'jar_2'))
cut = 36  # the jar's inside runs from about y 30 to 57, and jar_1's stars start at y 41
j2 = j0.copy(); j2.paste(jf.crop((0, cut, 64, 64)), (0, cut)); j2.save(f'{REW}/jar_2.png')
print(len(P), 'files and 4 strips')
