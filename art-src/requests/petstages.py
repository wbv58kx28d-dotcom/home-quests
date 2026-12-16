# Pet stages 0, 1, 2 and 4 derived from Josh's picked Grown sprite with Pixel Lab's image edit, so each
# kind stays the same animal (art-src/pets/README.md step 2). Two takes each, into cand/pet/<kind>_<stage>_e<seed>.png.
# Run from art-src/requests: python3 petstages.py dragon cand/pet/dragon_3_s1.png
import sys, os, re, io, json, base64, time
sys.path.insert(0, '..')
from pl import call
from PIL import Image
KEEP = (' Keep the same creature: the same bright orange, cream and teal colours in the same places, the same face and markings, '
        'the same outline and shading, three-quarter view facing right, feet on the ground near the bottom of the canvas, transparent background.')
STAGES = {
 'dragon': {0: 'Turn it into a large speckled dragon egg in a small nest of straw with a faint warm glow: the egg orange with teal speckles, about 28 px tall.',
            1: 'Turn it into a baby dragon about 36 px tall: big head, huge eyes, stubby wings and tail, sitting.',
            2: 'Turn it into a young dragon about 48 px tall: longer neck, small horns, wings half grown, standing.',
            4: 'Turn it into an elder dragon about 76 px tall filling the canvas: larger horns, wings part spread, long whiskers, calm and wise.'},
 'wolf': {0: 'Turn it into a shy wolf pup peeking out of a brown hollow log, only its face and front paws showing, about 28 px tall.',
          1: 'Turn it into a wolf pup about 36 px tall: round, fluffy, oversized paws, sitting with its head tilted.',
          2: 'Turn it into a young wolf about 48 px tall: lanky legs, big ears, alert, standing.',
          4: 'Turn it into an elder wolf about 76 px tall filling the canvas: thick mane-like ruff, a noble face, larger and broader.'},
 'cat': {0: 'Turn it into a shy kitten peeking out of a wicker basket, only its eyes and ears showing, about 28 px tall.',
         1: 'Turn it into a tiny round kitten about 36 px tall, tail straight up, sitting.',
         2: 'Turn it into a young cat about 48 px tall: slim, long tail, in a playful crouch.',
         4: 'Turn it into an elder cat about 76 px tall filling the canvas: large and fluffy like a forest cat, ear tufts, a regal sit.'},
}
def b64(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
def queue(src, desc, seed):
    for _ in range(60):
        r = call('edit_image_pro_flash', dict(image_base64=b64(src), description=desc, seed=seed, no_background=True))
        t = r.get('result', r).get('content', [{}])[0].get('text', json.dumps(r))
        m = re.search(r'"?job_id"?:\s*"?([0-9a-f-]{36})', t)
        if m: return m.group(1)
        print('retry', t[:120]); time.sleep(20)
if __name__ == '__main__':
    kind, pick = sys.argv[1], sys.argv[2]
    src = Image.open(pick).convert('RGBA'); jobs = {}
    for st, d in STAGES[kind].items():
        for seed in (1, 2): jobs[f'{kind}_{st}_e{seed}'] = queue(src, d + KEEP, seed); print('queued', kind, st, seed)
    while jobs:
        time.sleep(15)
        for k, jid in list(jobs.items()):
            r = call('get_image', dict(job_id=jid))['result']['content']
            img = [c for c in r if c['type'] == 'image']
            if img:
                Image.open(io.BytesIO(base64.b64decode(img[0]['data']))).save(f'cand/pet/{k}.png'); del jobs[k]; print('got', k)
            elif 'fail' in ' '.join(c.get('text', '') for c in r).lower(): print('FAILED', k); del jobs[k]
