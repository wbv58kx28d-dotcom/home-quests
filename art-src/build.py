# Builds the Hearthlands world image (2000x1280) from Pixel Lab tilesets and sprites.
import json, math, random, re
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

S = 2                      # world px per map unit
W, H = 1000 * S, 640 * S
T = 16
NX, NY = W // T + 1, H // T + 1   # corner grid
rng = random.Random(42)

# ---------- data from map.js ----------
src = open('../map.js').read()
REG = [dict(id=m[0], shape=m[1]) for m in re.findall(r"\{id:'(\w+)',n:'[^']*',lv:\d+,max:\d+,c:'[^']*',bonus:'\w+',shape:'([^']*)'\}", src)]
PL = {m[0]: dict(id=m[0], r=m[1], k=m[2], x=int(m[3]), y=int(m[4])) for m in re.findall(r"\{id:'(\w+)',n:(?:'[^']*'|\"[^\"]*\"),r:'(\w+)',k:'(\w+)',x:(\d+),y:(\d+)", src)}
ROADS = [(a, b) for a, b, _ in re.findall(r"\['(\w+)','(\w+)',(\d+)\]", src)]
assert len(REG) == 7 and len(PL) == 14, (len(REG), len(PL))
art = open('../mapart.js').read()
ROADS_JS = '../roads.js'
GROUND_DIR = 'grounded'
RIVERS = json.loads(re.search(r"const RIVERS=(\[.*?\]);", art).group(1))

# ---------- JS-identical hash and road curves ----------
def imul(a, b):
    r = (a * b) & 0xffffffff
    return r - 0x100000000 if r >= 0x80000000 else r
def i32(a):
    a &= 0xffffffff
    return a - 0x100000000 if a >= 0x80000000 else a
def jhash(x, y):
    h = i32(imul(int(x), 374761393) + imul(int(y), 668265263))
    h = imul(i32(h ^ ((h & 0xffffffff) >> 13)), 1274126177)
    return ((h ^ ((h & 0xffffffff) >> 16)) & 0xffffffff) / 4294967296
def road_points(a, b):
    A, B = PL[a], PL[b]
    mx, my = (A['x'] + B['x']) / 2, (A['y'] + B['y']) / 2
    dx, dy = B['x'] - A['x'], B['y'] - A['y']
    L = math.hypot(dx, dy) or 1
    off = (jhash(A['x'] + B['x'], (A['y'] * B['y']) % 9973) - .5) * L * .35
    cx, cy = mx - dy / L * off, my + dx / L * off
    n = math.ceil(L / 3); pts = []
    for t in range(n + 1):
        u = t / n
        pts.append(((1-u)**2*A['x'] + 2*(1-u)*u*cx + u*u*B['x'], (1-u)**2*A['y'] + 2*(1-u)*u*cy + u*u*B['y']))
    return pts

# ---------- noise ----------
def vnoise_grid(nx, ny, scale, seed):
    r = np.random.RandomState(seed)
    gx, gy = int(nx / scale) + 3, int(ny / scale) + 3
    g = r.rand(gy, gx)
    return ndimage.zoom(g, (ny / (gy - 2) * 1.0, nx / (gx - 2) * 1.0), order=3)[:ny, :nx]
def fbm(nx, ny, seed):
    n = .55 * vnoise_grid(nx, ny, 10, seed) + .3 * vnoise_grid(nx, ny, 4.5, seed + 1) + .15 * vnoise_grid(nx, ny, 2, seed + 2)
    return (n - n.min()) / (n.max() - n.min())

# ---------- regions ----------
def path_poly(d):
    nums = list(map(float, re.findall(r"-?\d+\.?\d*", d)))
    pts = [(nums[0], nums[1])]; i = 2
    while i + 5 < len(nums) + 0 and i + 6 <= len(nums):
        p0 = pts[-1]; c1 = nums[i:i+2]; c2 = nums[i+2:i+4]; p3 = nums[i+4:i+6]; i += 6
        for t in np.linspace(0, 1, 24)[1:]:
            x = (1-t)**3*p0[0] + 3*(1-t)**2*t*c1[0] + 3*(1-t)*t*t*c2[0] + t**3*p3[0]
            y = (1-t)**3*p0[1] + 3*(1-t)**2*t*c1[1] + 3*(1-t)*t*t*c2[1] + t**3*p3[1]
            pts.append((x, y))
    return [(x * S, y * S) for x, y in pts]
