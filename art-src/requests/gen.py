# Pixel Lab generations for docs/ART-REQUESTS*.md (map sprites, ground textures, icons, frames).
# Queues every candidate once (job ids in jobs.json); fetch.py downloads them into cand/, pick.py
# copies the chosen take to its real path. Run from art-src/requests.
import sys, os, re, json, base64, io, time
sys.path.insert(0, '..')
from pl import call
from PIL import Image
J = 'jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def b64(im, fit=None):
    if fit: im = im.copy(); im.thumbnail(fit, Image.NEAREST)
    b = io.BytesIO(); im.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
def img(p): return Image.open(p).convert('RGBA')
def full_tile(name, upper):
    meta = json.load(open(f'../tiles/{name}.json')); sheet = img(f'../tiles/{name}.png')
    want = 1 if upper else 0
    for t in meta['tileset_data']['tiles']:
        p = t['pattern_4x4']
        if all(p[f'row_{r}'][q] == want for r in (1, 2) for q in (1, 2)):
            bb = t['bounding_box']; return sheet.crop((bb['x'], bb['y'], bb['x'] + 16, bb['y'] + 16))
def tiled(tile, nx, ny=None):
    ny = ny or nx; im = Image.new('RGBA', (16 * nx, 16 * ny))
    for y in range(ny):
        for x in range(nx): im.paste(tile, (16 * x, 16 * y))
    return im
