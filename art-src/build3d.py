# The land of the 3D map (docs/plans/66-map-3d.md), one region at a time. Runs after build.py, which leaves the land, water,
# regions and props it worked out in land3d.npz. For each region in REGIONS3D this writes to ../art/map3d/:
#   <region>.png       three pictures side by side, one pixel a map unit:
#                      distance to water, sand, forest | height (high byte, low byte), distance to a trail | distance to a river, mist, 0
#   <region>.json      where the region sits on the map, its trees, props, buildings, trails and places
#   <region>-art.png   pictures of the places that have no 3D model yet, as numbers into the colour list in the json
# Distances are minus inside. Mist covers the neighbours' land, thicker the farther it is from the region.
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from world import load_world

REGIONS3D = ['vale', 'wood']
S, STRIP, PAD = 4, 30, 40          # world px a map unit; how much of a neighbour shows; extra land worked out so distances are right at the edge
MODELS = {'hearth', 'mill', 'bramble', 'moss', 'moon', 'timberholl', 'glimmercov', 'rustrockqu'}      # places map3d-models.js builds; every other place stands as its picture
FLAT = {'town': 28, 'mark': 12, 'camp': 13}     # level ground round a place
D = np.load(sys.argv[1] if len(sys.argv) > 1 else 'land3d.npz')
WORLD = load_world('../world.js')
PL = {p['id']: p for p in WORLD['places']}
ROADS = json.loads(re.search(r'const ROADPATHS=(\{.*?\});', open('../roads.js').read(), re.S).group(1))
ITEMS = [(int(y), int(x), int(w), int(h), str(k)) for (y, x, w, h), k in zip(D['at'], D['kind'])]

# leafy or pointed: a forest tree is told by the size of its picture
SIZE = {}
for f in sorted(os.listdir('vary/raw')):
    if f.startswith(('leaf_', 'pine_')):
        b = Image.open('vary/raw/' + f).convert('RGBA').getbbox()
        SIZE.setdefault((b[2] - b[0], b[3] - b[1]), f[:4])

def crop(a, x0, y0, x1, y1, fill):
    """a[y0:y1, x0:x1], with fill where that is off the board"""
    H, W = a.shape
    out = np.full((y1 - y0, x1 - x0), fill, a.dtype)
    cx0, cy0, cx1, cy1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    out[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0] = a[cy0:cy1, cx0:cx1]
    return out

# corner grids to world pixels: each value covers the 16 px square around its corner
def big(a):
    return np.roll(np.repeat(np.repeat(a, 16, 0), 16, 1), (-8, -8), (0, 1))[:2560, :4000]

sdf = lambda m: (nd.distance_transform_edt(~m) - nd.distance_transform_edt(m)) / S
smooth = lambda t: t * t * (3 - 2 * t)
OWN, TER, FRESH = big(D['reg']), big(D['ter']), D['river'] & D['water']
SEA = D['water'] & ~FRESH