regimg = Image.new('L', (W, H), 255); dr = ImageDraw.Draw(regimg)
for k, r in enumerate(REG): dr.polygon(path_poly(r['shape']), fill=k)
regpx = np.array(regimg)
cy_, cx_ = np.mgrid[0:NY, 0:NX]
reg = regpx[np.clip(cy_ * T, 0, H - 1), np.clip(cx_ * T, 0, W - 1)].astype(int)
reg[reg == 255] = -1
RID = [r['id'] for r in REG]

# organic continent: signed distance to the region union plus noise
inside = ndimage.binary_closing(reg >= 0, structure=np.ones((3, 3)), iterations=6)
din = ndimage.distance_transform_edt(inside); dout = ndimage.distance_transform_edt(~inside)
sd = din - dout
n0 = fbm(NX, NY, 3); n1 = fbm(NX, NY, 5)
land = (sd + (n0 - .5) * 18 + (n1 - .5) * 6) > 0
edge = np.minimum.reduce([cx_, cy_, NX - 1 - cx_, NY - 1 - cy_])
land &= edge > 3 + n1 * 7 + n0 * 3
land = ndimage.binary_fill_holes(land)
lab, n = ndimage.label(land)
sizes = ndimage.sum(land, lab, range(1, n + 1))
land = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 10])
_, (iy, ix) = ndimage.distance_transform_edt(reg < 0, return_indices=True)
reg = np.where(land, reg[iy, ix], -1)
# every place stands on land
LANDR = dict(tide=0, brine=3)
for p in PL.values():
    i, j = int(round(p['x'] * S / T)), int(round(p['y'] * S / T)); rr = LANDR.get(p['id'], 6)
    for jj in range(j - rr, j + rr + 1):
        for ii in range(i - rr, i + rr + 1):
            if math.hypot(jj - j, ii - i) > rr + .5: continue
            if reg[jj, ii] < 0: land[jj, ii] = True; reg[jj, ii] = reg[iy[jj, ii], ix[jj, ii]]

# region borders wobble too: reassign each land corner to the region of a noise-displaced point
dx = ((fbm(NX, NY, 7) - .5) * 7).astype(int); dy = ((fbm(NX, NY, 8) - .5) * 7).astype(int)
reg2 = reg[np.clip(cy_ + dy, 0, NY - 1), np.clip(cx_ + dx, 0, NX - 1)]
reg = np.where(land & (reg2 >= 0), reg2, reg)

# ---------- terrain ----------
O, Sd, G, M, F, R, A, N = 'OSGMFRAN'
TER = np.full((NY, NX), O, dtype='<U1')
nF, nM, nR, nX = fbm(NX, NY, 11), fbm(NX, NY, 21), fbm(NX, NY, 31), fbm(NX, NY, 41)
nM = .6 * nM + .4 * vnoise_grid(NX, NY, 2.5, 99)
for k, rid in enumerate(RID):
    m = reg == k
    if rid == 'vale':   t = np.where(nF > .72, F, np.where(nM > .78, M, G))
    elif rid == 'wood': t = np.where(nF > .30, F, G)
    elif rid == 'coast': t = np.where(nF > .80, F, G)
    elif rid == 'plains': t = np.where((nM > .45) & (nX > .35), M, np.where(nF > .78, F, G))
    elif rid == 'crag': t = np.where(nR > .72, N, np.where(nX > .82, G, R))
    elif rid == 'ash':  t = np.where(nR > .33, A, R)
    elif rid == 'peaks': t = np.where(nR > .28, N, R)
    TER[m] = t[m]
def majority(TER, keep):
    cats = 'OSGMFRAN'
    idx = np.array([[cats.index(t) for t in row] for row in TER])
    cnt = np.stack([ndimage.uniform_filter((idx == k).astype(float), size=3) for k in range(8)])
    maj = np.array(list(cats))[cnt.argmax(0)]
    return np.where(keep, TER, maj)
for _ in range(2): TER = majority(TER, TER == O)
TER[~land] = O
# lakes (map units: cx, cy, rx, ry)
LAKES = [(250, 372, 34, 20), (392, 322, 24, 15), (128, 142, 9, 6)]
for (lx, ly, rx, ry) in LAKES:
    ang = np.arctan2(cy_ * T / S - ly, cx_ * T / S - lx)
    wob = 1 + .18 * np.sin(3 * ang + lx) + .1 * np.sin(5 * ang + ly)
    d = np.hypot((cx_ * T / S - lx) / rx, (cy_ * T / S - ly) / ry)
    TER[(d < wob) & land] = O
