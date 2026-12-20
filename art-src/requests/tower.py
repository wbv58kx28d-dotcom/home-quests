# Pass 9b (2026-12-20): Cloudclimb Tower, docs/ART-REQUESTS-TOWER.md (plan 40).
# python3 tower.py queue <icons|bd|bd2|kid> | fetch. bd2 (tower_2) is drawn against the picked tower_1.
# Run from art-src/requests. Candidates in cand/p9/<key>/NN.png (same folder and jobs file as nursery.py). Picks in picktower.py.
import sys
sys.path.insert(0, '.')
from nursery import go, fetch, jobs, b64, IREF
ICONP = ('Game item icon, 48x48 pixel art, one object filling the canvas, storybook pixel art with soft shading, dark outline, light from the upper left, transparent background, no text: ')
ICONS = {
 'cloudclimb': (48, 'a tall friendly pale stone tower with a small blue pennant on top, warm lit windows, its top half hidden in a small fluffy white cloud'),
 'tower_chest': (48, 'a small wooden treasure chest with brass bands, its lid open, a soft gold glow rising from inside'),
 'tower_chest_guard': (48, 'a bigger gilded treasure chest with gold bands and a blue gem on its lock, lid open, a soft gold glow rising from inside'),
 'trophy': (48, 'a small gold trophy cup with two handles and a blue gem on its front, a green laurel wreath round its foot'),
 'tower_stairs': (48, 'a stone spiral staircase with a red rope hung across its bottom step and a little hanging wooden sign with a crescent moon on it'),
}
BADGE = ('Tiny bold game UI badge, 24x24 pixel art, ONE simple chunky shape that fills the canvas, thick dark outline, flat bright colour with one highlight, '
         'transparent background, no text: a small gold crown sitting on top of a blue shield.')
BDP = ('Side-on 2D game battle backdrop, storybook pixel art with soft shading, light from the upper left, no characters, no monsters, no text. '
       'A flat stage: the floor fills the lower third of the picture, seen straight from the side, level and clear for fighters to stand on. ')
BDREF = [{'base64': b64('../../art/battle/plains.png'), 'usage': 'a finished backdrop in this set: same side-on view, where the ground sits, palette softness and pixel scale'}]
BD = {
 'tower_1': 'Inside a round stone hall low in a tall friendly tower: warm grey stone walls, tall arched windows showing green rolling hills, red and gold banners hanging between them, warm torchlight, a stone flagged floor.',
 'tower_3': 'An open round stone platform at the top of a tall tower, high above a sea of clouds at sunset: a low stone rail along the back of the platform, an orange and violet sky with the first stars showing, a stone flagged floor.',
}
BD2 = 'The same round stone hall much higher up the tower: the same walls and floor, but the arched windows are full of white clouds and small birds, the banners are blue, and the light is cooler and paler.'
KIDP = ('Cheerful pixel art picture for a 7-year-old, one clear scene filling the canvas, warm bright colours, storybook pixel art with soft shading, '
        'light from the upper left, outline not too dark, transparent background, no text: ')
KREF = [{'base64': b64('../../art/kid/' + n + '.png'), 'usage': 'a finished picture in this set: match its style, outline, palette and shading'} for n in ('qt-battle', 'g-read', 'hearth')]
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        w = sys.argv[2:]
        if 'icons' in w:
            for k, (s, d) in ICONS.items(): go(k, 'create_image_pro', dict(description=ICONP + d + '.', width=s, height=s, no_background=True, seed=1, reference_images=IREF))
            go('tower_guard', 'create_image_pro', dict(description=BADGE, width=24, height=24, no_background=True, seed=1, reference_images=IREF[:1]))
        if 'bd' in w:
            for k, d in BD.items():
                for sd in (1, 2): go(f'{k}_s{sd}', 'create_image_pro', dict(description=BDP + d, width=256, height=144, seed=sd, reference_images=BDREF))
        if 'bd2' in w:
            ref = [{'base64': b64('../../art/battle/tower_1.png'), 'usage': 'THIS hall lower down: keep its walls, windows, floor, layout and style exactly'}] + BDREF
            for sd in (1, 2): go(f'tower_2_s{sd}', 'create_image_pro', dict(description=BDP + BD2, width=256, height=144, seed=sd, reference_images=ref))
        if 'kid' in w:
            go('kid_tower', 'create_image_pro', dict(description=KIDP + 'a tall friendly stone tower seen from below, climbing up into a big white cloud, warm lit windows and a blue pennant, a tiny hero standing at its arched wooden door on green grass.',
                width=128, height=128, no_background=True, seed=1, reference_images=KREF))
    else:
        for k in [k for k in jobs if k.startswith(('tower', 'cloudclimb', 'kid_tower', 'trophy'))]: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
