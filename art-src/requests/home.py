# Pass 4 (2026-12-18): docs/ART-REQUESTS-HOME.md (the home) with Pixel Lab.
# python3 home.py queue <group...> | fetch. Run from art-src/requests.
# Pieces use create_image_pro (one call = a set of candidates: 16 at 64 px, 25 at 48, 64 at 32),
# backdrops and scenes use create_image_pro at their full size (one candidate per call).
# Candidates land in cand/home/<key>/NN.png; pickhome.py copies the chosen one to art/home/.
import sys, os, re, json, base64, io, time, urllib.request, ssl
sys.path.insert(0, '..')
from pl import call
from PIL import Image
J = 'home_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
ctx = ssl.create_default_context(cafile=os.path.expanduser('~/.ccr/ca-bundle.crt'))
def b64(im):
    if isinstance(im, str): im = Image.open(im).convert('RGBA')
    b = io.BytesIO(); im.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'concurrent' in t or 'rate limit' in t or 'limit' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/home/{key}'
    if os.path.exists(f'{out}/done'): return True
    r = call('get_image', {'job_id': jobs[key]})['result']['content']
    st = ' '.join(c['text'] for c in r if c['type'] == 'text')
    if 'completed' not in st.lower():
        if 'fail' in st.lower(): print(key, st[:300])
        return False
    m = re.search(r'(?:candidates|images|frames)[: ]+(\d+)', st); n = int(m.group(1)) if m else max(1, len([c for c in r if c['type'] == 'image']))
    os.makedirs(out, exist_ok=True)
    for i in range(n):
        req = urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{jobs[key]}/download?index={i}', headers={'Authorization': 'Bearer dummy'})
        try: open(f'{out}/{i:02d}.png', 'wb').write(urllib.request.urlopen(req, context=ctx, timeout=120).read())
        except Exception as e: print(key, i, e); break
    open(f'{out}/done', 'w').write(st[:1500]); return True

STY = 'Storybook pixel art with soft shading, warm wood, plaster and soft lamp light, dark outline, light from the upper left. No text or letters.'
SIDE = ('Seen exactly from the front like a doll\'s house with the front wall taken off: flat side elevation, no corner view, no vanishing point. ')
ROOM = ('A 2D side-view game room backdrop, a cross-section of a cottage room. ' + SIDE +
        'A flat back wall facing the viewer and a floor strip along the bottom; no side walls, no ceiling in view. '
        'The room is COMPLETELY EMPTY: no furniture, no rug, no pictures, no shelves, nothing on the floor or the walls except what is described. '
        'The bottom 48 pixels of the picture (22 percent of its height) are the floor, seen slightly from above, its boards or tiles running left to right; the line where wall meets floor is perfectly level. ')
FLOOR = ('A single piece of furniture for a 2D side-view cottage game, ' + SIDE +
         'It stands on the very bottom edge of the canvas, centred, nothing below its feet, no floor, no drawn shadow, transparent background. ')
WALL = ('A single wall decoration for a 2D side-view cottage game, seen flat from the front, centred with a small margin on every side, transparent background. ')
TOP = ('A single small object for a 2D side-view cottage game, seen from the front, standing on the very bottom edge of the canvas, centred, no table under it, no shadow, transparent background. ')

# key: (kind, w, h, prompt)
S1 = {
 'room_main': ('room', 384, 216, 'Honey-coloured wooden floorboards. Cream plaster back wall with dark timber beams across the top. A small plank door at the far left, standing on the floor, its height only two fifths of the picture height. One four-pane window in the upper right of the wall with daylight and a hint of green hills. The middle of the wall is bare plaster.'),
 'bed_plain': ('floor', 64, 64, 'A simple wooden bed seen from the long side, about 60 pixels long and 30 tall, a straw-coloured blanket, one white pillow at the left end, low headboard and footboard.'),
 'table_plain': ('floor', 64, 64, 'A plain square wooden table seen from the side, the top about 34 pixels above the bottom edge, bare top, four straight legs (two visible).'),
 'chair_plain': ('floor', 48, 48, 'A plain wooden chair seen from the side, seat about 26 pixels above the bottom edge, a straight ladder back.'),
 'stool': ('floor', 32, 32, 'A three-legged wooden stool seen from the side.'),
 'shelf_plain': ('floor', 64, 64, 'An open wooden shelf unit seen from the front, three bare empty shelves.'),
 'chest_plain': ('floor', 48, 48, 'A wooden storage chest with iron bands, lid shut, seen from the front.'),
 'rug_plain': ('rug', 64, 64, 'A plain oval rag rug lying flat on the floor, seen from a low angle so it is a thin flat oval, cream and brown rings.'),
 'candle': ('top', 32, 32, 'A lit candle in a small brass holder, a small warm glow.'),
 'plant_pot': ('top', 32, 32, 'A leafy green plant in a clay pot.'),
 'wall_picture': ('wall', 48, 48, 'A small framed painting of green rolling hills and a blue sky, wooden frame.'),
 'wall_shelf': ('wall', 48, 48, 'A short bare wooden wall shelf on two iron brackets, nothing on it, seen from the front.'),
}