rocky = np.isin(reg, [RID.index(x) for x in ('crag', 'ash', 'peaks')])
water = TER == O
near_w = ndimage.binary_dilation(water, structure=np.ones((3, 3))) & ~water
near_w2 = ndimage.binary_dilation(water, structure=np.ones((5, 5))) & ~water
TER[near_w & ~rocky] = Sd
TER[near_w2 & ~rocky & (nX > .5)] = Sd
TER[near_w & rocky] = R

# rivers: each starts at a lake or in the hills and runs to a lake or the sea
RIV = [[(130, 148), (160, 215), (200, 290), (236, 360)],
       [(262, 392), (272, 450), (298, 515), (312, 572), (318, 660)],
       [(472, 150), (455, 215), (425, 280), (402, 318)],
       [(402, 336), (428, 400), (468, 458), (498, 515), (506, 560), (500, 660)],
       [(805, 165), (782, 250), (762, 330), (734, 430), (712, 520), (700, 660)]]
river_c = np.zeros((NY, NX), bool)
for ri, pts in enumerate(RIV):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(bx - ax, by - ay)))
        L = math.hypot(bx - ax, by - ay); nx_, ny_ = -(by - ay) / L, (bx - ax) / L
        for t in range(n + 1):
            u = t / n
            cx0, cy0 = ax + (bx - ax) * u, ay + (by - ay) * u
            w = math.sin(cy0 / 17 + ri * 2) * 6 + math.sin(cx0 / 7 + cy0 / 11) * 2.5
            taper = min(1, u * 4, (1 - u) * 4) if 0 < t < n else 0
            x = (cx0 + nx_ * w * taper) * S / T; y = (cy0 + ny_ * w * taper) * S / T
            i, j = int(round(x)), int(round(y))
            if 0 <= i < NX and 0 <= j < NY and land[j, i]:
                TER[j, i] = O; river_c[j, i] = True
                if (x - i) > .3 and i + 1 < NX and land[j, i + 1]: TER[j, i + 1] = O; river_c[j, i + 1] = True
# clearings around places and roads
def base_for(r): return R if r in ('crag', 'ash') else (N if r == 'peaks' else G)
for p in PL.values():
    px, py = p['x'] * S / T, p['y'] * S / T
    d = np.hypot(cx_ - px, cy_ - py)
    m = (d < 4.2) & (TER != O)
    TER[m] = base_for(p['r'])
# roads: least-cost paths over the land on a 4-unit grid, preferring roads already built
import heapq
RG = 2                                   # road grid cells per terrain cell
RX, RY = (NX - 1) * RG, (NY - 1) * RG     # 8 px cells
terc = np.array([[t for t in row] for row in TER])
COST = dict(O=30, S=1.6, G=1, M=1.15, F=2.6, R=1.7, A=1.9, N=2.6)
cj = np.clip((np.arange(RY) / RG + .5).astype(int), 0, NY - 1); ci = np.clip((np.arange(RX) / RG + .5).astype(int), 0, NX - 1)
cost = np.vectorize(COST.get)(terc[cj][:, ci]).astype(float)
cost *= .45 + vnoise_grid(RX, RY, 7, 77) * 1.1 + vnoise_grid(RX, RY, 3, 78) * .6
used = np.zeros((RY, RX), bool)
def astar(a, b):
    A, B = PL[a], PL[b]
    s0 = (int(A['y'] * S / 8), int(A['x'] * S / 8)); g0 = (int(B['y'] * S / 8), int(B['x'] * S / 8))
    h = lambda p: math.hypot(p[0] - g0[0], p[1] - g0[1]) * .9
    best = {s0: 0}; prev = {}; pq = [(h(s0), 0, s0)]
    while pq:
        f, gc, p = heapq.heappop(pq)
        if p == g0: break
        if gc > best.get(p, 1e18): continue
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            q = (p[0] + dy, p[1] + dx)
            if not (0 <= q[0] < RY and 0 <= q[1] < RX): continue
            c = cost[q] * (.72 if used[q] else 1) * (1.414 if dx and dy else 1)
            ng = gc + c
            if ng < best.get(q, 1e18): best[q] = ng; prev[q] = p; heapq.heappush(pq, (ng + h(q), ng, q))
    path = [g0]
    while path[-1] != s0: path.append(prev[path[-1]])
    return path[::-1]
def chaikin(pts, k=3):
    for _ in range(k):
        out = [pts[0]]
        for p, q in zip(pts, pts[1:]):
            out += [(.75 * p[0] + .25 * q[0], .75 * p[1] + .25 * q[1]), (.25 * p[0] + .75 * q[0], .25 * p[1] + .75 * q[1])]
        out.append(pts[-1]); pts = out
    return pts
