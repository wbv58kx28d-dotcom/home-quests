# Pass 11 (2026-12-20): the cozy lo-fi windowsill pilot, docs/ART-REQUESTS-LOFI-SILL.md (requested on PR 163).
# python3 pass11.py queue <room|sky|tree|pots|best|grow> | fetch. Run from art-src/requests. Candidates in cand/p11/<key>/NN.png.
# Every call passes the locked 36-colour palette (art-src/lofi/palette.png); pick11.py snaps the picks to it as well.
# The room's glass is drawn as flat magenta and keyed out; the tree is one sprite laid into all four skies so it never moves.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
from PIL import Image
J = 'p11_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower() or 'concurrent' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/p11/{key}'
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
PAL_IMG = '../lofi/palette.png'
PAL = sorted({'#%02x%02x%02x' % c for c in Image.open(PAL_IMG).convert('RGB').getdata()})
R = '/mnt/project-files/home-quests/previews/art-requests-10/refs/'  # Josh's three cozy window pictures (style only, not in the repo)
def ref(n, box, usage):
    im = Image.open(R + n).convert('RGBA'); im.thumbnail(box, Image.LANCZOS); return {'base64': b64(im), 'usage': usage}
STY = ('Cozy lo-fi pixel art, like a quiet study-music window scene: soft and a bit hazy, low contrast, flat colour clusters with 3-4 shading steps, little or no dithering, '
       'soft COLOURED outlines that are a darker shade of each thing, never black outlines, no text. ')
def refs(box): return [ref('ref1.jpg', box, 'the cozy lo-fi mood and softness to match; do NOT copy its objects'), ref('ref2.jpg', box, 'the cozy lo-fi mood and softness to match; do NOT copy its objects')]
ROOM = (STY + 'Seen straight from the front at eye level just above a windowsill. A warm cream painted-brick wall fills the picture. In the middle one big wooden window, '
        'about two thirds of the picture wide, from near the top edge down to the sill, split into three tall panes by thin light wooden bars. '
        'EVERY PANE OF GLASS IS FILLED WITH ONE FLAT PURE MAGENTA COLOUR #ff00ff, nothing seen through it. A trailing ivy hangs down from the top of the window frame. '
        'A deep light-wood windowsill runs the FULL width of the picture about three quarters of the way down, with a flat clear empty top: no pots, no plants on it. '
        'Below the sill a step darker: the wall and the top of a low wooden cupboard. On the wall to the right of the window a small framed botanical print; '
        'on the wall to the left a small hook with a small hanging basket of ivy. Light comes from the window behind.')
SKYP = (STY + 'A plain sky picture filling the whole canvas, seen through a window: no window frame, no tree, no ground, no buildings. ')
SKIES = {
 'sky_morning': 'Pale peach low down fading to soft blue above, a low soft sun glow at the lower left, a few small pink clouds.',
 'sky_day': 'Clear bright soft blue with big fluffy white cumulus clouds, very calm.',
 'sky_sunset': 'Orange-pink low down fading to lilac above, long softly lit clouds.',
 'sky_night': 'Deep blue-purple night sky, a small crescent moon in the upper right, small soft stars, and one or two tiny faraway warm house lights very low down at the bottom.',
}
TREE = (STY + 'The soft round leafy green top of one tree, as seen through a window: a big rounded cloud-like crown of leaves with soft light on its upper left, '
        'a short bit of trunk at the bottom, transparent background, filling the canvas.')
POTP = (STY + 'One small empty flower pot seen from the front and slightly from above so a thin line of dark soil shows at its mouth, nothing growing in it, '
        'filling the canvas, standing on the bottom edge, the rim facing a window behind it catches a pale rim light, transparent background: ')
POTS = {'pot_clay': 'plain terracotta with a rolled rim', 'pot_painted': 'terracotta painted with a simple blue and white band', 'pot_carved': 'a small carved wooden tub with two dark bands', 'pot_glazed': 'shiny glazed pottery, sea green, one soft highlight'}
PLANTP = (STY + 'ONLY the plant: NO pot, NO soil, NO ground, NO shadow. Its single stem or base rises from the exact bottom centre of the canvas and is cut off flat by the bottom edge. '
          'Lit from behind by a window: leaves facing up and back get a pale yellow-green rim light, fronts a step darker. Transparent background. The plant fills the canvas. ')
