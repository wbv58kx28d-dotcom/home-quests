# Pass 10 picks: fit the chosen takes (cand/p10/<key>/NN.png) to the exact rows and canvases the briefs ask for.
# My plants screen (docs/ART-REQUESTS-NURSERY.md section 6) and the festivals (docs/ART-REQUESTS-SEASONS.md).
# Rows are added or dropped (never resampled) so the pixels stay crisp. Run from art-src/requests: python3 pick10.py
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, '.')
from picknursery import clean
S = '../plants/screen-layers/'; F = '../../art/fest/'  # the layer set, kept as the source of the backdrops' guides
def load(k, i=0): return np.array(Image.open(f'cand/p10/{k}/{i:02d}.png').convert('RGBA'))
def resize_rows(a, rows, n):
    # keep only rows[...] of a, then add or drop evenly spread rows to make n rows
    b = a[rows[0]:rows[1] + 1]; h = b.shape[0]
    if h == n: return b
    idx = np.round(np.linspace(0, h - 1, n)).astype(int) if n < h else sorted(list(range(h)) + list(np.linspace(1, h - 2, n - h).astype(int)))
    return b[idx]
def resize_cols(a, n):
    w = a.shape[1]
    if w == n: return a
    idx = np.round(np.linspace(0, w - 1, n)).astype(int) if n < w else sorted(list(range(w)) + list(np.linspace(w // 4, 3 * w // 4, n - w).astype(int)))
    return a[:, idx]
def bbox(a):
    m = a[..., 3] > 24; ys = np.nonzero(m.any(1))[0]; xs = np.nonzero(m.any(0))[0]; return ys.min(), ys.max(), xs.min(), xs.max()
def save(a, p): os.makedirs(os.path.dirname(p), exist_ok=True); Image.fromarray(a.astype('uint8')).save(p); print('wrote', p)

# ---- boards: 9 rows of top face, 6 rows of front edge, brackets down to row 27, full width ----
def board_parts(a):
    # split a take into its top face, front edge and the bracket strip below it
    y0, y1, x0, x1 = bbox(a); a = a[y0:y1 + 1, x0:x1 + 1]
    w = (a[..., 3] > 24).sum(1); full = np.nonzero(w >= a.shape[1] * 0.9)[0]
    edge_end = full.max()  # last full-width row: the bottom of the front edge
    lum = a[..., :3].mean(2); rowl = [lum[y][a[y, :, 3] > 24].mean() for y in range(a.shape[0])]
    # the front edge starts at its light upper line: the brightest row in the lower part of the board
    edge_start = int(np.argmax(rowl[max(1, edge_end - 9):edge_end])) + max(1, edge_end - 9)
    return a[:edge_start], a[edge_start:edge_end + 1], a[edge_end + 1:]
def bracket_sprites(br):
    m = br[..., 3] > 24; cols = m.any(0); runs = []; x = 0
    while x < len(cols):
        if cols[x]:
            s = x
            while x < len(cols) and cols[x]: x += 1
            runs.append(br[:, s:x])
        x += 1
    return runs
def make_board(a, width, bx):
    top, edge, br = board_parts(a)
    top = resize_rows(top, (0, top.shape[0] - 1), 9); edge = resize_rows(edge, (0, edge.shape[0] - 1), 6)
    plank = np.concatenate([top, edge])
    if plank.shape[1] >= width: half = width // 2; plank = np.concatenate([plank[:, :half], plank[:, plank.shape[1] - (width - half):]], 1)
    else: plank = resize_cols(plank, width)
    out = np.zeros((32, width, 4)); out[:15] = plank
    sp = bracket_sprites(br)[0]; sp = resize_rows(sp, (0, sp.shape[0] - 1), 13)  # rows 15-27
    for x in bx:
        x0 = x - sp.shape[1] // 2; m = sp[..., 3] > 24; reg = out[15:28, x0:x0 + sp.shape[1]]; reg[m] = sp[m]
    return out
# Second try (2026-12-20, pass10b.py): redrawn with Josh's three cozy window pictures as style references.
# First try: BOARD ('board_3', 1), light boards by edit, window ('window', 2), walls *_n2, floor_t5.
# Second try's picks: BOARD ('board_3_b', 2), LIGHT ('board_3_light_b', 2), window ('window_b12', 1), walls *_b12/_b11/_b12, floor_b11.
# Third try (pass10c.py): matched to the home's own rooms, which Josh asked for.
BOARD = ('board_3_c21', 3)  # dark timber with curled iron brackets; all three widths are cut from it so they match
LIGHT = ('board_3_light_c21', 2)  # pale oak with iron brackets, cut the same way
BRACKETS = {168: (16, 151), 116: (16, 99), 64: (32,)}  # clear of the pot middles 34, 84, 134
# ---- the window: frame 96 wide, rows 0-99; sill the full 112, top face 100-108, edge 109-114 ----
def make_window(a):
    y0, y1, x0, x1 = bbox(a); m = a[..., 3] > 24; w = m.sum(1)
    fw = int(np.median(w[y0 + 5:y0 + 40])); sill = next(y for y in range(y0 + 40, y1) if w[y] > fw + 2)
    fx = np.nonzero(m[y0 + 20])[0]; frame = a[y0:sill, fx.min():fx.max() + 1]
    frame = resize_cols(resize_rows(frame, (0, frame.shape[0] - 1), 100), 96)
    sx = np.nonzero(m[sill + 2])[0]; s = a[sill:y1 + 1, sx.min():sx.max() + 1]
    s = resize_cols(resize_rows(s, (0, s.shape[0] - 1), 15), 112)
    out = np.zeros((120, 112, 4)); out[:100, 8:104] = frame; out[100:115] = s; return out
WALL = {'wall_evening': 'wall_evening_c22_x2', 'wall_morning': 'wall_morning_c21', 'wall_sage': 'wall_sage_c22_x2'}  # x: cracks cleaned by edit
EDIT = {}  # window_day (e21) is an edit of the raw window take, fitted the same way below  # an edit of the picked window, so the frames match
BADGE = {'badge_frostfire': 4, 'badge_blossom': 0, 'badge_midsummer': 6, 'badge_harvest': 11}
DECO = {'deco_frostfire': 1, 'deco_blossom': 0, 'deco_midsummer': 1, 'deco_harvest': 1}
def curtain(a):
    # drawn on 112x72: rail at the top; nothing may sit below row 70, and at most 14 px over the glass (x 16-96) at each side
    out = np.zeros((120, 112, 4)); out[:a.shape[0]] = a; out[70:] = 0
    out[3:, 31:82] = 0  # keep the middle of the glass clear below the rail
    return out
def fit(k, i, size, ground=False):
    im = clean(f'cand/p10/{k}/{i:02d}.png'); W, H = size
    if im.width > W or im.height > H: im.thumbnail(size, Image.NEAREST); print('  shrunk', k)
    c = Image.new('RGBA', size); c.paste(im, ((W - im.width) // 2, H - im.height if ground else (H - im.height) // 2)); return np.array(c)
if __name__ == '__main__':
    a = load(*BOARD)
    for k, wd in (('board_3', 168), ('board_2', 116), ('board_1', 64)): save(make_board(a, wd, BRACKETS[wd]), f'{S}{k}.png')
    a = load(*LIGHT)
    for k, wd in (('board_3', 168), ('board_2', 116), ('board_1', 64)): save(make_board(a, wd, BRACKETS[wd]), f'{S}{k}_light.png')
    save(make_window(load('window_c22', 3)), f'{S}window.png')
    save(make_window(load('window_day_e21')), f'{S}window_day.png')
    for k, c in WALL.items():
        a = load(c); a[..., 3] = 255; save(a, f'{S}{k}.png')
    for k, c in EDIT.items():
        if os.path.exists(f'cand/p10/{c}/00.png'): save(load(c), f'{S}{k}.png')
    save(curtain(load('window_curtain_r', 3)), f'{S}window_curtain.png')
    a = load('hanger_r', 5); a[a[..., 3] <= 24] = 0; save(a, '../../art/plants/screen/hanger.png')
    # floor: drawn as wall + skirting beam + boards on 192x64; keep the beam (rows 36-43, cut to 6) and 18 rows of boards under it
    a = load('floor_c21'); a[..., 3] = 255; save(np.concatenate([a[[36, 37, 39, 41, 42, 43]], a[44:62]]), f'{S}floor.png')
    for k, i in BADGE.items(): save(fit(k, i, (64, 64)), f'{F}{k}.png')
    for k, i in DECO.items(): save(fit(k, i, (160, 128)), f'{F}{k}.png')
