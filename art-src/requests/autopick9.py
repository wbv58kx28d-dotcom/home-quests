# Pass 9: rank the _3 and _2 takes against the picked _4 (height a step down, colours close to it, whole and not tiled).
# python3 autopick9.py prints a PICK dict for picknursery.py; check the result on the pot sheet before trusting it.
import sys, glob, os
import numpy as np
from PIL import Image
sys.path.insert(0, '.')
from nursery import KINDS
TARGET = {3: 0.72, 2: 0.45}
def stats(f):
    a = np.array(Image.open(f).convert('RGBA')).astype(float); m = a[..., 3] > 24
    if m.sum() < 20: return None
    ys, xs = np.nonzero(m); H, W = m.shape
    edge = m[0].sum() + m[:, 0].sum() + m[:, -1].sum()  # tiled takes run off the top and sides
    bottom = m[-1].sum() > 0
    rgb = a[m][:, :3]; return dict(h=ys.max() - ys.min() + 1, w=xs.max() - xs.min() + 1, mean=rgb.mean(0), edge=edge, bottom=bottom)
def rank(k, s):
    ref = stats(f'../../art/plants/{k}_4.png'); out = []
    for f in sorted(glob.glob(f'cand/p9/{k}_{s}/*.png')):
        st = stats(f)
        if not st: continue
        sc = abs(st['h'] / ref['h'] - TARGET[s]) * 3 + np.abs(st['mean'] - ref['mean']).mean() / 40 + st['edge'] / 6 + (0 if st['bottom'] else 2)
        out.append((sc, int(os.path.basename(f)[:2])))
    return sorted(out)
if __name__ == '__main__':
    kinds = sys.argv[1:] or list(KINDS)
    for k in kinds:
        for s in (3, 2):
            if os.path.exists(f'cand/p9/{k}_{s}/done'): r = rank(k, s); print(f"'{k}_{s}': {r[0][1]},", '#', [i for _, i in r[:5]])