STAGE = {4: 'At its best, full and mature: ', 3: 'Half grown, the same plant with fewer leaves, buds but no open flowers yet: ', 2: 'Young: the same plant with only a few small leaves, no flowers: '}
KINDS = {
 'succulent': 'a plump blue-green echeveria rosette with pink leaf tips, a few baby rosettes and one thin stalk of small coral flowers',
 'snake': 'a snake plant: tall stiff upright sword leaves banded dark and light green with yellow edges',
 'aloe': 'an aloe vera: a spiky rosette of thick grey-green toothed leaves with one tall orange flower stalk',
 'philodendron': 'a heartleaf philodendron: glossy green heart-shaped leaves on stems trailing down both sides',
 'fern': 'a full arching green fern with curled new fronds',
 'daisy': 'a clump of white daisies with yellow middles on green stems',
 'mint': 'bushy bright green mint with small pale purple flower spikes',
 'sunflower': 'one tall sunflower, its big yellow head facing the viewer',
 'peacelily': 'a peace lily: dark glossy pointed leaves with three white hooded flowers held above them',
 'scindapsus': 'a satin pothos: matt dark green heart-shaped leaves splashed with silver, trailing over both sides',
 'rubber': 'a rubber plant: an upright stem with large thick oval very dark glossy green leaves with a burgundy underside, one red sheath at the tip',
 'prayer': 'a red prayer plant: low spreading oval leaves, green with a darker feathered middle and bright red veins, a few leaves folded upward',
 'pearls': 'string of pearls: long hanging strings of small round green beads spilling down both sides to the bottom corners',
 'lavender': 'ONE single grey-green lavender mound with many purple flower spikes, not repeated',
 'pine': 'a little bonsai pine with a bent trunk and flat pads of needles',
 'thrift': 'sea thrift: a grassy cushion with round pink flower heads on thin stems',
 'monstera': 'a monstera: three or four big split and holed deep green leaves on long stalks, one new leaf still rolled',
 'fiddle': 'a fiddle leaf fig: a slim trunk with large violin-shaped wavy bright green leaves with pale veins, like a little indoor tree',
 'paradise': 'a bird of paradise: tall paddle leaves like a small banana plant with one orange and blue crane-shaped flower',
 'moonflower': 'a twining vine with large white trumpet flowers and a faint blue glow',
 'ember': 'an ember bloom: a very dark plum-green leaved plant with flowers like glowing coals, orange and red',
 'starlily': 'a tall lily with silver-blue star-shaped flowers and a few sparkles',
 'heartwood': 'a small heartwood tree with a thick trunk and a round crown of heart-shaped leaves with pink blossom',
}
CANVAS = {4: (40, 64), 3: (40, 44), 2: (40, 24)}  # padded to 48x64 by pick11.py (4 px clear each side)
def plant_args(k, s, ref4=None):
    w, h = CANVAS[s]
    rf = [{'base64': b64('../../art/plants/' + k + '_4.png'), 'usage': 'what this kind of plant looks like (leaf shape and colours); redraw it in the new soft lo-fi style, do not copy its pixels'}]
    if ref4: rf = [{'base64': b64(ref4), 'usage': 'THIS EXACT PLANT fully grown: draw the same plant, same style and colours, only younger and smaller'}] + rf
    d = STAGE[s] + KINDS[k] + ('.' if s == 4 else '. Leave the top of the canvas empty if it is shorter.')
    return dict(description=PLANTP + d, width=w, height=h, no_background=True, seed=1, palette=PAL, reference_images=rf)
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        w = sys.argv[2:]
        if 'room' in w:
            for sd in (1, 2, 3): go(f'sill_room_s{sd}', 'create_image_pro', dict(description=ROOM, width=320, height=180, seed=sd, no_background=False, palette=PAL + ['#ff00ff'], reference_images=refs((320, 180))))
        if 'sky' in w:
            for k, d in SKIES.items(): go(k, 'create_image_pro', dict(description=SKYP + d, width=320, height=180, seed=1, no_background=False, palette=PAL))
        if 'tree' in w: go('tree', 'create_image_pro', dict(description=TREE, width=96, height=96, seed=1, no_background=True, palette=PAL, reference_images=refs((96, 96))))
        if 'pots' in w:
            for k, d in POTS.items(): go(k, 'create_image_pro', dict(description=POTP + d + '.', width=40, height=28, seed=1, no_background=True, palette=PAL))
        if 'best' in w:
            for k in KINDS: go(f'{k}_4', 'create_image_pro', plant_args(k, 4))
            go('sprout', 'create_image_pro', dict(description=PLANTP + 'A tiny seedling: two small round green seed leaves on a short pale green stem.', width=24, height=16, no_background=True, seed=1, palette=PAL))
        if 'grow' in w:
            for k in KINDS:
                for s in (3, 2): go(f'{k}_{s}', 'create_image_pro', plant_args(k, s, f'../../art/lofi/{k}_4.png'))
    elif sys.argv[1] == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
