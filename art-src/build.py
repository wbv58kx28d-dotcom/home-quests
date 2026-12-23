# Builds the Hearthlands world image (1000x640 map units at S px each; 4000x2560 by default) from Pixel Lab tilesets and sprites.
# Writes art-src/world.png, ../art/world.webp (256 colours, lossless), ../roads.js and ../art/fog-*.png.
import json, math, os, random, re, sys
if os.environ.get('PYTHONHASHSEED') != '0':     # set iteration order must not change the map between runs
    os.environ['PYTHONHASHSEED'] = '0'; os.execv(sys.executable, [sys.executable] + sys.argv)
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

S = int(os.environ.get('S', 4))   # world px per map unit (the live map is 4: 4000x2560)
K = S / 2                  # scale relative to the original 2000x1280 build (noise, widths, counts follow it)
TIDY = os.environ.get('TIDY', '1') == '1'   # calmer pass: sea-only beaches, calmer water, fewer scattered props
W, H = 1000 * S, 640 * S
T = 16
NX, NY = W // T + 1, H // T + 1   # corner grid
rng = random.Random(42)

# ---------- data: regions from map.js, everything placeable from world.js ----------
src = open('../map.js').read()
REG = [dict(id=m[0], shape=m[1]) for m in re.findall(r"\{id:'(\w+)',n:'[^']*',lv:\d+,max:\d+,c:'[^']*',bonus:'\w+',shape:'([^']*)'\}", src)]
from world import load_world      # places, roads and props come from ../world.js (the Map editor)
WORLD = load_world(os.environ.get('WORLD_JS', '../world.js'))      # WORLD_JS: a scratch copy, for a DRAFT look at places not published yet
ART_UP = dict(sky_1='sky_3', sky_2='sky_4')      # a place still on a small early take is painted from its full-size sprite
if TIDY:
    for p in WORLD['places']:
        if p.get('art') in ART_UP and os.path.exists(f"sprites/{ART_UP[p['art']]}.png"): p['art'] = ART_UP[p['art']]
PL = {p['id']: dict(id=p['id'], r=p['r'], k=p['k'], x=round(p['x']), y=round(p['y']), art=p.get('art') or 'hamlet_11', gather=p.get('gather')) for p in WORLD['places']}
ROADS = [(a, b) for a, b, _ in WORLD['roads'] if a in PL and b in PL]
assert len(REG) == 7 and PL, (len(REG), len(PL))     # places come and go in the Map editor
art = open('../mapart.js').read()
SEED = int(os.environ.get('SEED', 2))        # the live map is seed 2. 0: the rivers and lakes set by hand below. Any other number: water made by rule (gen_water)
DRAFT = os.environ.get('DRAFT') == '1'       # a quick look: writes /tmp/world_draft_<seed>.png and nothing else (no roads.js, fog or site art)
ROADS_JS = '/tmp/roads_draft.js' if DRAFT else '../roads.js'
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
    n = .55 * vnoise_grid(nx, ny, 10 * K, seed) + .3 * vnoise_grid(nx, ny, 4.5 * K, seed + 1) + .15 * vnoise_grid(nx, ny, 2 * K, seed + 2)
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
GRASS_TINT = dict(vale=((.92, 1.06, .84), (0, 4, 0)), wood=((.82, .95, .95), (0, 0, 6)), coast=((1.13, 1.08, 1.0), (10, 8, 8)), plains=((1.12, 1.03, .8), (5, 2, 0)),
                  crag=((.95, .93, .94), (0, 0, 2)), ash=((1.04, .86, .72), (6, 0, 0)), peaks=((.9, 1.0, 1.1), (4, 8, 14)))     # region: (multiply, add) on its grass
RANGE_SCALE, RANGE_HALF, RANGE_OVERLAP = 95, 29, .8      # mountain ranges: size of the crest pattern and half width of a range (px at K=1); how much a peak may hide behind its neighbours
TERRACE_SHARE = .42                  # how much of the highlands' inside steps up a second level
SUMMITS = dict(sky=[(118, 66, 30, 1.5), (64, 36, 16, 1.8)])      # place: steps of raised ground under it (rx, ry, shift south, cliff height; px at K=1)
LAND_PUSH = dict(sky=(70, 12))        # place: (reach in map units, strength) growing land around it, so it stands well inside the coast
ASH_LIFT = (1.3, (20, 15, 17))        # the ash ground: multiply and add
LAVA_W, LAVA_POOLS = 3.2, 2.3         # lava flows: half width in px at K=1; pools where the pool noise rises above this many deviations
PLOT_SIZE, PLOT_LANE, WHEAT_SAT = 44, 4.5, .9      # wheat plots: spacing and lane width in px at K=1, and how much of the gold is kept
BAND_REACH, EDGE_WANDER = 1.0, .6   # land borders: how far (cells at K=1) one ground breaks up into the next, and how much the edge wanders
BANDS = {('G', 'R'): .34, ('R', 'G'): .42, ('R', 'N'): .46, ('N', 'R'): .26, ('R', 'A'): .42, ('A', 'R'): .3, ('G', 'S'): .1, ('S', 'G'): .36}      # (ground, patches of): how thick the patches are right at the border
COAST_GROW, COAST_RAG = 3.5, 15      # cells (at K=1) the land grows past the regions, and how deep the capes and inlets cut
SEA_PULL = dict(tide=(46, 13), brine=(30, 4))          # place: (reach in map units, strength) keeping the sea close by
ISLES = [(338, 62, 26, 15), (62, 52, 15, 10), (957, 40, 13, 9), (760, 618, 17, 8), (28, 600, 9, 7)]      # map units: x, y, rx, ry
inside = ndimage.binary_closing(reg >= 0, structure=np.ones((3, 3)), iterations=round(6 * K))
din = ndimage.distance_transform_edt(inside); dout = ndimage.distance_transform_edt(~inside)
sd = din - dout
SO = SEED * 100                             # a seed also rolls the coast: its capes, inlets and islands
n0 = fbm(NX, NY, 3 + SO); n1 = fbm(NX, NY, 5 + SO)
edge = np.minimum.reduce([cx_, cy_, NX - 1 - cx_, NY - 1 - cy_])
if TIDY:   # a ragged coast that fills more of the canvas: the land grows out toward the frame, with capes, bays and inlets
    nc = vnoise_grid(NX, NY, 5.5 * K, 61 + SO); nc2 = vnoise_grid(NX, NY, 2.4 * K, 62 + SO); nc3 = vnoise_grid(NX, NY, 13 * K, 63 + SO)
    fld = sd + (COAST_GROW + (n0 - .5) * 16 + (n1 - .5) * 6 + (nc - .5) * COAST_RAG + (nc2 - .5) * 5 + (nc3 - .5) * 12) * K
    for pid, (rr, pull) in SEA_PULL.items():      # places that belong out at sea stay there
        if pid in PL: fld -= pull * K * np.exp(-(np.hypot(cx_ * T / S - PL[pid]['x'], cy_ * T / S - PL[pid]['y']) / rr) ** 2)
    for pid, (rr, push) in LAND_PUSH.items():
        if pid in PL: fld += push * K * np.exp(-(np.hypot(cx_ * T / S - PL[pid]['x'], cy_ * T / S - PL[pid]['y']) / rr) ** 2)
    land = fld > 0
    land &= edge > (2.2 + n1 * 3 + nc * 2.5) * K
    isle_c = np.zeros((NY, NX), bool)
    if SEED:                                      # islands by rule: a handful, well offshore and clear of the frame
        ri = np.random.RandomState(8000 + SEED); ISLES = []
        for _ in range(600):
            if len(ISLES) >= 4 + SEED % 4: break
            x, y = ri.uniform(30, 970), ri.uniform(30, 610); j, i = int(y * S / T), int(x * S / T)
            if fld[j, i] > -7 * K or fld[j, i] < -24 * K or any(math.hypot(x - a, y - b) < 120 for a, b, _, _ in ISLES): continue
            rx = ri.uniform(10, 34); ISLES.append((round(x), round(y), round(rx), round(rx * ri.uniform(.5, .75))))
    for (ix_, iy_, irx, iry) in ISLES:            # islands (map units), each with its own wobbly outline
        ang = np.arctan2(cy_ * T / S - iy_, cx_ * T / S - ix_)
        wob = 1 + .22 * np.sin(3 * ang + ix_) + .13 * np.sin(5 * ang + iy_) + (nc2 - .5) * .5
        isle_c |= np.hypot((cx_ * T / S - ix_) / irx, (cy_ * T / S - iy_) / iry) < wob
    land |= isle_c & (edge > 1.5 * K)
else:
    land = (sd + ((n0 - .5) * 18 + (n1 - .5) * 6) * K) > 0
    land &= edge > (3 + n1 * 7 + n0 * 3) * K
land = ndimage.binary_fill_holes(land)
lab, n = ndimage.label(land)
sizes = ndimage.sum(land, lab, range(1, n + 1))
land = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > (5 if TIDY else 10) * K * K])
_, (iy, ix) = ndimage.distance_transform_edt(reg < 0, return_indices=True)
reg = np.where(land, reg[iy, ix], -1)
# every place stands on land
LANDR = dict(tide=0, brine=3)
for p in PL.values():
    i, j = int(round(p['x'] * S / T)), int(round(p['y'] * S / T)); rr = round(LANDR.get(p['id'], 6) * K)
    for jj in range(j - rr, j + rr + 1):
        for ii in range(i - rr, i + rr + 1):
            if math.hypot(jj - j, ii - i) > rr + .5: continue
            if not (0 <= jj < NY and 0 <= ii < NX): continue      # a place near the frame
            if reg[jj, ii] < 0: land[jj, ii] = True; reg[jj, ii] = reg[iy[jj, ii], ix[jj, ii]]

# region borders wobble too: reassign each land corner to the region of a noise-displaced point
dx = ((fbm(NX, NY, 7) - .5) * 7 * K).astype(int); dy = ((fbm(NX, NY, 8) - .5) * 7 * K).astype(int)
if TIDY:   # stronger, broader wobble so region borders (wheat vs crag, forest vs fields) don't run ruler-straight
    wx = vnoise_grid(NX, NY, 22 * K, 71) * .7 + vnoise_grid(NX, NY, 7 * K, 72) * .3
    wy = vnoise_grid(NX, NY, 22 * K, 73) * .7 + vnoise_grid(NX, NY, 7 * K, 74) * .3
    dx = ((wx - wx.mean()) / wx.std() * 5 * K).astype(int); dy = ((wy - wy.mean()) / wy.std() * 5 * K).astype(int)
reg2 = reg[np.clip(cy_ + dy, 0, NY - 1), np.clip(cx_ + dx, 0, NX - 1)]
reg = np.where(land & (reg2 >= 0), reg2, reg)

# ---------- hand-painted terrain from the Map editor ----------
# world.js paint: one letter per `cell` map units (run-length coded). ter: O sea, W lake/river, S sand, G grass, M wheat, F forest,
# R rock, A ash, N snow, . unpainted. hi: H high ground (cliffs at its edge), L low ground (no cliffs), . automatic.
PAINT = WORLD.get('paint') or {}
def rle_dec(code, n):
    out, num = [], ''
    for ch in code:
        if ch.isdigit(): num += ch
        else: out.append(ch * int(num or 1)); num = ''
    return (''.join(out) + '.' * n)[:n]
def paint_layer(key):
    if not PAINT.get(key) or not set(PAINT[key]) - set('0123456789.'): return None
    pw, ph, cell = PAINT['w'], PAINT['h'], PAINT.get('cell', 4)
    g = np.array(list(rle_dec(PAINT[key], pw * ph))).reshape(ph, pw)
    ii = np.clip(np.round(cx_ * T / S / cell).astype(int), 0, pw - 1); jj = np.clip(np.round(cy_ * T / S / cell).astype(int), 0, ph - 1)
    return g[jj, ii]
PT, PH = paint_layer('ter'), paint_layer('hi')
P_GROUND = list('SGMFRAN')
if PT is not None:     # painted land rises from the sea (taking the nearest region), painted sea floods it
    pl_land, pl_sea = np.isin(PT, P_GROUND) | (PT == 'W'), PT == 'O'
    _, (iy2, ix2) = ndimage.distance_transform_edt(reg < 0, return_indices=True)
    reg = np.where(pl_land & (reg < 0), reg[iy2, ix2], reg)
    land = (land | pl_land) & ~pl_sea
    reg = np.where(land, reg, -1)
    print('painted cells', int((PT != '.').sum()))

# ---------- rivers and lakes, drawn at pixel level so they can wander and grow (TIDY) ----------
# rivers (map units): each starts at a lake or in the hills and runs to a lake or the sea. w: half width in px at the source and at the end.
RIV = [dict(pts=[(128, 146), (160, 215), (206, 292), (236, 360)], w=(3, 8), amp=8),
       dict(pts=[(262, 388), (272, 450), (298, 515), (312, 572), (322, 680)], w=(8, 15), amp=9, sea=True),
       dict(pts=[(476, 128), (462, 180), (452, 232), (425, 282), (400, 318)], w=(2.5, 9), amp=9),
       dict(pts=[(402, 334), (428, 400), (468, 458), (498, 515), (506, 572), (498, 680)], w=(9, 16), amp=10, sea=True),
       dict(pts=[(812, 150), (790, 232), (752, 316), (742, 420), (706, 520), (694, 690)], w=(2.5, 17), amp=16, sea=True)]
