# Lo-fi sill room + skies from pass 11 takes (called by pick11.py room).
# Room: take sill_room_s1, drop two brick courses (rows 97-116) so the window ends above y 128,
# rebuild the sill full width (rows 146-170 of the take, sampled to 17 rows, columns mirror-tiled from the middle),
# then a darker wall strip and the cupboard top below. Glass (#ff00ff) keyed out.
# Skies: one tree sprite (cand tree 01) laid into all four at the same spot, darker at sunset and night.
from PIL import Image
O = '../../art/lofi/'
def mirror_cols(row_im, x0, x1, W=320):
    out = Image.new('RGBA', (W, row_im.height)); w = x1 - x0
    for x in range(W):
        k = (x - x0) % (2 * w); sx = x0 + (k if k < w else 2 * w - 1 - k)
        out.paste(row_im.crop((sx, 0, sx + 1, row_im.height)), (x, 0))
    return out
def rows(im, ys):
    out = Image.new('RGBA', (im.width, len(ys)))
    for i, y in enumerate(ys): out.paste(im.crop((0, y, im.width, y + 1)), (0, i))
    return out
WOOD = [(246, 234, 210), (236, 217, 184), (220, 194, 155), (196, 164, 124), (165, 132, 95), (126, 98, 72)]  # cream ramp
def darker(im, steps=1):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y][:3]
            if c in WOOD: px[x, y] = WOOD[min(len(WOOD) - 1, WOOD.index(c) + steps)] + (255,)
    return im
def room():
    s = Image.open('cand/p11/sill_room_s1/00.png').convert('RGBA')
    top = rows(s, [y for y in range(0, 146) if not 97 <= y <= 116])      # 126 rows: y 0-125
    sill_src = rows(s, [146, 147, 149, 151, 153, 155, 157, 159, 161, 162, 163, 164, 166, 168, 169, 170, 171])  # 17 rows: y 126-142
    sill = mirror_cols(sill_src, 70, 250)
    wall = darker(mirror_cols(rows(s, list(range(97, 124))), 262, 318), 3)   # y 143-169: plain brick in the sill's shade
    cup = mirror_cols(rows(s, [169, 170, 171, 172, 174, 175, 176, 177, 178, 179]), 70, 250)  # y 170-179: cupboard top
    R = Image.new('RGBA', (320, 180)); R.paste(top, (0, 0)); R.paste(sill, (0, 126)); R.paste(wall, (0, 143)); R.paste(cup, (0, 170))
    px = R.load()
    for y in range(180):
        for x in range(320):
            r, g, b, a = px[x, y]
            if r > 170 and b > 170 and g < 140 or (r > 200 and b > 150 and g < 100) or ((r, g, b) == (224, 122, 143) and 70 <= x < 250 and y < 126): px[x, y] = (0, 0, 0, 0)
    return R
def tone(im, ramp):
    """Map the tree by brightness onto a darker ramp (dark first)."""
    im = im.copy(); px = im.load(); n = len(ramp)
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a: L = (r * 3 + g * 4 + b) / 8 / 256; px[x, y] = ramp[min(n - 1, int(L * n * 1.25))] + (255,)
    return im
def fix_edges(sk):
    """The takes leave thin frames at the edges: copy the nearest clean column/row over them."""
    px = sk.load(); W, H = sk.size
    for x in range(6): 
        for y in range(H): px[x, y] = px[6, y]; px[W - 1 - x, y] = px[W - 7, y]
    for y in range(3):
        for x in range(W): px[x, y] = px[x, 3]
    return sk
def skies():
    tree = Image.open('cand/p11/tree/01.png').convert('RGBA'); tree = tree.crop(tree.getchannel('A').getbbox())
    out = {}
    for k in ('sky_morning', 'sky_day', 'sky_sunset', 'sky_night'):
        sk = fix_edges(Image.open(f'cand/p11/{k}/00.png').convert('RGBA'))
        if k == 'sky_night':  # drop flat sky rows so the far ground and house lights sit just above the sill
            sk = rows(sk, [y for y in range(180) if not 95 <= y < 142] + [179] * 47)
            px = sk.load()
            for y in range(100, 180):  # far ground: the take used dark wood brown, make it the night ramp's darkest
                for x in range(320):
                    if px[x, y][:3] in ((51, 32, 31), (106, 63, 42)): px[x, y] = (46, 47, 82, 255)
                    elif px[x, y][:3] in ((247, 213, 138), (217, 164, 108), (233, 162, 90)): px[x, y] = (46, 47, 82, 255)
            for lx, ly in ((96, 113), (140, 115), (147, 116), (171, 114)):  # faraway warm house lights inside the window
                for dx in (0, 1):
                    px[lx + dx, ly] = (247, 213, 138, 255); px[lx + dx, ly + 1] = (233, 162, 90, 255)
        t = tree
        if k == 'sky_sunset': t = tone(tree, [(46, 47, 82), (46, 47, 82), (75, 74, 122), (122, 106, 158)])
        if k == 'sky_night': t = tone(tree, [(46, 47, 82), (46, 47, 82), (75, 74, 122)])
        sk.alpha_composite(t, (250 - t.width, 128 - t.height + 18))
        out[k] = sk
    return out
def main(snap):
    snap(room()).save(O + 'sill_room.png')
    for k, sk in skies().items(): snap(sk, opaque=True).save(O + k + '.png')
    print('room + skies')
