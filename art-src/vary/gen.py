# Pixel Lab generations for ground variety (large textures) and forest trees in several heights.
import sys, os, re, json, base64, io, time
sys.path.insert(0, '..')
from pl import call
from PIL import Image
J = 'jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def b64(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
def full_tile(name, upper):
    meta = json.load(open(f'../tiles/{name}.json')); sheet = Image.open(f'../tiles/{name}.png').convert('RGBA')
    want = 1 if upper else 0
    for t in meta['tileset_data']['tiles']:
        p = t['pattern_4x4']
        if all(p[f'row_{r}'][q] == want for r in (1, 2) for q in (1, 2)):
            bb = t['bounding_box']; return sheet.crop((bb['x'], bb['y'], bb['x'] + 16, bb['y'] + 16))
def tiled(tile, n):
    im = Image.new('RGBA', (16 * n, 16 * n))
    for y in range(n):
        for x in range(n): im.paste(tile, (16 * x, 16 * y))
    return im
TEX = {  # key: (tileset, upper?, description)
 'grass': ('sand_grass', True, 'short meadow grass with a few tiny pale flowers and slightly darker grass tufts, uneven natural patches'),
 'wheat': ('grass_meadow', True, 'a ripe golden wheat field seen from above, stalks swaying in soft uneven waves'),
 'sand':  ('ocean_sand', True, 'smooth pale beach sand with faint ripples and a few tiny pebbles'),
 'rock':  ('grass_rock', True, 'grey-purple rocky ground with cracks, small stones and gravel'),
 'ash':   ('rock_ash', True, 'dark scorched volcanic ash ground with a few faint glowing ember cracks'),
 'snow':  ('rock_snow', True, 'soft white snow ground with gentle blue shadows and drifts'),
}
TREES = {  # key: (size, description)
 'leaf_s': (32, 'a small round leafy deciduous tree, dense green crown, short trunk barely visible'),
 'leaf_m': (48, 'a medium leafy deciduous forest tree with a full rounded green crown and a short brown trunk'),
 'leaf_l': (64, 'a tall old leafy oak tree with a big layered rounded green crown and a thick brown trunk'),
 'pine_s': (32, 'a small young dark green pine tree'),
 'pine_m': (48, 'a tall narrow dark green fir tree with layered branches'),
 'pine_l': (64, 'a very tall slender dark green spruce tree, much taller than wide'),
}
pre_t = 'High top-down fantasy RPG overworld map forest tree sprite, single tree, transparent background, storybook pixel art with soft shading: '
def go(key, args):
    if key in jobs: return
    while True:
        r = call('create_image_pro_flash', args); t = r['result']['content'][0]['text']
        m = re.search(r'"?job_id"?:\s*"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=1); print('queued', key); return
        print('retry', key, t[:120]); time.sleep(20)
if __name__ == '__main__':
    for k, (ts, up, d) in TEX.items():
        st = tiled(full_tile(ts, up), 4)
        for seed in (1, 2):
            go(f'tex_{k}_{seed}', dict(description='Seamless tileable top-down pixel art ground texture filling the whole square, no objects, no border, even lighting: ' + d,
               width=128, height=128, no_background=False, seed=seed,
               style_image=dict(base64=b64(st), usage_description='Match this ground tile exactly: same palette, pixel scale, shading and texture detail, just without repeating.')))
    style = Image.open('../sprites/oak_31.png').convert('RGBA')
    for k, (sz, d) in TREES.items():
        for seed in (1, 2, 3):
            st = style if sz >= 48 else Image.open('../sprites/tree1_1.png').convert('RGBA')
            go(f'{k}_{seed}', dict(description=pre_t + d, width=sz, height=sz, no_background=True, seed=seed,
               style_image=dict(base64=b64(st), usage_description='Match this art style: palette, soft shading, outline and detail.')))
