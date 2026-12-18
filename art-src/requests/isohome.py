# Pass 5 (2026-12-18): the home in isometric, docs/ART-REQUESTS-HOME.md (the rewritten brief).
# python3 isohome.py queue <group...> | fetch. Run from art-src/requests. Candidates in cand/home/iso/<key>/NN.png.
# Every piece is drawn with the isometric trial (art-src/home/iso-trial) as its reference for angle, scale and look.
import sys, os, json
sys.path.insert(0, '.')
import isotrial
from isotrial import go, jobs, fetch
from home import b64
from PIL import Image
T = '../home/iso-trial/'
HERO = Image.open('../../art/heroes.png').convert('RGBA').crop((0, 0, 48, 76))
REF = [{'base64': b64(T + 'room_main.png'), 'usage': 'the isometric angle, outline weight, palette and warm storybook look to match exactly'},
       {'base64': b64(T + 'bed_plain.png'), 'usage': 'a finished piece in this set: same 2:1 isometric angle, outline, shading and pixel scale'},
       {'base64': b64(T + 'table_plain.png'), 'usage': 'a finished piece in this set: same angle, outline and pixel scale'},
       {'base64': b64(HERO), 'usage': 'pixel scale only: this hero is 76 px tall and stands in the same room'}]
ISO = ('Classic 2:1 isometric pixel art (edges run 2 pixels across for 1 pixel down, uprights vertical, no vanishing point), '
       'storybook pixel art with soft even shading, warm colours, dark outline, no text. ')
FLOOR = (' It stands with its back against the LEFT wall of an isometric room: its back toward the upper left, its front facing down-right toward the viewer. '
         'Transparent background, no floor, no drawn ground shadow, the lowest corner of its footprint touching the bottom centre of the canvas.')
FREE = ' Transparent background, no floor, no drawn ground shadow, the lowest corner of its footprint touching the bottom centre of the canvas.'
WALL = (' It hangs flat on the LEFT wall of an isometric room, so it is drawn skewed: its top and bottom edges run up to the right at 2:1 (2 pixels across for 1 up), '
        'its sides vertical. Centred on a transparent background with a small margin.')
