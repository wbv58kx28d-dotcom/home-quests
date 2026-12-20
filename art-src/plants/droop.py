"""Thirsty and sick copies of every plant picture (docs/plans/39-plant-nursery.md, "A plant nobody waters").

No drooping plant was drawn: this bends each delivered picture over, presses it down and shifts its colours.
Whole pixels only, no smoothing, so it stays pixel art.

  art/plants/<name>.png            the delivered picture (32x40, or 48x64 for heartwood_4)
  art/plants/dry/<name>_t.png      thirsty: leaning, a little lower, greens toward yellow
  art/plants/dry/<name>_s.png      sick: leaning further, lower, pale
  art/plants/dry/<kind>_leaves.png the fallen leaves overlay (fallen_leaves.png) in that kind's leaf colour,
                                   laid over the pot of a sick plant
  art-src/plants/droop-check.png   every kind, every size: well, thirsty, sick, side by side (look at it)

Run from the repo root after plant art changes:  python3 art-src/plants/droop.py
The lo-fi windowsill set (48x64 plants, docs/ART-REQUESTS-LOFI-SILL.md):  python3 art-src/plants/droop.py art/lofi
  (same outputs under art/lofi/dry/, check sheet art-src/plants/droop-check-lofi.png)
Needs Pillow only. A kind that bends badly gets its own numbers in BEND below.
"""
import colorsys
import glob
import os
import sys

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PLANTS = os.path.join(ROOT, 'art', 'plants')
SRC = os.path.join(ROOT, sys.argv[1]) if len(sys.argv) > 1 else PLANTS
LOFI = SRC != PLANTS
OUT = os.path.join(SRC, 'dry')
SKIP = {'fallen_leaves', 'thirsty', 'sick'}

# (lean, height) for thirsty and for sick. lean: how far the top slides sideways, as a share of the plant's
# height. height: how tall it stays. Stiff plants lean less and sink less.
SOFT = ((0.22, 0.86), (0.36, 0.72))
STIFF = ((0.10, 0.92), (0.18, 0.82))
BEND = {
    'snake': STIFF,
    'aloe': STIFF,
    'succulent': STIFF,
    'pine': STIFF,
    'heartwood': STIFF,
    'fiddle': ((0.14, 0.90), (0.24, 0.78)),
    'rubber': ((0.14, 0.90), (0.24, 0.78)),
    'pearls': ((0.08, 0.90), (0.14, 0.80)),  # it hangs already: mostly colour
}


def tint(px, sick):
    """One pixel's colour: greens toward yellow (thirsty) or pale straw (sick); flowers fade; outlines stay."""
    r, g, b, a = px
    if a == 0:
        return px
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if v < 0.22:  # the dark outline
        return px
    deg = h * 360
    if 60 <= deg <= 185:  # leaf greens, blue-greens
        target = 52 if sick else 62
        k = 0.8 if sick else 0.6
        deg = deg + (target - deg) * k
        s *= 0.5 if sick else 0.85
        v = min(1, v * (1.12 if sick else 1.0))
    else:  # flowers, trunks, pots of colour
        s *= 0.55 if sick else 0.8
        v *= 0.92 if sick else 0.97
    r2, g2, b2 = colorsys.hsv_to_rgb(deg / 360, max(0, min(1, s)), max(0, min(1, v)))
    return (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)


def droop(im, lean, tall, sick):
    """Bend a plant to the right, more the higher up, and press it down. The base row stays where it is."""
    im = im.convert('RGBA')
    w, h = im.size
    box = im.getbbox()
    if not box:
        return im
    top = box[1]
    ph = h - top  # the plant's height, from its top to the base row
    # press down: nearest row, anchored at the bottom
    nh = max(1, round(ph * tall))
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    src = im.load()
    dst = out.load()
    for j in range(nh):  # j = rows above the base, 0 at the bottom
        sy = h - 1 - min(ph - 1, int(j / tall))
        t = j / max(1, nh - 1)
        dx = round(lean * nh * t * t)  # the lean grows with the square of the height: a curve, not a slant
        y = h - 1 - j
        for x in range(w):
            p = src[x, sy]
            if p[3] == 0:
                continue
            nx = min(w - 1, x + dx)  # whatever would leave the canvas piles at the edge (3 px were left clear)
            dst[nx, y] = tint(p, sick)
    return out


