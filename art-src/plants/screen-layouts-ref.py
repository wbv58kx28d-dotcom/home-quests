# Layout examples for the My plants screen art request (camera P1: front view, from a little above).
# Scene 192x256 art px. Stand-in wall, boards and window are drawn here; the real ones come from Pixel Lab.
import random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
R = '/home/user/home-quests/'
S = 3
W, H = 192, 256
def im(p): return Image.open(R + p).convert('RGBA')
def potted(kind, stage, pot):
    b = Image.new('RGBA', (32, 58), (0, 0, 0, 0))
    b.alpha_composite(im(f'art/plants/pot_{pot}.png'), (0, 34))
    b.alpha_composite(im(f'art/plants/{"sprout" if stage == 1 else f"{kind}_{stage}"}.png'), (0, 0))
    return b
P = [('succulent', 4, 'clay'), ('monstera', 4, 'glazed'), ('sunflower', 4, 'painted'), ('pearls', 4, 'carved'),
     ('snake', 4, 'clay'), ('peacelily', 4, 'glazed'), ('fiddle', 3, 'painted'), ('daisy', 1, 'clay'), ('aloe', 4, 'carved')]
def mix(a, b, t): return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3)) + (255,)
TOP, LITE, FRONT, DARK = (150, 94, 58, 255), (196, 134, 84, 255), (108, 62, 38, 255), (58, 32, 22, 255)
WALL, SHADE = (242, 170, 100, 255), (150, 88, 84, 255)
def darken(c, mask, col, t): c.paste(Image.blend(c, Image.new('RGBA', c.size, col), t), (0, 0), mask)
def wall():
    c = Image.new('RGBA', (W, H), WALL); rnd = random.Random(4); px = c.load()
    for _ in range(800):
        x, y = rnd.randrange(0, W - 3), rnd.randrange(0, H); col = rnd.choice([(230, 154, 88), (250, 186, 116)])
        for i in range(rnd.choice([1, 1, 2, 3])): px[x + i, y] = mix(px[x + i, y], col, 0.5)
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(70, 0), (W, 0), (W, 120)], fill=255)
    darken(c, m, SHADE, 0.7)
    return c