RUG = ' Lying flat on the floor as an isometric diamond shape that fills the canvas edge to edge, transparent background around it.'
# key: (w, h, kind, prompt)
P = {
 'stool': (32, 32, 'free', 'A small three-legged wooden stool, 1 by 1 floor tile.'),
 'shelf_plain': (64, 96, 'floor', 'An open wooden shelf unit, 2 tiles along the wall and 1 out, about 56 pixels tall, three shelves holding a few plain clay pots and folded cloths, its flat top left bare.'),
 'chest_plain': (48, 48, 'floor', 'A wooden storage chest with iron bands, lid shut, 1 by 1 floor tile.'),
 'rug_plain': (96, 48, 'rug', 'A plain oval rag rug in cream and brown rings.'),
 'wall_shelf': (48, 48, 'wall', 'A short bare wooden wall shelf on two iron brackets, nothing on it.'),
 'bed_carved': (96, 96, 'floor', 'A carved oak bed with a tall carved headboard and a red quilt, a white pillow, covering 2 by 4 tiles: the headboard against the wall at the upper left, its length running out into the room down to the right.'),
 'table_oak': (64, 64, 'free', 'A sturdy oak table with turned legs and a bare top, covering 2 by 2 tiles.'),
 'bookcase': (64, 96, 'floor', 'A tall carved wooden bookcase, 2 tiles along the wall, full: rows of books in many colours and a small globe on one shelf.'),
 'wardrobe': (64, 96, 'floor', 'A two-door wooden wardrobe with a carved leaf on each door, doors shut, 2 tiles along the wall.'),
 'rocking_chair': (48, 48, 'floor', 'A wooden rocking chair with curved rockers and a red cushion on the seat, 1 tile.'),
 'toy_chest': (64, 64, 'floor', 'A painted toy chest, blue with yellow trim, lid open, a wooden toy sword and a red ball poking out, 2 tiles along the wall.'),
 'desk': (64, 64, 'floor', 'A wooden writing desk with one drawer and a bare top, 2 tiles along the wall.'),
 'rug_woven': (96, 48, 'rug', 'A woven rug with a diamond pattern in red and blue and a fringe.'),
 'tapestry': (48, 48, 'wall', 'A hanging cloth tapestry on a rod showing a yellow sun over blue mountains, a fringe at the bottom.'),
 'cushions': (32, 32, 'free', 'A loose pile of three plump soft cushions, red, green and gold, no furniture.'),
 'banner': (48, 48, 'wall', 'A cloth pennant banner hanging from a short wooden pole, orange with a white star.'),
 'armchair': (48, 48, 'floor', 'A soft stuffed armchair in green cloth with rounded arms and wooden feet, 1 tile.'),
 'stove': (64, 64, 'floor', 'A black iron wood stove with a glowing orange fire door and a short stove pipe going up, 2 tiles along the wall.'),
 'weapon_rack': (64, 96, 'floor', 'A wooden weapon rack, 2 tiles along the wall, holding a sword, a bow and a wooden staff upright side by side.'),
 'candelabra': (48, 80, 'free', 'A tall black iron floor candelabra with three lit candles on top, on a 1 tile base.'),
 'mirror': (48, 48, 'wall', 'An oval mirror in a gilded gold frame, pale blue glass with a soft glint.'),
 'window_stained': (48, 48, 'wall', 'A small round stained-glass window pane in a lead frame, glowing colours, a sun in the middle.'),
 'herb_bundle': (48, 48, 'wall', 'Three bundles of green drying herbs hanging upside down from a wooden peg rail.'),
 'potion_shelf': (48, 48, 'wall', 'A short wooden wall shelf holding four small coloured potion bottles, red, blue, green and purple.'),
 'deco_vale': (48, 48, 'free', 'A small stone hearth-lantern with a warm orange flame inside, orange accents (#d9713a), 1 tile.'),
 'deco_wood': (48, 48, 'free', 'A mossy log lying on the floor with glowing green mushrooms growing on it (#5c8f3f), 1 tile.'),
 'deco_plains': (48, 48, 'wall', 'A round harvest wreath of golden wheat and red poppies (#d9a528).'),
 'deco_crag': (48, 48, 'free', 'A split geode on a small stone base, blue-grey crystals inside (#5d6f8f), 1 tile.'),
 'deco_ash': (48, 48, 'free', 'A black obsidian brazier on short legs with deep red glowing embers (#8c2f2f), 1 tile.'),
 'plaque': (48, 48, 'wall', 'A wooden shield-shaped trophy plaque with a carved rim, the middle completely plain bare wood with nothing on it.'),
 'armour_stand': (48, 80, 'free', 'A bare wooden armour stand on a 1 tile cross foot: a post, a crossbar for shoulders and a round wooden head block on top, nothing on it.'),
 'books_1': (48, 48, 'floor', 'A small two-shelf bookshelf for a child, painted sky blue with a gold star on its side, about 36 pixels tall, holding only three books on the top shelf, the rest empty, a tiny sparkle.'),
 'ribbon_frame': (48, 48, 'wall', 'A wooden picture frame holding a blue prize rosette ribbon with two tails, a tiny sparkle.'),
 'reward_frame': (48, 48, 'wall', 'An ornate golden picture frame with a thin border, the middle completely EMPTY and transparent, a tiny sparkle on the gold.'),
 'star_shelf': (48, 48, 'wall', 'A small wooden wall shelf holding a glass jar full of glowing gold stars with a cork lid.'),
 'g_flowers': (64, 64, 'free', 'A garden flower bed edged with small grey stones, red and yellow flowers, 2 by 1 tiles.'),
 'g_veg': (64, 64, 'free', 'A small garden vegetable patch: carrot tops, a cabbage and a bean pole with beans, 2 by 1 tiles.'),
 'g_tree': (64, 96, 'free', 'A young apple tree growing from the ground with a thin trunk and a few red apples, 1 tile.'),
 'g_bench': (64, 64, 'floor', 'A wooden garden bench, its back against the wall, 2 tiles along the wall.'),
 'g_birdbath': (48, 48, 'free', 'A stone birdbath with a small blue bird on the rim, 1 tile.'),
 'g_scarecrow': (48, 80, 'free', 'A friendly scarecrow on a pole with a straw hat and a patched coat, arms out, 1 tile.'),
 'g_lamp': (48, 80, 'free', 'A wooden post with a lit lantern hanging from a short arm, 1 tile.'),
 'g_pond': (64, 32, 'rug', 'A small garden pond with a green lily pad and stones around the edge.'),
 'pet_bed': (48, 48, 'free', 'A low round wicker pet basket with a soft blue cushion, empty, 1 tile, in the bottom half of the canvas.'),
 'pet_bowl': (32, 32, 'free', 'A small clay pet food bowl with a paw print on the side.'),
 'pet_toy': (32, 32, 'free', 'A knotted rope tug toy lying on the floor next to a small red ball, only these two toys.'),
}
TAIL = {'floor': FLOOR, 'free': FREE, 'wall': WALL, 'rug': RUG}
BOX = ('Keep the exact same room box as the reference room: the same isometric floor diamond (8 tiles along the right wall, 6 along the left, 224 by 112 pixels, centred, '
       'its bottom corner about 8 pixels above the bottom edge), the same 88 pixel wall height, the door at the near end of the left wall, the window in the right wall in the same place, '
       'the same plain dark #2e2b33 background outside the room. The room is completely EMPTY: no furniture, no rug, nothing on the walls or floor. Only the materials change: ')
