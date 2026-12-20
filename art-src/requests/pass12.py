# Pass 12 (2026-12-20): hero scene backdrops, docs/ART-REQUESTS-SCENES.md (24 at 256x144, opaque, in art/scene/).
# python3 pass12.py queue <scenes|towns> [seeds] | fetch. Run from art-src/requests. Candidates in cand/p12/<key>/NN.png. Picks in pick12.py.
# Each place is drawn with its region's battle backdrop as the reference (palette, view, ground), so a walk from region to place doesn't jump.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
J = 'p12_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
CAND = 'cand/p12'
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower() or 'concurrent' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'{CAND}/{key}'
    if os.path.exists(f'{out}/done'): return True
    r = call('get_image', {'job_id': jobs[key]})['result']['content']; st = ' '.join(c['text'] for c in r if c['type'] == 'text')
    if 'completed' not in st.lower():
        if 'fail' in st.lower(): print(key, st[:300])
        return False
    m = re.search(r'(?:candidates|images|frames)[: ]+(\d+)', st); n = int(m.group(1)) if m else 1
    os.makedirs(out, exist_ok=True)
    for i in range(n):
        req = urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{jobs[key]}/download?index={i}', headers={'Authorization': 'Bearer dummy'})
        try: open(f'{out}/{i:02d}.png', 'wb').write(urllib.request.urlopen(req, context=ctx, timeout=120).read())
        except Exception as e: print(key, i, e); break
    open(f'{out}/done', 'w').write(st[:1500]); return True
P = ('Side-on 2D game scene backdrop, storybook pixel art with soft shading, light from the upper left, bright daytime, no people, no characters, no animals unless asked, no text, no writing. '
     'The bottom quarter of the picture is flat open walkable ground running the full width, seen straight from the side, clear in the middle for a small hero to stand on: '
     'no water, no lava, no props in the bottom middle. The place\'s landmark stands behind, centre-left or centre-right, big enough to read even when only the lower half shows. ')
