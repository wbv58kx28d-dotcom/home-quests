# Pass 10d (2026-12-20): the My plants screen as whole-scene backdrops (Josh chose this over separate layers).
# One 192x256 picture per layout and wall: wall, window and shelves painted together, no floor, no curtains.
# The game draws only the pots and plants, at PLACES below (pot middle x, feet row y).
# Step 1 (here): a guide with the layout's exact shelves and window over the picked wall, in flat cottage colours.
# Step 2: edit_image_pro_flash repaints each guide as one picture in the home's style (python3 backdrops.py queue | fetch).
# Step 3: pickbackdrops.py copies the chosen takes to art/plants/screen/bg_<layout>_<wall>.png.
import sys, os, json
from PIL import Image, ImageDraw
sys.path.insert(0, '.')
W, H = 192, 256
# layouts from art-src/plants/screen-layouts-ref.py (PR 161); L2 has no floor now, so nothing else changes
LAYOUTS = {
 'shelves': [('board', 12, 62, 168), ('board', 12, 140, 168), ('board', 12, 218, 168)],
 'window': [('window', 40, 8), ('board', 12, 196, 168)],
 'stagger': [('board', 6, 60, 116), ('board', 122, 100, 64), ('board', 70, 150, 116), ('board', 6, 200, 64), ('board', 70, 226, 116)],
}
def places(pieces):
    out = []
    for p in pieces:
        if p[0] == 'board':
            _, x, y, w = p; n = {64: 1, 116: 2, 168: 3}[w]
            out += [(x + (32 if n == 1 else 34) + k * 50, y + 5) for k in range(n)]
        if p[0] == 'window':
            _, x, y = p; out += [(x + 30, y + 105), (x + 82, y + 105)]
    return out
PLACES = {k: places(v) for k, v in LAYOUTS.items()}
WALLS = {'plaster': 'wall_evening', 'stone': 'wall_morning', 'green': 'wall_sage'}  # art-src/plants/screen-layers/<file>.png
WOOD = {'plaster': ((120, 72, 40), (160, 104, 60), (70, 40, 24), (30, 18, 14)), 'stone': ((176, 150, 112), (206, 182, 140), (128, 104, 76), (40, 30, 24)),
        'green': ((176, 150, 112), (206, 182, 140), (128, 104, 76), (40, 30, 24))}  # top, light line, front, outline
def guide(layout, wall):
    c = Image.open(f'../plants/screen-layers/{WALLS[wall]}.png').convert('RGBA'); d = ImageDraw.Draw(c)
    TOP, LITE, FRONT, OUT = [t + (255,) for t in WOOD[wall]]
    for p in LAYOUTS[layout]:
        if p[0] == 'board':
            _, x, y, w = p
            d.rectangle([x, y, x + w - 1, y + 8], fill=TOP, outline=OUT); d.rectangle([x, y + 9, x + w - 1, y + 14], fill=FRONT, outline=OUT)
            d.line([(x + 1, y + 9), (x + w - 2, y + 9)], fill=LITE)
            for bx in ([x + 14, x + w - 18] if w > 70 else [x + w // 2 - 2]):
                d.polygon([(bx, y + 15), (bx + 4, y + 15), (bx + 4, y + 27), (bx, y + 19)], fill=(40, 36, 36, 255), outline=OUT)
        if p[0] == 'window':
            _, x, y = p; fx = x + 8
            d.rectangle([fx, y + 20, fx + 95, y + 100], fill=(70, 40, 24, 255), outline=OUT); d.pieslice([fx, y, fx + 95, y + 44], 180, 360, fill=(70, 40, 24, 255), outline=OUT)
            gx0, gx1 = fx + 7, fx + 88
            d.rectangle([gx0, y + 24, gx1, y + 94], fill=(250, 196, 120, 255)); d.pieslice([gx0, y + 7, gx1, y + 41], 180, 360, fill=(250, 196, 120, 255))
            d.polygon([(gx0, y + 94), (gx0, y + 70), (gx0 + 30, y + 62), (gx0 + 55, y + 72), (gx1, y + 64), (gx1, y + 94)], fill=(110, 140, 80, 255))
            for xx in (fx + 47,): d.line([(xx, y + 8), (xx, y + 94)], fill=(70, 40, 24, 255), width=3)
            for yy in (y + 40, y + 66): d.line([(gx0, yy), (gx1, yy)], fill=(70, 40, 24, 255), width=2)
            d.rectangle([x, y + 100, x + 111, y + 108], fill=TOP, outline=OUT); d.rectangle([x, y + 109, x + 111, y + 114], fill=FRONT, outline=OUT)
            d.line([(x + 1, y + 109), (x + 110, y + 109)], fill=LITE)
    return c
LOOK = {'plaster': 'warm cream plaster under a dark timber beam, golden evening light from the upper left; the shelves dark brown timber on small black iron brackets',
        'stone': 'grey cut stone blocks like a castle tower room, cool morning light from the upper left; the shelves pale oak on small black iron brackets',
        'green': 'deep green painted plaster under a dark timber beam, warm lamplight from the upper left; the shelves pale oak on small black iron brackets'}
SKY = {'plaster': 'a golden evening sky over green hills with a small far-off castle tower', 'stone': 'a bright blue morning sky with soft clouds over green hills and a small far-off castle tower',
       'green': 'a soft blue dusk sky with the first stars over green hills and a small far-off castle tower'}
def prompt(layout, wall):
    win = f' The arched timber window with small leaded panes shows {SKY[wall]}.' if layout == 'window' else ''
    return ('Repaint this as ONE finished storybook fantasy RPG pixel art picture of a cozy medieval cottage wall seen straight from the front: ' + LOOK[wall] + '.' + win +
            ' Keep every shelf and the window EXACTLY where they are and exactly as big, with their top faces flat, level and EMPTY. Give the wood real grain and soft shading, '
            'the brackets a small curl, dark outlines like classic RPG pixel art, one shared light. Nothing on the shelves: no pots, no plants, no books, no curtains, no floor, no text.')
if __name__ == '__main__':
    from pass10 import go, fetch, jobs, b64
    os.makedirs('cand/p10/guides', exist_ok=True)
    if sys.argv[1] == 'queue':
        for L in LAYOUTS:
            for w in WALLS:
                g = guide(L, w); g.save(f'cand/p10/guides/{L}_{w}.png')
                for sd in (1, 2): go(f'bg_{L}_{w}_s{sd}', 'edit_image_pro_flash', dict(image_base64=b64(g), description=prompt(L, w), seed=sd, no_background=False))
    elif sys.argv[1] == 'guides':
        for L in LAYOUTS:
            for w in WALLS: guide(L, w).save(f'cand/p10/guides/{L}_{w}.png')
    elif sys.argv[1] == 'fetch':
        for k in [k for k in jobs if k.startswith('bg_')]: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
    json.dump(PLACES, open('../../art/plants/screen/places.json', 'w'))
