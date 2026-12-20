# Pass 9 (2026-12-20): the plant shelf, docs/ART-REQUESTS-NURSERY.md (plan 39).
# python3 nursery.py queue <group...> | fetch. Groups: best (each kind at its best + sprout), pots, iso (shelf, planter),
# icons, small, grow (sizes _2 and _3 drawn against the picked _4). Run from art-src/requests.
# Plants are drawn 6 px narrower than their canvas so the droop script keeps 3 px clear each side (picknursery.py pads them).
# Candidates in cand/p9/<key>/NN.png. Picks in picknursery.py.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
J = 'p9_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower() or 'concurrent' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/p9/{key}'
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

H = '../../art/home/'
PREF = [{'base64': b64(H + 'sill_plant_3.png'), 'usage': 'style, outline weight, leaf shading and colour only. Do NOT copy its pot: draw no pot'},
        {'base64': b64(H + 'sill_plant_4.png'), 'usage': 'style and pixel scale only. Do NOT copy its pot'}]
PLANT = ('Storybook pixel art house plant with soft shading, clean saturated colours, dark outline, light from the upper left, transparent background, no text. '
         'ONLY the plant: NO pot, NO soil, NO ground, NO shadow. Its single stem or base rises from the exact bottom centre of the canvas and is cut off flat by the bottom edge. '
         'The plant fills the canvas. ')
STAGE = {4: 'At its best, full and mature: ', 3: 'Half grown, the same plant with fewer leaves, buds but no open flowers yet: ', 2: 'Young: the same plant with only a few small leaves: '}
# kind: (description at its best, rarity)
KINDS = {
 'succulent': 'a plump blue-green echeveria rosette with pink leaf tips, a few baby rosettes beside it and one thin stalk of small coral flowers',
 'snake': 'a snake plant (sansevieria): tall stiff upright sword leaves, dark green banded with light green and edged in yellow, new shoots at the base',
 'aloe': 'an aloe vera: a spiky rosette of thick grey-green toothed leaves with one tall orange flower stalk',
 'philodendron': 'a heartleaf philodendron: glossy green heart-shaped leaves on trailing stems spilling down to both sides',
 'fern': 'a full arching green fern, lush, with curled new fiddlehead fronds',
 'daisy': 'a clump of white daisies with yellow middles on green stems',
 'mint': 'bushy bright green mint with small pale purple flower spikes',
 'sunflower': 'one tall sunflower on a single stem with big leaves, its big yellow head facing the viewer',
 'peacelily': 'a peace lily: dark glossy pointed leaves with three white hooded flowers (spathes) held above them',
 'scindapsus': 'a satin pothos (scindapsus pictus): matt dark green heart-shaped leaves splashed with silver, trailing over both sides',
 'rubber': 'a rubber plant (ficus elastica): an upright stem with large thick oval leaves, very dark glossy green with a burgundy underside, one red sheath at the tip',
 'prayer': 'a red prayer plant (maranta): low spreading oval leaves, green with a darker feathered middle and bright red veins, a few leaves folded upward',
 'pearls': 'string of pearls: long hanging strings of small round green beads spilling down both sides to the bottom corners',
 'lavender': 'a grey-green lavender mound with many purple flower spikes',
 'pine': 'a bonsai pine with a bent brown trunk and flat pads of dark green needles',
 'thrift': 'sea thrift: a grassy green cushion with round pink flower heads on thin stems',
 'monstera': 'a monstera deliciosa: three or four big split and holed deep green leaves on long stalks, one new leaf still rolled',
 'fiddle': 'a fiddle leaf fig: a slim trunk with large violin-shaped wavy leaves, bright green with pale veins, like a little indoor tree',
 'paradise': 'a bird of paradise (strelitzia): tall paddle leaves like a small banana plant with one orange and blue crane-shaped flower',
 'moonflower': 'a magical twining vine with large white trumpet flowers and a faint blue glow',
 'ember': 'a magical plant with dark, almost black leaves and flowers like glowing coals, orange and red',
 'starlily': 'a magical tall lily with silver-blue star-shaped flowers and a few sparkles',
 'heartwood': 'a small magical tree with a thick trunk and a round crown of heart-shaped green leaves with pink blossom',
}
# Drawing canvas per size (w, h): padded to 32x40 (heartwood_4 48x64) by picknursery.py.
CANVAS = {4: (26, 40), 3: (26, 30), 2: (26, 18)}
def plant_args(k, s, ref=None):
    w, h = (42, 64) if (k, s) == ('heartwood', 4) else CANVAS[s]
    refs = ([{'base64': b64(ref), 'usage': 'THIS EXACT PLANT fully grown: draw the same kind, same leaf shape and colours, only younger and smaller'}] if ref else []) + PREF
    return dict(description=PLANT + STAGE[s] + KINDS[k] + '.', width=w, height=h, no_background=True, seed=1, reference_images=refs[:4])
