# Pet atlas: colour masks + one sheet for the game (docs/PETS.md, art list B and C).
# Every stage sprite was made in one reference palette: orange body, cream second zone, teal accent.
# This cuts those three zones by colour into a mask (red, green, blue) and packs body + mask for each
# kind and stage into ../../art/pets.png. ../../art/pets.json (PET_ART) holds the cell size, the layout and
# each sprite's reference colours (hue, saturation, lightness per zone), which pets.js recolours from.
# Run from this folder: python3 atlas.py   (needs numpy, scipy, pillow). PREVIEW=1 also writes /tmp/pet-masks.png.
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

KINDS = ['dragon', 'wolf', 'cat']
STAGES = 5
W = H = 80
ZONES = ['body', 'second', 'accent']
# where the creature is in each stage 0 sprite (x0, y0, x1, y1); the rest is nest, log or basket
BOX0 = {'dragon': (16, 12, 62, 58), 'wolf': (33, 33, 57, 66), 'cat': (23, 24, 49, 41)}


def hls(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    l, d = (mx + mn) / 2, mx - mn
    dd = np.maximum(d, 1e-6)
    s = np.where(d == 0, 0, np.where(l > .5, d / np.maximum(1e-6, 2 - mx - mn), d / np.maximum(1e-6, mx + mn)))
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return np.where(d == 0, 0, h), l, s


def cut(a, stage, kind):
    A = a[..., 3] > 0
    h, l, s = hls(a)
    warm = A & (h >= 4) & (h <= 40)
    body = warm & (s >= .3) & (l >= .13) & (l < .6)
    second = A & ~body & (h >= 14) & (h <= 58) & (l >= .58) & (s >= .18)
    accent = A & (h >= 150) & (h <= 215) & (s >= .15) & (l >= .1)
    if stage == 0:
        # the egg's nest, the log and the basket stay as drawn: only the egg, or the face peeking out, recolours
        x0, y0, x1, y1 = BOX0[kind]
        keep = np.zeros_like(A)
        keep[y0:y1, x0:x1] = True
        body, second, accent = body & keep, second & keep, accent & keep
    # drop single specks
    out = []
    for m in (body, second, accent):
        lab, n = ndimage.label(m, np.ones((3, 3)))
        if n:
            sz = ndimage.sum(m, lab, range(1, n + 1))
            m = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 2])
        out.append(m)
    return out, (h, l, s)


