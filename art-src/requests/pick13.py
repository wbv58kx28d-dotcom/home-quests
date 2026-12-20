# Pass 13 picks: the app icon variations (docs/ART-REQUESTS-APPICON.md). Run from art-src/requests: python3 pick13.py [sheetdir]
# Takes with a grey frame round the picture (a4_s2, b1_s1) and a near-black frame (all of a3_s2) were dropped. Writes art-src/appicon/<k>.png (128x128, opaque)
# and a home-screen check: all eight with iOS-style rounded corners at phone size, on a light and a dark wallpaper.
import sys
from PIL import Image, ImageDraw
PICK2 = {'b3a': 's1/02', 'b3b': 's1/00', 'b3c': 's1/00', 'b3d': 's1/00'}  # Josh's B3, four variations (2026-12-20)
PICK = {'a1': 's2/03', 'a2': 's1/03', 'a3': 's1/03', 'a4': 's1/01', 'b1': 's2/01', 'b2': 's2/02', 'b3': 's2/00', 'b4': 's1/00'}
def edges(im):
    # some takes have a 1-2 px dark line along an edge: replace an edge line that differs a lot from the line 2 px in
    im = im.copy(); W = im.width
    for side in ('top', 'bottom', 'left', 'right'):
        def line(d):
            box = {'top': (0, d, W, d + 1), 'bottom': (0, W - 1 - d, W, W - d), 'left': (d, 0, d + 1, W), 'right': (W - 1 - d, 0, W - d, W)}[side]
            return box, im.crop(box)
        _, ref = line(2)
        for d in (1, 0):
            box, l = line(d)
            diff = sum(abs(a - b) for p, q in zip(l.getdata(), ref.getdata()) for a, b in zip(p, q)) / (3 * W)
            if diff > 40: im.paste(ref, box[:2])
    return im
def rounded(im, size):
    im = im.resize((size, size), Image.NEAREST if size % 128 == 0 else Image.LANCZOS)
    m = Image.new('L', (size * 4, size * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius=int(size * 4 * 0.225), fill=255)
    out = Image.new('RGBA', (size, size)); out.paste(im, (0, 0), m.resize((size, size), Image.LANCZOS)); return out
if __name__ == '__main__':
    ims = {}
    for k, v in PICK.items():
        s, i = v.split('/'); im = Image.open(f'cand/p13/{k}_{s}/{i}.png').convert('RGB')
        assert im.size == (128, 128); im = edges(im); im.save(f'../appicon/{k}.png'); ims[k] = im
    if len(sys.argv) > 1 and sys.argv[1] == 'b3':
        # the four B3 variations next to the original B3
        ims = {'b3': Image.open('../appicon/b3.png').convert('RGB')}
        for k, v in PICK2.items():
            s, i = v.split('/'); im = edges(Image.open(f'cand/p13/{k}_{s}/{i}.png').convert('RGB')); im.save(f'../appicon/{k}.png'); ims[k] = im
        sys.argv = sys.argv[1:]
    if len(sys.argv) > 1 and sys.argv[1] != 'export':
        S, G = 120, 54  # 60 pt icons at 2x
        n_ = len(ims); cols = 4 if n_ == 8 else n_; W = cols * S + (cols + 1) * G
        rows = (n_ + cols - 1) // cols; c = Image.new('RGB', (2 * W, rows * (S + 50) + G), 'white'); d = ImageDraw.Draw(c)
        for side, top, bot in ((0, (176, 210, 236), (238, 222, 205)), (1, (22, 24, 40), (48, 30, 52))):
            for y in range(c.height):
                t = y / c.height; d.line((side * W, y, side * W + W - 1, y), fill=tuple(int(top[j] * (1 - t) + bot[j] * t) for j in range(3)))
            for n, (k, im) in enumerate(ims.items()):
                x = side * W + G + (n % cols) * (S + G); y = G // 2 + (n // cols) * (S + 50)
                c.paste(rounded(im, S), (x, y), rounded(im, S))
                d.text((x + S // 2 - 6, y + S + 8), k, fill='black' if side == 0 else 'white')
        c.save(f'{sys.argv[1]}/home-screen.png')
        big = Image.new('RGB', (n_ * 260 + 20, 280), (30, 30, 34))
        for n, im in enumerate(ims.values()): big.paste(im.resize((256, 256), Image.NEAREST), (10 + n * 260, 12))
        big.save(f'{sys.argv[1]}/icons-2x.png')
# The final icon (Josh, 2026-12-20): B3b with B3a's compass-star badge and a softer sun, an edit of b3b (take b3e_s2).
FINAL = 'b3e_s2/00'
def pad(im, size):
    # grow the canvas by repeating the edge rows and columns outward, so the sky runs to every edge
    o = (size - im.width) // 2; out = Image.new('RGB', (size, size)); out.paste(im, (o, o)); W = im.width
    for x in range(size):
        sx = min(W - 1, max(0, x - o))
        for y in range(size):
            sy = min(W - 1, max(0, y - o))
            if not (o <= x < o + W and o <= y < o + W): out.putpixel((x, y), im.getpixel((sx, sy)))
    return out
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'export':
    im = edges(Image.open(f'cand/p13/{FINAL}.png').convert('RGB')); im.save('../appicon/b3e.png'); im.save('../appicon/final.png')
    A = '../../art/app/'
    im.resize((512, 512), Image.NEAREST).save(A + 'icon-512.png')
    # 180 and 192 are nearest-neighbour scales (1.4x, 1.5x): padding with repeated edges streaked the sun's glow, and the shield got small
    im.resize((192, 192), Image.NEAREST).save(A + 'icon-192.png')
    im.resize((180, 180), Image.NEAREST).save(A + 'apple-touch-icon.png')
    im.resize((32, 32), Image.BOX).save(A + 'favicon-32.png')
    print('exported', FINAL)