ROADPATH = {}
order = sorted(ROADS, key=lambda r: math.hypot(PL[r[0]]['x'] - PL[r[1]]['x'], PL[r[0]]['y'] - PL[r[1]]['y']))
for a, b in order:
    cells = astar(a, b)
    for c in cells: used[c] = True
    pts = [((c[1] + .5) * 8 / S, (c[0] + .5) * 8 / S) for c in cells]
    pts[0] = (PL[a]['x'], PL[a]['y']); pts[-1] = (PL[b]['x'], PL[b]['y'])
    sub = pts[::2] if len(pts) > 6 else pts
    if sub[-1] != pts[-1]: sub = sub + [pts[-1]]
    pts = chaikin(sub, 3)
    # resample every ~3 map units, like the old curves
    L = sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(pts, pts[1:])); n = max(2, math.ceil(L / 3))
    acc = [0]
    for p, q in zip(pts, pts[1:]): acc.append(acc[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    res = []; k = 0
    for t in range(n + 1):
        d = L * t / n
        while k < len(acc) - 2 and acc[k + 1] < d: k += 1
        seg = acc[k + 1] - acc[k] or 1; u = (d - acc[k]) / seg
        res.append((round(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, 1), round(pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u, 1)))
    ROADPATH[f'{a}|{b}'] = res
def road_points(a, b):
    return ROADPATH[f'{a}|{b}'] if f'{a}|{b}' in ROADPATH else ROADPATH[f'{b}|{a}'][::-1]
open(ROADS_JS, 'w').write('// Road paths in map units, painted into art/world.webp by art-src/build.py. Generated: do not edit.\nconst ROADPATHS=' + json.dumps(ROADPATH, separators=(',', ':')) + ';\n')
roadmask_c = np.zeros((NY, NX), bool)
for a, b in ROADS:
    for x, y in road_points(a, b):
        i, j = int(round(x * S / T)), int(round(y * S / T))
        roadmask_c[max(0, j-1):j+2, max(0, i-1):i+2] = True
TER[roadmask_c & (TER == F)] = G

# ---------- sanitise so every cell is one tileset tile ----------
PAIRS = {'OS': 'ocean_sand', 'SG': 'sand_grass', 'OG': 'ocean_grass', 'GM': 'grass_meadow', 'GR': 'grass_rock',
         'GF': 'grass_forest', 'RA': 'rock_ash', 'RN': 'rock_snow', 'OR': 'ocean_rock'}
def pair(a, b):
    return PAIRS.get(a + b) and (a, b) or PAIRS.get(b + a) and (b, a)
ADJ = {t: set() for t in 'OSGMFRAN'}
for k in PAIRS: ADJ[k[0]].add(k[1]); ADJ[k[1]].add(k[0])
PRIO = dict(O=9, R=6, G=5, S=4, N=3, A=3, M=2, F=2)
def step_toward(a, b):  # next terrain from a toward b, avoiding water as a bridge
    from collections import deque
    q = deque([[a]]); seen = {a}
    while q:
        path = q.popleft()
        for nb in ADJ[path[-1]]:
            if nb in seen or (nb == O and nb != b): continue
            if nb == b: return path[1] if len(path) > 1 else b
            seen.add(nb); q.append(path + [nb])
    return G
for it in range(40):
    changed = 0
    for j in range(NY - 1):
        for i in range(NX - 1):
            c = [TER[j, i], TER[j, i+1], TER[j+1, i], TER[j+1, i+1]]
            s = set(c)
            if len(s) == 1 or (len(s) == 2 and pair(*s)): continue
            PREF = dict(G=0, S=1, R=2, M=3, F=3, N=4, A=4, O=9)
            best = None
            for x in s:
                if x == O: continue
                rest = [t for t in s if t != x]
                for y in (rest if len(s) > 2 else [step_toward(x, rest[0])]):
                    ns = set(rest) | {y}
                    if len(ns) > 2 or (len(ns) == 2 and not pair(*ns)): continue
                    sc = (y not in ADJ[x], c.count(x), PREF[y])
                    if best is None or sc < best[0]: best = (sc, x, y)
            if best is None:
                x = min([t for t in s if t != O], key=lambda t: PRIO[t]); y = step_toward(x, max(s, key=lambda t: PRIO[t]))
            else: _, x, y = best
            for (dj, di), v in zip(((0, 0), (0, 1), (1, 0), (1, 1)), c):
                if v == x: TER[j+dj, i+di] = y; changed += 1
    if not changed: break
print('sanitise passes', it)

# ---------- tiles ----------
SETS = {}
for k in PAIRS.values():
    meta = json.load(open(f'tiles/{k}.json')); sheet = Image.open(f'tiles/{k}.png').convert('RGBA')
    tiles = []
    for t in meta['tileset_data']['tiles']:
        bb = t['bounding_box']; p = t['pattern_4x4']
        pat = [p[f'row_{r}'] for r in range(4)]
        tiles.append((pat, sheet.crop((bb['x'], bb['y'], bb['x'] + 16, bb['y'] + 16))))
    SETS[k] = (meta['transition_size'] > .4, tiles)
def cls(t, lo, up, tall, north):
    if t == up: return 1
    if t == lo: return 2 if (tall and north == up) else 0
    return None
out = Image.new('RGBA', (W, H))
miss = 0; bad = 0
for j in range(NY - 1):
    for i in range(NX - 1):
        c = {TER[j, i], TER[j, i+1], TER[j+1, i], TER[j+1, i+1]}
        if len(c) == 1:
            t = c.pop()
            name = {O: 'ocean_sand', Sd: 'ocean_sand', G: 'sand_grass', M: 'grass_meadow', F: 'grass_forest', R: 'grass_rock', A: 'rock_ash', N: 'rock_snow'}[t]
            lo, up = [k for k, v in PAIRS.items() if v == name][0]
        else:
            cc = sorted(c, key=lambda t: -PRIO[t])[:2]
            pr = pair(*cc) or (cc[0], cc[0])
            if pr[0] == pr[1]:
                bad += 1; pr = pair(cc[0], step_toward(cc[1], cc[0])) or ('G', 'M')
            lo, up = pr
            name = PAIRS[lo + up]
        tall, tiles = SETS[name]
        # 4x4 neighbourhood of corner classes, rows j-1..j+2, cols i-1..i+2
        nb = [[None] * 4 for _ in range(4)]
        for r in range(4):
            for q in range(4):
                jj, ii = j - 1 + r, i - 1 + q
                if 0 <= jj < NY and 0 <= ii < NX:
                    north = TER[jj - 1, ii] if jj > 0 else None
                    nb[r][q] = cls(TER[jj, ii], lo, up, tall, north)
        best, bs = None, -1
        for pat, img in tiles:
            score = 0; ok = True
            for r in range(4):
                for q in range(4):
                    pv = pat[r][q]
                    if pv == 255: continue
                    v = nb[r][q]
                    if v is None: continue
                    if (1 <= r <= 2 and 1 <= q <= 2) or True:
                        if pv != v:
                            if 1 <= r <= 2 and 1 <= q <= 2: ok = False; break
                            score -= 1
                        else: score += 1
                if not ok: break
            if ok and score > bs: best, bs = img, score
        if best is None:
            # fall back on corners only, treating wall corners as lower
            want = [1 if v == 1 else 0 for v in (nb[1][1], nb[1][2], nb[2][1], nb[2][2])]
            for pat, img in tiles:
                if [1 if v == 1 else 0 for v in (pat[1][1], pat[1][2], pat[2][1], pat[2][2])] == want: best = img; break
            miss += 1
        if best is not None:
            im = best
            if len(c) <= 1 and rng.random() < .5 and name not in ('grass_forest',): im = im.transpose(Image.FLIP_LEFT_RIGHT)
            out.paste(im, (i * T, j * T))
print('fallback tiles', miss, 'bad cells', bad)

out.save('world_tiles.png')

# ---------- roads ----------
g = ImageDraw.Draw(out)
ROAD, ROAD2 = (204, 153, 95, 255), (150, 108, 64, 255)
road_px = set()
for a, b in ROADS:
    for x, y in road_points(a, b):
        road_px.add((int(x * S), int(y * S)))
for (x, y) in road_px: g.rectangle((x - 4, y - 4, x + 4, y + 3), fill=ROAD2)
for (x, y) in road_px: g.rectangle((x - 3, y - 3, x + 3, y + 2), fill=ROAD)
for (x, y) in road_px:
    if rng.random() < .25: g.point((x + rng.randint(-2, 2), y + rng.randint(-2, 1)), fill=(224, 180, 120, 255))
    if rng.random() < .12: g.point((x + rng.randint(-2, 2), y + rng.randint(-2, 1)), fill=(170, 125, 78, 255))

# ---------- decorations and landmarks (depth sorted) ----------
def load(k): return Image.open(f'sprites/{k}.png').convert('RGBA')
def trim(im):
    bb = im.getbbox(); return im.crop(bb) if bb else im
DECO = {k: [trim(load(f'{k}_11')), trim(load(f'{k}_12'))] for k in ['farm', 'cottage', 'cottage2', 'windmill', 'hamlet', 'chapel', 'hut', 'mine', 'tower', 'lodge', 'field', 'dock']}
DECO |= {k: [trim(load(f'{k}_1')), trim(load(f'{k}_2'))] for k in
        ['tree1', 'tree2', 'tree3', 'bush', 'rock', 'deadtree', 'vent', 'wheat', 'mtn1', 'mtn2', 'mtn3', 'volcano', 'snowpine']}
PICK = dict(hearth=2, mill=1, bramble=2, moss=4, moon=1, brine=3, tide=1, cross=12, stones=2, anvil=4, tooth=1, cinder=2, rift=1, sky=1)
items = []
roadarr = np.zeros((H, W), bool)
for (x, y) in road_px: roadarr[max(0, y-6):y+6, max(0, x-6):x+6] = True
def free(x, y, rad):
    if not (0 <= x < W and 0 <= y < H): return False
    for p in PL.values():
        if math.hypot(p['x'] * S - x, p['y'] * S - y) < rad: return False
    return not roadarr[int(y), int(x)]
def ter_at(x, y):
    return TER[min(NY - 1, int(round(y / T))), min(NX - 1, int(round(x / T)))]
def ter_all(x, y, r=1):
    j, i = int(y // T), int(x // T)
    return set(TER[max(0, j - r + 1):j + r + 1, max(0, i - r + 1):i + r + 1].flatten())
placed = []
def try_place(kind, x, y, minsep):
    for (px, py, sep) in placed:
        if abs(px - x) < max(sep, minsep) and abs(py - y) < max(sep, minsep) * .8: return False
    im = rng.choice(DECO[kind])
    items.append((y, im, int(x - im.width / 2), int(y - im.height)))
    placed.append((x, y, minsep)); return True
# settlements spread out: outlying farms, fields and hamlets, more around bigger places
LMIMG = {p: trim(load(f"{p}_{PICK[p]}")) for p in PL}
SPRAWL = {
 'cross': [('farm', 4), ('field', 4), ('windmill', 2), ('cottage', 3), ('cottage2', 2), ('hamlet', 2), ('chapel', 1)],
 'hearth': [('farm', 2), ('field', 3), ('windmill', 1), ('chapel', 1), ('cottage', 2), ('cottage2', 2)],
 'brine': [('hut', 2), ('dock', 2), ('cottage', 2), ('cottage2', 1), ('farm', 1)],
 'moss': [('lodge', 3), ('cottage2', 1)],
 'anvil': [('mine', 2), ('cottage', 1)],
 'cinder': [('tower', 3)],
 'bramble': [('cottage2', 1)],
 'mill': [('field', 2), ('farm', 1)],
}
def near_water(x, y, r=2): return O in ter_all(x, y, r)
def sat_ok(kind, x, y, pid):
    if not (40 < x < W - 40 and 40 < y < H - 20): return False
    ts = ter_all(x, y, 1)
    if kind in ('hut', 'dock'):
        if not near_water(x, y, 2) or ter_at(x, y) == O or O in ter_all(x, y - 8, 1): return False
    elif kind == 'mine': 
        if not ts <= {R, G}: return False
    elif kind == 'tower':
        if not ts <= {R, A}: return False
    elif not ts <= {G, M, F} or F in ts and kind != 'lodge': return False
    for q in PL.values():
        if q['id'] != pid and math.hypot(q['x'] * S - x, q['y'] * S - y) < 90: return False
    if roadarr[int(y), int(x)] or roadarr[int(y) - 10, int(x)]: return False
    return True
for pid, plan in SPRAWL.items():
    p = PL[pid]; px, py = p['x'] * S, p['y'] * S; half = LMIMG[pid].width / 2
    for kind, cnt in plan:
        for _ in range(cnt):
            for tries in range(400):
                ang = rng.uniform(0, 2 * math.pi); rad = rng.uniform(half + 14, half + (150 if pid == 'cross' else 100))
                x, y = px + math.cos(ang) * rad, py + 12 + math.sin(ang) * rad * .8
                if not sat_ok(kind, x, y, pid): continue
                if try_place(kind, x, y, 30 if kind in ('cottage', 'cottage2') else 44): break
# a few lone hamlets along the roads in the green lands
for _ in range(4000):
    if sum(1 for it in items if it[1] in DECO['hamlet']) >= 9: break
    a, b = rng.choice(ROADS); pts = road_points(a, b); x, y = rng.choice(pts[len(pts)//4: -len(pts)//4 or None])
    ang = rng.uniform(0, 2 * math.pi); x, y = x * S + math.cos(ang) * 34, y * S + math.sin(ang) * 30
    r = reg[min(NY - 1, int(y / T)), min(NX - 1, int(x / T))]
    if r < 0 or RID[r] not in ('vale', 'plains', 'coast'): continue
    if free(x, y, 120) and ter_all(x, y, 2) <= {G, M}:
        try_place(rng.choice(['hamlet', 'farm', 'farm']), x, y, 60)
# mountains first (big), then the small things
for _ in range(9000):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    r = reg[min(NY-1, int(y / T)), min(NX-1, int(x / T))]
    if r < 0: continue
    rid = RID[r]; ts = ter_all(x, y, 2)
    if not free(x, y, 90) or O in ts: continue
    if rid == 'crag' and ts <= {R, N, G} and rng.random() < .5:
        try_place(rng.choice(['mtn1', 'mtn2', 'mtn2']), x, y, 46)
    elif rid == 'peaks' and ts <= {R, N} and rng.random() < .6:
        try_place(rng.choice(['mtn3', 'mtn3', 'mtn1']), x, y, 46)
    elif rid == 'ash' and ts <= {R, A} and rng.random() < .012 and sum(1 for it in items if it[1] in DECO['volcano']) < 5:
        try_place('volcano', x, y, 70)
for _ in range(30000):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    j, i = int(y / T), int(x / T)
    if j >= NY or i >= NX: continue
    r = reg[j, i]
    if r < 0: continue
    rid = RID[r]; ts = ter_all(x, y, 1)
    if not free(x, y, 56) or len(ts) != 1: continue
    t = next(iter(ts)); q = rng.random()
    if t == G:
        if rid == 'wood' and q < .5: try_place(rng.choice(['tree1', 'tree2']), x, y, 14)
        elif rid in ('vale', 'coast') and q < .06 * (nF[j, i] * 1.6): try_place(rng.choice(['tree1', 'tree1', 'tree3', 'bush']), x, y, 16)
        elif rid == 'plains' and q < .04: try_place(rng.choice(['tree3', 'bush', 'tree1']), x, y, 16)
        elif rid == 'crag' and q < .2: try_place(rng.choice(['tree2', 'rock']), x, y, 14)
        elif q < .015: try_place('bush', x, y, 16)
    elif t == M and q < .025: try_place('wheat', x, y, 20)
    elif t == R:
        if rid == 'ash' and q < .06: try_place(rng.choice(['deadtree', 'rock']), x, y, 18)
        elif q < .05: try_place(rng.choice(['rock', 'tree2']), x, y, 16)
    elif t == A and q < .05: try_place(rng.choice(['vent', 'deadtree', 'deadtree']), x, y, 20)
    elif t == N and q < .05: try_place('snowpine', x, y, 16)
    elif t == Sd and q < .01: try_place('rock', x, y, 30)
for p in PL.values():
    im = LMIMG[p['id']]
    x, y = p['x'] * S, p['y'] * S
    items.append((y + 20, im, int(x - im.width / 2), int(y + 20 - im.height)))
items.sort(key=lambda t: t[0])
shadow = Image.new('RGBA', (W, H)); sd = ImageDraw.Draw(shadow)
for y, im, x0, y0 in items:
    if im in DECO['mtn1'] + DECO['mtn2'] + DECO['mtn3'] + DECO['volcano']:
        sd.ellipse((x0 + im.width * .12, y - 8, x0 + im.width * .88, y + 6), fill=(20, 24, 16, 70))
out = Image.alpha_composite(out, shadow)
for y, im, x0, y0 in items: out.alpha_composite(im, (max(0, x0), max(0, y0)) if x0 >= 0 and y0 >= 0 else (0, 0)) if (x0 >= 0 and y0 >= 0) else out.paste(im, (x0, y0), im)
# deeper water further from shore, in two flat steps
wat = (TER == O)
dl = ndimage.distance_transform_edt(wat)
lvl = (dl > 4).astype(np.uint8) + (dl > 9).astype(np.uint8)
lvl_px = np.array(Image.fromarray(lvl * 100).resize((NX * T, NY * T), Image.NEAREST))[:H, :W]
arr = np.array(out).astype(np.float32)
for k, f in ((100, .88), (200, .76)):
    m = lvl_px == k
    arr[m, :3] *= f
out = Image.fromarray(arr.clip(0, 255).astype(np.uint8))
out = out.convert('RGB')
out.save('world.png', optimize=True)
print('items', len(items))

# ---------- fog masks, one per region, one pixel per tile cell ----------
cellreg = reg[:-1, :-1]
for k, rid in enumerate(RID):
    m = cellreg == k
    a = np.zeros(m.shape + (4,), np.uint8); a[m] = (12, 14, 24, 120)
    Image.fromarray(a, 'RGBA').save(f'../art/fog-{rid}.png', optimize=True)
print('fog', cellreg.shape)

# ---------- ground the settlements: Pixel Lab repaints a ring around each landmark's base ----------
import base64, io, os, hashlib
GROUND = dict(vale='green meadow grass', wood='forest floor grass', coast='grass and sandy shore', plains='grass and golden wheat',
              crag='grey rocky ground', ash='scorched dark rocky ground', peaks='snow and grey rock')
def ground_all(out):
    from pl import call
    os.makedirs(GROUND_DIR, exist_ok=True)
    jobs = {}; base = out.copy()
    for p in PL.values():
        im = LMIMG[p['id']]; w, h = im.size
        x0, y0 = int(p['x'] * S - w / 2), int(p['y'] * S + 20 - h)
        cw = min(256, (w + 40 + 3) // 4 * 4); ch = min(256, (h + 40 + 3) // 4 * 4)
        bx, by = max(0, min(W - cw, x0 - (cw - w) // 2)), max(0, min(H - ch, y0 - (ch - h) // 2))
        crop = base.crop((bx, by, bx + cw, by + ch)).convert('RGB')
        al = np.zeros((ch, cw), bool)
        a = np.array(im)[:, :, 3] > 0
        ys, xs = y0 - by, x0 - bx
        al[max(0, ys):ys + h, max(0, xs):xs + w] = a[max(0, -ys):ch - ys, max(0, -xs):cw - xs]
        ring = ndimage.binary_dilation(al, iterations=12) & ~ndimage.binary_erosion(al, iterations=6)
        rows = np.arange(ch)[:, None] >= ys + h * .5
        mask = ring & rows
        key = hashlib.md5(crop.tobytes() + mask.tobytes()).hexdigest()[:12]
        cache = f"{GROUND_DIR}/{p['id']}-{key}.png"
        if os.path.exists(cache):
            res = Image.open(cache).convert('RGB')
        else:
            b = io.BytesIO(); crop.save(b, 'PNG'); mb = io.BytesIO(); Image.fromarray((mask * 255).astype(np.uint8)).convert('RGB').save(mb, 'PNG')
            desc = (f"Blend the bottom edge of this {p['k'] == 'town' and 'settlement' or 'landmark'} naturally into the surrounding {GROUND[p['r']]}: "
                    "soft natural ground, little bushes, worn paths, matching the map around it. No cliff edge, no raised platform, no floating island. Keep the buildings unchanged.")
            while True:
                r = call('inpaint_image_pro_flash', dict(description=desc, image_base64=base64.b64encode(b.getvalue()).decode(),
                     mask_image_base64=base64.b64encode(mb.getvalue()).decode(), no_background=False, seed=3))
                t = r['result']['content'][0]['text']
                if 'concurrent' not in t: break
                import time; time.sleep(20)
            m = re.search(r'"?job_id"?:\s*"?([0-9a-f-]{36})', t)
            if not m: print('inpaint refused', p['id'], t[:300]); continue
            jobs[p['id']] = (m.group(1), cache, bx, by, mask); continue
        sel = Image.fromarray((mask * 255).astype(np.uint8))
        out.paste(res, (bx, by), sel)
    import time
    while jobs:
        time.sleep(15)
        for pid, (jid, cache, bx, by, mask) in list(jobs.items()):
            r = call('get_image', dict(job_id=jid))['result']['content']
            st = [c['text'] for c in r if c['type'] == 'text'][0]
            img = [c for c in r if c['type'] == 'image']
            if 'completed' in st and img:
                res = Image.open(io.BytesIO(base64.b64decode(img[0]['data']))).convert('RGB'); res.save(cache)
                out.paste(res, (bx, by), Image.fromarray((mask * 255).astype(np.uint8))); del jobs[pid]
            elif 'fail' in st: print('inpaint failed', pid, st[:200]); del jobs[pid]
    return out
if os.environ.get('GROUND') != '0':
    out = ground_all(Image.open('world.png').convert('RGB'))
    out.save('world.png', optimize=True)
    print('grounded')