def ref(m, hl):
    h, l, s = hl
    if not m.any():
        return None
    w = s[m] + 1e-3
    a = np.radians(h[m])
    hue = float(np.degrees(np.arctan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)
    return [round(hue, 2), round(float(s[m].mean()), 3), round(float(l[m].mean()), 3)]


sheet = Image.new('RGBA', (2 * STAGES * W, len(KINDS) * H), (0, 0, 0, 0))
refs = {}
prev = []
for r, k in enumerate(KINDS):
    refs[k] = []
    for st in range(STAGES):
        im = Image.open(f'{k}_{st}.png').convert('RGBA')
        assert im.size == (W, H), (k, st, im.size)
        a = np.asarray(im).astype(float) / 255
        zones, hl = cut(a, st, k)
        mask = np.zeros((H, W, 4), np.uint8)
        for i, m in enumerate(zones):
            mask[..., i] = m * 255
        mask[..., 3] = np.asarray(im)[..., 3] > 0
        mask[..., 3] *= 255
        sheet.paste(im, (st * W, r * H))
        sheet.paste(Image.fromarray(mask), ((STAGES + st) * W, r * H))
        refs[k].append({z: ref(m, hl) for z, m in zip(ZONES, zones)})
        prev.append(np.concatenate([np.asarray(im)[..., :3], mask[..., :3]], 1))

# The idle loops (README Step 7): one 8-frame strip per kind for stages 1 to 4, cut the same way frame by frame.
# ../../art/pets_idle.png has a row per strip (kind by kind, stages 1 to 4): columns 0-7 = the frames,
# 8-15 = their masks. One set of reference colours per strip (all frames together), so a loop can't flicker
# between frames when it is recoloured. A body or second zone the still has but a frame lost (Pixel Lab drifting a
# shade) fails here; a lost accent zone is only noted, since a blink hides the eyes.
FRAMES = 8
IDLE_STAGES = [1, 2, 3, 4]
idle = Image.new('RGBA', (2 * FRAMES * W, len(KINDS) * len(IDLE_STAGES) * H), (0, 0, 0, 0))
idle_refs = {}
iprev = []
for r, k in enumerate(KINDS):
    idle_refs[k] = [None]
    for si, st in enumerate(IDLE_STAGES):
        im = Image.open(f'{k}_{st}_idle.png').convert('RGBA')
        assert im.size == (FRAMES * W, H), (k, st, im.size)
        row = (r * len(IDLE_STAGES) + si) * H
        a = np.asarray(im).astype(float) / 255
        allz = [np.zeros((H, FRAMES * W), bool) for _ in ZONES]
        for f in range(FRAMES):
            fa = a[:, f * W:(f + 1) * W]
            zones, _ = cut(fa, st, k)
            mask = np.zeros((H, W, 4), np.uint8)
            for i, m in enumerate(zones):
                mask[..., i] = m * 255
                allz[i][:, f * W:(f + 1) * W] = m
                still = refs[k][st][ZONES[i]]
                if still and m.sum() < 2:
                    # a blink can hide a small accent zone (the eyes); a missing body or second zone is a bad frame
                    assert ZONES[i] == 'accent', f'{k}_{st}_idle frame {f + 1}: no {ZONES[i]} zone found'
                    print(f'note: {k}_{st}_idle frame {f + 1} has no {ZONES[i]} zone (a blink?)')
            mask[..., 3] = (fa[..., 3] > 0) * 255
            idle.paste(im.crop((f * W, 0, (f + 1) * W, H)), (f * W, row))
            idle.paste(Image.fromarray(mask), ((FRAMES + f) * W, row))
            if f in (0, 3):
                iprev.append(np.concatenate([(fa[..., :3] * 255).astype(np.uint8), mask[..., :3]], 1))
        hl = hls(a)
        idle_refs[k].append({z: ref(m, hl) for z, m in zip(ZONES, allz)})

# The hatch and peek moments (README Step 3): one strip per kind, played once when a find hatches or comes out.
# ../../art/pets_hatch.png has a row per kind: columns 0-5 = the frames (the wolf and cat have 4), 6-11 = their masks.
# The nest, the log and the basket are the same warm browns as the creatures, so colour can't tell them apart:
# HATCH_BOX lists, frame by frame, the boxes (x0, y0, x1, y1) the creature is in. Only those recolour. A box with a
# zone name after it counts for that zone only (the kitten's cream paws on the basket rim, which is body-coloured).
HATCH = {'dragon': ('dragon_hatch', 6), 'wolf': ('wolf_peek', 4), 'cat': ('cat_peek', 4)}
HATCH_COLS = 6
HATCH_BOX = {
    'dragon': [[BOX0['dragon']]] * 4 + [[(16, 4, 62, 58)], [(14, 10, 62, 58), (58, 28, 78, 58)]],
    'wolf': [[BOX0['wolf']]] * 3 + [[(56, 30, 76, 47), (54, 45, 76, 72), (46, 54, 55, 67)]],
    'cat': [[BOX0['cat']], [(27, 17, 51, 45), (26, 44, 36, 53, 'second'), (43, 44, 53, 53, 'second')],
            [(27, 17, 53, 46), (26, 45, 38, 56, 'second'), (43, 45, 54, 56, 'second')],
            [(0, 38, 16, 70), (10, 38, 19, 52)]],
}
hatch = Image.new('RGBA', (2 * HATCH_COLS * W, len(KINDS) * H), (0, 0, 0, 0))
hatch_refs = {}
hprev = []
for r, k in enumerate(KINDS):
    name, n = HATCH[k]
    im = Image.open(f'{name}.png').convert('RGBA')
    assert im.size == (n * W, H), (name, im.size)
    a = np.asarray(im).astype(float) / 255
    allz = [np.zeros((H, n * W), bool) for _ in ZONES]
    for f in range(n):
        fa = a[:, f * W:(f + 1) * W]
        zones, _ = cut(fa, 1, k)
        keep = {z: np.zeros((H, W), bool) for z in ZONES}
        for x0, y0, x1, y1, *only in HATCH_BOX[k][f]:
            for z in only or ZONES:
                keep[z][y0:y1, x0:x1] = True
        mask = np.zeros((H, W, 4), np.uint8)
        for i, m in enumerate(zones):
            m = m & keep[ZONES[i]]
            mask[..., i] = m * 255
            allz[i][:, f * W:(f + 1) * W] = m
        mask[..., 3] = (fa[..., 3] > 0) * 255
        hatch.paste(im.crop((f * W, 0, (f + 1) * W, H)), (f * W, r * H))
        hatch.paste(Image.fromarray(mask), ((HATCH_COLS + f) * W, r * H))
        hprev.append(np.concatenate([(fa[..., :3] * 255).astype(np.uint8), mask[..., :3]], 1))
    hprev += [np.zeros((H, 2 * W, 3), np.uint8)] * (HATCH_COLS - n)
    hl = hls(a)
    hatch_refs[k] = {'frames': n, **{z: ref(m, hl) for z, m in zip(ZONES, allz)}}

# The trick strips (README Step 10): one 8-frame strip per kind and trick, Grown stage (3) only, cut like the idles.
# ../../art/pets_tricks.png has a row per kind and trick (kind by kind, tricks in TRICK_IDS order): columns 0-7 =
# the frames, 8-15 = their masks. A frame mid-roll or mid-flip can hide the eyes or the belly, so a missing zone is
# only noted; the strip's reference colours come from all its frames together.
TRICK_IDS = ['hop', 'spin', 'bow', 'roll', 'dance', 'flip']
TRICK_STAGE = 3
tricks = Image.new('RGBA', (2 * FRAMES * W, len(KINDS) * len(TRICK_IDS) * H), (0, 0, 0, 0))
trick_refs = {}
for r, k in enumerate(KINDS):
    trick_refs[k] = {}
    for ti, t in enumerate(TRICK_IDS):
        im = Image.open(f'{k}_{TRICK_STAGE}_{t}.png').convert('RGBA')
        assert im.size == (FRAMES * W, H), (k, t, im.size)
        row = (r * len(TRICK_IDS) + ti) * H
        a = np.asarray(im).astype(float) / 255
        allz = [np.zeros((H, FRAMES * W), bool) for _ in ZONES]
        for f in range(FRAMES):
            fa = a[:, f * W:(f + 1) * W]
            zones, _ = cut(fa, TRICK_STAGE, k)
            mask = np.zeros((H, W, 4), np.uint8)
            for i, m in enumerate(zones):
                mask[..., i] = m * 255
                allz[i][:, f * W:(f + 1) * W] = m
            mask[..., 3] = (fa[..., 3] > 0) * 255
            tricks.paste(im.crop((f * W, 0, (f + 1) * W, H)), (f * W, row))
            tricks.paste(Image.fromarray(mask), ((FRAMES + f) * W, row))
        hl = hls(a)
        trick_refs[k][t] = {z: (ref(m, hl) if m.sum() >= 2 else refs[k][TRICK_STAGE][z]) for z, m in zip(ZONES, allz)}

os.makedirs('../../art', exist_ok=True)
tricks.save('../../art/pets_tricks.png', optimize=True)
hatch.save('../../art/pets_hatch.png')
sheet.save('../../art/pets.png')
idle.save('../../art/pets_idle.png')
meta = {'w': W, 'h': H, 'kinds': KINDS, 'stages': STAGES, 'zones': ZONES,
        'layout': 'row per kind; columns 0-4 = stage sprites, 5-9 = their masks (red body, green second, blue accent)',
        'ref': refs,
        'idle': {'src': 'art/pets_idle.png', 'frames': FRAMES, 'stages': IDLE_STAGES,
                 'layout': 'row per kind and stage (kind by kind, stages 1-4); columns 0-7 = frames, 8-15 = their masks',
                 'ref': idle_refs},
        'tricks': {'src': 'art/pets_tricks.png', 'frames': FRAMES, 'stage': TRICK_STAGE, 'ids': TRICK_IDS,
                   'layout': 'row per kind and trick (kind by kind, tricks in ids order); columns 0-7 = frames, 8-15 = their masks',
                   'ref': trick_refs},
        'hatch': {'src': 'art/pets_hatch.png', 'cols': HATCH_COLS,
                  'layout': 'row per kind; columns 0-5 = frames (see frames per kind), 6-11 = their masks',
                  'ref': hatch_refs}}
open('../../art/pets.json', 'w').write(json.dumps(meta, separators=(',', ':')) + '\n')
if os.environ.get('PREVIEW'):
    rows = [np.concatenate(prev[i * STAGES:(i + 1) * STAGES], 1) for i in range(len(KINDS))]
    Image.fromarray(np.concatenate(rows, 0)).resize((STAGES * 160 * 2, len(KINDS) * 160), Image.NEAREST).save('/tmp/pet-masks.png')
    rows = [np.concatenate(iprev[i * 2:(i + 1) * 2], 1) for i in range(len(KINDS) * len(IDLE_STAGES))]
    Image.fromarray(np.concatenate(rows, 0)).resize((640 * 2, len(rows) * 160), Image.NEAREST).save('/tmp/pet-idle-masks.png')
if os.environ.get('PREVIEW'):
    rows = [np.concatenate(hprev[i * HATCH_COLS:(i + 1) * HATCH_COLS], 1) for i in range(len(KINDS))]
    Image.fromarray(np.concatenate(rows, 0)).resize((HATCH_COLS * 160 * 2 * 2, len(KINDS) * 160 * 2), Image.NEAREST).save('/tmp/pet-hatch-masks.png')
print('art/pets_hatch.png', hatch.size)
print('art/pets.png', sheet.size, 'art/pets_idle.png', idle.size)
