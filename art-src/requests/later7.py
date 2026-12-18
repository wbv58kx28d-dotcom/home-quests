# Pass 7 (2026-12-18): the "later" rows of docs/ART-REQUESTS-INDEX.md section 2 that are single pictures:
# tool icons and meal (CRAFT 3, GATHER 3), cook mode buttons (REALLIFE 5), workshop scenes (CRAFT 2), story pictures
# (ART-REQUESTS "Story pictures"), gathering-spot map sprites (GATHER 3).
# python3 later7.py queue | fetch | pick. Candidates in cand/later/<key>/NN.png.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
from pickhome import piece
from PIL import Image
J = 'later_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/later/{key}'
    if os.path.exists(f'{out}/done'): return True
    r = call('get_image', {'job_id': jobs[key]})['result']['content']; st = ' '.join(c['text'] for c in r if c['type'] == 'text')
    if 'completed' not in st.lower():
        if 'fail' in st.lower(): print(key, st[:300])
        return False
    m = re.search(r'frames[: ]+(\d+)', st); n = int(m.group(1)) if m else 1
    os.makedirs(out, exist_ok=True)
    for i in range(n):
        req = urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{jobs[key]}/download?index={i}', headers={'Authorization': 'Bearer dummy'})
        open(f'{out}/{i:02d}.png', 'wb').write(urllib.request.urlopen(req, context=ctx, timeout=120).read())
    open(f'{out}/done', 'w').write(st[:1500]); return True
def ref(paths, usage): return [{'base64': b64('../../' + p), 'usage': usage} for p in paths]
ICON = ('Fantasy RPG game icon, single object centred with about 3 px clear on each side, bold simple silhouette that reads small on a dark panel, '
        'dark outline, storybook pixel art with soft shading, light from the upper left, transparent background, no text: ')
IREF = ref(['art/icons/sword.png', 'art/icons/pouch.png', 'art/icons/plank.png'], 'a finished icon in this set: match its outline weight, palette, shading and how much of the canvas it fills')
KREF = ref(['art/kid/recipebook.png', 'art/kid/helper.png'], 'a finished picture in this set: match its outline, palette and shading')
ICONS = {  # out path: (size, prompt, refs)
 'art/icons/axe.png': (48, "a short wooden-handled woodcutter's axe with a grey iron head, diagonal", IREF),
 'art/icons/pick.png': (48, 'a wooden-handled pickaxe with an iron head and a small chip of stone beside it, diagonal', IREF),
 'art/icons/rod.png': (48, 'a bent wooden fishing rod with a line and a red-and-white float', IREF),
 'art/icons/sickle.png': (48, 'a curved iron sickle with a wrapped wooden grip', IREF),
 'art/icons/meal.png': (48, 'a cooked meal: a wooden bowl of hearty stew with a chunk of bread on the rim', IREF),
 'art/kid/timer.png': (32, 'a round red tomato-shaped wind-up kitchen timer with a tick mark on top', KREF),
 'art/kid/readaloud.png': (32, 'a small speaker with three curved sound waves coming out of it', KREF),
 'art/kid/basket.png': (32, 'a wicker shopping basket with a carrot and a loaf of bread poking out', KREF),
}
SCENE = ('Cosy storybook pixel art interior scene of a fantasy village workshop, wide view, warm light, soft painterly shading, '
         'small details, no people, no text, fills the whole picture edge to edge: ')
SREF = ref(['art/town/smithy.png', 'art/town/kitchen.png'], 'a finished workshop scene in this set: match its view, scale, palette, outline and level of detail')
SCENES = {
 'art/town/ws_sawmill.png': 'a sawmill: a big circular saw bench, stacked planks, logs, sawdust and a water wheel shaft through the wall',
 'art/town/ws_market.png': 'a covered market hall: wooden stalls with baskets of fruit, cloth bolts, jars and hanging lanterns',
 'art/town/ws_glassworks.png': 'a glassworks: a glowing round furnace, blowpipes on a rack, shelves of coloured glass bottles and panes',
 'art/town/ws_herbalist.png': "an herbalist's shop: bundles of drying herbs hanging from beams, a mortar and pestle, jars and potted plants",
 'art/town/ws_tailor.png': "a tailor's room: a dress form with a half-made tunic, bolts of cloth, a sewing table with scissors and spools",
 'art/town/ws_tannery.png': 'a tannery: hides stretched on wooden frames, a work bench with leather tools, a stack of finished leather',
}
STORY = ('Storybook pixel art picture of a single moment from a fantasy story, small scene inside a soft round vignette, warm earthy palette, '
         'soft painterly shading, dark outline, transparent background, no text: ')