SCENES = {
 'mill': ('vale', 'The Old Mill: a big wooden waterwheel turning on the side of a stone mill house with a thatched roof, beside a small stream at the back, a packed dirt yard across the front, green fields and trees.'),
 'bramble': ('vale', 'Bramble Crossing: a crooked old wooden signpost with three blank arrow boards where three dirt roads meet, thick bramble hedges with dark berries on both sides, rolling green fields beyond.'),
 'moon': ('wood', 'Moonwell Ruins: broken pale stone arches standing round a still round silver pool in a sunny forest clearing, tall trees behind, mossy stone flagstones across the front.'),
 'tide': ('coast', 'Tidewatch Lighthouse: a tall white lighthouse with a red top standing on a rocky sea stack out in the blue sea, waves round its foot; across the front wet sand and small rock pools at the sides.'),
 'stones': ('plains', 'The Standing Stones: a ring of tall rough grey standing stones on a gentle grassy rise, long golden grass bending in the wind, wide sky.'),
 'tooth': ('crag', 'Dragon\'s Tooth: a single tall jagged black stone spire rising off to one side, a huge old nest of branches near its top, grey rocky hills, flat rocky ground across the front.'),
 'rift': ('ash', 'The Ember Rift: a long glowing orange crack splitting the dark ground off to the right side, sparks rising from it, dark ash hills behind; safe flat cracked grey stone across the front and middle.'),
 'sky': ('peaks', 'Sky Citadel: a white castle with blue roofs on top of a high peak wrapped in clouds, sky all round, a flat pale stone courtyard floor across the front with a low stone balustrade at the back.'),
 'gearlockpa': ('crag', 'Gearlock Pass: a windy mountain saddle, a dirt road climbing out of green meadow into grey rock, a small stone cairn beside the road, high peaks on both sides.'),
 'deepveinmi': ('crag', 'Deepvein Mine: a dark mine entrance held up by heavy timber beams in a rocky hillside, two hanging lanterns, iron rails running out of it with a small ore cart full of ore off to one side, packed earth across the front.'),
 'stormwatch': ('crag', 'Stormwatch Tower: a lonely round stone watchtower on a grassy cliff top off to one side, the sea far below behind, dark storm clouds rolling in from the sea but sunlight still on the near ground, flat rocky grass across the front.'),
 'giantsstai': ('crag', 'Giant\'s Stair: huge stone steps cut into a mountainside, each step as tall as a house, climbing up toward snowy peaks, a flat stone landing across the front.'),
 'cinderford': ('ash', 'Cinderford: the last green riverbank, a small calm river with an old stone arch bridge over it at the back, beyond the river grey ash country and dark hills, green grass bank across the front.'),
 'glasswalk': ('ash', 'Glasswalk: a wide shining plain of smooth black volcanic glass stretching to the horizon, reflecting the sky, a few pale rocks, a flat walkable glassy black floor across the front.'),
 'ashfallcam': ('ash', 'Ashfall Camp: a few canvas tents and a crackling campfire with a cooking pot to one side, under a soft grey sky with gentle falling ash, flat dusty ground across the front.'),
 'sleepingca': ('ash', 'The Sleeping Caldera: standing on the rim of an enormous crater, its far side lost in haze, thin white steam rising from its depths, flat rocky rim ground across the front.'),
 'frostgate': ('peaks', 'Frostgate: a tall arched gate carved from glowing pale blue ice at the foot of a snowy mountain climb, icicles, packed snow across the front.'),
 'stargazers': ('peaks', 'Stargazer\'s Rest: a high flat rock ledge in the mountains with a wooden bench and a brass telescope on a tripod off to one side, snowy peaks below, a clear late-evening deep blue sky with the first stars coming out and a faint glow low on the horizon.'),
 'gullwingsa': ('coast', 'Gullwing Sands: a wide sunny beach, a small driftwood campfire off to one side, lots of white gulls standing on the sand and flying in the air, calm sea behind.'),
 'smugglersc': ('coast', 'Smuggler\'s Cove: a hidden cove between tall dark sea rocks, worn rope grooves and an iron ring in the stone, a small rowing boat pulled up at the side, a small flat sandy beach across the front.'),
 'windmillro': ('plains', 'Windmill Row: a line of old windmills along a ridge across rolling golden and green fields, their sails turned to different angles, flat grassy path across the front.'),
 'wayfarersr': ('plains', 'Wayfarer\'s Rest: an old round stone well with a little wooden roof, a wooden bench and a wooden signboard covered in carved scratch marks beside a dirt road, a shady tree, flat road across the front.'),
}
TOWNS = {
 'brine': ('coast', 'brine', 'The harbour town of Brine seen from the dockside at street level: a wide wooden quay of planks running across the whole bottom of the picture, moored sailing boats and the sea behind it, the town\'s timber houses with blue roofs on the left and a lighthouse on a green headland behind.'),
 'cinder': ('ash', 'cinder', 'The dark stone fortress town of Cinder seen from street level, not from above: a wide cobbled street across the whole bottom of the picture, tall dark stone towers and houses with glowing windows behind, orange lava glowing in channels between the buildings in the distance.'),
}
def refs(region, town=None):
    r = [{'base64': b64(f'../../art/battle/{region}.png'), 'usage': 'a finished backdrop in this set: match its side-on view, where the ground sits, palette, softness and pixel scale exactly'}]
    if town: r.append({'base64': b64(f'../../art/town/{town}.png'), 'usage': 'this same town seen from above: keep its buildings, colours and mood, but draw it from street level'})
    return r
def args(desc, rf, sd): return dict(description=P + desc, width=256, height=144, seed=sd, no_background=False, reference_images=rf)
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        w = sys.argv[2:]; seeds = [int(x) for x in w if x.isdigit()] or [1]
        only = [x for x in w if x in SCENES or x in TOWNS]
        for sd in seeds:
            if 'scenes' in w or only:
                for k, (rg, d) in SCENES.items():
                    if not only or k in only: go(f'{k}_s{sd}', 'create_image_pro', args(d, refs(rg), sd))
            if 'towns' in w or only:
                for k, (rg, t, d) in TOWNS.items():
                    if not only or k in only: go(f'{k}_s{sd}', 'create_image_pro', args(d, refs(rg, t), sd))
    else:
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