ROOMS = {
 'room_kitchen': 'a kitchen: terracotta floor tiles, cream ceramic tiles on the walls up to waist height with plaster above, a row of bare iron hooks under the beam on the left wall.',
 'room_bed': 'a bedroom under the roof: blue-grey plaster walls, darker floorboards, a round window, the beam on the right wall sloping down a little toward the front.',
 'room_study': 'a study: dark wood panelling to half the wall height, deep green walls above, a tall arched window, a grey flagstone floor.',
 'room_tower': 'a tower room: grey stone block walls, pale floorboards, a narrow pointed window showing a night sky with stars.',
 'garden': 'a garden outdoors: the floor diamond is green grass with a short dirt path from the near end of the left side; instead of the left wall, the cottage\'s cream plaster wall with a back door at its near end; instead of the right wall, a low wooden fence with green hills and blue sky above it. Empty: no plants, no bench.',
}
BOOKS = {'books_2': 'Fill the same little blue bookshelf about half full: seven books of different colours, one leaning. Same bookshelf, same size and same place on the canvas.',
         'books_3': 'Fill the same little blue bookshelf completely: both shelves full of books in many colours, and a little stack of two more books on top. Same bookshelf, same size and same place on the canvas.'}
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        what = sys.argv[2:]
        if 'pieces' in what:
            for k, (w, h, kind, p) in P.items():
                go(f'h_{k}', 'create_image_pro', dict(description=ISO + p + TAIL[kind], width=w, height=h, no_background=True, seed=1, reference_images=REF))
        if 'rooms' in what:
            for k, p in ROOMS.items():
                go(f'h_{k}', 'create_image_pro', dict(description=ISO + BOX + p, width=384, height=216, no_background=False, seed=1,
                   reference_images=[{'base64': b64(T + 'room_main.png'), 'usage': 'the exact room box, angle, wall height, door and window positions and art style to keep; only the materials change'}]))
        if 'books' in what:
            for k, d in BOOKS.items():
                for sd in (1, 2):
                    go(f'h_{k}_e{sd}', 'edit_image_pro_flash', dict(image_base64=b64('../../art/home/books_1.png'), description=d, seed=sd, no_background=True))
    else:
        for k in jobs:
            if k.startswith('h_'): print(k, 'ok' if fetch(k) else 'waiting', flush=True)
