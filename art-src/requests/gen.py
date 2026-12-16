# Pixel Lab generations for docs/ART-REQUESTS*.md (map sprites, ground textures, icons, frames).
# Queues every candidate once (job ids in jobs.json); fetch.py downloads them into cand/, pick.py
# copies the chosen take to its real path. Run from art-src/requests.
import sys, os, re, json, base64, io, time
sys.path.insert(0, '..')
from pl import call
from PIL import Image
J = 'jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def b64(im):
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
