# Thick fog over level-locked regions: one RGBA overlay per region, from the per-cell masks in fogmask/.
# A region's fog spills into neighbours with an equal or higher level (always locked too), so seams don't show,
# and feathers softly toward lower regions. Run from art-src/.
import os, re, numpy as np
CELL = 16 / int(os.environ.get('S', 2))   # map units per tile cell
KF = 8 / CELL
from PIL import Image
from scipy import ndimage
LV = {m[0]: int(m[1]) for m in re.findall(r"\{id:'(\w+)',n:'[^']*',lv:(\d+)", open('../map.js').read())}
M = {r: np.array(Image.open(f'fogmask/fog-{r}.png')) > 0 for r in LV}
# landmark sprites that stick out past the coast (a cell is 8 map units)
import json
BOX = json.loads(re.search(r'const LMBOX=(\{.*?\});', open('../roads.js').read()).group(1))
PR = dict(re.findall(r"\{id:'(\w+)',n:(?:'[^']*'|\"[^\"]*\"),r:'(\w+)'", open('../map.js').read()))
for pid, (x0, y0, x1, y1) in BOX.items():
    m = M[PR[pid]]; m[int(y0 // CELL):int(y1 // CELL) + 2, int(x0 // CELL) - 1:int(x1 // CELL) + 2] = True
land = np.zeros_like(next(iter(M.values())))
for m in M.values(): land |= m
for r in M:                              # drift a few cells out over the open sea
    M[r] = M[r] | (ndimage.binary_dilation(M[r], iterations=round(3 * KF)) & ~land)
UP = 2                                  # 250 x 160 overlay, drawn pixelated
rng = np.random.default_rng(7)
def noise(shape, scale):                # smooth value noise 0..1
    g = rng.random((shape[0] // scale + 2, shape[1] // scale + 2))
    return ndimage.zoom(g, scale, order=3)[:shape[0], :shape[1]]
for r, m in M.items():
    big = np.kron(m, np.ones((UP, UP))).astype(np.float32)
    hi = np.zeros_like(big, bool)       # locked-for-sure neighbours
    for o, mo in M.items():
        if LV[o] >= LV[r]: hi |= np.kron(mo, np.ones((UP, UP))).astype(bool)
    soft = ndimage.gaussian_filter(big, 2.2 * KF)
    soft = np.where(hi & (soft > .02), 1.0, soft)          # solid where the neighbour is locked too
    soft = np.clip((soft - .15) / .7, 0, 1)
    n = .6 * noise(big.shape, round(9 * KF)) + .4 * noise(big.shape, round(4 * KF))
    a = soft * (0.93 + 0.07 * n)                           # about 93-100% opaque inside
    a = np.clip(a + (rng.random(a.shape) - .5) * .05, 0, 1)  # light dither
    shade = (0.8 + 0.6 * n)[..., None]                     # lighter cloud puffs
    rgb = np.array([46, 50, 66], np.float32) * shade        # cool slate cloud, varied
    out = np.dstack([rgb.clip(0, 255), a * 255]).astype(np.uint8)
    out[a <= 0] = 0
    Image.fromarray(out, 'RGBA').save(f'../art/fog-{r}.png', optimize=True)
print('fog', {r: LV[r] for r in LV})
