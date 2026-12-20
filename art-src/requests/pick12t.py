# Pass 12b picks: the tower's outside (docs/ART-REQUESTS-TOWER.md section 4). Run from art-src/requests: python3 pick12t.py [sheet <kind>]
# Each section take is scored by how well it fills the guide's outline; the pick is then forced to the outline exactly:
# pixels outside it are cleared, holes inside it are filled from the nearest drawn pixel, and every colour is snapped to the lo-fi palette.
import sys, os, glob
sys.path.insert(0, '.')
from PIL import Image, ImageDraw
from tower12 import mask, W, H
PALC = sorted(set(Image.open('../lofi/palette.png').convert('RGB').getdata()))
def snap(c): return min(PALC, key=lambda p: (p[0]-c[0])**2*0.3 + (p[1]-c[1])**2*0.59 + (p[2]-c[2])**2*0.11)
def score(f, kind):
    im = Image.open(f).convert('RGBA'); a = im.getchannel('A').load(); m = mask(kind)
    if im.size != (W, H): return -1
    hit = sum(1 for y in range(H) for x in range(W) if (a[x, y] > 128) == bool(m[y][x]))
    return hit / (W * H)
def force(f, kind):
    im = Image.open(f).convert('RGBA'); px = im.load(); m = mask(kind)
    out = Image.new('RGBA', (W, H)); o = out.load()
    solid = [(x, y) for y in range(H) for x in range(W) if px[x, y][3] > 128 and m[y][x]]
    for y in range(H):
        for x in range(W):
            if not m[y][x]: continue
            if px[x, y][3] > 128: c = px[x, y][:3]
            else:  # nearest drawn pixel on the same row first, then anywhere
                row = [p for p in solid if p[1] == y]
                q = min(row or solid, key=lambda p: (p[0]-x)**2 + (p[1]-y)**2); c = px[q][:3]
            o[x, y] = snap(c) + (255,)
    return out
def ranked(key, kind):
    fs = sorted(glob.glob(f'cand/p12t/{key}/[0-9]*.png'))
    return sorted(fs, key=lambda f: -score(f, kind))
def sheet(kind, sd=1, n=8, out=None):
    rows = []
    for p in range(10):
        fs = ranked(f'z{p}_{kind}_s{sd}', kind)[:n]; rows.append(fs)
    c = Image.new('RGBA', (n * 70 + 20, 10 * 42), (40, 40, 48, 255)); d = ImageDraw.Draw(c)
    for p, fs in enumerate(rows):
        d.text((2, p * 42 + 14), str(p), fill='white')
        for i, f in enumerate(fs): c.alpha_composite(Image.open(f).convert('RGBA'), (16 + i * 70, p * 42 + 2))
    c.resize((c.width * 3, c.height * 3), Image.NEAREST).save(out or f'/tmp/v/t_{kind}.png')
if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[1] == 'sheet':
    sheet(sys.argv[2])
APICK = {0: 's1r', 1: 's2r', 2: 's1r', 3: 's1r', 4: 's1r', 5: 's2r', 6: 's1r', 7: 's1r', 8: 's1r', 9: 's1r'}  # the plain wall (a) take per part
def load_edit(f):
    # edits come back 64x40 with 2 clear rows on top (Pro Flash wants multiples of 4): crop them off
    im = Image.open(f).convert('RGBA')
    return im.crop((0, im.height - H, W, im.height))
def fit(im, kind):
    # force the exact outline and the lo-fi palette (see the note at the top)
    px = im.load(); m = mask(kind); out = Image.new('RGBA', (W, H)); o = out.load()
    solid = [(x, y) for y in range(H) for x in range(W) if px[x, y][3] > 128 and m[y][x]]
    for y in range(H):
        for x in range(W):
            if not m[y][x]: continue
            if px[x, y][3] > 128: c = px[x, y][:3]
            else:
                row = [p for p in solid if p[1] == y]
                q = min(row or solid, key=lambda p: (p[0]-x)**2 + (p[1]-y)**2); c = px[q][:3]
            o[x, y] = snap(c) + (255,)
    return out
# The lo-fi palette has no neutral grey, so a plain nearest-colour snap turns grey stone into patches from three ramps.
# Instead each part's stone is mapped onto one ramp of the palette by lightness (keeping its light and dark), and only the
# theme details (gold, leaves, flowers, lanterns: pixels whose hue is far from the stone's) are snapped to the nearest colour.
def _h(s): return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
RAMP = [  # light to dark, per part
 'f6ead2 ecd9b8 dcc29b c4a47c a5845f 7e6248',
 'f6ead2 d9a46c b87d4b 8f5a36 6a3f2a 4a2c24',
 'ffffff e4f1f7 b9dcef 8cc2e6 7a6a9e 4b4a7a',
 'ecd9b8 dcc29b c4a47c a5845f 7e6248 4a2c24',
 'e4f1f7 b9dcef 8cc2e6 6a9fd0 4f78ad 4b4a7a',
 '8cc2e6 6a9fd0 4f78ad 4b4a7a 2e2f52',
 'fbd3d8 f6c6a0 e89a8c c86a4a 8f5a36',
 'e4f1f7 b9dcef b27aa0 7a6a9e 4b4a7a 2e2f52',
 'b27aa0 7a6a9e 4b4a7a 2e2f52',
 '6a9fd0 4f78ad 4f78ad 4b4a7a 2e2f52',
]
NORM = {9}  # The Crown's royal blue sits between two ramp steps, so nearest-lightness turns it indigo like Star Walk: spread it instead
def lum(c): return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
def chrom(c):
    s = sum(c) + 1; return (c[0] / s, c[1] / s, c[2] / s)