def build(rid):
    n = list(D['rid']).index(rid)
    ys, xs = np.nonzero(OWN == n)
    X0, X1 = max(-20, int(xs.min() / S) - STRIP), min(1020, int(xs.max() / S) + STRIP)
    Y0, Y1 = max(-20, int(ys.min() / S) - STRIP), min(660, int(ys.max() / S) + STRIP)
    W, H = X1 - X0, Y1 - Y0
    box = ((X0 - PAD) * S, (Y0 - PAD) * S, (X1 + PAD) * S, (Y1 + PAD) * S)
    get = lambda a, fill: crop(a, *box, fill)
    sea, fresh, own, ter = get(SEA, True), get(FRESH, False), get(OWN, -1), get(TER, 'O')
    hh, ww = sea.shape
    yy, xx = np.mgrid[0:hh, 0:ww]
    ux, uy = xx / S + X0 - PAD, yy / S + Y0 - PAD       # map units
    near = lambda x, y: (min(hh - 1, max(0, int((y - Y0 + PAD) * S))), min(ww - 1, max(0, int((x - X0 + PAD) * S))))
    places = [p for p in WORLD['places'] if X0 + 4 < p['x'] < X1 - 4 and Y0 + 4 < p['y'] < Y1 - 4]

    def line(pts, w):
        m = np.zeros((hh, ww), bool)
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            lo, hi = near(min(ax, bx) - w - 1, min(ay, by) - w - 1), near(max(ax, bx) + w + 1, max(ay, by) + w + 1)
            sl = (slice(lo[0], hi[0] + 1), slice(lo[1], hi[1] + 1))
            u, v = ux[sl], uy[sl]
            t = np.clip(((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 + 1e-9), 0, 1)
            m[sl] |= np.hypot(u - ax - t * (bx - ax), v - ay - t * (by - ay)) < w
        return m
    disc = lambda x, y, r: np.hypot(ux - x, uy - y) < r

    # the coast: islets too small to stand on go, and the stair steps of the painted map's grid are rounded off
    lab, k = nd.label(~sea)
    area = nd.sum_labels(np.ones_like(lab), lab, np.arange(k + 1)) / S ** 2
    keep = area >= 160
    for p in places: keep[lab[near(p['x'], p['y'])]] = True
    sea |= ~keep[lab]
    if rid == 'vale':   # the mill's pond, part of the mill's picture on the painted map, with a stream on to the river
        fresh |= line([(290.5, 528), (290.5, 536), (293, 543), (290, 550), (291, 560)], 1.7) | (np.hypot(ux - 290.5, (uy - 534) * .8) < 4)
    fresh &= ~sea
    # a river ends at its mouth: past it, open water is sea
    wide = nd.distance_transform_edt(sea | fresh) > 6 * S
    lab, _ = nd.label(wide)
    open_ = np.isin(lab, np.setdiff1d(np.unique(lab[sea & wide]), [0]))
    spill = fresh & (nd.distance_transform_edt(~open_) < 6 * S)
    sea |= spill; fresh &= ~spill
    dsea, dfresh = nd.gaussian_filter(sdf(sea), 9), nd.gaussian_filter(sdf(fresh), 2.2)
    dw = np.minimum(dsea, dfresh)
    water = dw < 0
    dsand = nd.gaussian_filter(sdf((ter == 'S') & ~water), 8)
    wood = nd.gaussian_filter((ter == 'F').astype(float), 14) > .5
    dwood = nd.gaussian_filter(sdf(wood), 2.2)

    # trails, and the trodden ground in the middle of the modelled places
    trails = {}
    for key, pts in ROADS.items():
        q = [p for p in pts if X0 < p[0] < X1 and Y0 < p[1] < Y1]
        if len(q) > 2: trails[key] = q
    road = np.zeros((hh, ww), bool)
    for q in trails.values(): road |= line(q, .9)
    for p in places:
        x, y = p['x'], p['y']
        if p['id'] == 'hearth':
            road |= disc(x, y, 6.5)
            for ox, oy in [(0, -13), (-13, -4), (13, -4), (-9.5, 11), (9.5, 11)]: road |= line([(x, y), (x + ox * .75, y + oy * .75)], 1)
        elif p['id'] == 'bramble':
            road |= line([(x - 11, y - 8), (x + 11, y + 8)], 1.7) | line([(x - 11, y + 8), (x + 11, y - 8)], 1.7) | disc(x, y, 4)
    road &= ~water
    droad = nd.gaussian_filter(sdf(road), 2.2)

    # height, by rule: land rises away from water, hills stand under forests and step up in short banks away from trails
    def noise(sc, seed):
        r = np.random.RandomState(seed).rand(int(hh / sc / S) + 4, int(ww / sc / S) + 4)
        return nd.map_coordinates(r, [yy / S / sc, xx / S / sc], order=3, mode='nearest')
    inland = np.maximum(dw, 0)
    under = nd.gaussian_filter(wood.astype(np.float32), 40)
    h = .9 + 2.6 * (1 - np.exp(-inland / 11)) + np.clip((inland - 5) / 22, 0, 1) * (4.5 * noise(46, 3) + 13 * under * (.55 + .9 * noise(30, 8)))
    step = 4.2
    q = h / step
    banks = (np.floor(q) + np.clip((q % 1 - .72) / .2, 0, 1) + .16 * np.minimum(q % 1, .72)) * step
    wild = np.clip((nd.gaussian_filter(droad, 8) - 7) / 8, 0, 1) * np.clip((inland - 9) / 7, 0, 1)
    h = h * (1 - wild) + banks * wild
    def flat(x, y, r, to=None, soft=9):
        to = h[near(x, y)] if to is None else to
        t = smooth(np.clip((np.hypot(ux - x, uy - y) - r) / soft, 0, 1))
        h[:] = to * (1 - t) + h * t
    for p in places: flat(p['x'] + (2 if p['id'] == 'mill' else 0), p['y'], FLAT[p['k']], {'hearth': 3.4, 'mill': 1.5}.get(p['id']))
    for y, x, w, _, k in ITEMS:
        cx, cy = (x + w / 2) / S, y / S - 3
        if k in ('farm', 'field', 'cottage', 'cottage2', 'windmill', 'chapel', 'gather_field', 'wheat') and X0 < cx < X1 and Y0 < cy < Y1: flat(cx, cy, w / 8 + 1, None, 5)
    h = nd.gaussian_filter(h, 2.5)
    h = np.where(dw > 0, h * np.clip(dw / 2.6, 0, 1) ** .7 + .05, np.maximum(-3.2, dw * .7))

    # mist over the neighbours' land
    # (and over water nearer to them than to this region, thinner)
    held = (own >= 0) & ~sea
    whose = own[tuple(nd.distance_transform_edt(~held, return_distances=False, return_indices=True))] != n
    far = nd.distance_transform_edt(~((own == n) & ~sea)) / S
    deep = np.where(whose, smooth(np.clip((far - np.where(sea, 14, 5)) / (STRIP - 11), 0, 1)), 0)
    mist = np.clip(nd.gaussian_filter(deep.astype(np.float32), 9), 0, 1)

    cut = (slice(PAD * S, (PAD + H) * S + 1, S), slice(PAD * S, (PAD + W) * S + 1, S))
    e = lambda a, k: np.clip(np.round(128 + a[cut] * k), 0, 255).astype(np.uint8)
    hq = np.clip(np.round((h[cut] + 4) * 1024), 0, 65535).astype(int)
    pic = np.concatenate([np.stack(t, -1).astype(np.uint8) for t in [
        (e(dw, 5), e(dsand, 12), e(dwood, 8)), (hq >> 8, hq & 255, e(droad, 20)), (e(dfresh, 5), np.round(mist[cut] * 255), hq * 0)]], 1)
    Image.fromarray(pic).save(f'../art/map3d/{rid}.png', optimize=True)

    props = []
    for y, x, w, ht, k in ITEMS:
        cx, cy = (x + w / 2) / S, y / S
        if not (X0 + 1 < cx < X1 - 1 and Y0 + 1 < cy < Y1 - 1) or k.startswith('landmark') or mist[near(cx, cy)] > .8: continue
        props.append([SIZE[(w, ht)] if k == 'canopy' else k, round(cx - X0, 1), round(cy - Y0, 1), round(ht / S, 1)])
    # pictures for the places with no model
    spr, x, y, row, sheet = {}, 0, 0, 0, Image.new('RGBA', (512, 1024))
    seen = [p for p in places if mist[near(p['x'], p['y'])] < .8]
    for p in seen:
        if p['id'] in MODELS: continue
        im = Image.open(f"sprites/{p.get('art') or 'hamlet_11'}.png").convert('RGBA')
        im = im.crop(im.getbbox())
        if x + im.width > 512: x, y, row = 0, y + row + 1, 0
        sheet.paste(im, (x, y)); spr[p['id']] = [x, y, im.width, im.height]
        x += im.width + 1; row = max(row, im.height)
    pal = ''
    if spr:
        a = np.asarray(sheet.crop((0, 0, 512, y + row)))
        op = a[..., 3] > 127
        q = Image.fromarray(a[op][:, :3].reshape(1, -1, 3)).quantize(250, kmeans=2)
        pal = ''.join('%02x' % c for c in q.getpalette()[:750])
        idx = np.full(op.shape, 255, np.uint8)
        idx[op] = np.asarray(q)[0]
        Image.fromarray(idx).save(f'../art/map3d/{rid}-art.png', optimize=True)
    # gulls circle over open water, near the region's first place
    off = np.where((dsea < -9) & (dsea > -30) & (mist < .1), np.hypot(ux - seen[0]['x'], uy - seen[0]['y']), 1e9)[cut]
    gy, gx = np.unravel_index(off.argmin(), off.shape)
    out = dict(gulls=[int(gx), int(gy)], id=rid, x=X0, y=Y0, w=W, h=H, props=props, spr=spr, pal=pal,
               roads={k: [[round(a - X0, 1), round(b - Y0, 1)] for a, b in q] for k, q in trails.items()},
               places=[dict(id=p['id'], k=p['k'], x=p['x'] - X0, y=p['y'] - Y0) for p in seen])
    json.dump(out, open(f'../art/map3d/{rid}.json', 'w'), separators=(',', ':'))
    print(rid, f'{W} x {H} units,', len(props), 'props,', len(trails), 'trails, places', [p['id'] for p in seen], 'height', round(h[cut].min(), 1), round(h[cut].max(), 1),
          {f: os.path.getsize(f'../art/map3d/{f}') // 1024 for f in sorted(os.listdir('../art/map3d')) if f.startswith(rid)}, 'KB')

os.makedirs('../art/map3d', exist_ok=True)
for r in REGIONS3D: build(r)