def go(key, args):
    if key in jobs: return
    for _ in range(30):
        r = call('create_image_pro_flash', args)
        t = r.get('result', r).get('content', [{}])[0].get('text', json.dumps(r))
        m = re.search(r'"?job_id"?:\s*"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=1); print('queued', key); return
        print('retry', key, t[:160]); time.sleep(20)
STYLE = 'Match this art style: palette, soft shading, dark outline, pixel scale and amount of detail.'
MAP = 'Fantasy RPG overworld map sprite, three-quarter top-down view, light from the upper left, storybook pixel art with soft shading, transparent background, no ground plate: '
ICON = 'Fantasy RPG inventory item icon, single object centred with a small margin, bold readable silhouette, dark outline, storybook pixel art with soft shading, light from the upper left, transparent background: '
TEX = 'Seamless tileable top-down pixel art ground texture filling the whole square, flat, nothing taller than a tuft, no border, even lighting: '

# --- map sprites (ART-REQUESTS.md) ---  key: (w, h, style sprite, takes, prompt)
SPR = {
 'sky': (256, 256, 'sky_1', (3, 4), 'A grand white castle with gold spires and blue banners on a snowy mountain summit, ringed by clouds, many towers, a stair climbing to the gate. The end of every great journey.'),
 'greatpeak': (128, 128, 'rk1_31', (1, 2), 'A single tall jagged brown-grey mountain with two lower shoulders, bare rock, sharp ridges, uneven foot.'),
 'greatsnow': (128, 128, 'sn1_31', (1, 2), 'A single tall snow-covered mountain with blue-violet shadows and bare rock showing on the steep faces, uneven foot.'),
 'ridge': (160, 64, 'rk1_31', (1, 2, 3), 'A long mountain ridge of four or five joined brown-grey rocky peaks of different heights, seen from the south, filling the width, uneven foot.'),
 'snowridge': (160, 64, 'sn1_31', (1, 2, 3), 'A long snowy mountain ridge of four or five joined peaks of different heights, blue-violet shadows, seen from the south, filling the width, uneven foot.'),
 'dune': (48, 32, 'bush_1', (1, 2), 'A low pale sand dune with tufts of dry beach grass.'),
 'palm': (32, 48, 'tree1_1', (1, 2), 'A small windswept palm tree, curved trunk, green fronds.'),
 'boat': (32, 32, 'rock_1', (1, 2), 'A small wooden rowing boat pulled up on sand, oars inside.'),
 'jetty': (64, 32, 'bridgeh_31', (1,), 'A short weathered wooden jetty on posts, plank deck running left to right.'),
 'seastack': (32, 48, 'rock_1', (1, 2), 'A dark sea stack rock rising from the water with white foam at its foot.'),
 'lavapool': (64, 48, 'vent_1', (1,), 'A pool of glowing orange lava with a dark cracked rock rim.'),
 'moon': (96, 96, 'moon_1', (3,), 'Moonwell Ruins with a strong silhouette that reads at thumbnail size: a bright glowing round moon pool inside a ring of tall broken stone arches, grass around.'),
 'rift': (96, 96, 'rift_1', (3,), 'The Ember Rift with a strong silhouette that reads at thumbnail size: one long glowing orange crack in dark ground, with tall jagged dark rocks standing either side.'),
}
# --- ground textures (128x128) ---  key: (tileset, upper?, prompt)
TEXS = {
 'scree': ('grass_rock', True, 'loose grey stones and gravel scattered over thin dry grass'),
 'drygrass': ('grass_meadow', True, 'dry summer grass, straw-yellow and olive, a few seed heads, no flowers'),
 'meadow': ('sand_grass', True, 'lush green meadow grass thick with small white, yellow and pink wildflowers'),
 'forestfloor': ('grass_forest', True, 'dark mossy forest floor with fallen leaves, roots and small ferns'),
 'dunegrass': ('ocean_sand', True, 'pale beach sand with clumps of blue-green beach grass and a few shells'),
 'scorched': ('rock_ash', True, 'burnt black-brown earth with ash, charred stubble and a few embers'),
 'crust': ('rock_ash', True, 'cooled black lava crust with thin glowing orange cracks'),
 'frost': ('rock_snow', False, 'grey rock dusted with frost and thin snow in the hollows'),
 'ice': ('rock_snow', True, 'blue-white glacier ice with fine cracks'),
 'marsh': ('sand_grass', True, 'wet marsh: dark mud, green reeds and small dark pools of water'),
 'mud': ('ocean_sand', True, 'wet brown riverbank mud with small pebbles'),
 'furrow': ('grass_meadow', True, 'ploughed brown soil in neat straight parallel furrows running left to right'),
 'crop': ('grass_meadow', True, 'rows of low leafy green crops in straight parallel lines running left to right on brown soil'),
 'cobble': ('grass_rock', True, 'worn cobblestone road surface, warm grey stones'),
 'grass': ('sand_grass', True, 'short meadow grass with a few tiny pale flowers and slightly darker grass tufts, uneven natural patches'),
 'rock': ('grass_rock', True, 'grey-purple rocky ground with cracks, small stones and gravel'),
 'snow': ('rock_snow', True, 'soft white snow ground with gentle blue shadows and drifts'),
 'ash': ('rock_ash', True, 'dark scorched volcanic ash ground with a few faint glowing ember cracks'),
}
TEX_TAKE = {'grass': 3, 'rock': 3, 'snow': 3, 'ash': 3}  # third takes; the rest are _1
CLIFFS = {
 'snow': ('rock_snow', True, 'icy blue-white rock with frozen ledges and icicles'),
 'ash': ('rock_ash', True, 'black basalt rock with glowing red cracks'),
 'grass': ('grass_rock', True, 'earthy brown rock with green grass hanging over the top edge'),
}
# --- icons (48x48) ---
ICONS = {
 'cap': 'a brown leather cap with simple stitched seams',
 'hood': "a soft cloth scholar's hood, deep blue with a little gold trim",
 'helm': 'a plain round iron helm with a nose guard',
 'gloves': 'a pair of tan leather work gloves',
 'mitts': 'a pair of quilted cloth oven mitts, red and cream',
 'gauntlets': 'a pair of riveted iron gauntlets',
 'grain': 'a tied sheaf of golden wheat with a few loose ears, bold shape',
 'obsidian': 'a chunk of glossy black volcanic glass with sharp facets and a faint red glint, bold shape',
 'star': 'a pale gold softly glowing crystal shard with a tiny star sparkle, bold shape',
 'trailpack': 'a brown canvas backpack with a rolled blanket strapped on top',
 'explorerpack': 'a large green framed backpack with side pouches, a lantern and a coil of rope',
}
# Armour bases: the dyeable parts are drawn bright red so a mask can be cut from them.
ARMOUR = {
 'cloth_head': 'a soft cloth hood, the cloth bright red',
 'cloth_chest': 'a simple cloth tunic robe with a rope belt, the cloth bright red',
 'cloth_hands': 'a pair of cloth hand wraps, the cloth bright red',
 'cloth_feet': 'a pair of soft cloth shoes, the cloth bright red',
 'leather_head': 'a leather cap, the leather dyed bright red, brass buckle',
 'leather_chest': 'a leather jerkin vest with laces, the leather dyed bright red, brass buckles',
 'leather_hands': 'a pair of leather bracers, the leather dyed bright red, brass studs',
 'leather_feet': 'a pair of tall leather boots, the leather dyed bright red, brass buckles',
 'metal_head': 'a steel knight helm with a bright red plume and red cloth trim, the metal plain grey steel',
 'metal_chest': 'a steel breastplate over chain mail with a bright red cloth sash, the metal plain grey steel',
 'metal_hands': 'a pair of steel gauntlets with bright red cloth cuffs, the metal plain grey steel',
 'metal_feet': 'a pair of steel sabatons armoured boots with bright red cloth trim, the metal plain grey steel',
}
if __name__ == '__main__':
    what = sys.argv[1:] or ['spr', 'tex', 'icon', 'armour', 'frame']
    if 'spr' in what:
        for k, (w, h, st, takes, p) in SPR.items():
            for t in takes:
                go(f'spr/{k}_{t}', dict(description=MAP + p, width=w, height=h, no_background=True, seed=t,
                   style_image=dict(base64=b64(img(f'../sprites/{st}.png')), usage_description=STYLE)))
    if 'tex' in what:
        for k, (ts, up, d) in TEXS.items():
            st = tiled(full_tile(ts, up), 4)
            t0 = TEX_TAKE.get(k, 1)
            for seed in (t0, t0 + 10):  # two candidates per texture
                go(f'tex/tex_{k}_{t0}_s{seed}', dict(description=TEX + d, width=128, height=128, no_background=False, seed=seed,
                   style_image=dict(base64=b64(st), usage_description='Match this ground tile: same palette family, pixel scale, shading and texture detail, without repeating.')))
        for k, (ts, up, d) in CLIFFS.items():
            st = tiled(full_tile(ts, up), 4, 2)
            for seed in (1, 2):
                go(f'tex/cliff_{k}_1_s{seed}', dict(description='Seamless horizontally tileable pixel art strip of a cliff face seen from the front, top-down RPG overworld style, lit from the top-left, lighter at the top edge and darker toward the bottom, filling the whole canvas edge to edge, no sky: ' + d,
                   width=128, height=32, no_background=False, seed=seed,
                   style_image=dict(base64=b64(st), usage_description='Match this ground tile: palette, pixel scale and shading.')))
        hedge = img('../sprites/bush_1.png').crop((0, 8, 32, 24))
        for seed in (1, 2):
            go(f'tex/hedge_1_s{seed}', dict(description='Seamless horizontally tileable pixel art strip of a dense dark-green hedgerow seen from above, bumpy leafy top, filling the whole strip edge to edge',
               width=128, height=16, no_background=True, seed=seed,
               style_image=dict(base64=b64(hedge), usage_description=STYLE)))
    if 'icon' in what:
        st = img('../../art/icons/pouch.png')
        for k, d in ICONS.items():
            for seed in (1, 2):
                go(f'icon/{k}_s{seed}', dict(description=ICON + d, width=48, height=48, no_background=True, seed=seed,
                   style_image=dict(base64=b64(st), usage_description=STYLE)))
    if 'armour' in what:
        st = img('../../art/icons/jerkin.png')
        for k, d in ARMOUR.items():
            for seed in (1, 2):
                go(f'armour/{k}_s{seed}', dict(description=ICON + d, width=48, height=48, no_background=True, seed=seed,
                   style_image=dict(base64=b64(st), usage_description=STYLE)))
    if 'frame' in what:
        for seed in (1, 2, 3):
            go(f'frame/base_s{seed}', dict(description='Pixel art square inventory slot frame border for a fantasy RPG, plain light grey stone-and-metal rim about 4 pixels thick around the very edge of the canvas, rounded corners, the middle completely empty and transparent, flat front view, no gem, no text',
               width=48, height=48, no_background=True, seed=seed))
    # Second round for takes that missed (too small in the canvas, a white margin, flat or patterned).
    if 'redo' in what:
        BIG = ' Large: the mountain fills the whole canvas, its foot touching the bottom edge.'
        for k, t, s in (('greatpeak', 1, 21), ('greatpeak', 2, 22), ('greatsnow', 2, 22)):
            w, h, st, _, p = SPR[k]
            go(f'spr/{k}_{t}_r', dict(description=MAP + p + BIG, width=w, height=h, no_background=True, seed=s,
               style_image=dict(base64=b64(img(f'../sprites/{st}.png')), usage_description=STYLE)))
        for t, s in ((1, 21), (2, 22)):
            w, h, st, _, p = SPR['snowridge']
            go(f'spr/snowridge_{t}_r', dict(description=MAP + p + ' The peaks taper down to nothing at both ends, with clear space at the sides; the foot is ragged, not a straight line.',
               width=w, height=h, no_background=True, seed=s, style_image=dict(base64=b64(img(f'../sprites/{st}.png')), usage_description=STYLE)))
        for k, t, s in (('boat', 1, 21), ('jetty', 1, 22)):
            w, h, st, _, p = SPR[k]
            go(f'spr/{k}_{t}_r', dict(description=MAP + p + ' Clean shape, nothing else in the picture.', width=w, height=h, no_background=True, seed=s,
               style_image=dict(base64=b64(img(f'../sprites/{st}.png')), usage_description=STYLE)))
        FILL = ' The texture covers the entire canvas right to every edge: no frame, no margin, no white.'
        for k, d in (('crust', 'cooled black lava crust in irregular plates of different sizes, thin glowing orange cracks wandering between them, organic, not a grid'),
                     ('drygrass', 'dry summer grass ground, straw-yellow and olive blades in many small uneven clumps, a few seed heads, shading like real grass, no flowers'),
                     ('furrow', 'ploughed brown soil in neat straight parallel furrows running left to right'),
                     ('mud', 'wet brown riverbank mud with small pebbles and a few shallow puddles'),
                     ('crop', 'rows of low leafy green crops in straight parallel lines running left to right on brown soil')):
            ts, up, _ = TEXS[k]; st = tiled(full_tile(ts, up), 4)
            for seed in (31, 32):
                go(f'tex/tex_{k}_1_s{seed}', dict(description=TEX + d + FILL, width=128, height=128, no_background=False, seed=seed,
                   style_image=dict(base64=b64(st), usage_description='Match this ground tile: same palette family, pixel scale, shading and texture detail, without repeating.')))
        hedge = img('../sprites/bush_1.png').crop((0, 8, 32, 24))
        for seed in (31, 32):
            go(f'tex/hedge_1_s{seed}', dict(description='Seamless horizontally tileable pixel art strip of a dense dark-green hedgerow seen from above, bumpy leafy top, only leaves, no flowers, the hedge runs off both the left and right edges of the canvas',
               width=128, height=16, no_background=True, seed=seed, style_image=dict(base64=b64(hedge), usage_description=STYLE)))
    # Kid mode pictures (docs/KID-MODE-ART.md): 64x64, cheerful, read at a glance on a dark panel.
    KID = {
     'hearth': 'a broom and a dustpan with a little sparkle', 'fellow': 'two board-game pawns and a red heart',
     'lore': 'an open storybook with a red bookmark ribbon', 'bard': 'a small wooden ocarina with three music notes floating up',
     'tink': 'a screwdriver crossed with a small cog, a tiny spark between them', 'cook': 'a mixing bowl with a wooden spoon and a puff of flour',
     'iron': 'a pair of small sneakers mid-jump with motion lines', 'walk': 'a sneaker on a dotted path with a little flag at the end',
     'road': 'a tiny compass on a rolled-out map', 'dish': 'a stack of clean plates with soap bubbles',
     'boss': 'a friendly little green dragon peeking over a golden trophy', 'board': 'a quest scroll with a red wax seal',
     's-k': 'a shiny kitchen counter with a spray bottle and a sponge', 's-b': 'a sparkling sink and tap with a scrub brush',
     's-l': 'a sofa with plumped cushions and a toy basket', 's-bd': 'a made bed with a teddy bear on the pillow',
     's-g': 'a cardboard box with a bike wheel and a broom leaning on it', 's-bg': 'a game board with two pawns and a die',
     's-pz': 'four jigsaw puzzle pieces fitting together, one half lifted', 's-art': 'a paint palette with a brush and a crayon',
    }
    KIDP = ('Cheerful pixel art picture for a 7-year-old, one clear object or tiny scene that fills about 52 px of the canvas, centred, '
            'warm bright colours, storybook pixel art with soft shading, light from the upper left, outline not too dark, transparent background, no text: ')
    if 'kid' in what:
        st = img('../style-anchor.png').crop((96, 96, 160, 160))
        for k, d in KID.items():
            for seed in (1, 2):
                go(f'kid/{k}_s{seed}', dict(description=KIDP + d, width=64, height=64, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../../art/icons/pot.png')), usage_description=STYLE)))
    # Pets (docs/PETS.md): Grown stage first for Josh's pick, in one reference palette so masks cut cleanly.
    PETREF = (' Reference colours for recolouring: bright orange coat or scales, cream belly and muzzle, teal eyes, horns or claws. '
              'Three-quarter view facing right, feet on the ground near the bottom of the canvas, storybook pixel art with soft shading, transparent background.')
    PET3 = {'dragon': 'A grown dragon: full wings folded, proud stance, spines down the back, long tail.',
            'wolf': 'A grown wolf: full coat, strong chest, tail level, standing guard.',
            'cat': 'A grown cat: sleek, sitting tall, tail curled round its paws.'}
    PETICON = {'egg_dragon': 'a large speckled orange dragon egg with a faint warm glow', 'find_wolf': 'a shy grey wolf pup face peeking out of a hollow log',
               'find_cat': 'a shy ginger kitten peeking out of a wicker basket', 'heart_full': 'a full glossy red heart', 'heart_empty': 'an empty heart outline, dark inside',
               'half_real': 'a small cosy house with a book in front of it', 'half_adventure': 'a small sword lying on a rolled map', 'treat': 'a bone-shaped pet biscuit',
               'stable': 'a wooden stable door with a horseshoe above it', 'abil_travel': 'a winged boot', 'abil_prof': 'a hammer and a quill crossed',
               'abil_craft': 'an anvil with a spark', 'abil_loot': 'an open treasure chest with gold coins', 'abil_battle': 'a sword and shield', 'abil_star': 'a shining gold star'}
    if 'pet' in what:
        mon = img('../../art/mon/goblin.png')
        for k, d in PET3.items():
            for seed in (1, 2, 3):
                go(f'pet/{k}_3_s{seed}', dict(description='Fantasy RPG pet creature sprite. ' + d + PETREF, width=80, height=80, no_background=True, seed=seed,
                   style_image=dict(base64=b64(mon), usage_description=STYLE)))
        for k, d in PETICON.items():
            for seed in (1, 2):
                go(f'peticon/{k}_s{seed}', dict(description=ICON + d, width=48, height=48, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../../art/icons/pouch.png')), usage_description=STYLE)))
        go('pet/stable_s1', dict(description='Pixel art scene, inside a warm wooden stable: straw on the floor, a glowing lantern, three empty stalls, cosy storybook style, soft shading, light from the lantern',
           width=256, height=144, no_background=False, seed=1,
           style_image=dict(base64=b64(img('../../art/town/smithy.png')), usage_description='Match this town scene: palette, pixel scale, shading and detail.')))
    # Wolf and cat again: the accent is eyes and a collar, never horns (art-src/pets/README.md).
    if 'pet2' in what:
        mon = img('../../art/mon/goblin.png')
        REF2 = (' Reference colours for recolouring: bright orange coat, cream underfur, muzzle and paws, teal eyes and a teal collar. No horns. '
                'Three-quarter view facing right, feet on the ground near the bottom of the canvas, storybook pixel art with soft shading, transparent background.')
        for k, d in (('wolf', 'A grown wolf with no horns: full coat, strong chest, tail level, standing guard.'),
                     ('cat', 'A grown house cat with no horns: sleek, sitting tall, tail curled round its paws.')):
            for seed in (11, 12, 13):
                go(f'pet/{k}_3_s{seed}', dict(description='Fantasy RPG pet animal sprite, a natural animal. ' + d + REF2, width=80, height=80, no_background=True, seed=seed,
                   style_image=dict(base64=b64(mon), usage_description=STYLE)))
        go('pet/hedgerow_s1', dict(description='Pixel art scene: a green hedgerow beside a country lane at dusk, warm sunset sky, something small rustling in the leaves of the hedge, cosy storybook style, soft shading',
           width=256, height=144, no_background=False, seed=1,
           style_image=dict(base64=b64(img('../../art/town/smithy.png')), usage_description='Match this town scene: palette, pixel scale, shading and detail.')))
    # Pass 2 (2026-12-17): section 1 of docs/ART-REQUESTS-INDEX.md.
    CRAFT = {'plank': 'three sawn pale wooden planks stacked, square ends', 'ingot': 'one grey-blue iron ingot bar, bevelled top, a soft highlight',
             'leather': 'a rolled tan leather sheet tied with a cord', 'ration': 'a small cloth bundle with a bread loaf and a dried fish poking out',
             'stew': 'a wooden bowl of brown stew with a spoon and a curl of steam', 'feast': 'a platter with a whole roast fish, bread and green herbs'}
    if 'craft' in what:
        for k, d in CRAFT.items():
            for seed in (1, 2):
                go(f'craft/{k}_s{seed}', dict(description=ICON + d + ', reads clearly even when tiny', width=48, height=48, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../../art/icons/pouch.png')), usage_description=STYLE)))
    BR = ' Three-quarter top-down view so the near side shows its arches or posts and it reads as raised; no water and no ground painted in; pale stone-coloured path surface along the deck; both ends finish in a short ramp. Transparent background.'
    H = ', running straight left to right across the picture'; V = ', running straight from the top of the picture to the bottom'
    D1 = ', running diagonally across the picture from the lower left corner to the upper right corner'
    D2 = ', running diagonally across the picture from the upper left corner to the lower right corner'
    BRIDGES = {
     'stonebridge_h_1': (96, 48, 'An old grey stone bridge with two low arches, low parapet walls, worn paving on top, moss at the feet' + H),
     'stonebridge_v_1': (48, 96, 'An old grey stone bridge with low parapet walls, worn paving on top, moss at the feet' + V),
     'stonebridge_d1_1': (96, 96, 'An old grey stone arch bridge with low parapet walls, worn paving on top, moss at the feet' + D1),
     'stonebridge_d2_1': (96, 96, 'An old grey stone arch bridge with low parapet walls, worn paving on top, moss at the feet' + D2),
     'woodbridge_h_1': (64, 32, 'A sturdy timber bridge on thick posts, plank deck, rope-and-post handrails, slightly humped' + H),
     'woodbridge_v_1': (32, 64, 'A sturdy timber bridge on thick posts, plank deck, rope-and-post handrails' + V),
     'woodbridge_d1_1': (64, 64, 'A sturdy timber bridge on thick posts, plank deck, rope-and-post handrails' + D1),
     'woodbridge_d2_1': (64, 64, 'A sturdy timber bridge on thick posts, plank deck, rope-and-post handrails' + D2),
     'footbridge_h_1': (32, 24, 'A tiny humped wooden footbridge, three planks wide, one handrail' + H),
     'footbridge_v_1': (24, 32, 'A tiny wooden footbridge, three planks wide, one handrail' + V),
     'ashbridge_h_1': (64, 32, 'A black basalt slab bridge with iron chains for rails, faint orange glow underneath' + H),
     'ashbridge_v_1': (32, 64, 'A black basalt slab bridge with iron chains for rails, faint orange glow underneath' + V),
     'icebridge_h_1': (64, 32, 'A stone arch bridge covered in snow with icicles hanging from the arch, blue-violet shadows' + H),
     'icebridge_v_1': (32, 64, 'A stone bridge covered in snow with icicles hanging from it, blue-violet shadows' + V),
    }
    if 'bridge' in what:
        for k, (w, h, p) in BRIDGES.items():
            st = 'bridgev_31' if h > w else 'bridgeh_31'
            for seed in (1, 2):
                go(f'bridge/{k}_s{seed}', dict(description=MAP + p + '.' + BR, width=w, height=h, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img(f'../sprites/{st}.png'), (w, h)), usage_description=STYLE)))
        for k in ('ford_1', 'ford_2'):
            for seed in (1, 2):
                go(f'bridge/{k}_s{seed}', dict(description='Fantasy RPG overworld map sprite seen from above, storybook pixel art with soft shading, light from the upper left: a line of five flat grey stepping stones crossing diagonally, small white ripples round each stone, a little shallow blue water just around the stones, transparent background elsewhere',
                   width=48, height=48, no_background=True, seed=seed + (10 if k.endswith('2') else 0),
                   style_image=dict(base64=b64(img('../sprites/rock_1.png')), usage_description=STYLE)))
    PLACES = {
     'gearlock': 'A narrow rocky mountain saddle with a wooden gate, a windsock and a small stone hut.',
     'stair': 'Huge stone steps cut into a grey mountainside, each step taller than a person, a tiny tent at the bottom.',
     'cinderford': 'A small stone bridge over a dark stream, green grass on one bank and grey ash on the other, a campfire.',
     'glasswalk': 'A flat field of shiny black volcanic glass with sharp cracks and red reflections.',
     'ashfall': 'Three canvas tents under falling grey ash, a lantern on a pole.',
     'frostgate': 'A tall arch of glowing blue ice at the foot of a snowy slope.',
     'stargazer': 'A snowy rock ledge with a brass telescope on a tripod and a little bench.',
     'gullwing': 'A sandy beach with a driftwood fire and white gulls standing around it.',
     'cove': 'A small hidden cove between dark rocks, a cave mouth and a few wooden crates.',
     'wayfarer': 'A stone well with a wooden bench and a carved signpost beside it.'}
    if 'place' in what:
        for k, p in PLACES.items():
            for seed in (1, 2):
                go(f'place/{k}_1_s{seed}', dict(description=MAP + 'a landmark with a strong silhouette that reads at thumbnail size, filling most of the canvas: ' + p,
                   width=96, height=96, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../sprites/moon_3.png')), usage_description=STYLE)))
    if 'paw' in what:
        for k, d in (('paw', 'a single animal paw print, light blue (#8fc8ff) pads with a darker blue outline and a small shine'),
                     ('paw_empty', 'a single animal paw print as an empty slot, flat dark grey (#3b3741) pads with a slightly lighter outline, no shine')):
            for seed in (1, 2):
                go(f'paw/{k}_s{seed}', dict(description='Simple pixel art UI icon, transparent background, centred, bold readable shape, filling most of the canvas: ' + d,
                   width=32, height=32, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../../art/icons/heart_full.png'), (32, 32)), usage_description=STYLE)))
    PINS = {'heart': 'a big shiny red heart, no hands', 'boots': 'a pair of brown adventure boots', 'potion': 'a round red potion bottle with a cork',
            'star': 'a fat golden five-pointed star with a sparkle, not a gem', 'sun': 'a round yellow sun with short rays, no landscape',
            'fish': 'a blue-and-silver fish, side view', 'feather': 'a white feather with a pale blue tip', 'crystal': 'a blue crystal cluster',
            'compass': 'a round brass compass with a red needle'}
    if 'pin' in what:
        for k, d in PINS.items():
            for seed in (1, 2):
                go(f'pin/{k}_s{seed}', dict(description=KIDP + d, width=64, height=64, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../../art/icons/pot.png')), usage_description=STYLE)))
    if 'foot2' in what:
        for k, (w, h, p) in BRIDGES.items():
            if not k.startswith('footbridge'): continue
            st = 'bridgev_31' if h > w else 'bridgeh_31'
            for seed in (21, 22):
                go(f'bridge/{k}_s{seed}', dict(description=MAP + p + '. Large: the bridge fills the entire canvas from edge to edge along its length, nothing else in the picture. Plank deck seen from above, a little side showing. Transparent background.',
                   width=w, height=h, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img(f'../sprites/{st}.png'), (w, h)), usage_description=STYLE)))
    # Pass 3 (2026-12-17): the new section 1 and 1b of docs/ART-REQUESTS-INDEX.md.
    def kidjob(group, k, d, w=64, h=64, prompt=None):
        for seed in (1, 2):
            go(f'{group}/{k}_s{seed}', dict(description=(prompt or KIDP) + d, width=w, height=h, no_background=True, seed=seed,
               style_image=dict(base64=b64(img('../../art/icons/pot.png'), (w, h)), usage_description=STYLE)))
    SMALL = ('Small pixel art game icon that must read at 16 px, one bold simple shape filling most of the canvas, centred, dark outline, '
             'storybook pixel art with soft shading, light from the upper left, transparent background, no text: ')
    P3 = {
     'pabil': {k: (48, 48, ICON + d + ', bold and simple so it reads at 24 px') for k, d in {
        'pabil_ember': 'a small orange flame puff with a tiny orange dragon snout behind it',
        'pabil_distract': 'a ball of pink yarn with a small clock face and a plus-shaped spark',
        'pabil_eyes': 'two bright green cat-like eyes with a sparkle above a small card with a tick mark',
        'pabil_guard': "a round blue shield with a grey wolf's head on it",
        'pabil_paws': 'two running paw prints with speed lines and a small hourglass',
        'pabil_used': 'a soft grey sleeping cloud puff with three small z shapes'}.items()},
     'place': {k: (64, 64, KIDP + d) for k, d in {
        'mill': 'a wooden waterwheel with one paddle missing and a mallet beside it',
        'moon': 'a round stone well glowing pale blue with three runes floating above it',
        'tide': 'a wicker basket of fish, a red crab and a shell on wet sand',
        'stones': 'a hand drum in front of two standing stones, music notes rising',
        'tooth': "a big brass padlock shaped like a dragon's head with a round rune dial",
        'rift': 'a handful of glowing orange embers floating up from a dark crack in the ground',
        'sky': 'a parchment scroll with a feather quill resting on a white cloud, a small star at the end of the line',
        'bramble': 'a small campfire with a rolled bedroll and a steaming mug',
        'explore': 'a brass spyglass and a folded map with a dotted trail'}.items()},
     'stat': {k: (32, 32, SMALL + d) for k, d in {
        'stat_str': 'a flexed arm, coral red (#ff8a6b)', 'stat_end': 'a running shoe with a small heart, green (#62c96d)',
        'stat_flx': 'a ribbon in a twirling loop, light blue (#8fc8ff)', 'stat_int': 'a lit lantern with a small star inside, lavender purple (#c49bff)',
        'stat_cre': 'a paintbrush crossed with a small hammer, golden yellow (#f4c34f)', 'stat_cha': 'two small linked hearts, pink red (#ff6b7a)'}.items()},
     'rank': {k: (64, 64, 'Pixel art round rank badge for a game, front view, centred, filling most of the canvas, the centre of the badge a plain flat empty circle about 28 px wide for a number, same round badge shape every time, storybook pixel art with soft shading, transparent background, no text, no numbers: ' + d) for k, d in {
        'rank_1': 'a plain wooden round badge with a small green leaf at the top', 'rank_2': 'a copper round badge with one small star at the top',
        'rank_3': 'a silver round badge with two small stars at the top and a small ribbon below', 'rank_4': 'a gold round badge with three small stars at the top and a ribbon below',
        'rank_5': 'a gold round badge with a blue gem at the top and small wings on the sides', 'rank_6': 'a gold round badge with a glowing gem, wings on the sides and a small crown on top'}.items()},
     'route': {k: (32, 32, MAP + d + ', 1 px dark outline, reads over any ground, fills most of the canvas') for k, d in {
        'route_flag_1': 'a red pennant flag on a short pole planted in the ground', 'route_stop_1': 'a small white waystone with a gold dot on it',
        'route_wait_1': 'a tiny tent with a small yellow flag showing an exclamation mark shape'}.items()},
     'reward': {k: (64, 64, KIDP + d) for k, d in {
        'screen': 'a plain tablet with a play triangle on the screen and a little sparkle', 'movie': 'a striped popcorn tub with a film clapper behind it',
        'icecream': 'a two-scoop ice cream cone, pink and cream', 'sweets': 'a small paper bag of wrapped sweets with one lollipop poking out',
        'pizza': 'a slice of pizza with a string of cheese', 'toy': 'a teddy bear sitting next to a red toy car',
        'blocks': 'a little tower of plain building bricks in three colours', 'plush': 'a round soft plush bunny with a bow',
        'book': 'a new storybook with a ribbon bow round it', 'craft': 'a craft box with scissors, a glue stick and a pom-pom',
        'stickers': 'a sheet of star and heart stickers, one peeling up', 'park': 'a slide and a swing on a patch of grass',
        'bike': "a child's bike with a small flag on the back", 'swim': 'swimming goggles on a striped towel with a splash',
        'zoo': 'a giraffe peeking over a small ticket booth', 'sleepover': 'two sleeping bags and a torch under a blanket tent',
        'uplate': 'a crescent moon wearing a nightcap beside a small clock', 'playdate': 'two paper-chain children holding hands',
        'gamenight': 'a game board with dice and two cards', 'bake': 'a tray of cookies with an oven glove',
        'music': 'a small speaker with three music notes', 'choice': 'a golden crown on a red cushion',
        'coins': 'a glass jar of coins with a paper label', 'mystery': 'a wrapped gift box with a big tag shaped like a question mark',
        'ticket': 'a golden paper ticket with a star punched in it and a torn stub edge',
        'handover': 'a big hand passing a small gift to a small hand'}.items()},
     'goal': {k: (64, 64, KIDP + d) for k, d in {
        'mygoal': 'a little flag planted on top of a green hill with a star above it', 'wish': 'a shooting star over a small closed gift box',
        'wish-yes': 'the same gift box open with a star rising out of it', 'g-bike': "a child's bike with the training wheels lying beside it",
        'g-swim': "a small swimmer's arm band and a float on blue water", 'g-read': 'a tall stack of storybooks with a pair of small glasses on top',
        'g-write': 'a pencil writing a wavy line on lined paper', 'g-shoes': 'a sneaker with a neat bow in its laces',
        'g-music': 'a small keyboard with a music book open on it', 'g-draw': 'an easel with a bright painting of a sun',
        'g-ball': 'a football and a small goal net', 'g-build': 'a little wooden birdhouse with a hammer',
        'g-plant': 'a seedling in a pot with a small watering can', 'g-kind': 'two hands holding a heart',
        'g-brave': 'a small shield with a smiling sun on it'}.items()},
     'book': {'libcard': (64, 64, KIDP + 'a cream library card with a small owl crest and three empty stamp boxes, no writing'),
              'stamp-book': (32, 32, SMALL + 'a round deep red ink stamp of an open book, one colour, a little uneven like a real rubber stamp'),
              'stamp-empty': (32, 32, SMALL + 'a faint grey dotted circle outline, empty inside, a stamp still to earn')},
     'cook': {k: (64, 64, KIDP + d) for k, d in {
        'recipebook': 'a fat, well-used recipe book with a wooden spoon as a bookmark', 'r-breakfast': 'a stack of pancakes with a pat of butter and berries',
        'r-soup': 'a bowl of orange soup with a swirl of cream and a bread roll', 'r-pasta': 'a bowl of spaghetti with red sauce and a basil leaf',
        'r-dinner': 'a dinner plate with a roast drumstick, peas and potatoes', 'r-sandwich': 'a tall sandwich cut in two with a cocktail stick flag',
        'r-salad': 'a wooden bowl of bright salad with tomato halves', 'r-bake': 'a loaf of bread and two cookies on a cooling rack',
        'r-dessert': 'a slice of layer cake with a strawberry on top'}.items()},
     'days': {'day-on': (32, 32, SMALL + 'a bright yellow smiling sun stamp'), 'day-off': (32, 32, SMALL + 'a soft friendly sleeping crescent moon in grey-blue'),
              'day-today': (32, 32, SMALL + 'a yellow sun just peeking over a green hill'),
              'bestweek': (64, 64, KIDP + 'a blue rosette ribbon with a sun in the middle'), 'days-100': (64, 64, KIDP + 'a golden sun medal on a striped ribbon')},
    }
    P3['cook'].update({'helper': (32, 32, SMALL + "a small white chef's hat"), 'grownup': (32, 32, SMALL + 'a red quilted oven glove')})
    for g, items in P3.items():
        if g not in what: continue
        for k, (w, h, p) in items.items():
            for seed in (1, 2):
                st = img(f'../sprites/rock_1.png') if g == 'route' else img('../../art/icons/pot.png')
                go(f'{g}/{k}_s{seed}', dict(description=p, width=w, height=h, no_background=True, seed=seed,
                   style_image=dict(base64=b64(st, (w, h)), usage_description=STYLE)))
    # jars: one jar first; fills are edits of the chosen jar (see jar step)
    if 'jar' in what:
        for seed in (1, 2):
            go(f'jar/jar_0_s{seed}', dict(description=KIDP + 'an empty clear glass jar with a cork lid and a small gold star label, the jar upright in the middle of the canvas', width=64, height=64, no_background=True, seed=seed,
               style_image=dict(base64=b64(img('../../art/icons/pot.png')), usage_description=STYLE)))
            go(f'jar/jar_3_s{seed}', dict(description=KIDP + 'a clear glass jar full to the top with glowing golden stars, the cork lid popping off with a sparkle, the jar upright in the middle of the canvas', width=64, height=64, no_background=True, seed=seed,
               style_image=dict(base64=b64(img('../../art/icons/pot.png')), usage_description=STYLE)))
    SCENE = 'Match this town scene: palette, pixel scale, shading and detail.'
    if 'scene' in what:
        for k, d in (('library', 'Pixel art scene: a cosy library corner, tall wooden bookshelves full of books, a soft reading armchair, a warm lamp, an owl sitting on a shelf, storybook style, soft shading'),
                     ('kitchen', 'Pixel art scene: a warm family kitchen, a wooden table with a mixing bowl, a stove, copper pans hanging on the wall, storybook style, soft shading')):
            for seed in (1, 2):
                go(f'scene/{k}_s{seed}', dict(description=d, width=256, height=144, no_background=False, seed=seed,
                   style_image=dict(base64=b64(img('../../art/town/hearth.png')), usage_description=SCENE)))
        for seed in (1, 2):
            go(f'scene/shelf_s{seed}', dict(description='Pixel art: one empty wooden bookshelf plank seen from the front, running off both the left and right edges so it tiles horizontally, warm brown wood grain, a small shadow under it, nothing on it, transparent above',
               width=256, height=64, no_background=True, seed=seed, style_image=dict(base64=b64(img('../../art/town/hearth.png'), (256, 64)), usage_description=SCENE)))
    # First frames for the animated strips (animated in anim.py)
    if 'fxstill' in what:
        FX = {'fx_ember': 'a small burst of orange dragon fire flying to the right, a fireball with a short flame tail, on the left side of the canvas',
              'fx_guard': 'a pale blue glowing round shield shaped like a paw print, just appearing, small',
              'fx_distract': 'a ball of pink yarn with a loose thread, on the left side of the canvas, two little yellow stars beside it',
              'levelup': 'a small bright burst of gold stars in the centre, just starting to open outward'}
        for k, d in FX.items():
            w = 64 if k == 'levelup' else 80
            for seed in (1, 2):
                go(f'fx/{k}_s{seed}', dict(description='Pixel art game effect, normal colours, transparent background, storybook pixel art: ' + d, width=w, height=w, no_background=True, seed=seed,
                   style_image=dict(base64=b64(img('../../art/icons/flame.png')), usage_description=STYLE)))
