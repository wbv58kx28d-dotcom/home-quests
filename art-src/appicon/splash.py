# Sign-in splash art (option B, 2026-12-21), built from the final app icon:
#   art/app/crest.png        the shield + sword cut out of art-src/appicon/final.png
#   art/app/splash-tall.png  stand-in pixel sunset for portrait screens (icon palette)
#   art/app/splash-wide.png  the same for landscape screens
# The skies are code-drawn stand-ins until Pixel Lab paints them (docs/ART-REQUESTS-APPICON.md "Sign-in sky").
# Run from the repo root: python3 art-src/appicon/splash.py
from PIL import Image, ImageDraw
from collections import deque
import random

ic = Image.open('art-src/appicon/final.png').convert('RGB')
w, h = ic.size
px = ic.load()

# crest: flood the sky in from the edges; sky pixels are bright and warm (red > blue), the dark outline,
# the steel blade and the blue shield stop the fill
seen = [[False] * w for _ in range(h)]
q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
while q:
    x, y = q.popleft()
    if not (0 <= x < w and 0 <= y < h) or seen[y][x]:
        continue
    c = px[x, y]
    if 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] < 75 or c[0] < c[2] + 10:
        continue
    seen[y][x] = True
    q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
crest = Image.new('RGBA', (w, h))
o = crest.load()
for y in range(h):
    for x in range(w):
        if not seen[y][x]:
            o[x, y] = px[x, y] + (255,)
crest.crop(crest.getbbox()).save('art/app/crest.png')

# sky: the icon's mauve-to-orange sunset in 8-row bands, a stepped sun glow, pixel clouds and sparkles
K = [(0, (145, 83, 121)), (0.2, (179, 95, 105)), (0.45, (222, 115, 84)), (0.65, (243, 132, 78)), (1, (249, 172, 76))]
def lerp(t):
    for (a, ca), (b, cb) in zip(K, K[1:]):
        if t <= b:
            u = (t - a) / (b - a)
            return tuple(int(ca[i] + (cb[i] - ca[i]) * u) for i in range(3))
col = [lerp((y // 8 * 8 + 4) / 128) for y in range(128)]

def sky(W, H, seed):
    random.seed(seed)
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=col[min(127, int(y / H * 128))])
    s = min(W, H * 0.5)
    cx, cy = W // 2, int(H * 0.80)
    for f, c in [(0.42, (246, 156, 92)), (0.33, (248, 172, 104)), (0.25, (250, 188, 118)), (0.18, (252, 204, 136))]:
        r = int(s * f)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
    def cloud(x, y, cw):
        d.rectangle([x, y + 4, x + cw, y + 7], fill=(226, 120, 128))
        d.rectangle([x + 3, y + 2, x + cw - 6, y + 4], fill=(240, 150, 150))
        d.rectangle([x + cw // 3, y, x + 2 * cw // 3, y + 2], fill=(240, 150, 150))
        d.rectangle([x + 2, y + 7, x + cw - 2, y + 8], fill=(200, 100, 120))
    for fx, fy, cw in [(0.62, 0.10, 26), (-0.04, 0.30, 22), (0.70, 0.42, 18), (0.10, 0.58, 14)]:
        cloud(int(fx * W), int(fy * H), cw)
    for _ in range(int(W * H / 700)):
        d.point((random.randrange(W), random.randrange(int(H * 0.75))), fill=(255, 226, 170))
    return im

sky(100, 200, 2).save('art/app/splash-tall.png')
sky(220, 150, 3).save('art/app/splash-wide.png')