LAKES = [(250, 372, 34, 20), (392, 322, 24, 15), (128, 142, 9, 6)]      # map units: cx, cy, rx, ry
REEF_BAND, REEF_SHARE = (2.5, 6), .22  # reefs off Saltreach: how far from the shore (terrain cells at K=1), and the share of that band they fill
JETTIES, JETTY_NEAR = 3, (14, 60)     # how many jetties, and how near a coastal place they stand (map units)
MARSH = .56                          # marsh by lakes and river mouths: higher = less of it
GLACIER = .64                         # glacier ice in Starfall's snow: higher = fewer, smaller patches
BRIDGE_SQUARE = 7                     # how strongly a trail prefers to bridge a river where it can cross square
WATER = dict(rivers=6, lakes=3, spacing=140, mouths=4, mouth_gap=230)      # for a seed: how many rivers, lakes and river mouths, and how far apart rivers start and mouths lie (map units)
def gen_water(seed):
    # Rivers by rule. Every land cell knows its cheapest way down to the sea over a noisy cost field (a flood from the coast),
    # so a river started anywhere winds through the easy ground, never climbs, never gets stuck, and joins any river it meets.
    r = np.random.RandomState(9000 + seed)
    nz = vnoise_grid(NX, NY, 9 * K, 7000 + seed) * .65 + vnoise_grid(NX, NY, 3.5 * K, 7100 + seed) * .35
    nz = (nz - nz.min()) / (nz.max() - nz.min())
    cost = .12 + 4.5 * nz ** 2.2                            # strong contrast between easy and hard ground: rivers wind round the hard ground
    lab_, _ = ndimage.label(land); main = lab_ == np.bincount(lab_[land]).argmax()
    pot = np.full((NY, NX), 1e18); par = {}; pq = []
    shore = main & ndimage.binary_dilation(~land)
    u_ = T / S                                              # map units per cell
    inland = ndimage.distance_transform_edt(main) * u_
    cost *= 1 + 2.5 * np.clip(1 - inland / 28, 0, 1)        # a river doesn't run along the beach
    for p in PL.values(): cost *= 1 + 8 * (np.hypot(cx_ * u_ - p['x'], cy_ * u_ - p['y']) < 24)      # nor through a town
    # a few river mouths on the coast, well apart; every river has to find its way to one of them, so rivers are long and gather
    sj, si = np.nonzero(shore); mouths = []
    lowland = np.array([rid not in ('crag', 'peaks') for rid in RID] + [False])[reg[sj, si]]
    for k in r.permutation(len(sj)):
        if len(mouths) >= WATER['mouths']: break
        if not lowland[k] or any(math.hypot(sj[k] - a, si[k] - b) * u_ < WATER['mouth_gap'] for a, b in mouths): continue
        mouths.append((int(sj[k]), int(si[k])))
    for j, i in mouths: pot[j, i] = 0; heapq.heappush(pq, (0., j, i))
    while pq:
        d, j, i = heapq.heappop(pq)
        if d > pot[j, i]: continue
        for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            jj, ii = j + dj, i + di
            if not (0 <= jj < NY and 0 <= ii < NX) or not main[jj, ii]: continue
            nd = d + cost[jj, ii] * (1.414 if dj and di else 1)
            if nd < pot[jj, ii]: pot[jj, ii] = nd; par[jj, ii] = (j, i); heapq.heappush(pq, (nd, jj, ii))
    wgt = np.array([dict(peaks=3, crag=3, wood=2, ash=.4).get(rid, 1) for rid in RID] + [0])[reg] * (inland > 55) * main
    for p in PL.values(): wgt[np.hypot(cx_ * u_ - p['x'], cy_ * u_ - p['y']) < 30] = 0
    rivers, lakes, taken, starts = [], [], {}, []
    for _ in range(400):
        if len(rivers) >= WATER['rivers'] or wgt.sum() <= 0: break
        k = r.choice(NY * NX, p=(wgt / wgt.sum()).ravel()); c = (int(k // NX), int(k % NX))
        if any(math.hypot(c[0] - a, c[1] - b) * u_ < WATER['spacing'] for a, b in starts): wgt[c] = 0; continue
        path = [c]; joins = None
        while path[-1] in par:
            if path[-1] in taken and len(path) > 6:
                joins = taken[path[-1]]
                pp = rivers[joins]['path']; path.append(min(pp, key=lambda q: (q[0] - path[-1][0]) ** 2 + (q[1] - path[-1][1]) ** 2))      # run right into the river it joins
                break
            path.append(par[path[-1]])
        wgt[c] = 0
        if len(path) * u_ < 90: continue
        starts.append(c)
        for (qj, qi) in path:                                # a river that comes this close joins, so two never run side by side
            for dj in (-2, -1, 0, 1, 2):
                for di in (-2, -1, 0, 1, 2): taken.setdefault((qj + dj, qi + di), len(rivers))
        L = len(path) * u_
        step = max(2, round(14 / u_)); pts = [(i * u_, j * u_) for j, i in path[::step]]
        if pts[-1] != (path[-1][1] * u_, path[-1][0] * u_): pts.append((path[-1][1] * u_, path[-1][0] * u_))
        if joins is None and len(pts) > 1:                  # run on out into the sea, so the mouth opens properly
            (ax, ay), (bx, by) = pts[-2], pts[-1]; n_ = math.hypot(bx - ax, by - ay) or 1; pts.append((bx + (bx - ax) / n_ * 26, by + (by - ay) / n_ * 26))
        wend = float(np.clip(8 + L / 40, 10, 17)) if joins is None else float(np.clip(6 + L / 50, 7, 11))
        if joins is not None: rivers[joins]['w'] = (rivers[joins]['w'][0], min(22, rivers[joins]['w'][1] + 2.5))      # a river grows with what flows into it
        rivers.append(dict(pts=pts, w=(3.5, wend), amp=float(r.uniform(8, 13)), sea=joins is None, path=path))
    for rv_ in sorted(rivers, key=lambda v: -len(v['path'])):
        if len(lakes) >= WATER['lakes']: break
        j, i = rv_['path'][int(len(rv_['path']) * r.uniform(.3, .6))]; x, y = i * u_, j * u_; rx = float(r.uniform(18, 32))
        if inland[j, i] < rx + 20 or any(math.hypot(p['x'] - x, p['y'] - y) < rx + 34 for p in PL.values()): continue
        lakes.append((round(x), round(y), round(rx), round(rx * r.uniform(.55, .7))))
    if rivers: j, i = rivers[0]['path'][0]; lakes.append((round(i * u_), round(j * u_), 9, 6))      # a tarn at the first source
    for rv_ in rivers: del rv_['path']
    return rivers, lakes
if SEED and TIDY:
    import heapq
    # Roll once, then keep: the rolled water is saved beside this file and read back on every later build, so the rivers
    # stay where they are when places are added or moved. REROLL=1 (or deleting the file) rolls it again round today's places.
    WFILE = f'water-{SEED}.json'
    if os.path.exists(WFILE) and not os.environ.get('REROLL'):
        _w = json.load(open(WFILE)); LAKES = [tuple(v) for v in _w['lakes']]
        RIV = [dict(v, pts=[tuple(q) for q in v['pts']], w=tuple(v['w'])) for v in _w['rivers']]
    else:
        RIV, LAKES = gen_water(SEED)
        if not DRAFT or os.environ.get('REROLL'): json.dump(dict(rivers=RIV, lakes=LAKES), open(WFILE, 'w'), indent=1)
    print('seed', SEED, 'rivers', [(len(v['pts']), v['sea']) for v in RIV], 'lakes', LAKES)
def catmull(pts, per=24):
    p = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for k in range(1, len(p) - 2):
        p0, p1, p2, p3 = (np.array(q, float) for q in p[k - 1:k + 3])
        for t in np.linspace(0, 1, per, endpoint=False):
            out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(np.array(pts[-1], float)); return np.array(out)
def place_disc(p):      # where a place's sprite stands, in px: centre and radius
    bb = Image.open(f"sprites/{p['art']}.png").convert('RGBA').getbbox(); w, h = bb[2] - bb[0], bb[3] - bb[1]
    return p['x'] * S, p['y'] * S + 20 - h * .45, max(w, h * .8) / 2
RIVPX = np.zeros((H, W), bool); LAKEPX = np.zeros((H, W), bool); RIVLINES = []
RTAN = np.zeros((3, H // 8 + 2, W // 8 + 2), np.float32)      # how much a river runs east-west (0) and north-south (1) at each road cell; 2: the two multiplied, signed, for slanted crossings
if TIDY:
    yy_, xx_ = np.mgrid[0:H, 0:W].astype(np.float32)
    lkn = vnoise_grid(W, H, 22 * K, 931) * .65 + vnoise_grid(W, H, 8 * K, 932) * .35
    for (lx, ly, rx, ry) in LAKES:
        x0, x1 = max(0, int((lx - rx * 1.7) * S)), min(W, int((lx + rx * 1.7) * S)); y0, y1 = max(0, int((ly - ry * 1.7) * S)), min(H, int((ly + ry * 1.7) * S))
        X, Y = xx_[y0:y1, x0:x1] / S - lx, yy_[y0:y1, x0:x1] / S - ly
        ang = np.arctan2(Y, X)
        wob = 1 + .16 * np.sin(3 * ang + lx) + .09 * np.sin(5 * ang + ly) + (lkn[y0:y1, x0:x1] - .5) * .8
        LAKEPX[y0:y1, x0:x1] |= np.hypot(X / rx, Y / ry) < wob
    discs = [place_disc(p) for p in WORLD['places']]
    rimg = Image.new('L', (W, H), 0); rd = ImageDraw.Draw(rimg)
    for ri, rv_ in enumerate(RIV):
        c = catmull(rv_['pts']) * S                                    # px
        seg = np.hypot(*np.diff(c, axis=0).T); s_ = np.r_[0, np.cumsum(seg)]; n_ = int(s_[-1] / 2)
        c = np.stack([np.interp(np.linspace(0, s_[-1], n_), s_, c[:, k]) for k in (0, 1)], 1)       # a point every 2 px
        u = np.linspace(0, 1, n_); s_ = u * s_[-1]
        tan = np.gradient(c, axis=0); tan /= np.hypot(tan[:, 0], tan[:, 1])[:, None] + 1e-6; nor = np.stack([-tan[:, 1], tan[:, 0]], 1)
        a_ = rv_['amp'] * S * np.minimum(1, np.minimum(u * 6, (1 - u) * 6))
        off = a_ * (.62 * np.sin(s_ / (30 * S) * 2 * np.pi + ri * 2.1) + .38 * np.sin(s_ / (13 * S) * 2 * np.pi + ri * 4.3))
        c = c + nor * off[:, None]
        for _ in range(3):                                             # keep clear of every place, then smooth the push out
            for (dx_, dy_, dr_) in discs:
                v = c - (dx_, dy_); d = np.hypot(v[:, 0], v[:, 1]); need = dr_ + rv_['w'][1] + 10
                m = d < need
                c[m] = (dx_, dy_) + v[m] / (d[m, None] + 1e-6) * need
            k_ = np.ones(31) / 31
            cs = np.stack([np.convolve(np.pad(c[:, k], 15, mode='edge'), k_, 'valid') for k in (0, 1)], 1)
            c = cs
        hw = (rv_['w'][0] + (rv_['w'][1] - rv_['w'][0]) * u ** .85) * K / 2      # widths are given in px for the live map
        hw *= 1 + .12 * np.sin(s_ / (7 * S) + ri)                       # the width breathes a little
        if rv_.get('sea'): hw *= 1 + 1.6 * np.clip((u - .8) / .2, 0, 1) ** 2     # opens into a mouth
        for (x, y), r in zip(c, hw): rd.ellipse((x - r, y - r, x + r, y + r), fill=255)
        RIVLINES.append((c, hw))
        tn_ = np.gradient(c, axis=0); tn_ /= np.hypot(tn_[:, 0], tn_[:, 1])[:, None] + 1e-6
        for (x, y), (tx, ty), r_ in zip(c[::3], tn_[::3], hw[::3]):          # which way the river runs, per 8 px cell
            j0, j1, i0, i1 = int((y - r_ - 8) // 8), int((y + r_ + 8) // 8) + 1, int((x - r_ - 8) // 8), int((x + r_ + 8) // 8) + 1
            if j0 < 0 or i0 < 0 or j1 >= RTAN.shape[1] or i1 >= RTAN.shape[2]: continue
            RTAN[0, j0:j1, i0:i1] = abs(tx); RTAN[1, j0:j1, i0:i1] = abs(ty); RTAN[2, j0:j1, i0:i1] = tx * ty
    RIVPX = (np.array(rimg) > 0) & ~LAKEPX
    del rimg
INLPX = RIVPX | LAKEPX
def pool(m, n):      # pixel mask -> True where any pixel of the n x n block is set
    return m[:H // n * n, :W // n * n].reshape(H // n, n, W // n, n).any((1, 3))
# corner-grid copies for the rules that work on terrain cells
def near_corner(m):
    big = np.zeros((NY * T, NX * T), bool); big[T // 2:T // 2 + H, T // 2:T // 2 + W] = m
    return big.reshape(NY, T, NX, T).any((1, 3))
riv_cc, lake_cc = near_corner(RIVPX), near_corner(LAKEPX)

# ---------- terrain ----------
O, Sd, G, M, F, R, A, N = 'OSGMFRAN'
TER = np.full((NY, NX), O, dtype='<U1')
nF, nM, nR, nX = fbm(NX, NY, 11), fbm(NX, NY, 21), fbm(NX, NY, 31), fbm(NX, NY, 41)
nM = .6 * nM + .4 * vnoise_grid(NX, NY, 2.5 * K, 99)
for k, rid in enumerate(RID):
    m = reg == k
    if rid == 'vale':   t = np.where(nF > .72, F, G if TIDY else np.where(nM > .78, M, G))    # tidy: wheat only in Goldmeadow
    elif rid == 'wood': t = np.where(nF > .30, F, G)
    elif rid == 'coast': t = np.where(nF > .80, F, G)
    elif rid == 'plains': t = np.where((nM > (.34 if TIDY else .45)) & (nX > (.2 if TIDY else .35)), M, np.where(nF > .78, F, G))
    elif rid == 'crag': t = np.where(nX > .82, G, R)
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
if TIDY: PARCEL = np.full((NY, NX), -1); npar = 0     # Goldmeadow's fields are cut into plots at pixel level, further down
if False:
    pr = np.random.RandomState(606)
    plains = reg == RID.index('plains')
    TER[plains & (TER == M)] = G
    PARCEL = np.full((NY, NX), -1); npar = 0
    y = 0
    while y < NY:
        h = pr.randint(round(5 * K), round(10 * K) + 1); x = -pr.randint(0, round(8 * K) + 1)
        while x < NX:
            w = pr.randint(round(6 * K), round(14 * K) + 1)
            cy, cx = min(NY - 1, y + h // 2), min(NX - 1, max(0, x + w // 2))
            if nM[cy, cx] > .4 and pr.rand() < .85:
                blk = np.zeros((NY, NX), bool); blk[y + 1:y + h, max(0, x + 1):max(0, x + w)] = True
                cut = blk & plains & (TER == G)
                if cut.sum() < .85 * blk.sum(): x += w; continue     # a field cut by the region edge would be a wedge: leave it grass
                PARCEL[cut] = npar; npar += 1
                TER[cut] = M
            x += w
        y += h
if not TIDY: PARCEL = np.full((NY, NX), -1); npar = 0
PARCEL0 = np.bincount(PARCEL[PARCEL >= 0], minlength=max(npar, 1)) if npar else None
TER[~land] = O
if PT is not None: m_ = np.isin(PT, P_GROUND); TER[m_] = PT[m_]
lake_c = np.zeros((NY, NX), bool)
for (lx, ly, rx, ry) in ([] if TIDY else LAKES):     # tidy: lakes are painted at pixel level (LAKEPX)
    ang = np.arctan2(cy_ * T / S - ly, cx_ * T / S - lx)
    wob = 1 + .18 * np.sin(3 * ang + lx) + .1 * np.sin(5 * ang + ly)
    d = np.hypot((cx_ * T / S - lx) / rx, (cy_ * T / S - ly) / ry)
    TER[(d < wob) & land] = O; lake_c |= (d < wob) & land
if PT is not None: TER[PT == 'W'] = O; lake_c |= PT == 'W'          # painted lakes and rivers
rocky = np.isin(reg, [RID.index(x) for x in ('crag', 'ash', 'peaks')])
# harbour towns: a cove of open sea right under the town's own little harbour (Port Brine's dock is at the bottom of its sprite)
COVES = dict(brine=(6, 23, 17, 21))     # map units from the place: dx, dy of the cove centre, rx, ry
if TIDY:
    for pid, (cdx, cdy, crx, cry) in COVES.items():
        if pid not in PL: continue
        px_, py_ = PL[pid]['x'] + cdx, PL[pid]['y'] + cdy
        ang = np.arctan2(cy_ * T / S - py_, cx_ * T / S - px_)
        d = np.hypot((cx_ * T / S - px_) / crx, (cy_ * T / S - py_) / cry)
        TER[(d < 1 + .12 * np.sin(3 * ang + 1)) & (TER != O)] = O
water = TER == O
near_w = ndimage.binary_dilation(water, structure=np.ones((3, 3))) & ~water
near_w2 = ndimage.binary_dilation(water, structure=np.ones((5, 5))) & ~water
if TIDY:                   # beaches only on the sea, one cell wide; lakes keep grassy banks
    sea = water & ~lake_c
    near_s = ndimage.binary_dilation(sea, structure=np.ones((3, 3)), iterations=max(1, round(K))) & ~water
    TER[near_s & ~rocky] = Sd
    TER[near_w & rocky & ~np.isin(TER, [A, N])] = R
    # Saltreach is a real coast: dunes run inland from its beaches
    dsea_c = ndimage.distance_transform_edt(~sea)
    TER[(reg == RID.index('coast')) & np.isin(TER, [G, F]) & (dsea_c < (2.2 + nX * 5.5) * K)] = Sd
else:
    TER[near_w & ~rocky] = Sd
    TER[near_w2 & ~rocky & (nX > .5)] = Sd
    TER[near_w & rocky] = R

river_c = np.zeros((NY, NX), bool)
if TIDY:   # the pixel rivers and lakes: woods and fields step back from the banks, and the cell rules know where the water is
    wet_cc = ndimage.binary_dilation(riv_cc | lake_cc, iterations=1)
    TER[wet_cc & np.isin(TER, [F, M])] = G
    river_c = riv_cc & land
for ri, pts in enumerate([] if TIDY else [r['pts'] for r in RIV]):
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
            if K > 1:          # bigger worlds: carve a round brush so the river keeps its width in map units
                rw = .55 * K * (.6 + .4 * min(1, u * 3))
                for jj in range(int(y - rw) - 1, int(y + rw) + 2):
                    for ii in range(int(x - rw) - 1, int(x + rw) + 2):
                        if 0 <= ii < NX and 0 <= jj < NY and land[jj, ii] and math.hypot(ii - x, jj - y) <= rw:
                            TER[jj, ii] = O; river_c[jj, ii] = True
            elif 0 <= i < NX and 0 <= j < NY and land[j, i]:
                TER[j, i] = O; river_c[j, i] = True
                if (x - i) > .3 and i + 1 < NX and land[j, i + 1]: TER[j, i + 1] = O; river_c[j, i + 1] = True
if TIDY and npar:   # a field that a river or lake took a big bite out of becomes grass again, so no wedge-shaped fields
    left = np.bincount(PARCEL[(PARCEL >= 0) & (TER == M)], minlength=npar)
    for k in np.nonzero(left < .7 * PARCEL0)[0]:
        TER[(PARCEL == k) & (TER == M)] = G; PARCEL[PARCEL == k] = -1
if TIDY:   # no stray little squares of one ground inside another (rock blocks in the ash, sand flecks): they take the ground around them
    for t in (R, A, N, Sd, G):
        lab, n = ndimage.label(TER == t)
        if not n: continue
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        for k in np.nonzero(sizes < 14 * K * K)[0]:
            m = lab == k + 1
            ring = ndimage.binary_dilation(m, iterations=1) & ~m & (TER != O)
            if ring.any():
                vals, cnt = np.unique(TER[ring], return_counts=True); TER[m] = vals[cnt.argmax()]
if TIDY:   # after the rivers: beaches again where a river mouth cut the shore, and no thin grass spits into the sea
    sea2 = (TER == O) & ~lake_c & ~river_c
    # a river reaching the sea opens into a small estuary instead of leaving a grass spit beside it
    rv2 = ndimage.binary_dilation(river_c, iterations=round(1.5 * K)); sv2 = ndimage.binary_dilation(sea2, iterations=round(1.5 * K))
    TER[rv2 & sv2 & (TER != O)] = O
    sea2 = (TER == O) & ~lake_c & ~river_c
    for _ in range(2):
        wn = ndimage.convolve((TER == O).astype(int), np.ones((3, 3), int), mode='constant') - (TER == O)
        TER[(TER != O) & (wn >= 6) & ~rocky] = O
    near_s2 = ndimage.binary_dilation(sea2, structure=np.ones((3, 3)), iterations=max(1, round(K))) & np.isin(TER, [G, F, M]) & ~rocky
    TER[near_s2] = Sd
# clearings around places and roads
def base_for(r): return R if r in ('crag', 'ash') else (N if r == 'peaks' else G)
for p in PL.values():
    px, py = p['x'] * S / T, p['y'] * S / T
    d = np.hypot(cx_ - px, cy_ - py)
    m = (d < 4.2 * K) & (TER != O)
    if TIDY: m &= np.isin(TER, [F, M])      # only open up woods and fields; no round patches on rock or ash
    TER[m] = G if TIDY else base_for(p['r'])
if PT is not None:   # the painting wins over everything random above, except the beach the shore puts on painted grass
    m_ = np.isin(PT, P_GROUND) & ~((TER == Sd) & np.isin(PT, [G, M, F]))
    TER[m_] = PT[m_]; TER[(PT == 'O') | (PT == 'W')] = O
# roads: least-cost paths over the land on an 8 px grid, preferring roads already built.
# Water is crossed in one straight run from bank to bank (never turning mid-stream), so a bridge fits: east-west,
# north-south, or at the slant the diagonal bridge pieces are drawn at (two cells across for one up or down).
import heapq
RG = 2                                   # road grid cells per terrain cell
RX, RY = (NX - 1) * RG, (NY - 1) * RG     # 8 px cells
cj = np.clip((np.arange(RY) / RG + .5).astype(int), 0, NY - 1); ci = np.clip((np.arange(RX) / RG + .5).astype(int), 0, NX - 1)
terR = TER[cj][:, ci]
wetR = terR == O
rivR = river_c[cj][:, ci]
if TIDY:
    inlR = pool(ndimage.binary_dilation(INLPX, iterations=3), 8)
    for p in PL.values():      # a place always has a dry doorstep, so a trail can leave it
        j, i = int(p['y'] * S / 8), int(p['x'] * S / 8); inlR[max(0, j - 1):j + 2, max(0, i - 1):i + 2] = False
    rivR = (rivR & wetR) | (pool(ndimage.binary_dilation(RIVPX, iterations=3), 8) & ~pool(LAKEPX, 8))
    wetR = wetR | inlR
COST = dict(O=1, S=1.6, G=1, M=1.15, F=2.6, R=1.7, A=1.9, N=2.6)
cost = np.vectorize(COST.get)(terR).astype(float)
cost *= .45 + vnoise_grid(RX, RY, 7 * K, 77) * 1.1 + vnoise_grid(RX, RY, 3 * K, 78) * .6
bank = ndimage.binary_dilation(wetR, iterations=round(2 * K)) & ~wetR
cost[bank] += 1.4                                     # keep roads off the riverbanks
cost[wetR & rivR] = 9                                 # a river crossing (bridge)
cost[wetR & ~rivR] = 400                              # lakes and sea: practically never
used = np.zeros((RY, RX), np.uint8)
USEF = (1, .85, .6) if TIDY else (1, .72, .72)     # tidy: roads near an existing road merge into it instead of running alongside
DIRS = ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1), (1,2),(1,-2),(-1,2),(-1,-2))     # the last four: slanted crossings, on water only
DIAG = TIDY and os.environ.get('DIAG', '1') == '1'      # DIAG=0: straight crossings only, as before the diagonal bridges
def bbox_w(k):
    f = f'sprites/{k}.png'
    if not os.path.exists(f): return 0
    bb = Image.open(f).convert('RGBA').getbbox(); return bb[2] - bb[0] if bb else 0
DIAG_W = {(kind, d): bbox_w(f'{kind}_{d}_1') for kind in ('woodbridge', 'stonebridge') for d in ('d1', 'd2')}
DIAG = DIAG and all(DIAG_W.values())
BRIDGE_FIT = (.75, 1.6)               # how far a bridge piece may be scaled to fit its span
DIAG_WOOD = 64                        # a slanted crossing up to this many px across is timber, wider is stone
def diag_of(e0, e1):      # '' for a straight crossing; 'd1' rises to the right, 'd2' falls to the right
    dy, dx = e1[0] - e0[0], e1[1] - e0[1]
    return '' if not dx or not dy else ('d1' if dx * dy < 0 else 'd2')
def diag_piece(e0, e1):
    """-> (kind, scale) of the slanted piece for this crossing, or None when neither fits (the trail then crosses straight)"""
    d = diag_of(e0, e1); across = abs(e1[1] - e0[1]) * 8 + 8
    if {terR[e0], terR[e1]} & {N, A}: return None         # ice and basalt bridges only come straight
    kinds = ('woodbridge', 'stonebridge') if across - 8 <= DIAG_WOOD else ('stonebridge', 'woodbridge')
    for kind in kinds:
        f = across / DIAG_W[kind, d]
        if BRIDGE_FIT[0] <= f <= BRIDGE_FIT[1]: return kind, f
    return None
def crossings(cells):     # the water runs of a path: (index of the first wet cell, index after the last, dry cell before, dry cell after)
    res = []; i = 0; n = len(cells)
    while i < n:
        if wetR[cells[i]]:
            j = i
            while j < n and wetR[cells[j]]: j += 1
            res.append((i, j, cells[max(0, i - 1)], cells[min(n - 1, j)])); i = j
        else: i += 1
    return res
def astar(a, b, diag=False):
    A, B = PL[a], PL[b]
    s0 = (int(A['y'] * S / 8), int(A['x'] * S / 8)); g0 = (int(B['y'] * S / 8), int(B['x'] * S / 8))
    h = lambda p: math.hypot(p[0] - g0[0], p[1] - g0[1]) * .9
    st0 = (s0, -1)
    best = {st0: 0}; prev = {}; pq = [(h(s0), 0, st0)]; end = None
    while pq:
        f, gc, st = heapq.heappop(pq)
        p, d = st
        if p == g0: end = st; break
        if gc > best.get(st, 1e18): continue
        for k, (dy, dx) in enumerate(DIRS):
            q = (p[0] + dy, p[1] + dx)
            if not (0 <= q[0] < RY and 0 <= q[1] < RX): continue
            inw, qw = wetR[p], wetR[q]
            if k >= 8:                                      # a slanted step: only as part of a crossing, and never over a spit of land
                if not diag or not (inw or qw) or not (rivR[q] if qw else rivR[p]): continue      # rivers only: no slanted piers out to sea
                if inw and qw and not (wetR[p[0], p[1] + dx // 2] and wetR[q[0], q[1] - dx // 2]): continue
            elif (inw or qw) and dx and dy: continue        # no 45 degree steps into, inside or out of water
            if inw and d != k: continue                     # keep going straight while on the water
            c = cost[q] * USEF[used[q]] * (2.236 if k >= 8 else 1.414 if dx and dy else 1)
            if qw and rivR[q]:                              # cross where the river runs square to the bridge
                along = (dx * dx * RTAN[0, q[0], q[1]] ** 2 + dy * dy * RTAN[1, q[0], q[1]] ** 2 + 2 * dx * dy * RTAN[2, q[0], q[1]]) / (dx * dx + dy * dy)
                c *= 1 + BRIDGE_SQUARE * max(0, along)
            nst = (q, k if qw else -1)
            ng = gc + c
            if ng < best.get(nst, 1e18): best[nst] = ng; prev[nst] = st; heapq.heappush(pq, (ng + h(q), ng, nst))
    if end is None: return [s0, g0]      # walled in by water: a straight line, and the audit will say so
    path = [end]
    while path[-1] != st0: path.append(prev[path[-1]])
    return [st[0] for st in path[::-1]]
def chaikin(pts, k=3):
    if len(pts) < 3: return pts
    for _ in range(k):
        out = [pts[0]]
        for p, q in zip(pts, pts[1:]):
            out += [(.75 * p[0] + .25 * q[0], .75 * p[1] + .25 * q[1]), (.25 * p[0] + .75 * q[0], .25 * p[1] + .75 * q[1])]
        out.append(pts[-1]); pts = out
    return pts
def resample(pts, step):
    L = sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(pts, pts[1:])); n = max(1, math.ceil(L / step))
    acc = [0]
    for p, q in zip(pts, pts[1:]): acc.append(acc[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    res = []; k = 0
    for t in range(n + 1):
        d = L * t / n
        while k < len(acc) - 2 and acc[k + 1] < d: k += 1
        seg = acc[k + 1] - acc[k] or 1; u = (d - acc[k]) / seg
        res.append((pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u))
    return res
cell_xy = lambda c: ((c[1] + .5) * 8 / S, (c[0] + .5) * 8 / S)      # road cell -> map units
ROADPATH = {}; BRIDGES = []
order = sorted(ROADS, key=lambda r: math.hypot(PL[r[0]]['x'] - PL[r[1]]['x'], PL[r[0]]['y'] - PL[r[1]]['y']))
for a, b in order:
    cells = astar(a, b, DIAG)
    if DIAG and any(diag_of(e0, e1) and not diag_piece(e0, e1) for _, _, e0, e1 in crossings(cells)): cells = astar(a, b)      # no slanted piece fits: cross straight
    if TIDY:
        on = np.zeros((RY, RX), bool)
        for c in cells: on[c] = True
        used[ndimage.binary_dilation(on, iterations=2) & (used == 0)] = 1
    for c in cells: used[c] = 2
    # split into land stretches and straight crossings (one dry cell each side of the water)
    parts = []; i = 0; n = len(cells)
    while i < n:
        if wetR[cells[i]]:
            j = i
            while j < n and wetR[cells[j]]: j += 1
            e0, e1 = cells[max(0, i - 1)], cells[min(n - 1, j)]
            parts.append(('bridge', [cell_xy(e0), cell_xy(e1)]))
            BRIDGES.append(dict(a=e0, b=e1, horiz=e0[0] == e1[0], diag=diag_of(e0, e1), road=f'{a}|{b}'))
            i = j + 1
        else:
            j = i
            while j < n and not wetR[cells[j]]: j += 1
            seg = cells[i:j]
            if j < n and len(seg) > 1: seg = seg[:-1]
            parts.append(('land', [cell_xy(c) for c in seg]))
            i = j
    pts = []
    for kind, ps in parts:
        if kind == 'land':
            sub = ps[::2] if len(ps) > 6 else ps
            if sub[-1] != ps[-1]: sub = sub + [ps[-1]]
            if pts: sub = [pts[-1]] + sub
            sm = chaikin(sub, 3)
            pts += sm[1:] if pts else sm
        else:
            pts += ps if not pts else ps
    pts[0] = (PL[a]['x'], PL[a]['y']); pts[-1] = (PL[b]['x'], PL[b]['y'])
    ROADPATH[f'{a}|{b}'] = [(round(x, 1), round(y, 1)) for x, y in resample(pts, 3)]
def road_points(a, b):
    return ROADPATH[f'{a}|{b}'] if f'{a}|{b}' in ROADPATH else ROADPATH[f'{b}|{a}'][::-1]
open(ROADS_JS, 'w').write('// Road paths in map units, painted into art/world.webp by art-src/build.py. Generated: do not edit.\nconst ROADPATHS=' + json.dumps(ROADPATH, separators=(',', ':')) + ';\n')
print('bridges', len(BRIDGES), sum(1 for b in BRIDGES if b['diag']), 'slanted')
roadmask_c = np.zeros((NY, NX), bool)
for a, b in ROADS:
    for x, y in road_points(a, b):
        i, j = int(round(x * S / T)), int(round(y * S / T))
        roadmask_c[max(0, j-1):j+2, max(0, i-1):i+2] = True
TER[roadmask_c & (TER == F)] = G

# ---------- sanitise so every cell is one tileset tile ----------
PAIRS = {'OS': 'ocean_sand', 'SG': 'sand_grass', 'OG': 'ocean_grass', 'GM': 'grass_meadow', 'GR': 'grass_rock',
         'GF': 'grass_forest', 'RA': 'rock_ash', 'RN': 'rock_snow', 'OR': 'ocean_rock'}
if TIDY: PAIRS |= {'ON': 'ocean_snow', 'OA': 'ocean_ash'}      # snow and ash meet the sea themselves, without a ring of rock
if TIDY and os.environ.get('SEACLIFF', '1') == '1' and os.path.exists('tiles/ocean_cliff.json'): PAIRS['OR'] = 'ocean_cliff'      # rock meets the sea as a tall cliff (same tile patterns as ocean_rock)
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
                    if y == O: continue      # never flood land to fix a join: that digs moats along borders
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
TEXK = {}
if TIDY:
    # forests are painted as packed trees later, so the ground under them is grass
    TER_REAL = TER; TER = np.where(TER == F, G, TER)
    # big Pixel Lab textures (vary/raw) for cells of one terrain, so the 16 px tile repeat disappears
    TEXSRC = {G: ('grass_1', 'sand_grass', 1, 0), M: ('wheat_1', 'grass_meadow', 1, 0), Sd: ('sand_1', 'ocean_sand', 1, 8),
              R: ('rock_1', 'grass_rock', 1, 0), A: ('ash_2', 'rock_ash', 1, 0), N: ('snow_1', 'rock_snow', 1, 0)}
    def full_tile(name, want):
        for pat, img in SETS[name][1]:
            if all(pat[r][q] == want for r in (1, 2) for q in (1, 2)): return img
    def seamless(a, seed):
        h, w = a.shape[:2]; b = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
        yy, xx = np.mgrid[0:h, 0:w]
        d = np.minimum(np.minimum(yy, h - 1 - yy), np.minimum(xx, w - 1 - xx)) / (h / 2)
        pick = np.random.RandomState(seed).rand(h, w) < np.clip((d - .08) / .45, 0, 1)
        return np.where(pick[..., None], a, b)
    TEXALT = {G: 'grass_3', R: 'rock_3', A: 'ash_3', N: 'snow_3'}
    for t, (src, ts, want, crop) in TEXSRC.items():
        a = np.array(Image.open(f'vary/raw/tex_{src}.png').convert('RGB')).astype(np.float32)
        if crop: a = a[crop:-crop, crop:-crop]
        a = seamless(a, 7)
        ref = np.array(full_tile(ts, want).convert('RGB')).astype(np.float32).reshape(-1, 3)
        m, sd_ = a.reshape(-1, 3).mean(0), a.reshape(-1, 3).std(0) + 1e-3
        a = (a - m) / sd_ * np.minimum(sd_, ref.std(0) * 1.15) + ref.mean(0)      # same colours as the tile it replaces
        TEXK[t] = Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert('RGBA')
        TEXK[t, 'flip'] = TEXK[t].transpose(Image.FLIP_LEFT_RIGHT)
        if t in TEXALT and os.path.exists(f'vary/raw/tex_{TEXALT[t]}.png'):      # a second take of the same ground, mixed in by noise so wide areas don't repeat
            b_ = seamless(np.array(Image.open(f'vary/raw/tex_{TEXALT[t]}.png').convert('RGB')).astype(np.float32), 7)
            m2, s2 = b_.reshape(-1, 3).mean(0), b_.reshape(-1, 3).std(0) + 1e-3
            TEXK[t, 'alt'] = ((b_ - m2) / s2 * np.minimum(s2, ref.std(0) * 1.15) + ref.mean(0)).clip(0, 255)
    def xtex(name, like=None, mul=(1, 1, 1), add=(0, 0, 0), keep=.85):
        # one of the extra ground textures (vary/raw/tex_<name>.png). `like`: a base ground whose colour it takes (times mul, plus add),
        # so it sits in the map's palette; without it the texture keeps its own colours
        if not os.path.exists(f'vary/raw/tex_{name}.png'): return None
        a = seamless(np.array(Image.open(f'vary/raw/tex_{name}.png').convert('RGB')).astype(np.float32), 7)
        if like is not None:
            tgt = np.asarray(TEXK[like].convert('RGB')).reshape(-1, 3).mean(0) * np.array(mul) + np.array(add)
            a = (a - a.reshape(-1, 3).mean(0)) * keep + tgt
        return a.clip(0, 255).astype(np.float32)
    def lay(tex, m):      # paint texture `tex` wherever mask m is set
        if tex is None or not m.any(): return
        ys_, xs_ = np.nonzero(m); gr[ys_, xs_] = tex[ys_ % tex.shape[0], xs_ % tex.shape[1]]
for j in range(NY - 1):
    for i in range(NX - 1):
        c = {TER[j, i], TER[j, i+1], TER[j+1, i], TER[j+1, i+1]}
        uni = next(iter(c)) if len(c) == 1 else None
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
            if uni in TEXK:
                tex = TEXK[uni, 'flip'] if uni == M and PARCEL[j, i] % 2 else TEXK[uni]
                tx, ty = (i * T) % tex.width, (j * T) % tex.height
                im = tex.crop((tx, ty, tx + T, ty + T))
            elif not TIDY and len(c) <= 1 and rng.random() < .5: im = im.transpose(Image.FLIP_LEFT_RIGHT)
            out.paste(im, (i * T, j * T))
print('fallback tiles', miss, 'bad cells', bad)
REEFPX = np.zeros((H, W), bool)
if TIDY and os.environ.get('REEF') == '1' and os.path.exists('tiles/ocean_reef.json'):
    # reefs and sandbars off Saltreach: not a ground of its own, so the ocean_reef tiles are laid over open sea in patches.
    # Off unless REEF=1: the set has one full reef tile, so a patch reads as a slab of the same tile (docs/plans/13-map-build-catchup.md)
    meta = json.load(open('tiles/ocean_reef.json')); sheet = Image.open('tiles/ocean_reef.png').convert('RGBA')
    RT = {}
    for t in meta['tileset_data']['tiles']:
        bb = t['bounding_box']; p = t['pattern_4x4']
        RT[tuple(p[f'row_{r}'][q] for r in (1, 2) for q in (1, 2))] = sheet.crop((bb['x'], bb['y'], bb['x'] + 16, bb['y'] + 16))
    dland, (ny_, nx_) = ndimage.distance_transform_edt(reg < 0, return_indices=True)
    rn = vnoise_grid(NX, NY, 3 * K, 971) * .6 + vnoise_grid(NX, NY, 1.5 * K, 972) * .4
    REEF = (TER == O) & ~river_c & ~lake_c & (reg[ny_, nx_] == RID.index('coast')) & (dland >= REEF_BAND[0] * K) & (dland <= REEF_BAND[1] * K) & (rn > np.percentile(rn, 100 - REEF_SHARE * 100))
    REEF[:3] = REEF[-3:] = False; REEF[:, :3] = REEF[:, -3:] = False
    REEF = ndimage.binary_opening(REEF, structure=np.ones((2, 2), bool))
    for j, i in zip(*np.nonzero(REEF[:-1, :-1] | REEF[1:, :-1] | REEF[:-1, 1:] | REEF[1:, 1:])):
        key = (int(REEF[j, i]), int(REEF[j, i + 1]), int(REEF[j + 1, i]), int(REEF[j + 1, i + 1]))
        if key in RT and i * T < W and j * T < H: out.paste(RT[key], (i * T, j * T)); REEFPX[j * T:(j + 1) * T, i * T:(i + 1) * T] = True
    print('reef tiles', int(REEFPX.sum()) // (T * T))
LABPX = None
if TIDY:
    # ---------- land borders at pixel level: every tile whose four corners are land is repainted from the big textures,
    # with a wandering edge in place of the 16 px staircase and a band where each ground breaks up into the next ----------
    LT = [Sd, G, M, R, A, N]
    def up(a, mode=Image.BICUBIC):           # corner grid -> pixels
        return np.asarray(Image.fromarray(np.asarray(a, np.float32)).resize((NX * T, NY * T), mode))[T // 2:T // 2 + H, T // 2:T // 2 + W]
    def pnoise(scale, seed): return vnoise_grid(W, H, scale, seed).astype(np.float32)
    isl = np.isin(TER, LT)
    pure = isl[:-1, :-1] & isl[1:, :-1] & isl[:-1, 1:] & isl[1:, 1:]
    purepx = np.kron(pure, np.ones((T, T), bool))[:H, :W]
    wide = {}; best = np.full((H, W), -9, np.float32); LABPX = np.zeros((H, W), np.uint8)
    for k, t in enumerate(LT):
        I = (TER == t).astype(np.float32)
        wide[t] = up(ndimage.gaussian_filter(I, BAND_REACH * K), Image.BILINEAR)
        sc = up(ndimage.gaussian_filter(I, .5 * K)) + EDGE_WANDER * (pnoise(24 * K, 300 + k) * .6 + pnoise(7 * K, 320 + k) * .4 - .5)
        m = sc > best; best[m] = sc[m]; LABPX[m] = k
    del best, sc
    base = LABPX.copy(); BANDPX = {}
    for (a, b), dens in BANDS.items():       # patches of ground b inside ground a, thinning out away from the border
        blob = pnoise(13 * K, 340 + LT.index(b) * 7 + LT.index(a)) * .7 + pnoise(5 * K, 360 + LT.index(b) * 7 + LT.index(a)) * .3
        blob = np.clip((blob - blob.mean()) / blob.std() * .3 + .5, 0, 1)
        BANDPX[a, b] = (base == LT.index(a)) & (blob < dens * np.clip(wide[b] / .5, 0, 1) ** 2.4)
        LABPX[BANDPX[a, b]] = LT.index(b)
    del base, blob
    # Goldmeadow's fields: small irregular plots with grass lanes and hedges between, clear of water, places and trails
    from scipy.spatial import cKDTree
    kM, kG = LT.index(M), LT.index(G)
    PLOT = np.full((H, W), -1, np.int32); fm = (LABPX == kM) & purepx
    if fm.any():
        ys, xs = np.nonzero(fm.any(1))[0], np.nonzero(fm.any(0))[0]
        y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
        pr = np.random.RandomState(606); st = PLOT_SIZE * K
        seeds = np.array([(x + pr.uniform(-.38, .38) * st, y + pr.uniform(-.38, .38) * st)
                          for y in np.arange(y0 - st, y1 + st, st * .85) for x in np.arange(x0 - st + (st / 2 if int(y / st) % 2 else 0), x1 + st, st)])
        wxp = (pnoise(20 * K, 371)[y0:y1, x0:x1] - .5) * 26 * K; wyp = (pnoise(20 * K, 372)[y0:y1, x0:x1] - .5) * 26 * K     # bent boundaries
        gy, gx = np.mgrid[y0:y1, x0:x1]
        d, idx = cKDTree(seeds).query(np.stack([(gx + wxp).ravel(), (gy + wyp).ravel()], 1), k=2)
        pid = idx[:, 0].reshape(gy.shape); lane = ((d[:, 1] - d[:, 0]) < PLOT_LANE * K).reshape(gy.shape)
        keep_ = fm[y0:y1, x0:x1] & ~lane & (pr.rand(len(seeds)) < .88)[pid]
        clear = ndimage.binary_dilation(INLPX[y0:y1, x0:x1], iterations=round(9 * K))
        rdm = np.zeros((H, W), bool)
        for pts in ROADPATH.values():
            for x, y in resample([(x * S, y * S) for x, y in pts], 3): rdm[int(min(H - 1, y)), int(min(W - 1, x))] = True
        clear |= ndimage.binary_dilation(rdm[y0:y1, x0:x1], iterations=round(5 * K))
        for (dx_, dy_, dr_) in discs: clear |= np.hypot(gx - dx_, gy - dy_) < dr_ + 26 * K
        keep_ &= ~clear
        area = np.bincount(pid[keep_], minlength=len(seeds)); full = np.bincount(pid[~lane], minlength=len(seeds))
        keep_ &= (area > .55 * full)[pid] & (area > (st * .45) ** 2)[pid]            # no slivers: a plot that lost too much goes back to grass
        PLOT[y0:y1, x0:x1] = np.where(keep_, pid, -1)
        LABPX[fm & (PLOT < 0)] = kG
        del d, idx, gy, gx, wxp, wyp, rdm
    gr = np.zeros((H, W, 3), np.float32)
    for k, t in enumerate(LT):
        tex = np.asarray(TEXK[t].convert('RGB')); m = (LABPX == k) & purepx
        gr[m] = np.tile(tex, (H // tex.shape[0] + 1, W // tex.shape[1] + 1, 1))[:H, :W][m]
        if (t, 'alt') in TEXK: lay(TEXK[t, 'alt'], m & (pnoise(60 * K, 400 + k) * .7 + pnoise(20 * K, 410 + k) * .3 > .54))
    # grounds of their own, from the extra textures: each region's grass, the foothills, the frost line, the burnt edge of the Wastes
    XPX = np.zeros((H, W), bool)                       # painted from an extra texture: the region grass tint leaves these alone
    def regw(rid): return up(ndimage.gaussian_filter((reg == RID.index(rid)).astype(np.float32), 2.2 * K), Image.BILINEAR)
    xn = pnoise(34 * K, 421) * .6 + pnoise(11 * K, 422) * .4; xn = (xn - xn.mean()) / xn.std() * .18
    isG, isR, isS = (LABPX == LT.index(G)) & purepx, (LABPX == LT.index(R)) & purepx, (LABPX == LT.index(Sd)) & purepx
    forestpx = up((TER_REAL == F).astype(np.float32), Image.NEAREST) > .5
    for tex, m in ((xtex('drygrass_1', G, *GRASS_TINT['plains'], keep=.5), isG & ~forestpx & (regw('plains') + xn > .5)),
                   (xtex('meadow_1', G, *GRASS_TINT['vale']), isG & ~forestpx & (regw('vale') + xn * 2.2 > .72)),
                   (xtex('forestfloor_1', G, (.8, .9, .9), keep=.7), isG & forestpx),
                   (xtex('dunegrass_1', Sd, (.99, .98, .97), keep=.8), isS & (regw('coast') > .5) & (wide[G] * 2 + xn * 2 > .3)),
                   (xtex('scree_1', R, (1.04, 1.03, .98), (4, 4, 0)), BANDPX.get((G, R), isG & False) & purepx),
                   (xtex('frost_1', R, (1.12, 1.14, 1.18), (8, 10, 16)), isR & (wide[N] > .06) & (wide[N] * 1.5 + xn * 1.6 > .5)),
                   (xtex('ice_1', N, (.93, .98, 1.03), keep=.9), (LABPX == LT.index(N)) & purepx & (pnoise(40 * K, 431) * .7 + pnoise(12 * K, 432) * .3 > GLACIER)),
                   (xtex('scorched_1', A, (1.22, 1.06, .96), (14, 9, 6), keep=.7), isG & (wide[A] > .05) & (wide[A] * 3.2 + xn * 1.6 > .62))):
        if tex is not None: lay(tex, m); XPX |= m
    if (PLOT >= 0).any():   # each plot its own crop and ripeness; the gold is pulled back a step so the Keep reads first
        pm = PLOT >= 0; k_ = PLOT[pm]; n_ = PLOT.max() + 1; pr = np.random.RandomState(808)
        kind = pr.choice(4, n_, p=[.6, .16, .14, .1])            # ripe wheat, pale barley, green crop, ploughed earth
        bright = pr.uniform(.9, 1.04, n_); warm = pr.uniform(-10, 8, n_); rowdir = pr.randint(0, 4, n_)
        c = gr[pm]; lum = c @ np.array([.3, .55, .15], np.float32)
        c = lum[:, None] + (c - lum[:, None]) * WHEAT_SAT
        c = c * (bright[k_] * .94)[:, None] + np.stack([warm[k_], warm[k_] * .3, -warm[k_] * .6], 1)
        yy2, xx2 = np.nonzero(pm)
        row = np.choose(rowdir[k_], [yy2 % 6, xx2 % 6, (xx2 + yy2) % 8, (xx2 - yy2) % 8]) < 2
        kk = kind[k_]
        c[kk == 1] = c[kk == 1] * np.array([1.02, 1.04, 1.12]) + np.array([6, 8, 14])
        gcol = lum[:, None] * np.array([.46, .66, .3]) + np.array([8, 18, 4]); c[kk == 2] = (gcol * np.where(row, .86, 1)[:, None])[kk == 2]
        ecol = lum[:, None] * np.array([.62, .46, .32]) + np.array([14, 8, 6]); c[kk == 3] = (ecol * np.where(row, .8, 1)[:, None])[kk == 3]
        for kd, name, keep_ in ((2, 'crop_1', .8), (3, 'furrow_1', .7)):      # drawn rows of crops and furrows, where the textures exist
            tx = xtex(name)
            if tx is None: continue
            tx = (tx - tx.reshape(-1, 3).mean(0)) * keep_ + (c[kk == kd].mean(0) if (kk == kd).any() else 0)
            q_ = kk == kd; turn = rowdir[k_][q_] % 2 == 1                       # half the plots run their rows the other way
            c[q_] = np.where(turn[:, None], tx[xx2[q_] % 128, yy2[q_] % 128], tx[yy2[q_] % 128, xx2[q_] % 128]) * bright[k_][q_][:, None]
        XPX |= pm
        gr[pm] = c
        # hedges along most plots: a bumpy dark-green line just outside the field, lit from the top
        hed = (pr.rand(n_) < .7)
        hm = np.zeros((H, W), bool); hm[pm] = hed[k_]
        ring = ndimage.binary_dilation(hm, iterations=round(2 * K)) & ~pm & purepx & (LABPX == kG)
        hn = pnoise(2.2 * K, 381)
        ring &= hn > .3
        gr[ring] = np.where((hn[ring] > .58)[:, None], np.array([72, 122, 58], np.float32), np.array([44, 88, 46], np.float32))
        if os.path.exists('vary/raw/hedge_1.png'):      # the hedge strip (Pixel Lab): read across by x, down by how deep into the hedge
            hs = np.array(Image.open('vary/raw/hedge_1.png').convert('RGBA')).astype(np.float32)
            rows_ = np.arange(H)[:, None]; last = np.maximum.accumulate(np.where(~ring, rows_, -1), axis=0)
            ys_, xs_ = np.nonzero(ring); hr = np.clip(2 + (ys_ - last[ys_, xs_] - 1) * 3, 0, hs.shape[0] - 1); px_ = hs[hr, xs_ % hs.shape[1]]
            ok_ = px_[:, 3] > 128; gr[ys_[ok_], xs_[ok_]] = px_[ok_, :3]
        und = np.zeros((H, W), bool); und[1:] = ring[:-1] & ~ring[1:] & ~pm[1:]
        gr[und] *= .72
        del pm, hm, ring, und, hn
    am = LABPX == LT.index(A)          # the ash a step lighter and greyer, so lava, places and markers stand out on it
    gr[am] = gr[am] * ASH_LIFT[0] + np.array(ASH_LIFT[1], np.float32)
    del am
    def tint(lab, near, mul, add=(0, 0, 0), gain=1.0):      # ground `lab` changes colour as it nears ground `near`
        w_ = (np.clip(wide[near] * gain, 0, 1) * (LABPX == LT.index(lab)))[..., None]
        gr[...] = gr * (1 - w_) + (gr * np.array(mul, np.float32) + np.array(add, np.float32)) * w_
    tint(G, R, (.96, .9, .78), (4, 0, 0), 1.5)            # dry foothill grass
    tint(G, A, (.8, .62, .5), (26, 8, 2), 3.0)            # scorched grass before the ash
    tint(R, N, (1.18, 1.2, 1.22), (10, 12, 18), 1.3)      # frosted rock under the snow line
    tint(R, A, (.86, .8, .82), (6, 0, 0), 1.4)            # soot on the rock near the ash
    tint(R, G, (.97, 1.0, .9), (2, 6, 0), 1.2)            # mossy rock at the foot of the hills
    tint(G, Sd, (1.08, 1.04, .9), (4, 2, 0), 1.4)         # pale grass by the sand
    # height: higher ground casts a short shadow on the ground south of it; snow gets a soft blue one, no dark outline
    RANK = np.array([0, 1, 1, 3, 2, 4])[LABPX]
    for dy_, f in ((1, .74), (2, .82), (3, .92)):
        sh_ = np.zeros((H, W), bool); sh_[dy_:] = RANK[:-dy_] > RANK[dy_:]
        gr[sh_] *= np.array([f, f, min(1, f + .06)], np.float32)
    lit = np.zeros((H, W), bool); lit[:-1] = RANK[:-1] > RANK[1:]
    gr[lit] = gr[lit] * 1.08 + 5
    oa = np.array(out); oa[purepx, :3] = gr[purepx].clip(0, 255).astype(np.uint8); out = Image.fromarray(oa)
    del gr, oa, RANK
if TIDY: TER = TER_REAL

if not DRAFT: out.save('world_tiles.png')

# ---------- gentle light variation over the land so repeated tiles don't read as a grid ----------
landpx = np.array(Image.fromarray(((TER != O) * 255).astype(np.uint8)).resize((NX * T, NY * T), Image.NEAREST))[:H, :W] > 0
lv = vnoise_grid(W, H, 90 * K, 501) * .6 + vnoise_grid(W, H, 34 * K, 502) * .4
fac = .93 + .14 * (lv - lv.min()) / (lv.max() - lv.min())
arr = np.array(out).astype(np.float32)
arr[landpx, :3] *= fac[landpx][:, None]
if TIDY:   # a grass of its own for each region: lush in the Vale, deep in the wood, pale by the sea, dry and warm in Goldmeadow
    rw = np.stack([up(ndimage.gaussian_filter((reg == k).astype(np.float32), 2.2 * K), Image.BILINEAR) for k in range(len(RID))], -1)
    rw /= rw.sum(-1, keepdims=True) + 1e-6
    mul = rw @ np.array([GRASS_TINT[r][0] for r in RID], np.float32); add = rw @ np.array([GRASS_TINT[r][1] for r in RID], np.float32)
    green = landpx & ~XPX & (arr[..., 1] > arr[..., 0] * 1.04) & (arr[..., 1] > arr[..., 2] * 1.3)
    arr[green, :3] = arr[green, :3] * mul[green] + add[green]
    del rw, mul, add
if TIDY:   # quieter ground texture away from terrain edges, so props, roads and places read first
    AMT = dict(O=0, S=.3, G=.3, M=.22, F=0, R=.6, A=.7, N=.2)
    amt_c = np.vectorize(AMT.get)(TER).astype(np.float32)
    same = np.ones((NY, NX), bool)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1): same &= np.roll(np.roll(TER, dj, 0), di, 1) == TER
    amt_c *= same
    amt = np.array(Image.fromarray(amt_c).resize((NX * T, NY * T), Image.BILINEAR))[T // 2:T // 2 + H, T // 2:T // 2 + W]
    mean = np.stack([ndimage.uniform_filter(arr[..., c], 25) for c in range(3)], -1)
    arr[..., :3] = mean + (arr[..., :3] - mean) * (1 - amt)[..., None]
    del mean
    # shade under the forests (the trees themselves come later)
    fcell = np.array(Image.fromarray(((TER == F) * 255).astype(np.uint8)).resize((NX * T, NY * T), Image.NEAREST))[T // 2:T // 2 + H, T // 2:T // 2 + W] > 0
    fm = ndimage.gaussian_filter(fcell.astype(np.float32), 5 * K) * fcell     # shade stays inside the forest
    arr[..., :3] *= (1 - .42 * fm)[..., None]; arr[..., 2] *= (1 + .06 * fm)
    # every wheat field gets its own ripeness, so the patchwork reads as separate fields
    if npar:
        pr2 = np.random.RandomState(808)
        bright = pr2.uniform(.88, 1.07, npar); warm = pr2.uniform(-14, 10, npar); green = np.where(pr2.rand(npar) < .25, pr2.uniform(8, 22, npar), 0)
        pid = np.array(Image.fromarray((PARCEL + 1).astype(np.int32)).resize((NX * T, NY * T), Image.NEAREST))[T // 2:T // 2 + H, T // 2:T // 2 + W] - 1
        pid = ndimage.grey_dilation(pid, size=(2 * T + 1, 2 * T + 1))     # reach the field's edge tiles too
        r_, g_, b_ = arr[..., 0], arr[..., 1], arr[..., 2]
        wm = (pid >= 0) & (r_ > g_) & (r_ - b_ > 60) & (r_ > 130)
        k_ = pid[wm]
        arr[wm, 0] = arr[wm, 0] * bright[k_] + warm[k_]
        arr[wm, 1] = arr[wm, 1] * bright[k_] + green[k_]
        arr[wm, 2] = arr[wm, 2] * bright[k_] - warm[k_] * .5
    # ---------- lava: the light of the Ashen Wastes. Winding flows and pools, bright in the middle, with a glow on the ground around ----------
    LAVAPX = np.zeros((H, W), bool)
    ashpx = ndimage.binary_erosion((LABPX == LT.index(A)) & purepx, iterations=round(4 * K))
    if ashpx.any():
        l1 = pnoise(46 * K, 951) * .75 + pnoise(15 * K, 952) * .25; l2 = pnoise(70 * K, 953); l3 = pnoise(22 * K, 954) * .7 + pnoise(8 * K, 955) * .3
        l1 = (l1 - l1[ashpx].mean()) / l1[ashpx].std(); l3 = (l3 - l3[ashpx].mean()) / l3[ashpx].std()
        gy_, gx_ = np.gradient(l1); gm = np.hypot(gx_, gy_); gm = np.maximum(gm, np.median(gm[ashpx]) * .8)      # flat spots must not balloon
        halfw = LAVA_W * K * np.clip((l2 - .36) * 4, 0, 1.25)                  # flows swell and pinch out
        flow = (np.abs(l1 + .25) / gm < halfw) | (np.abs(l1 - 1.1) / gm < halfw * .6)   # two contour lines of the noise: flows of even width that wind and never cross
        pools = l3 > LAVA_POOLS
        clr = np.zeros((H, W), bool)
        for pts in ROADPATH.values():
            for x, y in resample([(x * S, y * S) for x, y in pts], 3): clr[int(min(H - 1, y)), int(min(W - 1, x))] = True
        clr = ndimage.binary_dilation(clr, iterations=round(7 * K))
        for (dx_, dy_, dr_) in discs:
            x0, x1, y0, y1 = int(max(0, dx_ - dr_ - 40)), int(min(W, dx_ + dr_ + 40)), int(max(0, dy_ - dr_ - 40)), int(min(H, dy_ + dr_ + 40))
            clr[y0:y1, x0:x1] |= np.hypot(xx_[y0:y1, x0:x1] - dx_, yy_[y0:y1, x0:x1] - dy_) < dr_ + 8 * K
        LAVAPX = ndimage.binary_opening((flow | pools) & ashpx & ~clr & ~INLPX, iterations=1)
        lab_, n_ = ndimage.label(LAVAPX); sz = ndimage.sum(LAVAPX, lab_, range(1, n_ + 1))
        LAVAPX = np.isin(lab_, [i + 1 for i, v in enumerate(sz) if v > 260 * K * K])
        # glow first (quarter size, banded like the shallows), then the lava itself
        q = 4; small = LAVAPX[::q, ::q].astype(np.float32)
        glow = ndimage.gaussian_filter(small, 4 * K / q * 2) * 1.9 + ndimage.gaussian_filter(small, 10 * K / q * 2) * .5
        for p in PL.values():                                                  # the ground glows round the places of the Wastes
            if p['r'] != 'ash': continue
            dx_, dy_, dr_ = place_disc(p)
            glow += .95 * np.exp(-(np.hypot(xx_[::q, ::q] - dx_, yy_[::q, ::q] - (dy_ + dr_ * .35)) / (dr_ * 1.25 + 26 * K)) ** 2)
        glow = np.kron(np.clip(glow, 0, 1), np.ones((q, q), np.float32))[:H, :W]
        bay_ = np.tile(np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .5, (H // 4 + 1, W // 4 + 1))[:H, :W]
        glow = np.clip(np.floor(glow * 5 + bay_ * .9) / 5, 0, 1) * (landpx & ~LAVAPX)
        cr_ = xtex('crust_1', A, (1.05, .95, .95), (4, 0, 0), keep=.8)                  # cooled crust beside the flows
        if cr_ is not None:
            crm = ndimage.binary_dilation(LAVAPX, iterations=round(5 * K)) & ~LAVAPX & ashpx & (pnoise(5 * K, 957) > .42)
            ys_, xs_ = np.nonzero(crm); arr[ys_, xs_, :3] = cr_[ys_ % 128, xs_ % 128]
        arr[..., :3] += glow[..., None] * np.array([84, 30, 6], np.float32)
        dlv = ndimage.distance_transform_edt(LAVAPX); ln = pnoise(3 * K, 956)
        core = np.where((dlv > 3.4 * K)[..., None], np.array([255, 204, 84], np.float32), np.where((dlv > 1.5 * K)[..., None], np.array([250, 140, 40], np.float32), np.array([214, 76, 24], np.float32)))
        core = np.where(((ln > .74) & (dlv > 2.4 * K))[..., None], np.array([255, 240, 170], np.float32), core)      # hot flecks
        core = np.where(((ln < .2) & (dlv > 1.6 * K))[..., None], np.array([150, 44, 24], np.float32), core)       # cooling crust drifting on top
        arr[LAVAPX, :3] = core[LAVAPX]
        crust = ndimage.binary_dilation(LAVAPX, iterations=max(1, round(K))) & ~LAVAPX
        arr[crust, :3] = arr[crust, :3] * .25 + np.array([70, 22, 18]) * .75
        del l1, l2, l3, gy_, gx_, gm, halfw, flow, pools, clr, glow, dlv, ln, core, crust, lab_
        print('lava px', int(LAVAPX.sum()))
    # ---------- water and height: river water, cliffs, shallows and foam ----------
    def cpx(mask_c):     # corner-grid mask -> pixel mask (nearest corner)
        return np.array(Image.fromarray((mask_c * 255).astype(np.uint8)).resize((NX * T, NY * T), Image.NEAREST))[T // 2:T // 2 + H, T // 2:T // 2 + W] > 0
    rgb = arr[..., :3]
    wetc = ndimage.binary_dilation(TER == O, iterations=1)
    inland_c = river_c | lake_c
    sea_c = (TER == O) & ~inland_c
    bluepx = cpx(wetc) & (rgb[..., 2] > rgb[..., 0] + 30) & (rgb[..., 2] > rgb[..., 1] - 5)
    bluepx = ndimage.binary_closing(bluepx, iterations=3) | cpx(ndimage.binary_erosion(TER == O, iterations=1))   # whitecaps are water too
    rlpx = bluepx & cpx(ndimage.binary_dilation(lake_c | (river_c & (TER == O)), iterations=1)) & ~cpx(ndimage.binary_erosion(sea_c, iterations=1))
    seabl = bluepx.copy()
    inl = INLPX & ~bluepx                        # the pixel rivers and lakes; where they reach the sea the sea takes over
    rlpx |= inl; bluepx |= inl
    # rivers and lakes: their own lighter water (Pixel Lab vary/raw/tex_river_1), fading into the sea at the mouths
    rv = np.array(Image.open('vary/raw/tex_river_1.png').convert('RGB')).astype(np.float32)
    rv = seamless(rv, 9)
    oc = np.array(full_tile('ocean_sand', 0).convert('RGB')).astype(np.float32).reshape(-1, 3)
    rm, rs = rv.reshape(-1, 3).mean(0), rv.reshape(-1, 3).std(0) + 1e-3
    rv = (rv - rm) * .6 + (oc.mean(0) * .62 + rm * .38)
    th, tw = rv.shape[:2]
    rvbig = np.tile(rv, (H // th + 1, W // tw + 1, 1))[:H, :W]
    dsea = ndimage.distance_transform_edt(~cpx(sea_c))
    wr = np.clip((dsea - 3 * K) / (28 * K), 0, 1)[..., None]
    rgb[inl] = oc.mean(0)                        # sea colour underneath, so a mouth fades into the sea and never into grass
    wr = np.where(inl, np.maximum(wr[..., 0], .72), wr[..., 0])[..., None]
    rgb[rlpx] = (rgb * (1 - wr) + rvbig * wr)[rlpx]
    if inl.any():   # banks and depth: wet earth outside, a shaded lip under the north bank, a light rim, darker toward the middle
        din_ = ndimage.distance_transform_edt(inl)
        rgb[inl] *= (1 - .2 * np.clip((din_ - 5) / (26 * K), 0, 1))[inl][:, None]
        nlip = inl & ~np.vstack([np.zeros((3, W), bool), inl[:-3]])
        rgb[nlip] *= .8
        rim = inl & (din_ <= 1.5) & ~nlip
        rgb[rim] = rgb[rim] * .7 + np.array([150, 214, 222]) * .3
        bank = ndimage.binary_dilation(inl, iterations=2) & ~inl & ~seabl
        rgb[bank] = rgb[bank] * np.array([.72, .7, .62])
        mud = xtex('mud_1', G, (.78, .62, .5), (16, 6, 4), keep=.6)                       # a muddy strip along grassy banks, here and there
        if mud is not None:
            mb = ndimage.binary_dilation(inl, iterations=round(2.5 * K)) & ~inl & ~seabl & purepx & (LABPX == LT.index(G)) & (pnoise(9 * K, 958) > .5)
            ys_, xs_ = np.nonzero(mb); rgb[ys_, xs_] = mud[ys_ % 128, xs_ % 128]
        marsh = xtex('marsh_1', G, (.74, .82, .6), keep=.9)                               # marsh on grassy lake shores and at river mouths
        if marsh is not None:
            wetland = ndimage.binary_dilation(LAKEPX, iterations=round(7 * K)) | (ndimage.binary_dilation(inl, iterations=round(5 * K)) & (dsea < 30 * K))
            mm = wetland & ~inl & ~seabl & purepx & (LABPX == LT.index(G)) & (pnoise(11 * K, 959) > MARSH)
            ys_, xs_ = np.nonzero(mm); rgb[ys_, xs_] = marsh[ys_ % 128, xs_ % 128]; print('marsh px', len(ys_))
        ice = xtex('ice_1')                                                               # in Starfall's snow the rivers and lakes are frozen
        if ice is not None:
            fz = inl & (wide[N] > .35)
            ys_, xs_ = np.nonzero(fz); rgb[ys_, xs_] = ice[ys_ % 128, xs_ % 128] * np.array([.86, .93, 1.0], np.float32) * (1 - .1 * np.clip(din_[ys_, xs_] / (10 * K), 0, 1))[:, None]
            rgb[fz & (din_ <= 2)] *= .82; print('frozen px', len(ys_))
    # cliffs: the mountain plateaus (Ironcrag, Starfall) drop to lower land, and rocky coasts drop to the sea
    HI = [RID.index('crag'), RID.index('peaks')]; ROCKY = HI + [RID.index('ash')]
    PHH = (PH == 'H') if PH is not None else np.zeros((NY, NX), bool); PHL = (PH == 'L') if PH is not None else np.zeros((NY, NX), bool)
    hi_c = (np.isin(reg, HI) | PHH) & ~PHL & (TER != O)
    hipx = (up(ndimage.gaussian_filter(hi_c.astype(np.float32), .6 * K)) + .5 * (pnoise(24 * K, 941) * .6 + pnoise(7 * K, 942) * .4 - .5) > .5) & cpx(ndimage.binary_dilation(hi_c)) & ~bluepx   # the plateau edge wanders like the ground borders
    rockpx = cpx(np.isin(reg, ROCKY) & ~PHL & (TER != O)) & ~bluepx
    below = lambda m: np.vstack([m[1:], np.zeros((1, W), bool)])
    keep = np.zeros((H, W), bool)                 # gaps where trails pass and around places
    for pts in ROADPATH.values():
        for x, y in pts: keep[max(0, int(y * S) - 1):int(y * S) + 2, max(0, int(x * S) - 1):int(x * S) + 2] = True
    keep_road = ndimage.binary_dilation(keep, iterations=round(9 * K)); keep = keep_road.copy()
    for p in PL.values():
        yy, xx = np.ogrid[0:H, 0:W]
        keep |= (xx - p['x'] * S) ** 2 + (yy - p['y'] * S) ** 2 < (34 * K * S / 2) ** 2
    cl = np.array(Image.open('vary/raw/cliff_3.png').convert('RGB')).astype(np.float32)
    cl = (cl - cl.reshape(-1, 3).mean(0)) * .9 + np.array(full_tile('grass_rock', 1).convert('RGB')).astype(np.float32).reshape(-1, 3).mean(0) * .95
    FACE = np.zeros((H, W), bool); CLIFFG = [0]
    CLX = {k: np.array(Image.open(f'vary/raw/cliff_{k}_1.png').convert('RGB')).astype(np.float32) for k in ('snow', 'ash', 'grass') if os.path.exists(f'vary/raw/cliff_{k}_1.png')}      # cliff faces in the snow and the ash
    def cliffs(high, extra, gaps, tall=1.0, seed=913):
        # a cliff face drops south from every lower edge of `high`
        edge = (high & ~below(high) & ~below(bluepx) & ~below(INLPX)) | extra
        edge[-1] = False
        edge &= ~gaps
        hcol = np.round((6 + 4 * vnoise_grid(W, 1, 40 * K, seed)[0]) * K * tall).astype(int)
        face = np.zeros((H, W), np.int16); alive = edge.copy()
        for k in range(1, int(hcol.max()) + 1):
            alive = np.vstack([np.zeros((1, W), bool), alive[:-1]])     # one row further down
            alive &= ~high & ~INLPX & (k <= hcol)[None, :]
            if not alive.any(): break
            face[alive] = k
        lab_, n_ = ndimage.label(face > 0)                                    # no slivers of cliff
        if n_: face[np.isin(lab_, 1 + np.nonzero(ndimage.sum(face > 0, lab_, range(1, n_ + 1)) < 90 * K * K)[0])] = 0
        edge &= np.vstack([face[1:] > 0, np.zeros((1, W), bool)])
        ys, xs = np.nonzero(face)
        rowi = np.clip(((face[ys, xs] - 1) / hcol[xs] * cl.shape[0]).astype(int), 0, cl.shape[0] - 1)
        fc = cl[rowi, xs % cl.shape[1]]
        if 'grass' in CLX and LABPX is not None:                              # grass on top: an earth face with turf hanging over it
            top = np.clip(ys - face[ys, xs] - 2, 0, H - 1); gr_top = (LABPX[top, xs] == LT.index(G)) & purepx[top, xs]
            fc = np.where(gr_top[:, None], CLX['grass'][np.clip(rowi, 0, CLX['grass'].shape[0] - 1), xs % CLX['grass'].shape[1]], fc); CLIFFG[0] += int(gr_top.sum())
        if LABPX is not None:                                                 # a cliff in the snow is pale, frosted rock, not a black line
            sn_w = np.clip(wide[N][ys, xs] * 1.6, 0, 1)[:, None]
            if 'snow' in CLX: fc = np.where(sn_w > .45, CLX['snow'][np.clip(rowi, 0, CLX['snow'].shape[0] - 1), xs % CLX['snow'].shape[1]], fc)
            else: fc = fc * (1 - sn_w) + (fc * 1.35 + np.array([38, 44, 58], np.float32)) * sn_w
            if 'ash' in CLX: fc = np.where((wide[A][ys, xs] > .8)[:, None], CLX['ash'][np.clip(rowi, 0, CLX['ash'].shape[0] - 1), xs % CLX['ash'].shape[1]], fc)
        rgb[ys, xs] = fc
        ey, ex = np.nonzero(edge); rgb[ey, ex] = rgb[ey, ex] * 1.18 + 6          # sunlit lip
        bottom = (face > 0) & ~np.vstack([face[1:] > 0, np.zeros((1, W), bool)])
        by_, bx_ = np.nonzero(bottom)
        for dy, f in ((1, .62), (2, .75), (3, .88)):                             # shadow at the foot
            yy = np.clip(by_ + dy, 0, H - 1); ok = face[yy, bx_] == 0
            rgb[yy[ok], bx_[ok]] *= f
        FACE[face > 0] = True
    cliffs(hipx, rockpx & below(seabl), keep)             # rivers run between banks, not walls
    # height inside the highlands: terraces step up again away from the plateau edge, so the mountains stand on raised ground
    tn = pnoise(52 * K, 943) * .7 + pnoise(18 * K, 944) * .3
    inner = ndimage.binary_erosion(hipx, iterations=round(20 * K))
    inner &= cpx(reg == RID.index('crag')) | cpx(PHH)        # Starfall's height comes from its summit
    TERRACE = inner & (tn > np.percentile(tn[inner], 100 - TERRACE_SHARE * 100)) if inner.any() else inner
    TERRACE = ndimage.binary_opening(TERRACE, iterations=round(5 * K))
    cliffs(TERRACE, np.zeros((H, W), bool), keep, seed=914)
    # the summit: the Sky Citadel stands on two more steps of rock, the highest ground on the map
    SUMMIT = []
    for pid, steps in SUMMITS.items():
        if pid not in PL: continue
        sx_, sy_ = PL[pid]['x'] * S, PL[pid]['y'] * S
        sn_ = pnoise(34 * K, 945)
        for (rx_, ry_, oy_, tall_) in steps:
            x0, x1, y0, y1 = int(max(0, sx_ - rx_ * 1.5 * K)), int(min(W, sx_ + rx_ * 1.5 * K)), int(max(0, sy_ - ry_ * 1.5 * K)), int(min(H, sy_ + (oy_ + ry_ * 1.5) * K))
            m = np.zeros((H, W), bool)
            m[y0:y1, x0:x1] = np.hypot((xx_[y0:y1, x0:x1] - sx_) / (rx_ * K), (yy_[y0:y1, x0:x1] - sy_ - oy_ * K) / (ry_ * K)) < 1 + (sn_[y0:y1, x0:x1] - .5) * .3
            m &= landpx & ~bluepx
            cliffs(m, np.zeros((H, W), bool), keep_road, tall=tall_, seed=915 + len(SUMMIT)); SUMMIT.append(m)
    CLIFF = ndimage.binary_dilation(FACE, iterations=3); print('grass cliff px', CLIFFG[0])
    bluepx &= ~FACE
    # shallows and foam along the sea shore (beaches and cliff feet)
    seapx = bluepx
    dl = ndimage.distance_transform_edt(seapx)                 # distance to land (river mouths are not a shore)
    ws = np.clip(1 - (dl - 1) / (22 * K), 0, 1) ** 1.2
    bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .5
    ws = np.floor(ws * 4 + np.tile(bay, (H // 4 + 1, W // 4 + 1))[:H, :W] * .9) / 4    # banded, dithered like pixel art
    ws = np.clip(ws, 0, 1) * seapx * np.where(rlpx, 1 - wr[..., 0], 1)     # rivers keep their own water
    SHAL = np.array([100, 186, 192], np.float32)
    rgb[...] = rgb * (1 - .68 * ws[..., None]) + SHAL * (.68 * ws[..., None])
    fn = vnoise_grid(W, H, 6 * K, 917)
    sh = seapx & ~(rlpx & (wr[..., 0] > .3))
    foam = sh & (dl <= 1 + .9 * K) & (fn > .32)
    foam2 = sh & (dl > 4.5 * K) & (dl <= 5.5 * K) & (fn > .62)
    rgb[foam] = rgb[foam] * .2 + np.array([228, 242, 236]) * .8
    rgb[foam2] = rgb[foam2] * .65 + np.array([200, 232, 230]) * .35
    arr[..., :3] = rgb
out = Image.fromarray(arr.clip(0, 255).astype(np.uint8))

# ---------- what is where, at pixel level ----------
def px_of_cells(mask_c):     # corner-grid mask -> pixel mask (nearest corner)
    return np.array(Image.fromarray((mask_c * 255).astype(np.uint8)).resize((NX * T, NY * T), Image.NEAREST))[T // 2:T // 2 + H, T // 2:T // 2 + W] > 0
water_px = px_of_cells(TER == O) | INLPX
# a pixel counts as wet if any corner of its tile is water (tiles blend), so be generous
wet_tile = np.zeros((NY - 1, NX - 1), bool)
for dj in (0, 1):
    for di in (0, 1): wet_tile |= (TER[dj:NY - 1 + dj, di:NX - 1 + di] == O)
wet_px = np.kron(wet_tile, np.ones((T, T), bool))[:H, :W] | ndimage.binary_dilation(INLPX, iterations=4)
if TIDY: wet_px |= ndimage.binary_dilation(LAVAPX, iterations=3)       # nothing stands in the lava
def ter_px(x, y):
    t = TER[min(NY - 1, int(round(y / T))), min(NX - 1, int(round(x / T)))]
    if LABPX is not None and t != F and 0 <= int(y) < H and 0 <= int(x) < W and purepx[int(y), int(x)]: return LT[LABPX[int(y), int(x)]]     # the ground as painted
    return t

# ---------- roads, with bridges where they cross rivers ----------
g = ImageDraw.Draw(out)
ROAD, ROAD2 = (204, 153, 95, 255), (150, 108, 64, 255)
road_mask = np.zeros((H, W), bool)
on_bridge = np.zeros((H, W), bool)
for br in BRIDGES:
    (y0, x0), (y1, x1) = br['a'], br['b']
    xa, xb = sorted((x0 * 8 + 4, x1 * 8 + 4)); ya, yb = sorted((y0 * 8 + 4, y1 * 8 + 4))
    if br['diag']:      # a band along the slanted deck, not the whole box around it
        band = Image.new('L', (W, H), 0); ImageDraw.Draw(band).line((x0 * 8 + 4, y0 * 8 + 4, x1 * 8 + 4, y1 * 8 + 4), fill=255, width=18)
        on_bridge |= np.array(band) > 0
    else: on_bridge[max(0, ya - 8):yb + 9, max(0, xa - 8):xb + 9] = True
road_px = set()
for a, b in ROADS:
    for x, y in resample([(x * S, y * S) for x, y in road_points(a, b)], 1.5):
        road_px.add((int(x), int(y)))
road_px = {(x, y) for (x, y) in road_px if 0 <= x < W and 0 <= y < H and not on_bridge[y, x]}
if TIDY:     # dotted trails between places instead of dirt roads
    DOT, DOTSH, DOTD = (246, 236, 204, 255), (64, 56, 40, 255), (112, 92, 66, 255)
    for a, b in ROADS:
        for x, y in resample([(x * S, y * S) for x, y in road_points(a, b)], 6 * K)[1:-1]:
            x, y = int(x), int(y)
            if not (2 <= x < W - 3 and 2 <= y < H - 3) or on_bridge[y, x]: continue
            fill = DOTD if ter_px(x, y) in (Sd, N, M) else DOT
            g.rectangle((x - 1, y, x + 2, y + 2), fill=DOTSH)
            g.rectangle((x - 2, y - 1, x + 1, y + 1), fill=fill); g.point((x - 2, y - 1), fill=DOTSH if False else fill)
else:
    for (x, y) in road_px: g.rectangle((x - 4, y - 4, x + 4, y + 3), fill=ROAD2)
    for (x, y) in road_px: g.rectangle((x - 3, y - 3, x + 3, y + 2), fill=ROAD)
    for (x, y) in sorted(road_px):
        if rng.random() < .2: g.point((x + rng.randint(-2, 2), y + rng.randint(-2, 1)), fill=(224, 180, 120, 255))
        if rng.random() < .1: g.point((x + rng.randint(-2, 2), y + rng.randint(-2, 1)), fill=(170, 125, 78, 255))
for (x, y) in road_px: road_mask[max(0, y - 5):y + 5, max(0, x - 5):x + 5] = True

def load(k): return Image.open(f'sprites/{k}.png').convert('RGBA')
def trim(im):
    bb = im.getbbox(); return im.crop(bb) if bb else im
def bridge_img(horiz, length):
    src = trim(load('bridgeh_31' if horiz else 'bridgev_31'))
    if not horiz: src = src.transpose(Image.TRANSPOSE)            # work along x, turn back at the end
    w, h = src.size; cap = max(6, w // 6)
    left, mid, right = src.crop((0, 0, cap, h)), src.crop((cap, 0, w - cap, h)), src.crop((w - cap, 0, w, h))
    length = max(length, 2 * cap + 8)
    im = Image.new('RGBA', (length, h)); im.paste(left, (0, 0)); x = cap
    while x < length - cap:
        piece = mid.crop((0, 0, min(mid.width, length - cap - x), h)); im.paste(piece, (x, 0)); x += piece.width
    im.paste(right, (length - cap, 0))
    return im if horiz else im.transpose(Image.TRANSPOSE)
# Which bridge a crossing gets (docs/ART-REQUESTS.md "Bridges"): by the ground at its ends (ice in Starfall, basalt in
# the Ashen Wastes), then by how much there is to span; a brook far from any place gets stepping stones. Each piece is
# drawn at its own scale, give or take (BRIDGE_FIT), so its arches and posts keep their shape; a river too wide for that
# falls back to the plank deck, which stretches to any length. A crossing the router laid at a slant gets a diagonal
# piece (stonebridge_d1/d2, woodbridge_d1/d2), which the router has already checked for fit (diag_piece).
FOOT_MAX, WOOD_MAX = 40, 76           # longest span, in px, for the footbridge and the timber bridge; stone above that
DIAG_DECK = .46                       # where the deck of a diagonal piece sits in its height (0 top, 1 bottom)
FORD_WET, FORD_FAR = 20, 60           # a ford: at most this many px of water, and this many map units from any place
def have(k): return os.path.exists(f'sprites/{k}.png')
def bridge_kind(br, length, wet, mid):
    ends = {ter_px(c[1] * 8 + 4, c[0] * 8 + 4) for c in (br['a'], br['b'])}
    far = min(math.hypot(p['x'] - mid[0] / S, p['y'] - mid[1] / S) for p in PL.values())
    if wet <= FORD_WET and far > FORD_FAR: return 'ford'
    if N in ends: return 'icebridge'
    if A in ends: return 'ashbridge'
    return 'footbridge' if length <= FOOT_MAX else 'woodbridge' if length <= WOOD_MAX else 'stonebridge'
def bridge_piece(br, length, wet, mid):
    """-> (image, kind): the piece for this crossing, or the stretched plank deck (kind 'plank') when none fits"""
    if br['diag']:
        kind, f = diag_piece(br['a'], br['b']); src = trim(load(f"{kind}_{br['diag']}_1"))
        return (src if abs(f - 1) < .06 else src.resize((round(src.width * f), round(src.height * f)), Image.NEAREST)), kind
    horiz = br['horiz']; kind = bridge_kind(br, length, wet, mid) if TIDY else 'plank'
    if kind == 'ford':
        n = 1 + int(random.Random(f"ford-{br['road']}").random() * 2)
        if have(f'ford_{n}'):
            src = trim(load(f'ford_{n}'))      # the stones run down to the right: turn them along the crossing
            src = trim(src.rotate(math.degrees(math.atan2(src.height, src.width)) - (0 if horiz else 90), Image.NEAREST, expand=True))
            L = src.width if horiz else src.height; f = min(1.2, max(.8, (wet + 14) / L))
            return src.resize((max(1, round(src.width * f)), max(1, round(src.height * f))), Image.NEAREST), kind
        kind = 'footbridge'
    name = f"{kind}_{'h' if horiz else 'v'}_1"
    if kind != 'plank' and have(name):
        src = trim(load(name)); f = length / (src.width if horiz else src.height)
        if BRIDGE_FIT[0] <= f <= BRIDGE_FIT[1]:
            return (src if abs(f - 1) < .06 else src.resize((round(src.width * f), round(src.height * f)), Image.NEAREST)), kind
    return bridge_img(horiz, length), 'plank'
bridge_mask = np.zeros((H, W), bool)
for br in BRIDGES:
    (y0, x0), (y1, x1) = br['a'], br['b']
    xa, xb = sorted((x0 * 8 + 4, x1 * 8 + 4)); ya, yb = sorted((y0 * 8 + 4, y1 * 8 + 4))
    line = water_px[ya, xa:xb + 1] if br['horiz'] else water_px[ya:yb + 1, xa]
    if br['diag']: line = water_px[np.linspace(y0 * 8 + 4, y1 * 8 + 4, 40).astype(int), np.linspace(x0 * 8 + 4, x1 * 8 + 4, 40).astype(int)]
    im, kind = bridge_piece(br, (xb - xa if br['horiz'] else yb - ya) + 12, int(line.sum()), ((xa + xb) / 2, (ya + yb) / 2))
    br['kind'] = kind
    if br['diag']:            # centred on the crossing; the deck runs a little above the middle of the piece, over its arches
        px0, py0 = (xa + xb) // 2 - im.width // 2, (ya + yb) // 2 - round(im.height * DIAG_DECK)
    elif kind == 'plank':
        px0, py0 = (xa - 6, ya - im.height // 2) if br['horiz'] else (xa - im.width // 2, ya - 6)
    elif kind == 'ford':      # centred on the water it crosses
        wet_at = np.flatnonzero(line); c = (wet_at[0] + wet_at[-1]) // 2 if len(wet_at) else len(line) // 2
        px0, py0 = (xa + c - im.width // 2, ya - im.height // 2) if br['horiz'] else (xa - im.width // 2, ya + c - im.height // 2)
    else:                     # centred on the crossing; seen from the side, the deck of an east-west bridge is its upper part
        px0, py0 = ((xa + xb) // 2 - im.width // 2, ya - round(im.height * .42)) if br['horiz'] else (xa - im.width // 2, (ya + yb) // 2 - im.height // 2)
    px0, py0 = max(0, px0), max(0, py0)
    if br['diag']:                   # the shadow of a slanted piece: its own outline, dropped a few px onto the water
        al = np.array(im)[:, :, 3] > 0; sh_ = np.zeros_like(al); sh_[4:] = al[:-4]; sh_ &= ~al
        hh, ww = min(im.height, H - py0), min(im.width, W - px0); oa = np.array(out); reg_ = oa[py0:py0 + hh, px0:px0 + ww]
        m_ = sh_[:hh, :ww] & water_px[py0:py0 + hh, px0:px0 + ww]; reg_[m_, :3] = (reg_[m_, :3] * .62).astype(np.uint8)
        out = Image.fromarray(oa); g = ImageDraw.Draw(out)
    elif TIDY and kind != 'ford':      # the bridge sits on the map: its shadow falls on the water
        bw, bh = im.size; oa = np.array(out)
        sl = (slice(py0 + bh - 3, py0 + bh + 4), slice(px0 + 5, px0 + bw - 5)) if br['horiz'] else (slice(py0 + 5, py0 + bh - 5), slice(px0 + bw - 3, px0 + bw + 4))
        wsh = water_px[sl]; reg_ = oa[sl]; reg_[wsh, :3] = (reg_[wsh, :3] * .62).astype(np.uint8); oa[sl] = reg_
        out = Image.fromarray(oa); g = ImageDraw.Draw(out)
        for end in (0, 1) if kind == 'plank' else ():      # the plank deck rests on a stone footing; the others bring their own ramps
            if br['horiz']: x0_ = px0 - 3 if end == 0 else px0 + bw - 7; box = (x0_, py0 - 2, x0_ + 9, py0 + bh + 2)
            else: y0_ = py0 - 3 if end == 0 else py0 + bh - 7; box = (px0 - 2, y0_, px0 + bw + 2, y0_ + 9)
            g.rectangle(box, fill=(132, 128, 120, 255)); g.rectangle((box[0], box[1], box[2], box[1] + 1), fill=(176, 172, 160, 255))
            g.rectangle((box[0], box[3] - 2, box[2], box[3]), fill=(84, 80, 80, 255))
            for k_ in range(box[0] + 3, box[2], 5): g.line((k_, box[1] + 2, k_, box[3] - 3), fill=(104, 100, 96, 255))
            if not br['horiz']:
                for k_ in range(box[1] + 4, box[3] - 2, 4): g.line((box[0], k_, box[2], k_), fill=(104, 100, 96, 255))
    out.alpha_composite(im, (px0, py0))
    bm = np.array(im)[:, :, 3] > 0
    bridge_mask[py0:py0 + im.height, px0:px0 + im.width] |= bm[:min(im.height, H - py0), :min(im.width, W - px0)]
    # join the road ends to the bridge deck
    for (cy, cx) in (br['a'], br['b']) if not TIDY else ():
        g.rectangle((cx * 8 + 4 - 3, cy * 8 + 4 - 3, cx * 8 + 4 + 3, cy * 8 + 4 + 2), fill=ROAD)
road_mask |= ndimage.binary_dilation(bridge_mask, iterations=4)
print('bridge pieces', [(b['road'], b['kind'] + (' ' + b['diag'] if b['diag'] else ''), (b['a'][1] + b['b'][1]) * 4 + 4, (b['a'][0] + b['b'][0]) * 4 + 4) for b in BRIDGES])

# ---------- objects: every placement is checked against water, roads, landmarks and other objects ----------
DECO = {k: [trim(load(f'{k}_11')), trim(load(f'{k}_12'))] for k in ['farm', 'cottage', 'cottage2', 'windmill', 'hamlet', 'chapel', 'mine', 'tower', 'lodge', 'field']}
DECO |= {k: [trim(load(f'{k}_1')), trim(load(f'{k}_2'))] for k in ['tree1', 'tree2', 'tree3', 'bush', 'rock', 'deadtree', 'vent', 'wheat', 'volcano', 'snowpine']}
DECO |= {k: [trim(load(f'{k}_31')), trim(load(f'{k}_32'))] for k in ['rk1', 'rk2', 'rk3', 'rk4', 'sn1', 'sn2', 'sn3', 'oak']}
def rough_base(im, seed):
    # mountains were drawn to the canvas edge, which leaves a ruler-straight base; nibble it into an uneven foot
    a = np.array(im); h, w = a.shape[:2]; r = random.Random(seed)
    cut = np.convolve([r.randint(0, 7) for _ in range(w + 6)], np.ones(5) / 5, 'same')[3:3 + w]
    for x in range(w):
        k = int(round(cut[x]))
        if k: a[h - k:, x, 3] = 0
    return trim(Image.fromarray(a))
def degreen(im):
    # the volcano art came with green shrubs at its foot; turn them to scorched rock so it suits the ash fields
    a = np.array(im).astype(int); r, g_, b = a[..., 0], a[..., 1], a[..., 2]
    m = (a[..., 3] > 0) & (g_ > r + 8) & (g_ > b + 8)
    lum = (r + g_ + b) / 3
    a[m, 0] = (lum[m] * .55 + 18); a[m, 1] = (lum[m] * .45 + 12); a[m, 2] = (lum[m] * .45 + 14)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
DECO['volcano'] = [degreen(im) for im in DECO['volcano']]
for k in ('rk1', 'rk3', 'sn1', 'sn3'):
    DECO[k] = [rough_base(im, n + len(k)) for n, im in enumerate(DECO[k])]
def epx(im):
    # Scale2x: doubles pixel art while keeping its diagonals clean, so a doubled sprite sits with the others
    a = np.array(im.convert('RGBA')); v = a.view(np.uint32)[..., 0]
    P = np.pad(v, 1, mode='edge'); A, B, C, D = P[:-2, 1:-1], P[1:-1, 2:], P[1:-1, :-2], P[2:, 1:-1]
    o = np.zeros((v.shape[0] * 2, v.shape[1] * 2), np.uint32)
    o[0::2, 0::2] = np.where((C == A) & (C != D) & (A != B), A, v); o[0::2, 1::2] = np.where((A == B) & (A != C) & (B != D), B, v)
    o[1::2, 0::2] = np.where((D == C) & (D != B) & (C != A), C, v); o[1::2, 1::2] = np.where((B == D) & (B != A) & (D != C), D, v)
    return Image.fromarray(o.view(np.uint8).reshape(o.shape[0], o.shape[1], 4), 'RGBA')
if TIDY:
    for k in ('rk1', 'rk3', 'sn1', 'sn3'):      # the great peaks at the heart of a range: their own sprites, or the small ones doubled
        big = 'greatpeak' if k[0] == 'r' else 'greatsnow'
        DECO[k + 'x2'] = [trim(load(f'{big}_{n}')) for n in (1, 2)] if os.path.exists(f'sprites/{big}_1.png') else [epx(im) for im in DECO[k]]
    for k, takes in (('ridge', 3), ('snowridge', 3), ('greatpeak', 2), ('greatsnow', 2), ('dune', 2), ('palm', 2), ('boat', 2), ('seastack', 2), ('lavapool', 1), ('jetty', 1)):
        if os.path.exists(f'sprites/{k}_1.png'): DECO[k] = [trim(load(f'{k}_{n}')) for n in range(1, takes + 1)]
LMIMG = {p: trim(load(PL[p]['art'])) for p in PL}
if TIDY:
    for p in SUMMITS:
        if p in LMIMG and LMIMG[p].width < 150: LMIMG[p] = epx(LMIMG[p])      # until it has a larger sprite of its own (docs/ART-REQUESTS.md)      # each place's sprite (sprites/<name>.png), chosen in the Map editor
# landmark boxes in map units (x0, y0, x1, y1) for the site's tap areas, labels and hero spots
LMBOX = {p: [round((PL[p]['x'] * S - im.width / 2) / S, 1), round((PL[p]['y'] * S + 20 - im.height) / S, 1),
             round((PL[p]['x'] * S + im.width / 2) / S, 1), round((PL[p]['y'] * S + 20) / S, 1)] for p, im in LMIMG.items()}
open(ROADS_JS, 'a').write('const LMBOX=' + json.dumps(LMBOX, separators=(',', ':')) + ';\n')
MOUNTAIN = {'rk1', 'rk2', 'rk3', 'rk4', 'sn1', 'sn2', 'sn3', 'volcano', 'rk1x2', 'rk3x2', 'sn1x2', 'sn3x2', 'ridge', 'snowridge', 'greatpeak', 'greatsnow'}
# terrain each kind may stand on (checked under its whole base)
STAND = dict(farm={G, M}, cottage={G, M}, cottage2={G, M}, windmill={G, M}, hamlet={G, M}, chapel={G, M}, field={G, M}, lodge={G, F},
             mine={R}, tower={R, A}, tree1={G}, tree2={G, R}, tree3={G}, bush={G, M}, rock={G, R, Sd}, deadtree={R, A}, vent={A},
             wheat={M}, volcano={A, R}, snowpine={N}, rk1={R}, rk2={R}, rk3={R}, rk4={R}, sn1={N, R}, sn2={N, R}, sn3={N, R}, oak={F},
             rk1x2={R}, rk3x2={R}, sn1x2={N, R}, sn3x2={N, R}, ridge={R}, snowridge={N, R}, greatpeak={R}, greatsnow={N, R},
             dune={Sd}, palm={Sd}, boat={Sd}, seastack={O}, lavapool={A}, jetty={Sd})
occ = CLIFF.copy() if TIDY else np.zeros((H, W), bool)       # everything placed so far (with a small margin); nothing on cliff faces
occ_m = np.zeros((H, W), bool)     # mountains only
items = []; log = []
def footprint(im, x0, y0):
    a = np.array(im)[:, :, 3] > 0
    return a, (x0, y0, x0 + im.width, y0 + im.height)
def can_place(kind, im, x0, y0, margin=2, maxov=.18):
    if x0 < 2 or y0 < 2 or x0 + im.width > W - 2 or y0 + im.height > H - 2: return False
    a = np.array(im)[:, :, 3] > 0
    sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width))
    if (a & wet_px[sl]).any() and kind != 'gather_pier': return False      # a pier stands with its foot in the sea
    if (a & road_mask[sl]).any(): return False
    big = ndimage.binary_dilation(a, iterations=margin) if margin else a
    if kind in MOUNTAIN:
        other = occ[sl] & ~occ_m[sl]
        if (big & other).any(): return False
        ov = (a & occ_m[sl]).sum()
        if ov > maxov * a.sum(): return False             # scattered peaks overlap a little; in a range they stand shoulder to shoulder
    elif (big & occ[sl]).any(): return False
    # the base (lowest third of the sprite) must stand on allowed ground
    rows = np.where(a.any(1))[0]; base_top = rows[0] + int((rows[-1] - rows[0]) * .66)
    ys, xs = np.nonzero(a[base_top:]); ys = ys + base_top
    for yy, xx in zip(ys[::7], xs[::7]):
        if ter_px(x0 + xx, y0 + yy) not in STAND[kind]: return False
    return True
def commit(kind, im, x0, y0, margin=2):
    a = np.array(im)[:, :, 3] > 0
    sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width))
    occ[sl] |= ndimage.binary_dilation(a, iterations=margin) if margin else a
    if kind in MOUNTAIN: occ_m[sl] |= a
    items.append((y0 + im.height, im, x0, y0, kind))
def place(kind, x, y, margin=2, maxov=.18):     # x, y = bottom centre
    im = rng.choice(DECO[kind]); x0, y0 = int(x - im.width / 2), int(y - im.height)
    if can_place(kind, im, x0, y0, margin, maxov): commit(kind, im, x0, y0, margin); return True
    return False
# landmarks first, with a wider berth
for p in PL.values():
    im = LMIMG[p['id']]; x, y = p['x'] * S, p['y'] * S
    x0, y0 = int(x - im.width / 2), int(y + 20 - im.height)
    a = np.array(im)[:, :, 3] > 0; sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width))
    occ[sl] |= ndimage.binary_dilation(a, iterations=8)
    items.append((y0 + im.height, im, x0, y0, 'landmark:' + p['id']))
# props placed by hand in the Map editor: always drawn, and everything random keeps clear of them
for pr in WORLD.get('props', []):
    if pr.get('k') not in DECO: continue
    im = DECO[pr['k']][int(pr.get('v', 0)) % len(DECO[pr['k']])]
    if pr.get('flip'): im = im.transpose(Image.FLIP_LEFT_RIGHT)
    x0, y0 = int(pr['x'] * S - im.width / 2), int(pr['y'] * S - im.height)
    if 0 <= x0 and 0 <= y0 and x0 + im.width <= W and y0 + im.height <= H: commit(pr['k'], im, x0, y0, 3)
# gathering spots: a small sprite beside each place that is a spot (SPOTS in ../gather-rules.js, or a place's own
# `gather` field from the Map editor), so the map shows where each material comes from. An ore
# spot whose own picture is a mine needs none; the others get a small mine mouth until gather_ore_1.png lands.
# A spot with no sprite for its material, or no room, is only logged.
GATHER_ART = {'ore': 'ore', 'wood': 'grove', 'fish': 'pier', 'grain': 'field', 'obsidian': 'obsidian', 'crystal': 'crystal', 'star': 'crystal'}
STAND.update(gather_grove={G, F}, gather_pier={O}, gather_field={G, M}, gather_obsidian={A, R}, gather_crystal={R, N, G, F}, gather_ore={R, N, G, F, M, Sd})
def gather_spots():
    js = open('../gather-rules.js').read()
    body = re.search(r'export const SPOTS = \{(.*?)\n\};', js, re.S).group(1)
    spots = {m[0]: m[1] for m in re.findall(r"(\w+): \{ mat: '(\w+)'", body)}
    for pid, p in PL.items():
        g = p.get('gather')
        if isinstance(g, dict): spots[pid] = g.get('mat', '')
    return {pid: mat for pid, mat in spots.items() if pid in PL and mat}
for pid, mat in sorted(gather_spots().items()):
    k = GATHER_ART.get(mat)
    if mat == 'ore' and str(PL[pid].get('art', '')).startswith(('mine', 'quarry')): continue
    pic = 'mine_12' if k == 'ore' and not have('gather_ore_1') else f'gather_{k}_1'
    if not k or not have(pic): continue
    im = load(pic)
    if k == 'pier':      # the pier was drawn on its own square of sea and sand: keep only the boards, posts and rod
        q = np.array(im).astype(int); r_, g_, b_ = q[..., 0], q[..., 1], q[..., 2]
        lum = (np.maximum(np.maximum(r_, g_), b_) + np.minimum(np.minimum(r_, g_), b_)) / 510
        keep = (q[..., 3] > 0) & ~((b_ > r_ + 15) & (b_ >= g_)) & ~((g_ > r_ + 8) & (g_ > b_)) & ~((lum > .62) & (r_ >= g_) & (g_ > b_))
        lab, n = ndimage.label(keep, structure=np.ones((3, 3)))
        keep = np.isin(lab, [i + 1 for i, v in enumerate(ndimage.sum(keep, lab, range(1, n + 1))) if v >= 6])
        q[~keep] = 0; im = Image.fromarray(q.astype(np.uint8), 'RGBA')
    DECO['gather_' + k] = [trim(im) if pic == 'mine_12' else epx(trim(im))]      # drawn at 48 px; doubled to sit with the landmarks (the mine is drawn at their size)
    rng.seed('gather-' + pid)
    p = PL[pid]; px, py = p['x'] * S, p['y'] * S; half = LMIMG[pid].width / 2
    for tries in range(900):
        ang = rng.uniform(0, 2 * math.pi); rad = rng.uniform(half + 10 * K, half + (40 + tries / 12) * K)
        x, y = px + math.cos(ang) * rad, py + 14 + math.sin(ang) * rad * .8
        if k == 'pier':      # its foot in the sea and its head on the sand
            xi = int(min(W - 1, max(0, x)))
            if not (wet_px[int(min(H - 1, y - 6)), xi] and not wet_px[int(max(0, y - 48)), xi]): continue
        if place('gather_' + k, x, y, 3): log.append(f'gather {k} by {pid}'); break
    else: log.append(f'no room for the {k} spot by {pid}')
# each random step below draws from its own seed, so an edit in one spot doesn't reshuffle the rest of the world
# settlements spread out a little: fewer, deliberate outskirts
SPRAWL = {
 'cross': [('farm', 3), ('field', 3), ('windmill', 1), ('cottage', 2), ('cottage2', 1), ('chapel', 1), ('hamlet', 1)],
 'hearth': [('farm', 2), ('field', 2), ('windmill', 1), ('chapel', 1), ('cottage', 1), ('cottage2', 1)],
 'brine': [('cottage', 2), ('cottage2', 1), ('farm', 1)],
 'moss': [('lodge', 2)],
 'anvil': [('mine', 2)],
 'cinder': [('tower', 2)],
 'mill': [('field', 1), ('farm', 1)],
}
for pid, plan in SPRAWL.items():
    if pid not in PL: continue
    rng.seed('sprawl-' + pid)
    p = PL[pid]; px, py = p['x'] * S, p['y'] * S; half = LMIMG[pid].width / 2
    for kind, cnt in plan:
        for _ in range(cnt):
            for tries in range(600):
                ang = rng.uniform(0, 2 * math.pi); rad = rng.uniform(half + 16 * K, half + (130 if pid == 'cross' else 95) * K)
                if place(kind, px + math.cos(ang) * rad, py + 14 + math.sin(ang) * rad * .8, 3): break
            else: log.append(f'no room for {kind} near {pid}')
# a few lone hamlets and farms along roads in the green lands
rng.seed('lone farms')
want = 4 if TIDY else 6; got = 0
for _ in range(6000):
    if got >= want: break
    a, b = rng.choice(ROADS); pts = road_points(a, b); x, y = rng.choice(pts[len(pts) // 4: -(len(pts) // 4) or None])
    if min(math.hypot(q['x'] - x, q['y'] - y) for q in PL.values()) < 70: continue
    ang = rng.uniform(0, 2 * math.pi); x, y = x * S + math.cos(ang) * 30 * K, y * S + math.sin(ang) * 26 * K
    if any(math.hypot(it[2] + it[1].width / 2 - x, it[0] - y) < 140 * K for it in items if it[4] in ('hamlet', 'farm')): continue
    if place(rng.choice(['hamlet', 'farm']), x, y, 3): got += 1
# forests: packed trees of mixed heights (Pixel Lab, vary/raw), tall ones deeper in, small ones at the edges
if TIDY:
    def tone(im):
        a = np.array(im).astype(np.float32); a[..., :3] *= .86; a[..., 2] *= 1.06
        return Image.fromarray(a.clip(0, 255).astype(np.uint8))
    TREEK = {k: [tone(trim(Image.open(f'vary/raw/{k}_{n}.png').convert('RGBA'))) for n in (1, 2, 3)]
             for k in ('leaf_s', 'leaf_m', 'leaf_l', 'pine_s', 'pine_m', 'pine_l')}
    rng.seed('forest')
    fpx = px_of_cells(TER == F)
    fd = ndimage.distance_transform_edt(fpx)
    nT = fbm(NX, NY, 51)
    PINE = dict(wood=.6, vale=.25, coast=.3, plains=.2)
    STEP = round(6.5 * K); nt = 0
    for y0 in range(0, H, STEP):
        for x0 in range(0, W, STEP):
            x = x0 + rng.randint(-STEP // 3, STEP // 3) + (STEP // 2 if (y0 // STEP) % 2 else 0); y = y0 + rng.randint(-STEP // 4, STEP // 4)
            if not (0 <= x < W and 0 <= y < H) or not fpx[y, x]: continue
            j, i = min(NY - 1, int(round(y / T))), min(NX - 1, int(round(x / T)))
            rid = RID[reg[j, i]] if reg[j, i] >= 0 else 'vale'
            kind = 'pine' if rng.random() < PINE.get(rid, .3) else 'leaf'
            d, r = fd[y, x], rng.random()
            if d < 4 * K: size = 's' if r < .6 else 'm'
            else: size = 'l' if r < .12 + .4 * nT[j, i] else ('m' if r < .75 else 's')
            im = rng.choice(TREEK[f'{kind}_{size}'])
            if rng.random() < .5: im = im.transpose(Image.FLIP_LEFT_RIGHT)
            bx0, by0 = int(x - im.width / 2), int(y - im.height)
            if bx0 < 0 or by0 < 0 or bx0 + im.width > W or by0 + im.height > H: continue
            a = np.array(im)[:, :, 3] > 0; sl = (slice(by0, by0 + im.height), slice(bx0, bx0 + im.width))
            if (a & road_mask[sl]).any() or (a & occ[sl]).any() or (a & wet_px[sl]).any(): continue
            items.append((y, im, bx0, by0, 'canopy')); nt += 1
    occ |= ndimage.binary_dilation(fpx, iterations=3)
    log.append(f'forest trees {nt}')
# mountains: spaced ranges with open ground between
def scatter(kinds, region_ids, count, tries=20000, margin=2, density=None, tidy=1):
    count = round(count * K * K * (tidy if TIDY else 1)); tries = round(tries * K * K)
    rng.seed(repr((kinds, sorted(region_ids), count)))
    n = 0
    for _ in range(tries):
        if n >= count: break
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        j, i = min(NY - 1, int(y / T)), min(NX - 1, int(x / T))
        if reg[j, i] < 0 or RID[reg[j, i]] not in region_ids: continue
        if density is not None and rng.random() > density[j, i]: continue
        if place(rng.choice(kinds), x, y, margin): n += 1
    return n
ridge = .3 + .7 * np.clip((nR - .35) * 2.2, 0, 1)
if TIDY: ridge = np.clip((nR - .38) * 3, 0, 1) ** 1.3      # tighter ranges with open valleys between            # mountains cluster along ridges instead of covering everything
def mountain_ranges(rid, kinds, small, seed):
    # ranges, not stamps: peaks stand shoulder to shoulder along the crest lines of a noise field (winding lines that never cross),
    # the greatest at the heart of the range, small ones at its foot, with a pass wherever a trail goes through
    rng.seed('range-' + rid)
    regm = px_of_cells(reg == RID.index(rid))
    if not regm.any(): return 0
    n_ = pnoise(RANGE_SCALE * K, seed) * .8 + pnoise(RANGE_SCALE * .35 * K, seed + 1) * .2
    n_ = (n_ - n_[regm].mean()) / n_[regm].std()
    gy_, gx_ = np.gradient(n_); gm = np.hypot(gx_, gy_); gm = np.maximum(gm, np.median(gm[regm]) * .7)
    d = np.minimum(np.abs(n_ + .55), np.abs(n_ - .65)) / gm                   # px to the nearest crest
    wn = pnoise(44 * K, seed + 2)
    half = RANGE_HALF * K * np.clip((wn - .3) * 3.2, 0, 1.2)                   # a range swells, thins and breaks
    ys, xs = np.nonzero(regm.any(1))[0], np.nonzero(regm.any(0))[0]
    sx, sy = round(15 * K), round(8 * K)
    cands = [(x + rng.randint(-3, 3) * K + (sx // 2 if (y // sy) % 2 else 0), y + rng.randint(-2, 2) * K) for y in range(ys[0], ys[-1], sy) for x in range(xs[0], xs[-1], sx)]
    cands = [(int(x), int(y)) for x, y in cands if 0 <= x < W and 0 <= y < H and regm[int(y), int(x)] and d[int(y), int(x)] < half[int(y), int(x)] and not road_wide[int(y), int(x)]]
    got = 0
    for x, y in cands:                                                         # the great peaks first, right on the crest
        if d[y, x] < half[y, x] * .3 and half[y, x] > RANGE_HALF * K * .85 and rng.random() < .4:
            got += place(rng.choice(kinds) + 'x2', x, y + 14 * K, 2, .35)
    rk_ = 'ridge' if small == 'rk2' else 'snowridge'
    if rk_ in DECO:                                                            # then runs of joined peaks along the crest
        for x, y in cands:
            if d[y, x] < half[y, x] * .5 and rng.random() < .3: got += place(rk_, x, y + 4 * K, 2, .45)
    for x, y in cands:
        t_ = d[y, x] / half[y, x]
        got += place(small if t_ > .8 and rng.random() < .6 else rng.choice(kinds), x, y, 2, RANGE_OVERLAP)
    return got
if TIDY:
    road_wide = ndimage.binary_dilation(road_mask, iterations=round(5 * K))       # a pass: the range opens where a trail crosses
    # the summit massif: great snow peaks behind and beside the Citadel, so it crowns the tallest point on the map
    for pid in SUMMITS:
        if pid not in PL: continue
        sx_, sy_ = PL[pid]['x'] * S, PL[pid]['y'] * S + 20; cw_ = LMIMG[pid].width; rng.seed('summit-' + pid)
        for (fx, fy, kind) in [(-.62, -.5, 'sn1x2'), (.62, -.52, 'sn3x2'), (-1.08, -.12, 'sn3x2'), (1.1, -.1, 'sn1x2'), (-.2, -.78, 'sn3x2'), (.25, -.8, 'sn1x2'),
                               (-1.5, .1, 'sn1'), (1.52, .12, 'sn3'), (-.85, .12, 'sn3'), (.88, .14, 'sn1'), (-1.3, -.42, 'sn1'), (1.32, -.44, 'sn3')]:
            im = rng.choice(DECO[kind]); x0, y0 = int(sx_ + fx * cw_ - im.width / 2), int(sy_ + fy * cw_ * .5 - im.height)
            if x0 < 2 or y0 < 2 or x0 + im.width > W - 2 or y0 + im.height > H - 2: continue
            a = np.array(im)[:, :, 3] > 0; sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width))
            if (a[-im.height // 4:] & wet_px[sl][-im.height // 4:]).any() or (a & road_mask[sl]).any(): continue
            occ[sl] |= a; occ_m[sl] |= a; items.append((min(y0 + im.height, sy_ - 2), im, x0, y0, 'landmark-massif'))
    log.append(f"crag ranges {mountain_ranges('crag', ['rk1', 'rk3'], 'rk2', 961)}")
    log.append(f"peak ranges {mountain_ranges('peaks', ['sn1', 'sn3'], 'sn2', 965)}")
else:
    log.append(f"crag mountains {scatter(['rk1', 'rk3'], {'crag'}, 30, tries=40000, density=ridge, tidy=.8)}")
    log.append(f"peak mountains {scatter(['sn1', 'sn3', 'sn3', 'sn1'], {'peaks'}, 26, tries=40000, tidy=.8)}")
log.append(f"crag spires {scatter(['rk4'], {'crag'}, 7, density=ridge, margin=8, tidy=.6)}")
log.append(f"volcanoes {scatter(['volcano'], {'ash'}, (4 if TIDY else 3) / K, margin=10)}")
# small things, sparse and grouped by noise
grove = np.clip((nF - .45) * 2.5, 0, 1)
if TIDY: grove = np.clip((nF - .55) * 4, 0, 1)           # trees gather in a few groves, open grass between
log.append(f"vale trees {scatter(['tree1', 'tree1', 'tree3', 'bush', 'tree2'], {'vale', 'coast'}, 70, density=grove, tidy=.35)}")
log.append(f"plains trees {scatter(['tree3', 'tree1', 'bush'], {'plains'}, 22, density=grove, tidy=.6)}")
log.append(f"wood edge trees {scatter(['tree1', 'tree2'], {'wood'}, 40, tidy=.6)}")
log.append(f"forest crowns {scatter(['oak', 'tree2', 'tree1'], {'wood', 'vale', 'plains', 'coast'}, 45, margin=1, tidy=0)}")
log.append(f"haystacks {scatter(['wheat'], {'plains', 'vale'}, 14, margin=6, tidy=.4)}")
log.append(f"crag rocks {scatter(['rock', 'tree2', 'tree2'], {'crag'}, 14, tidy=.5)}")
log.append(f"ash things {scatter(['deadtree', 'vent', 'rock', 'deadtree'], {'ash'}, 30, tidy=.5)}")
if 'lavapool' in DECO: log.append(f"lava pools {scatter(['lavapool'], {'ash'}, 1.5, margin=8)} {[(q[2], q[3]) for q in items if q[4] == 'lavapool'][:4]}")
log.append(f"snow pines {scatter(['snowpine', 'rock'], {'peaks'}, 18, tidy=.6)}")
SEAPROP = REEFPX.copy()      # sea the calm-water pass leaves alone: reefs, sea stacks, jetties
if TIDY:
    if 'dune' in DECO: log.append(f"dunes and palms {scatter(['dune', 'dune', 'palm'], {'coast'}, 8, margin=3)}")
    if 'boat' in DECO: log.append(f"boats {scatter(['boat'], {'coast', 'vale'}, 1.2, margin=8)}")
    if 'seastack' in DECO:      # sea stacks stand in the water off the rocky coasts
        rng.seed('sea stacks'); dsea_ , (sy_, sx_) = ndimage.distance_transform_edt(reg < 0, return_indices=True); n_ = 0
        for _ in range(4000):
            if n_ >= 11: break
            x, y = rng.randrange(40, W - 40), rng.randrange(60, H - 20); j, i = min(NY - 1, round(y / T)), min(NX - 1, round(x / T))
            if not (1.6 * K <= dsea_[j, i] <= 3.4 * K) or RID[reg[sy_[j, i], sx_[j, i]]] not in ('crag', 'ash', 'peaks'): continue
            im = rng.choice(DECO['seastack']); x0, y0 = x - im.width // 2, y - im.height
            a = np.array(im)[:, :, 3] > 0; sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width))
            if (~water_px[sl] & a).any() or INLPX[sl].any() or road_mask[sl].any() or ndimage.binary_dilation(occ[sl], iterations=1).any(): continue
            if any(math.hypot(x - q[2], y - q[0]) < 150 * K for q in items if q[4] == 'seastack'): continue
            occ[sl] |= ndimage.binary_dilation(a, iterations=12); SEAPROP[sl] |= a; items.append((y, im, x0, y0, 'seastack')); n_ += 1
        log.append(f'sea stacks {n_}')
if TIDY and 'jetty' in DECO:      # a jetty or two on the beaches by the coastal places: its foot on the sand, the rest over the sea
    rng.seed('jetties'); n_ = 0; coastal = [p for p in PL.values() if p['r'] == 'coast']; sea_px = water_px & ~ndimage.binary_dilation(INLPX, iterations=6)
    for _ in range(6000 if coastal else 0):
        if n_ >= JETTIES: break
        p = rng.choice(coastal); ang = rng.random() * 2 * math.pi; d = rng.uniform(JETTY_NEAR[0], JETTY_NEAR[1]) * S
        x, y = int(p['x'] * S + math.cos(ang) * d), int(p['y'] * S + math.sin(ang) * d * .7)
        im = DECO['jetty'][0]; flip = rng.random() < .5
        if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        x0, y0 = x - im.width // 2, y - im.height
        if x0 < 8 or y0 < 8 or x0 + im.width > W - 8 or y0 + im.height > H - 8: continue
        a = np.array(im)[:, :, 3] > 0; sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width)); w3 = im.width // 3
        foot, far = (a[:, -w3:], a[:, :-w3]) if flip else (a[:, :w3], a[:, w3:])
        wt = sea_px[sl]; wfoot, wfar = (wt[:, -w3:], wt[:, :-w3]) if flip else (wt[:, :w3], wt[:, w3:])
        if (wfoot & foot).sum() > .35 * foot.sum() or (wfar & far).sum() < .8 * far.sum(): continue      # foot on the beach, deck over the sea
        if ter_px(x0 + (im.width - 3 if flip else 3), y - 4) != Sd or road_mask[sl].any() or ndimage.binary_dilation(occ[sl], iterations=1).any(): continue
        if any(math.hypot(x - q[2], y - q[0]) < 120 * K for q in items if q[4] == 'jetty'): continue
        occ[sl] |= ndimage.binary_dilation(a, iterations=6); SEAPROP[sl] |= a; items.append((y, im, x0, y0, 'jetty')); n_ += 1
    log.append(f"jetties {n_} {[(q[2], q[3]) for q in items if q[4] == 'jetty']}")
log.append(f"shore rocks {scatter(['rock'], {'vale', 'coast', 'plains', 'wood'}, 8, margin=4, tidy=.3)}")
print('\n'.join(log))
items.sort(key=lambda t: t[0])
shadow = Image.new('RGBA', (W, H)); sd = ImageDraw.Draw(shadow)
for y, im, x0, y0, kind in items:
    if kind in MOUNTAIN:
        sd.ellipse((x0 + im.width * .15, y - 6, x0 + im.width * .85, y + 4), fill=(20, 24, 16, 55))
out = Image.alpha_composite(out, shadow)
for y, im, x0, y0, kind in items: out.alpha_composite(im, (x0, y0))
PLACED = items
# ---------- for the 3D map (plan 66): build3d.py makes its land from the same shapes and props ----------
np.savez_compressed('land3d.npz', reg=reg, rid=RID, ter=TER, water=water_px, river=RIVPX | LAKEPX,
                    at=[(y, x0, im.width, im.height) for y, im, x0, y0, kind in items], kind=[q[4] for q in items])
# ---------- the effects mask for the living map (plan 31): where trees, buildings, mountains, open ground and water are ----------
# ../art/world-fx.png, half the map's size. R: what stands there (255 tree, 170 building, 85 mountain, 0 nothing), drawn in the
# same order as the map so a nearer thing covers a farther one. G: 255 on open land (no water, nothing standing). B: 255 on water.
FXTREE = {'canopy', 'tree1', 'tree2', 'tree3', 'bush', 'oak', 'snowpine', 'palm', 'deadtree'}
fx_r = np.zeros((H, W), np.uint8)
for y, im, x0, y0, kind in items:
    a = np.array(im)[:, :, 3] > 40
    v = 255 if kind in FXTREE else 85 if kind in MOUNTAIN else 0 if kind in ('wheat', 'vent', 'rock', 'lavapool', 'dune', 'seastack', 'jetty', 'boat') else 170
    sl = (slice(y0, y0 + im.height), slice(x0, x0 + im.width))
    fx_r[sl] = np.where(a, v, fx_r[sl])
fx_b = water_px & (fx_r == 0)
fx_g = ~water_px & (fx_r == 0)
fx = np.stack([fx_r, fx_g.astype(np.uint8) * 255, fx_b.astype(np.uint8) * 255], -1)
Image.fromarray(fx).resize((W // 2, H // 2), Image.NEAREST).save('../art/world-fx.png', optimize=True)
print('world-fx.png', os.path.getsize('../art/world-fx.png') // 1024, 'KB')
if os.environ.get('FXONLY'): sys.exit()
# ---------- audit: report anything that breaks the placement rules ----------
wet_road = [(x, y) for (x, y) in road_px if water_px[y, x] and not any(math.hypot(p['x'] * S - x, p['y'] * S - y) < 60 for p in PL.values())]
print('AUDIT road pixels on open water (away from places):', len(wet_road), wet_road[:5])
bad = 0
for k1, (y1, im1, x1, yy1, kind1) in enumerate(items):
    a1 = np.array(im1)[:, :, 3] > 0
    if kind1.startswith('landmark') or kind1 in ('seastack', 'jetty'): continue
    if kind1 != 'gather_pier' and (a1 & wet_px[yy1:yy1 + im1.height, x1:x1 + im1.width]).any(): bad += 1; print('AUDIT on water:', kind1, x1, yy1)
    if (a1 & road_mask[yy1:yy1 + im1.height, x1:x1 + im1.width]).any(): bad += 1; print('AUDIT on road:', kind1, x1, yy1)
print('AUDIT object problems:', bad)
# deeper water further from shore, in two flat steps
wat = (TER == O)
dl = ndimage.distance_transform_edt(wat)
lvl = (dl > 4 * K).astype(np.uint8) + (dl > 9 * K).astype(np.uint8)
lvl_px = np.array(Image.fromarray(lvl * 100).resize((NX * T, NY * T), Image.NEAREST))[:H, :W]
arr = np.array(out).astype(np.float32)
if TIDY:     # smooth depth instead of two flat steps, and quieter waves out at sea
    dlp = np.array(Image.fromarray(dl.astype(np.float32)).resize((NX * T, NY * T), Image.BILINEAR))[T // 2:T // 2 + H, T // 2:T // 2 + W]
    wm = water_px & (dlp > 1.2 * K) & ~SEAPROP
    t = np.clip((dlp - 1.2 * K) / (4 * K), 0, 1)
    mean = np.stack([ndimage.uniform_filter(arr[..., c], 31) for c in range(3)], -1)
    calm = mean + (arr[..., :3] - mean) * (1 - .62 * t)[..., None]
    deep = 1 - .4 * np.clip((dlp - 2 * K) / (12 * K), 0, 1) ** .8
    arr[wm, :3] = (calm * deep[..., None])[wm]
else:
    for k, f in ((100, .88), (200, .76)):
        m = lvl_px == k
        arr[m, :3] *= f
out = Image.fromarray(arr.clip(0, 255).astype(np.uint8))
out = out.convert('RGB')
if DRAFT: out.save(f'/tmp/world_draft_{SEED}.png'); print('draft written'); sys.exit()
out.save('world.png', optimize=True)
print('items', len(items))

# ---------- fog masks, one per region, one pixel per tile cell ----------
cellreg = reg[:-1, :-1]
for k, rid in enumerate(RID):
    m = cellreg == k
    Image.fromarray((m * 255).astype(np.uint8)).save(f'fogmask/fog-{rid}.png', optimize=True)
print('fog masks', cellreg.shape)
exec(open('fog.py').read())   # paints the thick fog overlays from fogmask/

# ---------- ground the settlements: Pixel Lab repaints a ring around each landmark's base ----------
import base64, io, os, hashlib
GROUND = dict(vale='green meadow grass', wood='forest floor grass', coast='grass and sandy shore', plains='grass and golden wheat',
              crag='grey rocky ground', ash='scorched dark rocky ground', peaks='snow and grey rock')
# Pixel Lab is reachable with PIXELLAB_TOKEN (GitHub Action secret) or behind the Claude proxy; without it, uncached spots stay as painted
CAN_PL = bool(os.environ.get('PIXELLAB_TOKEN')) or os.path.exists(os.path.expanduser('~/.ccr/ca-bundle.crt'))
def ground_all(out):
    from pl import call
    os.makedirs(GROUND_DIR, exist_ok=True)
    PL_DOWN = False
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
        ring = ndimage.binary_dilation(al, iterations=7) & ~ndimage.binary_erosion(al, iterations=6)
        rows = np.arange(ch)[:, None] >= ys + h * .5
        mask = ring & rows
        key = hashlib.md5(crop.tobytes() + mask.tobytes()).hexdigest()[:12]
        cache = f"{GROUND_DIR}/{p['id']}-{key}.png"
        if os.path.exists(cache):
            res = Image.open(cache).convert('RGB')
        else:
            if not CAN_PL: print('not grounded (no Pixel Lab access):', p['id']); continue
            if PL_DOWN: continue
            b = io.BytesIO(); crop.save(b, 'PNG'); mb = io.BytesIO(); Image.fromarray((mask * 255).astype(np.uint8)).convert('RGB').save(mb, 'PNG')
            desc = (f"Blend the bottom edge of this {p['k'] == 'town' and 'settlement' or 'landmark'} naturally into the surrounding {GROUND[p['r']]}: "
                    "soft natural ground, little bushes, worn paths, matching the map around it. No cliff edge, no raised platform, no floating island. Keep the buildings unchanged.")
            while True:
                try:
                    r = call('inpaint_image_pro_flash', dict(description=desc, image_base64=base64.b64encode(b.getvalue()).decode(),
                         mask_image_base64=base64.b64encode(mb.getvalue()).decode(), no_background=False, seed=3))
                    t = r['result']['content'][0]['text']
                except Exception as e:      # no route to Pixel Lab: the build still finishes, these spots stay as painted
                    print('not grounded (Pixel Lab unreachable):', p['id'], str(e)[:120]); PL_DOWN = True; t = ''; break
                if 'concurrent' not in t: break
                import time; time.sleep(20)
            if PL_DOWN: continue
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
# the site's copy: 256 colours keep the 4000x2560 map lossless and under 3 MB
def reduce_colours(a, k=256, bits=6, iters=14, chroma=3.5, damp=.45):
    # the 256 colours are picked by k-means over the colour histogram, with hue weighted above brightness and rare colours given a say,
    # so small bright things (gold roofs, lava, snow shadows) keep their colour instead of drifting toward the big greens and blues
    from scipy.spatial import cKDTree
    YC = np.array([[.299, .587, .114], [-.169, -.331, .5], [.5, -.419, -.081]]).T
    sh = 8 - bits; key = (a[..., 0].astype(np.int32) >> sh) << (2 * bits) | (a[..., 1].astype(np.int32) >> sh) << bits | (a[..., 2].astype(np.int32) >> sh)
    cnt = np.bincount(key.ravel(), minlength=1 << (3 * bits)); used = np.nonzero(cnt)[0]; w = cnt[used].astype(np.float64) ** damp
    pts = np.stack([(used >> (2 * bits)) & ((1 << bits) - 1), (used >> bits) & ((1 << bits) - 1), used & ((1 << bits) - 1)], 1).astype(np.float64) * (1 << sh) + (1 << sh) / 2
    f = (pts @ YC) * np.array([1, chroma, chroma])
    cen = f[np.argsort(-w, kind='stable')[:k]].copy()
    for _ in range(iters):
        lab = cKDTree(cen).query(f)[1]
        sw = np.bincount(lab, w, k); ok = sw > 0
        for c in range(3): cen[ok, c] = np.bincount(lab, w * f[:, c], k)[ok] / sw[ok]
        cen[~ok] = f[np.argsort(-(w * ((f - cen[lab]) ** 2).sum(1)), kind='stable')[:int((~ok).sum())]]      # an unused slot moves to where the error is worst
    lab = cKDTree(cen).query(f)[1]; sw = np.bincount(lab, w, k) + 1e-9
    rgbc = np.stack([np.bincount(lab, w * pts[:, c], k) / sw for c in range(3)], 1)
    lut = np.zeros((1 << (3 * bits), 3), np.uint8); lut[used] = rgbc[lab].round().clip(0, 255)
    return lut[key]
q = Image.fromarray(reduce_colours(np.asarray(Image.open('world.png').convert('RGB'))))
q.save('../art/world.webp', lossless=True, method=4, quality=100)
print('world.webp', os.path.getsize('../art/world.webp') // 1024, 'KB')
if os.environ.get('DEBUG'):     # positions for a visual sweep (bridges, river mouths), not used by the site
    mouths = np.argwhere(river_c & ndimage.binary_dilation((TER == O) & ~river_c & ~lake_c, iterations=1))
    json.dump(dict(bridges=[((b['a'][1] + b['b'][1]) * 4 + 4, (b['a'][0] + b['b'][0]) * 4 + 4) for b in BRIDGES],
                   mouths=[(int(i) * T, int(j) * T) for j, i in mouths]), open('/tmp/sweep.json', 'w'))