def fit_ramp(im, kind, part, tol=0.045):
    import statistics
    px = im.load(); m = mask(kind); ramp = [_h(x) for x in RAMP[part].split()]
    base = fit_shape(im, kind); b = base.load()
    drum = [b[x, y][:3] for y in range(10, H) for x in range(12, W - 12) if b[x, y][3]]
    med = tuple(statistics.median(chrom(c)[i] for c in drum) for i in range(3))
    stone = lambda c: sum((chrom(c)[i] - med[i]) ** 2 for i in range(3)) ** 0.5 < tol
    ls = sorted(lum(b[x, y][:3]) for y in range(H) for x in range(W) if b[x, y][3] and stone(b[x, y][:3]))
    lo, hi = ls[len(ls) // 50], ls[-len(ls) // 50 - 1]
    out = Image.new('RGBA', (W, H)); o = out.load()
    for y in range(H):
        for x in range(W):
            c = b[x, y]
            if not c[3]: continue
            if stone(c[:3]):
                if part in NORM:  # spread the stone's own light-to-dark over the whole ramp
                    t = min(1, max(0, (hi - lum(c[:3])) / max(1, hi - lo))); o[x, y] = ramp[round(t * (len(ramp) - 1))] + (255,)
                else: o[x, y] = min(ramp, key=lambda r: abs(lum(r) - lum(c[:3]))) + (255,)  # the ramp colour nearest in lightness
            else: o[x, y] = snap(c[:3]) + (255,)
    return out
def fit_shape(im, kind):
    # the exact outline only, colours untouched
    px = im.load(); m = mask(kind); out = Image.new('RGBA', (W, H)); o = out.load()
    solid = [(x, y) for y in range(H) for x in range(W) if px[x, y][3] > 128 and m[y][x]]
    for y in range(H):
        for x in range(W):
            if not m[y][x]: continue
            if px[x, y][3] > 128: o[x, y] = px[x, y][:3] + (255,)
            else:
                row = [p for p in solid if p[1] == y]
                q = min(row or solid, key=lambda p: (p[0]-x)**2 + (p[1]-y)**2); o[x, y] = px[q][:3] + (255,)
    return out
PICK = {(3, 'guard'): 's2r'}  # 3_guard s1 left holes between its pilasters
REST = {'base': ('base_s1', 0), 'plate_guard': ('plate_guard_s1', 9), 'banner_ten': ('banner_ten_s1', 2), 'roof': ('roof_e1', 0)}
SKY = {'sky_1': 's2', 'sky_2': 's1', 'sky_3': 's1', 'sky_4': 's1'}  # their end rows already share one colour, so they join without a seam
def stud(diamond, lit):
    # 8x8 runner marks, drawn by hand in the palette (Pixel Lab's smallest canvas is 16)
    ramp = [_h(x) for x in ('f7d58a e9a25a c86a4a 8f5a36' if lit else 'b9dcef 7a6a9e 4b4a7a 2e2f52').split()]
    im = Image.new('RGBA', (8, 8)); px = im.load()
    for y in range(8):
        for x in range(8):
            dx, dy = x - 3.5, y - 3.5
            r = abs(dx) + abs(dy) if diamond else (dx * dx + dy * dy) ** 0.5
            R = 4.0 if diamond else 3.6
            if r > R: continue
            if r > R - 1.0: c = ramp[3]
            elif dx + dy < -2: c = ramp[0]
            elif dx + dy < 1: c = ramp[1]
            else: c = ramp[2]
            px[x, y] = c + (255,)
    return im
def snapimg(im):
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3] > 128: px[x, y] = snap(px[x, y][:3]) + (255,)
            else: px[x, y] = (0, 0, 0, 0)
    return im
def crop_to(im, w, h, bottom=True):
    # the take's own canvas is already w x h; keep it, just clean alpha
    assert im.size == (w, h), im.size; return im
if __name__ == '__main__' and len(sys.argv) == 1:
    os.makedirs('../../art/tower', exist_ok=True)
    for p in range(10):
        for k in ('a', 'b', 'c', 'guard', 'ten'):
            s = APICK[p] if k == 'a' else PICK.get((p, k), 's1r')
            fit_ramp(load_edit(f'cand/p12t/e{p}_{k}_{s}/00.png'), k, p).save(f'../../art/tower/z{p}_{k}.png')
    for k, (d, i) in REST.items(): snapimg(Image.open(f'cand/p12t/{d}/{i:02d}.png')).save(f'../../art/tower/{k}.png')
    for k, s in SKY.items(): Image.open(f'cand/p12t/{k}_{s}/00.png').convert('RGB').save(f'../../art/tower/{k}.png')
    for dia in (0, 1):
        for lit in (0, 1): stud(dia, lit).save(f"../../art/tower/stud{'_guard' if dia else ''}{'_lit' if lit else ''}.png")
    print('wrote', len(os.listdir('../../art/tower')))
