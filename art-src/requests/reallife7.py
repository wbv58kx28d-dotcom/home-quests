# Pass 6 (2026-12-18): docs/ART-REQUESTS-REALLIFE.md section 7 (plan 24: routines, songbook, thank-yous, printables).
# python3 reallife7.py queue | fetch | pick. Run from art-src/requests. Candidates in cand/rl7/<key>/NN.png.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
from pickhome import piece
from PIL import Image
J = 'rl7_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, args):
    if key in jobs: return
    for _ in range(60):
        r = call('create_image_pro', args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/rl7/{key}'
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
KIDP = ('Cheerful pixel art picture for a 7-year-old, one clear object or tiny scene filling about 52 px of the 64 px canvas, centred, '
        'warm bright colours, storybook pixel art with soft shading, light from the upper left, outline not too dark, transparent background, no text: ')
KREF = [{'base64': b64('../../art/kid/' + n + '.png'), 'usage': 'a finished picture in this set: match its style, outline, palette, shading and how much of the canvas it fills'}
        for n in ('g-read', 'hearth', 'mygoal')]
KID = {
 'd-morning': 'a smiling sun rising over a small green hill, a rooster weathervane in front',
 'd-evening': 'a crescent moon and two stars over a cosy little window with a lit candle in it',
 'rt-bed': 'a neatly made bed with a plump pillow and a patchwork quilt',
 'rt-teeth': 'a toothbrush with a stripe of toothpaste and a sparkle',
 'rt-dress': 'a folded shirt and trousers with a pair of socks on top',
 'rt-hair': 'a wooden hairbrush and a small comb',
 'rt-breakfast': 'a bowl of porridge with a spoon and a few berries',
 'rt-bag': "a child's backpack, zipped, with a strap buckle",
 'rt-shoes': 'a pair of small boots side by side, laces tied',
 'rt-toys': 'a toy chest with a teddy bear and toy blocks tucked neatly inside',
 'rt-table': 'a plate with a fork, a knife and a cup laid out',
 'rt-plate': 'a clean plate and cup stacked by a washing-up bowl',
 'rt-bath': 'a wooden bathtub with bubbles and a yellow rubber duck',
 'rt-pj': 'folded pyjamas with a moon pattern',
 'rt-basket': 'a wicker laundry basket with a shirt sleeve hanging over the edge',
 'rt-pet': "a pet's food bowl, full, with a paw print on it",
 'rt-tomorrow': 'a backpack with a book and a lunch box next to it, ready for tomorrow',
 'rt-lights': 'a bedside candle just snuffed out, a thin curl of smoke, a sleepy moon behind',
 'song-book': 'an open songbook with a ribbon marker and music notes drifting up from the page',
 'song-learn': 'a single music note with a small green sprout leaf growing from it',
 'song-can': 'two joined music notes with a sparkle',
 'song-perf': 'a gold medal with a music note on it and a red ribbon',
 'song-practise': 'a little wooden metronome mid-swing',
 'thank': 'a sealed envelope letter with a red heart wax seal',
 'thank-given': 'an open envelope letter with a small red heart floating out of it',
 'thank-help': 'two hands, one big and one small, shaking hands',
 'thank-kind': 'a glowing golden heart held in two cupped hands',
 'thank-play': 'a white die and two game pieces',
 'thank-meal': 'a steaming bowl of stew with a spoon',
 'thank-work': 'a flexed arm with a rolled-up sleeve and a sparkle',
 # section 8 (plan 26, lessons), added 2026-12-18
 'lesson-math': 'a wooden abacus with a few bright beads pushed across, a small white chalk plus sign beside it',
 'lesson-spell': 'three wooden toy letter blocks in a row showing A, B and C, slightly tumbled',
 'lesson-read': 'an open storybook with a magnifying glass resting on the page',
 'lesson-pass': 'a round gold medal with a tick mark on it, on a short blue ribbon',
 'lesson-retry': 'a friendly owl in a scholar\'s cap holding up one wing, as if to say once more',
}
PRINTP = ('Pixel art decoration for a printed certificate on WHITE paper: clean dark outline, mostly light colours with large light areas to save ink, '
          'storybook pixel art, transparent background, no text: ')
PRINT = {
 'cert-corner': (96, 96, 'one ornate corner of a certificate border for the TOP-LEFT corner: a gold scroll curl with a small laurel leaf, the two border arms running to the right edge and down to the bottom edge'),
 'cert-seal': (96, 96, 'a round gold seal with a star in the middle and two red ribbon tails below'),
 'cert-banner': (256, 64, 'a wide parchment ribbon banner with curled ends, completely empty in the middle, filling the width'),
 'coupon-star': (48, 48, 'a bold five-pointed gold star with a dark outline'),
 'quest-scroll': (96, 96, 'a rolled-out parchment quest scroll with a feather quill beside it'),
 'chart-sun-moon': (96, 48, 'a smiling sun on the left and a crescent moon on the right joined by a dotted arc'),
}
PICK = {  # key: (index, 'main')
 'd-morning': (2,), 'd-evening': (2,), 'rt-bed': (0,), 'rt-teeth': (0,), 'rt-dress': (0,), 'rt-hair': (4,),
 'rt-breakfast': (0,), 'rt-bag': (1,), 'rt-shoes': (2,), 'rt-toys': (1,), 'rt-table': (0,), 'rt-bath': (0,),
 'rt-plate': (1,), 'rt-pj': (0,), 'rt-basket': (0,), 'rt-pet': (1,), 'rt-tomorrow': (1,), 'rt-lights': (0,),
 'song-book': (0,), 'song-learn': (3,), 'song-can': (0,), 'song-perf': (0,), 'song-practise': (0,),
 'thank': (3,), 'thank-given': (2,), 'thank-help': (5,),
 'thank-kind': (0,), 'thank-play': (0,), 'thank-meal': (0,), 'thank-work': (0,),
 'lesson-math': (0,), 'lesson-spell': (0,), 'lesson-read': (0,), 'lesson-pass': (0,), 'lesson-retry': (0,),
 'cert-corner': (1,), 'cert-seal': (0,), 'cert-banner': (0,), 'coupon-star': (4,), 'quest-scroll': (0,), 'chart-sun-moon': (0,),
}
if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'queue':
        for k, d in KID.items():
            go(k, dict(description=KIDP + d, width=64, height=64, no_background=True, seed=1, reference_images=KREF))
        for k, (w, h, d) in PRINT.items():
            go(k, dict(description=PRINTP + d, width=w, height=h, no_background=True, seed=1, reference_images=KREF[:1]))
    elif cmd == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
    elif cmd == 'pick':
        os.makedirs('../../art/print', exist_ok=True)
        for k, (i, *m) in PICK.items():
            if k in PRINT: w, h, _ = PRINT[k]; out = f'../../art/print/{k}.png'
            else: w, h = 64, 64; out = f'../../art/kid/{k}.png'
            kind = 'wall'  # centred
            if k == 'cert-corner':  # corner piece stays at the top-left
                im = Image.open(f'cand/rl7/{k}/{i:02d}.png').convert('RGBA'); im.save(out)
            else: piece(f'cand/rl7/{k}/{i:02d}.png', kind, (w, h), 'main' in m).save(out)
            print('wrote', out)