# Sections 2 to 7. Draw boxes keep the longest side at 32 or under, or 43 to 64 (Pro's cheap bands).
S2 = {
 'bed_carved': ('floor', 64, 64, (64, 44), 'A carved oak bed seen from the long side with a tall carved headboard at the left, a red quilt, a white pillow.'),
 'table_oak': ('floor', 64, 64, (52, 36), 'A sturdy oak table seen from the side with turned legs, bare top.'),
 'bookcase': ('floor', 64, 64, (44, 64), 'A tall wooden bookcase seen from the front, four EMPTY shelves with nothing on them.'),
 'wardrobe': ('floor', 64, 64, (44, 64), 'A two-door wooden wardrobe seen from the front, a carved leaf on each door, doors shut.'),
 'rocking_chair': ('floor', 48, 48, (32, 44), 'A wooden rocking chair seen from the side, curved rockers, a red cushion on the seat.'),
 'toy_chest': ('floor', 48, 48, (44, 32), 'A painted toy chest seen from the front, blue with yellow trim, lid open, a wooden toy sword and a red ball poking out.'),
 'desk': ('floor', 64, 64, (52, 40), 'A wooden writing desk seen from the front, one drawer, bare top.'),
 'rug_woven': ('rug', 64, 64, (64, 20), 'A woven rug with a diamond pattern in red and blue, lying flat, a thin flat shape seen from a low angle.'),
 'tapestry': ('wall', 48, 48, (32, 44), 'A hanging cloth tapestry on a rod showing a yellow sun over blue mountains, a fringe at the bottom.'),
 'cushions': ('floor', 32, 32, (28, 20), 'A pile of three plump cushions, red, green and gold.'),
 'banner': ('wall', 48, 48, (32, 44), 'A cloth pennant banner hanging from a short wooden pole, orange with a white star.'),
 'armchair': ('floor', 48, 48, (44, 44), 'A soft stuffed armchair seen from the side, green cloth, rounded arm, wooden feet.'),
 'stove': ('floor', 64, 64, (44, 64), 'A black iron wood stove seen from the front with a glowing orange fire door and a short stove pipe going up.'),
 'lantern_iron': ('top', 32, 32, (16, 24), 'A small black iron lantern, lit with a warm flame.'),
 'weapon_rack': ('floor', 64, 64, (48, 60), 'A wooden weapon rack seen from the front holding a sword, a bow and a wooden staff upright side by side.'),
 'candelabra': ('floor', 48, 48, (24, 48), 'A tall black iron floor candelabra with three lit candles on top.'),
 'mirror': ('wall', 48, 48, (32, 44), 'An oval mirror in a gilded gold frame, pale blue glass with a soft white glint.'),
 'lamp_glass': ('top', 32, 32, (16, 24), 'A small lit lamp with coloured glass panes, blue and amber.'),
 'fishbowl': ('top', 32, 32, (24, 24), 'A round glass fish bowl of water with one orange goldfish.'),
 'window_stained': ('wall', 48, 48, (44, 44), 'A small round stained-glass window pane in a lead frame, glowing colours.'),
 'fruit_bowl': ('top', 32, 32, (28, 20), 'A wooden bowl heaped with red apples and green pears.'),
 'pie': ('top', 32, 32, (28, 20), 'A golden baked pie on a plate with a little curl of steam.'),
 'herb_bundle': ('wall', 32, 32, (28, 28), 'Three bundles of green drying herbs hanging upside down from a wooden peg.'),
 'potion_shelf': ('wall', 48, 48, (44, 28), 'A short wooden wall shelf holding four small coloured potion bottles, red, blue, green and purple.'),
}
S3 = {
 'deco_vale': ('floor', 48, 48, (28, 44), 'A small stone hearth-lantern with a warm orange flame inside, orange accents (#d9713a).'),
 'deco_wood': ('floor', 48, 48, (48, 28), 'A mossy log lying on its side with glowing green mushrooms growing on it (#5c8f3f).'),
 'deco_coast': ('top', 48, 48, (32, 28), 'A ship in a glass bottle lying on a little wooden stand, teal sea inside (#2f9fb0).'),
 'deco_plains': ('wall', 48, 48, (44, 44), 'A round harvest wreath of golden wheat and red poppies (#d9a528).'),
 'deco_crag': ('floor', 48, 48, (32, 32), 'A split geode on a small stone base, blue-grey crystals inside (#5d6f8f).'),
 'deco_ash': ('floor', 48, 48, (28, 44), 'A black obsidian brazier on legs with deep red glowing embers (#8c2f2f).'),
 'deco_peaks': ('top', 48, 48, (28, 32), 'A star globe on a brass stand, violet with tiny gold stars (#8f7be0).'),
 'plaque': ('wall', 48, 48, (44, 44), 'A wooden shield-shaped trophy plaque, completely plain bare wood in the middle with nothing on it, a simple carved rim.'),
 'armour_stand': ('floor', 64, 64, (32, 64), 'A bare wooden armour stand seen from the front: a post on a cross foot, a crossbar for shoulders and a round wooden head block on top, nothing on it.'),
 'trophy_cup': ('top', 32, 32, (20, 24), 'A small shiny gold trophy cup with two handles.'),
}
S4 = {
 'books_1': ('top', 48, 16, (48, 16), 'A row of three book spines in different colours standing upright at the left, the rest of the row empty.'),
 'books_2': ('top', 48, 16, (48, 16), 'A row of seven book spines in different colours standing upright filling the left half, the last one leaning.'),
 'books_3': ('top', 48, 16, (48, 16), 'A full row of about twelve book spines standing upright, many colours, filling the whole width.'),
 'family_dish': ('top', 32, 32, (28, 20), 'A covered serving dish with a shiny silver dome lid, a small red heart on the handle, a little sparkle.'),
 'ribbon_frame': ('wall', 48, 48, (44, 44), 'A wooden picture frame holding a blue prize rosette ribbon with two tails, a little sparkle.'),
 'reward_frame': ('wall', 48, 48, (44, 44), 'An ornate golden picture frame, the middle completely EMPTY and transparent, a little sparkle on the gold.'),
 'sill_plant_1': ('top', 32, 32, (20, 28), 'A small clay flower pot with one tiny green sprout.'),
 'star_shelf': ('wall', 48, 48, (44, 44), 'A small wooden wall shelf holding a glass jar full of glowing gold stars with a cork lid.'),
}
S6 = {
 'room_kitchen': ('room', 384, 216, None, 'A cottage kitchen: terracotta floor tiles; cream ceramic tiles on the wall up to waist height with plaster above; a window in the upper left; a row of bare iron hooks under a dark timber beam. No stove, no table, no pans.'),
 'room_bed': ('room', 384, 216, None, 'A cosy bedroom under the roof: blue-grey plaster wall, the ceiling sloping down at the right side, one small round window, dark wooden floorboards. No bed.'),
 'room_study': ('room', 384, 216, None, 'A study: dark wood panelling up to half the wall height, deep green wall above, a tall arched window in the upper right, a grey flagstone floor. No desk, no books.'),
 'room_tower': ('room', 384, 216, None, 'A tower room: a stone wall of curved blocks (drawn flat), one narrow pointed window showing a night sky with stars, pale floorboards, an empty iron ring hanging from the ceiling. No furniture.'),
 'garden': ('garden', 384, 216, None, 'A cottage garden outdoors: the bottom 48 pixels are green grass with a dirt path running left to right; above it a low wooden fence with green hills and blue sky with white clouds behind; the edge of the cottage plaster wall at the far left. Completely empty: no plants, no bench, no flowers.'),
}
S6G = {
 'g_flowers': ('floor', 64, 64, (64, 32), 'A flower bed edged with small grey stones, red and yellow flowers.'),
 'g_veg': ('floor', 64, 64, (56, 48), 'A small vegetable patch: carrot tops, a cabbage and a bean pole with green beans.'),
 'g_tree': ('floor', 64, 64, (48, 64), 'A young apple tree with a thin trunk and a few red apples.'),
 'g_bench': ('floor', 64, 64, (56, 32), 'A wooden garden bench seen from the front.'),
 'g_birdbath': ('floor', 48, 48, (28, 44), 'A stone birdbath with a small blue bird on the rim.'),
 'g_scarecrow': ('floor', 64, 64, (44, 64), 'A friendly scarecrow with a straw hat and a patched coat, arms out on a pole.'),
 'g_lamp': ('floor', 48, 48, (24, 48), 'A wooden post with a lit lantern hanging from a short arm.'),
 'g_pond': ('rug', 64, 64, (64, 24), 'A small round garden pond with a green lily pad, lying flat, a thin flat oval seen from a low angle, stones around the edge.'),
}
S7 = {
 'pet_bed': ('floor', 48, 48, (44, 20), 'A low round wicker pet basket with a soft blue cushion, empty.'),
 'pet_bowl': ('floor', 32, 32, (20, 16), 'A small clay pet food bowl with a paw print on the side.'),
 'pet_toy': ('floor', 32, 32, (28, 16), 'A knotted rope toy and a red ball side by side.'),
}
SCENE = ('Angled pixel art scene picture for a cosy fantasy town game, storybook pixel art with soft shading, rich detail, warm light, no text: ')
S5 = {
 'landoffice': ('art/town/landoffice.png', 'stable', 'Inside the Land office in a little fantasy village: a small timber office with a wooden counter, rolled maps and deed scrolls on shelves, a big brass key hanging on a hook, a friendly clerk behind the counter, warm lamp light.'),
 'home_1': ('art/home/home_1.png', 'hearth', 'A small one-room thatched cottage on a grassy plot in a green valley, a dirt path leading to its door, smoke rising from the chimney, late afternoon sun, seen from the front at a slight angle, plenty of grass around it.'),
}
PIECES = {**S1, **{k: v for k, v in S2.items()}, **S3, **S4, **S6G, **S7}
CHECK = ['room_main', 'bed_plain', 'table_plain', 'chair_plain', 'wall_picture']
PRE = {'room': ROOM, 'floor': FLOOR, 'wall': WALL, 'top': TOP,
       'rug': 'A rug for a 2D side-view cottage game, lying flat on the floor, transparent background, in the bottom third of the canvas, centred. '}