ISO = None
ICONP = ('Game item icon, 48x48 pixel art, one object filling the canvas, storybook pixel art with soft shading, dark outline, light from the upper left, transparent background, no text: ')
IREF = [{'base64': b64('../../art/icons/' + n + '.png'), 'usage': 'a finished icon in this set: match its outline weight, shading and how it fills the canvas'} for n in ('potion', 'book', 'pouch')]
ICONS = {
 'watering_can': 'a small grey tin watering can with a long spout, side view',
 'seed_packet': 'a paper seed packet, plain cream front with an empty blank rectangular panel in the middle, folded top edge',
 'plant_food': 'a small burlap sack with a green leaf mark on it and a little wooden scoop leaning against it',
 'plant_tonic': 'a small glass dropper bottle of green liquid with a rubber bulb top and a green leaf beside it',
 'plant_book': 'a closed green cloth book with a pressed green leaf on the cover',
}
POTP = ('Storybook pixel art, one small empty flower pot seen slightly from above, its round mouth showing dark brown soil, nothing growing in it, '
        'filling the canvas, dark outline, light from the upper left, transparent background, no text: ')
POTS = {
 'pot_clay': 'a plain terracotta clay pot',
 'pot_painted': 'a terracotta pot painted with a simple blue and white pattern',
 'pot_carved': 'a small carved wooden tub with dark wood bands',
 'pot_glazed': 'a shiny glazed pottery pot, sea green, with a white highlight',
}
SMALL = {  # key: (w, h, prompt, refs)
 'thirsty': (16, 16, 'Tiny game status icon: a blue water drop inside a small round white speech bubble, thick dark outline, transparent background, no text.'),
 'sick': (16, 16, 'Tiny game status icon: a small beige sticking plaster (band-aid) inside a small round white speech bubble, thick dark outline, transparent background, no text.'),
 'fallen_leaves': (32, 16, 'Pixel art: five or six small plain mid-green fallen leaves lying scattered flat in a loose row, filling the canvas, dark outline, transparent background, no soil, no text.'),
}
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        what = sys.argv[2:]; only = [a[5:] for a in what if a.startswith('kind=')]
        kinds = only or list(KINDS)
        if 'best' in what:
            for k in kinds: go(f'{k}_4', 'create_image_pro', plant_args(k, 4))
            if not only: go('sprout', 'create_image_pro', dict(description=PLANT + 'A tiny seedling: two small round green seed leaves on a short pale green stem, nothing else.', width=24, height=16, no_background=True, seed=1, reference_images=PREF))
        if 'grow' in what:
            for k in kinds:
                for s in (3, 2): go(f'{k}_{s}', 'create_image_pro', plant_args(k, s, f'../../art/plants/{k}_4.png'))
        if 'pots' in what:
            for k, d in POTS.items(): go(k, 'create_image_pro', dict(description=POTP + d + '.', width=32, height=24, no_background=True, seed=1,
                reference_images=[{'base64': b64(H + 'plant_pot.png'), 'usage': 'same angle, outline and scale; draw the pot only, with no plant'}]))
        if 'icons' in what:
            for k, d in ICONS.items(): go(k, 'create_image_pro', dict(description=ICONP + d + '.', width=48, height=48, no_background=True, seed=1, reference_images=IREF))
        if 'small' in what:
            for k, (w, h, p) in SMALL.items(): go(k, 'create_image_pro', dict(description=p, width=w, height=h, no_background=True, seed=1, reference_images=IREF[:1]))
        if 'iso' in what:
            from isohome import REF as HREF, ISO, FLOOR, WALL
            TOP = ' A small object that stands on a table top. Transparent background, no table, no drawn shadow, standing on the bottom centre of the canvas.'
            P = {
             'plant_shelf': (64, 80, ISO + 'A low open plant stand of warm wood, 2 tiles along the wall and 1 out, about 56 pixels tall, completely EMPTY: three bare flat stepped shelves, each wide enough for a flower pot, none hidden behind another.' + FLOOR),
             'g_planter': (64, 48, ISO + 'A low wooden garden planter box, 2 tiles by 1, full of dark soil, completely EMPTY: nothing growing in it.' + FLOOR.replace('LEFT wall of an isometric room', 'cottage wall in a garden')),
             'watering_can_deco': (32, 32, ISO + 'A small grey tin watering can with a long spout.' + TOP),
             'watering_can_gold': (32, 32, ISO + 'A small shiny gold watering can with a long spout and a little white sparkle.' + TOP),
             'gardener_hat': (48, 48, ISO + 'A wide-brimmed straw gardener\'s hat with a green ribbon, hanging on a wooden peg.' + WALL),
            }
            for k, (w, h, p) in P.items(): go(k, 'create_image_pro', dict(description=p, width=w, height=h, no_background=True, seed=1, reference_images=HREF))
    elif sys.argv[1] == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
# The gold can is the deco can recoloured (queue: python3 nursery.py goldcan, after picking the deco can).
if __name__ == '__main__' and sys.argv[1] == 'goldcan':
    for sd in (1, 2, 3): go(f'watering_can_gold_e{sd}', 'edit_image_pro_flash', dict(image_base64=b64('../plants/home/watering_can_deco.png'), seed=sd, no_background=True,
        description='The same watering can, same shape, size and place on the canvas, but made of shiny polished gold with warm yellow highlights, and one small white four-point sparkle near its top.'))