def board(c, x, y, w, seed):
    """board picture w x 32: top face rows 0-8, front edge rows 9-14, brackets below. Pots stand on row 5."""
    d = ImageDraw.Draw(c); rnd = random.Random(seed)
    d.rectangle([x, y, x + w - 1, y + 8], fill=TOP)
    for i in range(1, 9, 2):
        xx = x + rnd.randrange(0, 8)
        while xx < x + w - 4:
            L = rnd.randrange(8, 26); d.line([(xx, y + i), (min(xx + L, x + w - 2), y + i)], fill=mix(TOP, DARK, rnd.choice([0.12, 0.22])))
            xx += L + rnd.randrange(3, 12)
    d.line([(x, y), (x + w - 1, y)], fill=mix(TOP, DARK, 0.45))
    d.rectangle([x, y + 9, x + w - 1, y + 14], fill=FRONT)
    d.line([(x, y + 9), (x + w - 1, y + 9)], fill=LITE); d.line([(x, y + 14), (x + w - 1, y + 14)], fill=DARK)
    for bx in ([x + 14, x + w - 18] if w > 70 else [x + w // 2 - 2]):
        d.rectangle([bx, y + 15, bx + 3, y + 27], fill=FRONT); d.line([(bx, y + 15), (bx, y + 27)], fill=LITE); d.line([(bx + 3, y + 15), (bx + 3, y + 27)], fill=DARK)
def window(c, x, y):
    """window picture 112x120: frame 96 wide, sill 112 wide (top face rows 100-108, front 109-114)"""
    d = ImageDraw.Draw(c)
    fx = x + 8
    d.rectangle([fx, y, fx + 95, y + 100], fill=FRONT); d.rectangle([fx + 1, y + 1, fx + 94, y + 99], outline=LITE)
    for gx in range(2):
        for gy in range(2):
            px0, py0 = fx + 6 + gx * 43, y + 6 + gy * 47
            d.rectangle([px0, py0, px0 + 40, py0 + 43], fill=(255, 214, 150, 255))
            d.rectangle([px0, py0 + (26 if gy else 60), px0 + 40, py0 + 43], fill=(232, 150, 110, 255)) if gy else None
            if gy:
                d.polygon([(px0, py0 + 43), (px0, py0 + 30), (px0 + 14, py0 + 22), (px0 + 28, py0 + 32), (px0 + 40, py0 + 26), (px0 + 40, py0 + 43)], fill=(126, 120, 96, 255))
            else:
                d.ellipse([px0 + 22, py0 + 20, px0 + 34, py0 + 32], fill=(255, 240, 200, 255)) if gx else None
            d.rectangle([px0, py0, px0 + 40, py0 + 43], outline=DARK)
    d.rectangle([x, y + 100, x + 111, y + 108], fill=TOP); d.line([(x, y + 100), (x + 111, y + 100)], fill=mix(TOP, DARK, 0.45))
    d.rectangle([x, y + 109, x + 111, y + 114], fill=FRONT); d.line([(x, y + 109), (x + 111, y + 109)], fill=LITE); d.line([(x, y + 114), (x + 111, y + 114)], fill=DARK)
def floor(c):
    d = ImageDraw.Draw(c)
    d.rectangle([0, H - 24, W, H - 19], fill=FRONT); d.line([(0, H - 24), (W, H - 24)], fill=LITE)
    d.rectangle([0, H - 18, W, H], fill=(126, 78, 46, 255))
    for x in range(-10, W, 30): d.line([(x, H - 18), (x, H)], fill=(96, 58, 34, 255))

def scene(pieces, name, title):
    """pieces: ('board', x, y, w) | ('window', x, y) | ('floor',). A board's plant places: every 50 px,
    first one 32 px in (board_1: its middle), feet on the board's row 5."""
    c = wall(); places = []; under = Image.new('L', (W, H), 0); ud = ImageDraw.Draw(under); tops = []
    for i, p in enumerate(pieces):
        if p[0] == 'board':
            _, x, y, w = p
            n = {64: 1, 116: 2, 168: 3}[w]
            places += [(x + (32 if n == 1 else 34) + k * 50, y + 5, y) for k in range(n)]
            ud.rectangle([x + 3, y + 15, x + w + 2, y + 24], fill=255); tops.append((x, y, w))
        if p[0] == 'window':
            _, x, y = p
            places += [(x + 30, y + 105, y + 100), (x + 82, y + 105, y + 100)]
            ud.rectangle([x + 3, y + 115, x + 114, y + 124], fill=255); tops.append((x, y + 100, 112))
    # shadows: light from the upper left and in front, so a plant's shadow lands on the wall to its right and
    # a little lower, and stops where the wall meets the board. Soft outer edge, firmer core.
    core = Image.new('L', (W, H), 0)
    for k, (cx, fy, back) in enumerate(places):
        p = potted(*P[k % len(P)])
        a = p.getchannel('A').point(lambda v: 255 if v > 40 else 0)
        lay = Image.new('L', (W, H), 0); lay.paste(255, (cx - 16 + 8, fy - 55 + 3), a)
        ImageDraw.Draw(lay).rectangle([0, back, W, H], fill=0)
        core = ImageChops.lighter(core, lay)
    soft = core.filter(ImageFilter.MaxFilter(5))
    darken(c, under, (70, 36, 44, 255), 0.3)
    darken(c, soft, (96, 52, 60, 255), 0.16)
    darken(c, core, (96, 52, 60, 255), 0.26)
    for i, p in enumerate(pieces):
        if p[0] == 'board': board(c, p[1], p[2], p[3], 30 + i)
        if p[0] == 'window': window(c, p[1], p[2])
        if p[0] == 'floor': floor(c)
    cm = Image.new('L', (W, H), 0); cd = ImageDraw.Draw(cm)
    for cx, fy, back in places: cd.ellipse([cx - 9, fy - 2, cx + 19, fy + 2], fill=255)
    tm = Image.new('L', (W, H), 0)
    for x, y, w in tops: ImageDraw.Draw(tm).rectangle([x, y + 1, x + w - 1, y + 8], fill=255)
    darken(c, ImageChops.multiply(cm, tm), (30, 14, 8, 255), 0.38)
    for k, (cx, fy, back) in enumerate(places): c.alpha_composite(potted(*P[k % len(P)]), (cx - 16, fy - 55))
    big = c.resize((W * S, H * S), Image.NEAREST).convert('RGB')
    out = Image.new('RGB', (big.width, big.height + 40), (28, 28, 34)); out.paste(big, (0, 40))
    ImageDraw.Draw(out).text((10, 8), title, fill=(255, 214, 120), font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 19))
    return out
outs = [
    scene([('board', 12, 62, 168), ('board', 12, 140, 168), ('board', 12, 218, 168)], 'L1', 'Three long shelves (9)'),
    scene([('window', 40, 8), ('board', 12, 196, 168), ('floor',)], 'L2', 'Window sill + a shelf (5)'),
    scene([('board', 6, 60, 116), ('board', 122, 100, 64), ('board', 70, 150, 116), ('board', 6, 200, 64), ('board', 70, 226, 116)], 'L3', 'Staggered boards (8)'),
]
sheet = Image.new('RGB', (sum(o.width for o in outs) + 48, outs[0].height), (28, 28, 34)); x = 0
for o in outs: sheet.paste(o, (x, 0)); x += o.width + 24
sheet.save(sys.argv[1]); print(sheet.size)