# Pixel Lab draws a piece to fill whatever canvas it gets, so each piece is drawn on a box of its real size
# (hero = 48x76) and pickhome.py pads it onto the requested canvas, bottom-centred.
DRAW = {'bed_plain': (64, 64), 'table_plain': (48, 48), 'chair_plain': (48, 48), 'stool': (32, 32), 'shelf_plain': (64, 64), 'chest_plain': (44, 44), 'candle': (24, 24), 'plant_pot': (28, 28), 'wall_picture': (48, 48), 'wall_shelf': (48, 48), 'bed_carved': (64, 64), 'table_oak': (52, 52), 'bookcase': (64, 64), 'wardrobe': (64, 64), 'rocking_chair': (48, 48), 'toy_chest': (44, 44), 'desk': (52, 52), 'tapestry': (48, 48), 'cushions': (32, 32), 'banner': (48, 48), 'armchair': (48, 48), 'stove': (64, 64), 'lantern_iron': (24, 24), 'weapon_rack': (64, 64), 'candelabra': (48, 48), 'mirror': (48, 48), 'lamp_glass': (24, 24), 'fishbowl': (24, 24), 'window_stained': (48, 48), 'fruit_bowl': (28, 28), 'pie': (28, 28), 'herb_bundle': (32, 32), 'potion_shelf': (48, 48), 'deco_vale': (44, 44), 'deco_wood': (44, 44), 'deco_coast': (32, 32), 'deco_plains': (48, 48), 'deco_crag': (44, 44), 'deco_ash': (44, 44), 'deco_peaks': (32, 32), 'plaque': (48, 48), 'armour_stand': (64, 64), 'trophy_cup': (24, 24), 'family_dish': (28, 28), 'ribbon_frame': (48, 48), 'reward_frame': (48, 48), 'sill_plant_1': (28, 28), 'star_shelf': (48, 48), 'g_flowers': (64, 64), 'g_veg': (64, 64), 'g_tree': (64, 64), 'g_bench': (64, 64), 'g_birdbath': (48, 48), 'g_scarecrow': (64, 64), 'g_lamp': (48, 48), 'pet_bed': (44, 44), 'pet_bowl': (24, 24), 'pet_toy': (28, 28), 'rug_plain': (64, 24), 'rug_woven': (64, 24), 'g_pond': (64, 24), 'books_1': (48, 16), 'books_2': (48, 16), 'books_3': (48, 16)}
def job(key, kind, w, h, *rest, seed=1, variant=''):
    k = f'{key}{variant}'
    p = rest[-1]
    if d := DRAW.get(key): w, h = d
    if kind not in ('room', 'garden'):
        p += ' The piece fills most of the canvas.'
    if kind in ('room', 'garden'):
        if kind == 'garden': p = 'A 2D side-view game backdrop, ' + SIDE + p
        else: p = PRE[kind] + p
        args = dict(description=p + ' ' + STY, width=w, height=h, no_background=False, seed=seed,
                    reference_images=[{'base64': b64('../../art/town/kitchen.png'), 'usage': 'art style, palette, warmth and pixel scale only (not the layout or the furniture)'}])
    else:
        args = dict(description=PRE[kind] + p + ' ' + STY, width=w, height=h, no_background=True, seed=seed,
                    reference_images=[{'base64': b64('../../art/town/kitchen.png'), 'usage': 'art style, palette, outline and shading of the wooden furniture'},
                                      {'base64': b64(Image.open('../../art/heroes.png').convert('RGBA').crop((0, 0, 48, 76))), 'usage': 'pixel scale only: this hero is 76 px tall and stands in the same room'}])
    go(k, 'create_image_pro', args)
