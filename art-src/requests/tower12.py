# Pass 12b (2026-12-20): the outside of Cloudclimb Tower, docs/ART-REQUESTS-TOWER.md section 4 (lo-fi palette, art/tower/).
# python3 tower12.py guides | queue <a|bcg|ten|rest|sky> [seed] | fetch. Run from art-src/requests. Candidates in cand/p12t/<key>/NN.png. Picks in pick12t.py.
# Every section is drawn against an exact guide (art-src/tower/guide_<kind>.png): the 64x38 outline, the lip and the round drum.
# pick12t.py picks the take that fits the outline best and then forces the outline exactly, so all fifty stack without a seam.
import sys, os
sys.path.insert(0, '.')
import pass12
from pass12 import go as _go, fetch as _fetch, b64
from PIL import Image
pass12.J = 'p12t_jobs.json'; pass12.CAND = 'cand/p12t'
import json
pass12.jobs.clear(); pass12.jobs.update(json.load(open(pass12.J)) if os.path.exists(pass12.J) else {})
jobs = pass12.jobs
go, fetch = _go, _fetch
PAL = sorted({'#%02x%02x%02x' % c for c in Image.open('../lofi/palette.png').convert('RGB').getdata()})
W, H, LIP, IN = 64, 38, 8, 4
def mask(kind):
    # 1 where the section is solid. ten: merlons on rows 0-3 (4 wide, 4 apart), lip on rows 4-7.
    m = [[0] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            if y < LIP: m[y][x] = 1 if (kind != 'ten' or y >= 4 or (1 <= x <= 62 and (x - 1) % 8 < 6)) else 0
            else: m[y][x] = 1 if IN <= x < W - IN else 0
    return m
STONE = [(214, 190, 150), (206, 160, 104), (196, 200, 204), (170, 172, 170), (150, 166, 184), (78, 92, 126), (226, 168, 150), (150, 140, 170), (64, 62, 112), (46, 58, 120)]
def guide(kind, tone=(180, 176, 170)):
    im = Image.new('RGBA', (W, H)); px = im.load(); m = mask(kind)
    for y in range(H):
        for x in range(W):
            if not m[y][x]: continue
            if y < LIP:
                f = 1.12 if y < (5 if kind == 'ten' else 2) and kind != 'ten' else (1.0 if y < LIP - 1 else 0.7)
                if kind == 'ten' and y < 4: f = 1.05
                if kind in ('guard', 'ten') and y in (LIP - 2, 4 if kind == 'ten' else 0): c = (226, 180, 70)
                else: c = tuple(int(min(255, v * f)) for v in tone)
            else:
                d = abs(x - W / 2 + 0.5) / (W / 2 - IN)  # 0 middle, 1 edge
                f = 1.05 - 0.45 * d ** 2.2 - (0.25 if y == LIP else 0)
                c = tuple(int(max(0, min(255, v * f))) for v in tone)
            if kind in ('guard', 'ten') and y >= LIP:
                cx, cy = W / 2 - 0.5, LIP + 15
                r = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                if r < 11: c = (226, 180, 70) if r > 8.5 else (52, 44, 60)
            px[x, y] = c + (255,)
    return im
PARTS = [
 ('Meadow Gate', 'warm sandy cream stone', 'green ivy and moss creeping up the left and right edges, a few tiny white and pink flowers on the lip'),
 ('Lantern Halls', 'honey-brown stone', 'a small iron wall bracket holding a glowing lantern, warm light pooled on the wall round it'),
 ('Windy Stairs', 'pale weathered grey-blue stone with wind-worn rounded edges', 'small blue pennants and ribbons blown out to the right'),
 ('Bell Loft', 'grey stone with bronze trim on the lip', 'small bronze bells hanging just under the lip, loops of rope'),
 ('Cloud Bridge', 'cool damp blue-grey stone', 'soft white wisps of cloud wrapping round the left and right edges, dew drops, a little white frost along the lip'),
 ('Thunder Gallery', 'dark slate blue stone', 'thin copper lightning rods and copper strips, a faint pale blue spark or two'),
 ('Sunset Terrace', 'rose and peach coloured stone in warm evening light', 'orange terracotta roof tiles along the lip, small trailing pink flowers'),
 ('Moonlit Spire', 'violet-grey moonstone', 'thin silver inlay lines, small pale glowing crescent moon marks'),
 ('Star Walk', 'deep indigo stone', 'tiny glowing star-shaped inlays, a thin silver band'),
 ('The Crown', 'dark royal blue stone with gold', 'a gold lip, gold filigree, small blue gems'),
]
STY = ('Cozy lo-fi pixel art, flat front-on view, light from the upper left, soft COLOURED outlines that are a darker shade of the stone, never black, '
       'flat colour clusters with 3-4 shading steps, little or no dithering, no text, no windows, no doors, no people. ')
SEC = ('ONE section of a tall round stone tower seen straight from the front, filling the canvas EXACTLY like the guide: the top 8 rows are a projecting stone lip (cornice) running the full width, '
       'below it the round stone drum, 4 pixels narrower on each side, running down to the bottom edge, darker towards both sides so it reads round. Transparent outside the shape. ')
KIND = {
 'a': 'The wall is made of big dressed stone blocks in two courses (two rows of blocks, staggered joints).',
 'b': 'The wall is made of smaller bricks in four courses, with a carved or coloured band running across the middle.',
 'c': 'The wall has two flat pilasters (upright stone strips) a quarter of the way in from each side, and one small detail of the theme between them.',
 'guard': 'A grander wall: a gold-trimmed lip and, in the middle of the drum, a round crest plaque about 22 pixels across: a gold ring with a plain EMPTY dark inside, nothing drawn in it.',
 'ten': 'The grandest wall: stone battlements (merlons with gaps) stand on top of a gold-trimmed lip, a round crest plaque in the middle of the drum (a gold ring with a plain EMPTY dark inside), and the theme at its richest.',
}
def sec_args(p, kind, sd=1, ref=None):
    name, stone, theme = PARTS[p]
    rf = [{'base64': b64(f'../tower/guide_{kind}.png'), 'usage': 'THE EXACT SHAPE, SIZE AND OUTLINE to fill: the lip on top, the round drum below, the transparent corners; keep it pixel for pixel'}]
    if ref: rf.append({'base64': b64(ref), 'usage': 'another section of THIS SAME part of the tower: same stone, colours and theme, so they stack as one tower'})
    d = STY + SEC + f'The part is called {name}: {stone}. Theme details, small and sitting on the wall: {theme}. ' + KIND[kind]
    return dict(description=d, width=W, height=H, no_background=True, seed=sd, palette=PAL, reference_images=rf)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'guides':
        for k in ('a', 'b', 'c', 'guard', 'ten'): guide(k).save(f'../tower/guide_{k}.png')
        for p in range(10): guide('a', STONE[p]).save(f'/tmp/g{p}.png')
    elif a[0] == 'queue':
        sd = int(a[2]) if len(a) > 2 else 1
        if a[1] == 'a':
            for p in range(10): go(f'z{p}_a_s{sd}', 'create_image_pro', sec_args(p, 'a', sd))
        if a[1] == 'bcg':
            for p in range(10):
                for k in ('b', 'c', 'guard', 'ten'): go(f'z{p}_{k}_s{sd}', 'create_image_pro', sec_args(p, k, sd, f'../../art/tower/z{p}_a.png'))
    elif a[0] == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
REST = {
 # key: (w, h, description, no_background)
 'roof': (80, 72, 'The top of a tall round stone tower seen straight from the front: a tall dark slate-blue cone roof with a gold rim along its bottom edge, and a thin pole on its tip flying a small blue pennant. '
          'The bottom middle 64 pixels of the roof\'s rim sit flat on the bottom edge of the canvas, the cone narrowing up to the pole near the top. Transparent background.', True),
 'base': (80, 36, 'The wide foot of a round stone tower seen straight from the front, in warm sandy cream stone: a wide stone footing filling the canvas width at the bottom, an arched wooden door in the middle, '
          'two stone steps in front of the door, small green grass tufts at the left and right corners. The top edge is flat where the tower stands on it. Transparent background.', True),
 'plate_guard': (40, 16, 'A small dark slate number plate with a thin gold rim and rounded corners, filling the canvas, PLAIN EMPTY dark middle, no number, no text. Transparent background.', True),
 'banner_ten': (88, 22, 'A horizontal gold cloth banner filling the canvas: the right end cut into a swallow-tail (a V notch), the left end folded back in a darker gold fold, '
                'a PLAIN EMPTY smooth gold middle, no text, no letters. Transparent background.', True),
}
SKY = {
 'sky_1': 'Bottom: soft rolling green meadow and pale blue hills along the bottom edge. Above: a pale soft day sky, light blue at the top fading paler near the hills, small soft white clouds. The TOP rows are plain light blue #b9dcef.',
 'sky_2': 'A higher day sky: the BOTTOM rows plain light blue #b9dcef, getting a deeper blue #8cc2e6 towards the top, big soft white clouds, a few small distant birds. The TOP rows plain blue #8cc2e6 fading to #f6c6a0 peach at the very top.',
 'sky_3': 'A sunset sky: the BOTTOM rows plain soft peach #f6c6a0, then warm orange and rose, a big low glowing sun on the right side, long lit pink clouds, getting lilac #b27aa0 towards the top. The TOP rows plain lilac #7a6a9e.',
 'sky_4': 'A night sky: the BOTTOM rows plain dusky violet #7a6a9e, getting deep blue #4b4a7a then very deep night blue #2e2f52 towards the top, many small soft stars, a pale crescent moon on the right side. The TOP rows plain deep night blue with stars.',
}
SKYP = (STY + 'A tall narrow plain sky picture filling the whole canvas, seen from the front, for behind a tall tower: no tower, no buildings, no frame. The middle third left and right is plain sky (the tower covers it). ')
def queue_rest(sd=1):
    for k, (w, h, d, nb) in REST.items():
        p = 0 if k == 'base' else 9  # the base is Meadow Gate's stone, the rest The Crown's
        ref = [{'base64': b64(Image.open(f'cand/p12t/e{p}_a_s1r/00.png').convert('RGBA').crop((0, 2, 64, 40))), 'usage': 'a section of the tower in this set: same lo-fi style, stone, outline and colours'}]
        go(f'{k}_s{sd}', 'create_image_pro', dict(description=STY + d, width=w, height=h, no_background=nb, seed=sd, palette=PAL, reference_images=ref))
def queue_sky(sd=1):
    for k, d in SKY.items(): go(f'{k}_s{sd}', 'create_image_pro', dict(description=SKYP + d, width=160, height=480, no_background=False, seed=sd, palette=PAL))
if __name__ == '__main__' and sys.argv[1] == 'queue' and sys.argv[2] in ('rest', 'sky'):
    (queue_rest if sys.argv[2] == 'rest' else queue_sky)(int(sys.argv[3]) if len(sys.argv) > 3 else 1)
EDIT = ('Repaint this flat guide as finished cozy lo-fi pixel art, KEEPING ITS EXACT SHAPE AND OUTLINE pixel for pixel: the projecting stone lip on top, the round stone drum below (darker towards both sides), '
        'the transparent corners stay transparent. Front-on, light from the upper left, soft coloured outlines a darker shade of the stone, never black, 3-4 shading steps, no windows, no doors, no text. ')
def edit_args(p, kind, sd=1, ref=None):
    name, stone, theme = PARTS[p]
    d = EDIT + f'This is part of a tower called {name}: {stone}. Theme details, small and sitting on the wall: {theme}. ' + KIND[kind]
    g = Image.new('RGBA', (W, H + 2)); g.alpha_composite(guide(kind, STONE[p]), (0, 2))  # Pro Flash edits want multiples of 4: 2 clear rows on top, cropped off by pick12t
    a = dict(image_base64=b64(g), description=d, no_background=True, seed=sd)
    if ref: a.update(method='reference', reference_image={'base64': b64(ref), 'usage_description': 'the same part of the tower: copy its stone, colours, outline and theme details'})
    return a
if __name__ == '__main__' and sys.argv[1] == 'edit':
    # python3 tower12.py edit <kind> <parts e.g. 0,5> [seed] [ref-from-create]
    kind = sys.argv[2]; ps = [int(x) for x in sys.argv[3].split(',')]; sd = int(sys.argv[4]) if len(sys.argv) > 4 else 1
    for p in ps:
        ref = None
        if len(sys.argv) > 5 and kind != 'a':  # the other kinds are drawn against the part's picked plain wall
            import pick12t; ref = Image.open(f'cand/p12t/e{p}_a_{pick12t.APICK[p]}/00.png').convert('RGBA')
        elif len(sys.argv) > 5:
            import pick12t; ref = Image.new('RGBA', (W, H + 2)); ref.alpha_composite(Image.open(pick12t.ranked(f'z{p}_a_s1', 'a')[0]).convert('RGBA'), (0, 2))
        go(f'e{p}_{kind}_s{sd}' + ('r' if ref is not None else ''), 'edit_image_pro_flash', edit_args(p, kind, sd, ref))
def roof_guide():
    # 80x72: a gold-rimmed drum 64 wide on the bottom rows (it sits on a section's lip), a cone up to y 14, a pole and pennant above
    from PIL import ImageDraw
    im = Image.new('RGBA', (80, 72)); d = ImageDraw.Draw(im)
    d.polygon([(10, 62), (40, 12), (69, 62)], fill=(60, 74, 130, 255)); d.polygon([(40, 12), (40, 62), (10, 62)], fill=(84, 100, 160, 255))
    d.rectangle((8, 60, 71, 64), fill=(226, 180, 70, 255)); d.rectangle((8, 65, 71, 71), fill=(52, 60, 110, 255))
    d.line((40, 2, 40, 12), fill=(120, 100, 80, 255)); d.polygon([(41, 2), (54, 5), (41, 8)], fill=(110, 160, 220, 255))
    return im
if __name__ == '__main__' and sys.argv[1] == 'roof':
    ref = Image.open('cand/p12t/roof_s1/00.png').convert('RGBA')
    go('roof_e1', 'edit_image_pro_flash', dict(image_base64=b64(roof_guide()), method='reference', reference_image={'base64': b64(ref), 'usage_description': 'the finished roof to copy: slate cone, gold rim, pennant, lo-fi style'},
        description=STY + 'Repaint this flat guide as a finished tower roof, KEEPING ITS EXACT SHAPE: a dark slate-blue cone roof with a gold rim, sitting on a short dark blue stone band 64 pixels wide along the bottom, a thin pole with a small blue pennant on the tip. Transparent outside the shape.', no_background=True, seed=1))
