# Pass 10c (2026-12-20): the My plants screen redrawn a third time to match the home's own rooms (art/home/room_*.png):
# storybook fantasy cottage, cream plaster with dark timber beams, stone, plank wood, dark outlines (Josh: "match the home").
# python3 pass10c.py queue <walls|window|boards|floor> | fetch. Same jobs file and cand folder as pass10.py.
import sys
sys.path.insert(0, '.')
from pass10 import go, fetch, jobs, b64
from PIL import Image
H = '../../art/home/'
def ref(n, box, usage):
    im = Image.open(H + n + '.png').convert('RGBA'); im.thumbnail(box, Image.NEAREST); return {'base64': b64(im), 'usage': usage}
U = 'the home this screen belongs to: match its materials, palette, dark outline weight and storybook fantasy cottage look exactly. Its view is isometric; draw ours straight from the front'
def refs(box, rooms=('room_main', 'room_study', 'room_tower')):
    return [ref(r, box, U) for r in rooms] + [ref('shelf_plain', (min(box[0], 64), min(box[1], 96)), 'a piece of furniture in this home: wood colours, outline and shading')]
FRONT = ('Storybook fantasy RPG pixel art, the inside of a cozy medieval cottage, seen straight from the front (not isometric, no perspective lines), '
         'dark outlines like the reference, light from the upper left, clean pixels at the scale of a 32 px wide flower pot, no text. ')
WALLP = FRONT + ('A bare inside wall filling the WHOLE canvas edge to edge, fully opaque, nothing hanging on it: no shelves, no plants, no pictures, no window, no door, no floor. ')
WALLS = {
 'wall_evening': ('room_main', 'Warm cream plaster with a few soft patches, a thick dark brown timber beam running along the very top edge and a dark timber post down the far right edge, like the cottage main room, the plaster glowing in warm golden evening light with a soft darker shade across the upper right.'),
 'wall_morning': ('room_tower', 'A grey stone block wall like the cottage tower room: large rectangular cut stones in neat courses, soft grey-blue, cool bright morning light falling across it from the upper left.'),
 'wall_sage': ('room_study', 'Deep green painted plaster like the cottage study, a thick dark timber beam along the very top edge, soft warm lamplight down the left side.'),
}
WINP = FRONT + ('A cottage window of dark brown timber seen straight from the front, with an ARCHED rounded top and small leaded panes divided by dark bars, like the study window in the reference. '
                'Transparent background outside the frame, no plants, no pots, no curtains, no vines. The frame fills almost the full width and starts at the very top of the canvas. '
                'Underneath it a deep thick timber window sill running the FULL width of the canvas near the bottom, its flat top face and front edge drawn like a shelf board. ')
WINS = {'window': 'Through the glass: a warm golden evening sky over soft green rolling hills with a small far-off stone castle tower on a hill, calm and simple.'}
BOARDP = FRONT + ('A plain thick wooden wall shelf board seen from the front and a little above, filling the FULL width of the canvas, transparent background, no pots, no plants, no shadow on the wall. '
                  'From the top: the flat top face of the board, then its front edge, then small brackets underneath. ')
BOARDS = {'board_3_c': 'Dark brown timber like the cottage beams, with two small curled black wrought iron brackets near the ends',
          'board_3_light_c': 'Pale weathered oak plank, with two small plain black iron brackets near the ends'}
FLOORP = FRONT + ('The bottom of a cottage room wall seen from the front: the top half warm cream plaster, then a thick dark brown timber skirting beam about 6 px tall running the full width, '
                  'then below it honey-coloured wooden floorboards like the cottage main room, running left to right. Fully opaque, nothing standing on it.')
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        w = sys.argv[2:]
        if 'walls' in w:
            for k, (room, d) in WALLS.items():
                for sd in (21, 22, 23): go(f'{k}_c{sd}', 'create_image_pro', dict(description=WALLP + d, width=192, height=256, seed=sd, no_background=False, reference_images=refs((192, 256), (room, 'room_main'))))
        if 'window' in w:
            for k, d in WINS.items():
                for sd in (21, 22, 23): go(f'{k}_c{sd}', 'create_image_pro', dict(description=WINP + d, width=112, height=120, seed=sd, no_background=True, reference_images=refs((112, 120))))
        if 'boards' in w:
            for k, d in BOARDS.items():
                for sd in (21, 22): go(f'{k}{sd}', 'create_image_pro', dict(description=BOARDP + d + '.', width=168, height=32, seed=sd, no_background=True, reference_images=refs((168, 32))))
        if 'floor' in w:
            for sd in (21, 22): go(f'floor_c{sd}', 'create_image_pro', dict(description=FLOORP, width=192, height=64, seed=sd, no_background=False, reference_images=refs((192, 64), ('room_main',))))
    elif sys.argv[1] == 'fetch':
        for k in [k for k in jobs if '_c2' in k]: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
