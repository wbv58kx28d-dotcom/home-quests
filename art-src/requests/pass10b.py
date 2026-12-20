# Pass 10b (2026-12-20): the My plants screen redrawn in the style of three pictures Josh sent (cozy sunlit windows full of plants).
# The pictures are style references only (kept in /mnt/project-files/home-quests/previews/art-requests-10/refs, not in the repo).
# python3 pass10b.py queue <walls|window|boards|floor> | fetch. Same jobs file and cand folder as pass10.py.
import sys, os
sys.path.insert(0, '.')
from pass10 import go, fetch, jobs, b64, FRONT
from PIL import Image
R = '/mnt/project-files/home-quests/previews/art-requests-10/refs/'
def ref(n, box, usage):
    im = Image.open(R + n).convert('RGBA'); im.thumbnail(box, Image.LANCZOS); return {'base64': b64(im), 'usage': usage}
STYLE = 'the soft cozy pixel art style to match: light pastel colours, gentle sunlight, clean readable pixels, warm and calm. Do NOT copy its plants or furniture'
def refs(box): return [ref('ref1.jpg', box, STYLE), ref('ref2.jpg', box, STYLE), ref('ref3.jpg', box, 'palette and mood only (soft peach and teal, cozy): do NOT copy anything in it')]
WALLP = FRONT + ('A bare inside wall filling the WHOLE canvas edge to edge, fully opaque, nothing on it at all: no shelves, no plants, no pictures, no window, no floor. '
                 'Soft cozy pastel pixel art, gentle texture, plenty of calm space so plants in front of it read clearly. ')
WALLS = {
 'wall_evening': 'Warm soft peach-pink plaster in late golden sun, a gentle darker rose shade across the upper right corner with a soft diagonal edge.',
 'wall_morning': 'Pale cream painted brick wall, soft and light, small tidy bricks, a gentle band of bright morning sunlight falling across it at a slant.',
 'wall_sage': 'Soft sage green upright wooden board panelling, each board about 22 px wide with thin seams, a gentle band of light down the left side.',
}
WINP = FRONT + ('A big cozy wooden window seen straight from the front, light honey wood frame, two tall panes with a slim middle bar and a thin cross bar near the top, '
                'transparent background outside the frame, no plants, no pots, no curtains, no vines. The frame fills almost the full width and starts at the very top of the canvas. '
                'Underneath it a deep light wooden window sill running the FULL width of the canvas near the bottom, its flat top face and front edge drawn like a shelf board. ')
WINS = {'window': 'Through the glass: a soft warm evening sky, peach and pink, with soft glowing clouds and the soft green top of a leafy tree in the lower corner, calm and simple.',
        'window_day': 'Through the glass: a bright soft blue morning sky with big fluffy white clouds and the soft green top of a leafy tree in the lower right, calm and simple.'}
BOARDP = FRONT + ('A plain wooden wall shelf board seen from the front and a little above, filling the FULL width of the canvas, transparent background, no pots, no plants, no shadow on the wall. '
                  'From the top: the flat top face of the board, then its front edge with a light upper line, then small neat brackets underneath. Soft cozy pastel pixel art. ')
BOARDS = {'board_3': 'Light warm oak wood with soft grain, two small wooden brackets near the ends', 'board_3_light': 'Pale cream painted wood, two small white metal brackets near the ends'}
FLOORP = FRONT + ('The bottom of a cozy room wall, seen from the front: the top half soft cream plaster, then a plain white painted skirting board about 6 px tall running the full width, '
                  'then below it light honey wooden floorboards running left to right. Soft cozy pastel pixel art. Fully opaque, nothing standing on it.')
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        w = sys.argv[2:]
        if 'walls' in w:
            for k, d in WALLS.items():
                for sd in (11, 12, 13): go(f'{k}_b{sd}', 'create_image_pro', dict(description=WALLP + d, width=192, height=256, seed=sd, no_background=False, reference_images=refs((192, 256))))
        if 'window' in w:
            for k, d in WINS.items():
                for sd in (11, 12): go(f'{k}_b{sd}', 'create_image_pro', dict(description=WINP + d, width=112, height=120, seed=sd, no_background=True, reference_images=refs((112, 120))))
        if 'boards' in w:
            for k, d in BOARDS.items(): go(f'{k}_b', 'create_image_pro', dict(description=BOARDP + d + '.', width=168, height=32, seed=11, no_background=True, reference_images=refs((168, 32))[:2]))
        if 'floor' in w:
            for sd in (11, 12): go(f'floor_b{sd}', 'create_image_pro', dict(description=FLOORP, width=192, height=64, seed=sd, no_background=False, reference_images=refs((192, 64))))
    elif sys.argv[1] == 'fetch':
        for k in [k for k in jobs if '_b' in k]: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