PREF = ref(['art/place/mill.png', 'art/place/stones.png', 'art/place/tooth.png'], 'a finished place picture in this set: match its view, palette, outline and level of detail')
STORIES = {
 'art/story/vale.png': 'a big wooden waterwheel turning again, water splashing, a tiny cheering figure beside it',
 'art/story/wood.png': 'a stone well in dark woods glowing silver, small stars falling into it',
 'art/story/coast.png': 'a lighthouse beam sweeping over small boats at dusk',
 'art/story/plains.png': 'a ring of standing stones in golden wheat, rings of bowed wheat around them',
 'art/story/crag.png': 'a very small old dragon asleep under a sharp mountain peak, a bandage round its jaw',
 'art/story/ash.png': 'a great glowing ember like a sleepy eye deep in a dark rocky rift',
 'art/story/peaks.png': 'tall gates open above the clouds, a crowd of small friendly figures waving',
}
SPOT = ('Top-down three-quarter view map landmark sprite for a fantasy world map, storybook pixel art, soft shading, dark outline, '
        'small and compact, reads over grass, transparent background, no text: ')
MREF = ref(['art-src/sprites/mine_11.png', 'art-src/sprites/dock_11.png', 'art-src/sprites/field_11.png'], 'a finished map sprite in this set: match its view, scale, palette and outline')
SPOTS = {
 'art-src/sprites/gather_grove_1.png': 'a small grove: a ring of three leafy trees round a mossy stump with an axe in it',
 'art-src/sprites/gather_pier_1.png': 'a short wooden fishing pier on a bit of shore water, a fishing rod and a bucket on the end',
 'art-src/sprites/gather_field_1.png': 'a small patch of tall golden grain and herbs with a sickle and a sheaf leaning on a post',
 'art-src/sprites/gather_obsidian_1.png': 'a patch of dark ash ground with glossy black volcanic glass shards sticking up, a faint red glow',
 'art-src/sprites/gather_crystal_1.png': 'a rocky outcrop with pale gold glowing crystals growing out of it',
}
def key(p): return os.path.splitext(os.path.basename(p))[0]
PICK = {   # key: (index, 'main' or the seed folder 's<n>')
 'axe': (0,), 'pick': (0,), 'rod': (1,), 'sickle': (7,), 'meal': (1,), 'timer': (1,), 'readaloud': (5,), 'basket': (0,),
 'gather_grove_1': (0,), 'gather_pier_1': (3,), 'gather_field_1': (2,), 'gather_obsidian_1': (2,), 'gather_crystal_1': (1,),
 'vale': (0, 's2'), 'wood': (3, 's2'), 'coast': (1, 's1'), 'plains': (0, 's1'), 'crag': (2, 's1'), 'ash': (0, 's1'), 'peaks': (2, 's2'),
 'ws_sawmill': (0, 's1'), 'ws_market': (0, 's2'), 'ws_glassworks': (0, 's3'), 'ws_herbalist': (0, 's3'), 'ws_tailor': (0, 's1'), 'ws_tannery': (0, 's2'),
}
if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'queue':
        for p, (s, d, rf) in ICONS.items():
            go(key(p), 'create_image_pro', dict(description=ICON + d, width=s, height=s, no_background=True, seed=1, reference_images=rf))
        for p, d in SPOTS.items():
            go(key(p), 'create_image_pro', dict(description=SPOT + d, width=48, height=48, no_background=True, seed=1, reference_images=MREF))
        for p, d in STORIES.items():
            for sd in (1, 2):
                go(f'{key(p)}_s{sd}', 'create_image_pro', dict(description=STORY + d, width=96, height=96, no_background=True, seed=sd, reference_images=PREF))
        for p, d in SCENES.items():
            for sd in (1, 2, 3):
                go(f'{key(p)}_s{sd}', 'create_image_pro', dict(description=SCENE + d, width=256, height=144, seed=sd, reference_images=SREF))
    elif cmd == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
    elif cmd == 'pick':
        allp = {**{p: v[0] for p, v in ICONS.items()}, **{p: 48 for p in SPOTS}, **{p: 96 for p in STORIES}, **{p: None for p in SCENES}}
        for p, s in allp.items():
            k = key(p)
            if k not in PICK: continue
            i, *m = PICK[k]; src = m[0] if m and m[0].startswith('s') else None
            f = f'cand/later/{k}_{src}/{i:02d}.png' if src else f'cand/later/{k}/{i:02d}.png'
            os.makedirs(os.path.dirname('../../' + p), exist_ok=True)
            if s is None: Image.open(f).convert('RGBA').save('../../' + p)
            else: piece(f, 'wall', (s, s), 'main' in m).save('../../' + p)
            print('wrote', p)