def leaf_colour(im):
    """The middle green of a picture: what its fallen leaves are tinted to."""
    greens = []
    raw = im.convert('RGBA').tobytes()
    for i in range(0, len(raw), 4):
        r, g, b, a = raw[i : i + 4]
        if a < 200:
            continue
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if 60 <= h * 360 <= 185 and v > 0.3 and s > 0.2:
            greens.append((v, (r, g, b)))
    if not greens:
        return (120, 150, 70)
    greens.sort()
    return greens[len(greens) // 2][1]


def leaves(base, colour):
    """fallen_leaves.png with its greens moved to this kind's leaf colour, a little yellowed."""
    th, ts, tv = colorsys.rgb_to_hsv(*(c / 255 for c in colour))
    th = (th * 360 + (58 - th * 360) * 0.45) / 360
    out = base.convert('RGBA').copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if v < 0.22:
                continue
            r2, g2, b2 = colorsys.hsv_to_rgb(th, min(1, ts * 0.9), v)
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    names = sorted(
        os.path.splitext(os.path.basename(f))[0]
        for f in glob.glob(os.path.join(SRC, '*.png'))
        if not os.path.basename(f).startswith('pot_')
    )
    names = [n for n in names if n not in SKIP and (n == 'sprout' or n.rsplit('_', 1)[-1] in ('2', '3', '4'))]
    fallen = Image.open(os.path.join(PLANTS, 'fallen_leaves.png'))
    if LOFI:  # the sill pots are 40 wide: the leaves a little wider, whole pixels
        fallen = fallen.resize((40, 15), Image.NEAREST)
    rows = []
    kinds = {}
    for n in names:
        im = Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')
        kind = n.rsplit('_', 1)[0] if n != 'sprout' else 'sprout'
        (tl, th), (sl, sh) = BEND.get(kind, SOFT)
        t = droop(im, tl, th, False)
        s = droop(im, sl, sh, True)
        t.save(os.path.join(OUT, n + '_t.png'))
        s.save(os.path.join(OUT, n + '_s.png'))
        rows.append((n, im, t, s))
        if n.endswith('_4'):
            kinds[kind] = leaf_colour(im)
    for kind, col in kinds.items():
        leaves(fallen, col).save(os.path.join(OUT, kind + '_leaves.png'))
    # the check sheet: a kind a row, its sizes across, each as well | thirsty | sick over a clay pot
    pot = Image.open(os.path.join(SRC, 'pot_clay.png')).convert('RGBA')
    sx, sy = (20, 12) if LOFI else (16, 6)  # where the plant's bottom centre stands on the pot
    by = {}
    for n, im, t, s in rows:
        by.setdefault(n.rsplit('_', 1)[0] if n != 'sprout' else 'sprout', []).append((n, im, t, s))
    cw, chh = (60, 100) if LOFI else (50, 84)
    sheet = Image.new('RGBA', (cw * 9 + 8, chh * len(by) + 8), (58, 54, 66, 255))
    for r, (kind, lst) in enumerate(sorted(by.items())):
        for c, (n, im, t, s) in enumerate(lst):
            for k, pic in enumerate((im, t, s)):
                x = 4 + (c * 3 + k) * cw + (cw - pot.width) // 2
                y = 4 + r * chh + chh - pot.height - 2
                if not LOFI:
                    sheet.alpha_composite(pot, (x, y))
                sheet.alpha_composite(pic, (x + sx - pic.width // 2, y + sy - pic.height))
                if LOFI:  # the sill pots have a rim in front of the stem
                    sheet.alpha_composite(pot, (x, y))
                if k == 2 and kind in kinds:  # the leaves fall once it is sick
                    sheet.alpha_composite(Image.open(os.path.join(OUT, kind + '_leaves.png')), (x, y + (pot.height - 13 if LOFI else 12)))
    sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'droop-check-lofi.png' if LOFI else 'droop-check.png'))
    print(f'{len(rows)} pictures, {len(kinds)} leaf overlays -> {os.path.relpath(OUT, ROOT)}')


if __name__ == '__main__':
    sys.exit(main())