if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'queue':
        for g in sys.argv[2:]:
            if g == 'check':
                for k in CHECK: job(k, *S1[k])
            elif g == 'table3':
                job('table_plain', *S1['table_plain'], seed=3, variant='_r3')
            elif g == 'redo':
                job('cushions', 'top', 32, 32, 'Only a loose pile of three plump soft cushions heaped on each other, red, green and gold, with no sofa, no chair and no furniture at all.', seed=2, variant='_r')
            elif g == 'grow':
                GROW = {'home_2': 'Build a second room onto the right side of the cottage: same thatch, same walls, a second small window. Keep everything else exactly the same: viewpoint, plot, trees, path, sky and light.',
                        'home_3': 'The cottage now has a second room on the right AND an upper floor with two small dormer windows in the thatch, and a low wooden fence around a little flower garden in front. Keep the viewpoint, plot, trees, path, sky and light the same.',
                        'home_4': 'The cottage now has a second room on the right, an upper floor with dormer windows, a fenced flower garden in front, AND a small round stone tower at the left end with a cone roof and a weathervane on top. Keep the viewpoint, plot, trees, path, sky and light the same.'}
                src = 'cand/home/home_1_s1/00.png'
                for k, d in GROW.items():
                    for sd in (1, 2):
                        go(f'{k}_e{sd}', 'edit_image_pro_flash', dict(image_base64=b64(src), description=d, seed=sd, no_background=False))
            elif g == 'redo2':
                job('pet_toy', 'floor', 32, 32, 'A pet toy: a knotted rope tug toy lying on its side next to a small red ball. Only these two toys, no box, no basket, no furniture.', seed=3, variant='_r')
            elif g == 'plants':
                SILL = {'sill_plant_2': 'The sprout has grown into a young plant with six green leaves. Same clay pot, same size and same place on the canvas.',
                        'sill_plant_3': 'The plant has grown bushy with many green leaves and a few small closed flower buds. Same clay pot, same size and same place on the canvas.',
                        'sill_plant_4': 'The plant is bushy and in full flower with yellow and pink blossoms. Same clay pot, same size and same place on the canvas.'}
                for k, d in SILL.items():
                    for sd in (1, 2):
                        go(f'{k}_e{sd}', 'edit_image_pro_flash', dict(image_base64=b64('../../art/home/sill_plant_1.png'), description=d, seed=sd, no_background=True))
            elif g == 'check2':
                for sd in (2, 3): job('room_main', *S1['room_main'], seed=sd, variant=f'_r{sd}')
                for k in ('table_plain', 'chair_plain'): job(k, *S1[k], seed=2, variant='_r')
            elif g == 'rest':
                for D in (S1, S2, S3, S4, S6G, S7):
                    for k, v in D.items():
                        if k not in CHECK: job(k, *v)
            elif g == 'rooms':
                for k, v in S6.items(): job(k, v[0], v[1], v[2], v[4])
            elif g == 'scenes':
                for k, (_, ref, p) in S5.items():
                    for sd in (1, 2):
                        go(f'{k}_s{sd}', 'create_image_pro', dict(description=SCENE + p, width=256, height=144, no_background=False, seed=sd,
                           style_image_base64=b64(f'../../art/town/{ref}.png')))
                go('icon_home', 'create_image_pro', dict(description='Fantasy RPG icon, single object centred with a small margin, bold readable silhouette, dark outline, storybook pixel art with soft shading, light from the upper left, transparent background: a little cottage with a red roof and a warm lit window.',
                   width=48, height=48, no_background=True, seed=1, style_image_base64=b64('../../art/icons/pot.png')))
            elif g == 's1':
                for k, v in S1.items(): job(k, *v)
    elif cmd == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
