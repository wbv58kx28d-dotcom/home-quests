# Rarity frames (ART-REQUESTS-GEAR.md section 3): 48x48, a 4 px rim, the middle 40x40 transparent.
# Drawn by script so every frame has exactly the same shape and window. Pixel Lab's image edit was
# tried for the gem and flourishes (edit() and FIN below, results in cand/frame/), but at a 4 px rim
# it redrew the rim thinner and the pieces did not read, so they are hand-set stamps instead.
# Run from art-src/requests: python3 frames.py  (writes ../../art/icons/frame_*.png)
import sys, os, re, io, json, base64, time, colorsys
sys.path.insert(0, '..')
from pl import call
from PIL import Image
OUT = '../../art/icons'
RAR = [('normal', '#a7a3ad'), ('uncommon', '#4fc85a'), ('rare', '#4a9bf0'), ('epic', '#b77cf2'), ('legendary', '#ff8a2a')]
def shade(hexc, l):  # same hue and saturation, lightness l
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)); h, _, s = colorsys.rgb_to_hls(r, g, b)
    return tuple(round(c * 255) for c in colorsys.hls_to_rgb(h, l, s)) + (255,)
def rim(hexc, glow=False):
    im = Image.new('RGBA', (48, 48), (0, 0, 0, 0)); px = im.load()
    out, hi, mid, lo = shade(hexc, .14), shade(hexc, .80), shade(hexc, .58), shade(hexc, .36)
    o = 1 if glow else 0  # a glowing frame gives its outer ring to the glow
    for y in range(48):
        for x in range(48):
            d = min(x, y, 47 - x, 47 - y)
            cx, cy = min(x, 47 - x), min(y, 47 - y)
            if d > 3 or cx + cy < 2: continue  # the window, and the cut corners
            if glow and d == 0: px[x, y] = shade(hexc, .62)[:3] + (110,); continue
            if d == o or cx + cy == 2 + o: c = out
            elif d == 3: c = lo
            elif d == o + 1: c = hi if (y == d and x < 47 - d) or (x == d and y < 47 - d) else lo  # light from the upper left
            else: c = mid
            px[x, y] = c
    return im
def window(im):
    im = im.copy(); px = im.load()
    for y in range(4, 44):
        for x in range(4, 44): px[x, y] = (0, 0, 0, 0)
    return im
def b64(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
def edit(im, desc, seed):
    for _ in range(40):
        t = call('edit_image_pro_flash', dict(image_base64=b64(im), description=desc, seed=seed, no_background=True))
        t = t.get('result', t).get('content', [{}])[0].get('text', json.dumps(t))
        m = re.search(r'"?job_id"?:\s*"?([0-9a-f-]{36})', t)
        if m: break
        print('retry', t[:120]); time.sleep(20)
    jid = m.group(1)
    while True:
        time.sleep(10)
        r = call('get_image', dict(job_id=jid))['result']['content']
        img = [c for c in r if c['type'] == 'image']
        if img: return Image.open(io.BytesIO(base64.b64decode(img[0]['data']))).convert('RGBA')
        st = ' '.join(c.get('text', '') for c in r)
        if 'fail' in st.lower(): raise SystemExit(st[:300])
FIN = {
 'rare': 'Pixel art inventory slot frame: keep this exact square rim, its colour and the empty transparent middle. Add one small faceted blue gem set into the middle of the top edge of the rim.',
 'epic': 'Pixel art inventory slot frame: keep this exact square rim, its colour, the gem and the empty transparent middle. Add small ornate curled metal flourishes on the four corners of the rim.',
 'legendary': 'Pixel art inventory slot frame: keep this exact square rim, the gem, the corner flourishes and the empty transparent middle. Make it orange-gold and add a soft warm glow along the outer edge of the rim.',
}
def stamps(src):
    """Gem (top middle) and the four corner flourishes, cut from an edited frame."""
    g = src.crop((17, 0, 31, 7)); cs = [src.crop(b) for b in ((0, 0, 8, 8), (40, 0, 48, 8), (0, 40, 8, 48), (40, 40, 48, 48))]
    return g, cs
def recolour(im, hexc):
    im = im.copy(); px = im.load(); h = colorsys.rgb_to_hls(*(int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)))[0]
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a:
                _, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
                px[x, y] = tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, max(s, .55))) + (a,)
    return im
def keep_rim(base, add):
    """Lay the stamps on the rim, but only their drawn (non-white, opaque) pixels."""
    out = base.copy(); po = out.load(); pa = add.load()
    for y in range(48):
        for x in range(48):
            r, g, b, a = pa[x, y]
            if a > 200 and not (r > 235 and g > 235 and b > 235): po[x, y] = (r, g, b, 255)
    return window(out)
# Hand-set pixel stamps: o outline, h highlight, m mid, l low, w white glint.
GEM = ["  ooooo  ",
       " ohwhmlo ",
       "ohhmmmllo",
       " ommmllo ",
       "  omllo  ",
       "   olo   ",
       "    o    "]
CURL = ["oooo   ",
        "ohhmo  ",
        "ohwmlo ",
        "ohmlo  ",
        " olo   ",
        "  o    ",
        "       "]
def stamp(px, pat, x0, y0, c, fx=False, fy=False):
    pal = {'o': shade(c, .12), 'h': shade(c, .86), 'm': shade(c, .6), 'l': shade(c, .38), 'w': (255, 255, 255, 255)}
    H, W = len(pat), len(pat[0])
    for j, row in enumerate(pat):
        for i, ch in enumerate(row):
            if ch == ' ': continue
            x = x0 + (W - 1 - i if fx else i); y = y0 + (H - 1 - j if fy else j)
            px[x, y] = pal[ch]
if __name__ == '__main__':
    for name, c in RAR:
        im = rim(c, glow=name == 'legendary'); px = im.load()
        if name in ('epic', 'legendary'):
            stamp(px, CURL, 0, 0, c); stamp(px, CURL, 41, 0, c, fx=True)
            stamp(px, CURL, 0, 41, c, fy=True); stamp(px, CURL, 41, 41, c, fx=True, fy=True)
        im = window(im); px = im.load()
        # the gem hangs 3 px into the window, where icons keep a clear margin anyway
        if name in ('rare', 'epic', 'legendary'): stamp(px, GEM, 19, 0, c)
        im.save(f'{OUT}/frame_{name}.png'); print('wrote', name)
