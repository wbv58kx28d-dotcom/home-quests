# Step 7: 8-frame idle loops (PixMiniMax) from each stage 1-4 sprite, loop pinned back to the still.
# Run from art-src: python3 pets/idle.py queue | fetch. Raw frames go to pets/idle_raw/<key>/NN.png.
import sys, os, re, json, base64, time, urllib.request, ssl
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from pl import call
J = 'pets/idle_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
ctx = ssl.create_default_context(cafile=os.path.expanduser('~/.ccr/ca-bundle.crt'))
b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
SUBJ = {'dragon': 'a small pet dragon with bright orange scales, cream belly, teal eyes and horns',
        'wolf': 'a pet wolf with a bright orange coat, cream muzzle and paws, teal eyes and a teal collar',
        'cat': 'a pet cat with a bright orange coat, cream muzzle and paws, teal eyes and a teal collar'}
MOVE = {'dragon': 'gentle idle loop: breathing, the folded wings shuffle slightly, one blink, the tail sways a little; stays in place, feet planted, returns to the starting pose',
        'wolf': 'gentle idle loop: breathing, one ear flicks, the tail wags, one blink; stays in place, feet planted, returns to the starting pose',
        'cat': 'gentle idle loop: breathing, the tail tip curls, one slow blink; stays in place, paws planted, returns to the starting pose'}
ELDER = {'dragon': ', the whiskers sway'}
def go(key, args):
    if key in jobs: return
    while True:
        r = call('animate_image_pixminimax', args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'concurrent' in t or 'busy' in t.lower() or 'rate limit' in t: time.sleep(15); continue
        print(key, 'FAIL', t[:400], flush=True); return
RAW = 'pets/idle_raw'
def fetch(key):
    out = f'{RAW}/{key}'
    if os.path.exists(f'{out}/done'): return True
    r = call('get_image', {'job_id': jobs[key]})['result']['content']
    st = [c['text'] for c in r if c['type'] == 'text'][0]
    if 'completed' not in st:
        if 'fail' in st.lower(): print(key, st[:300])
        return False
    m = re.search(r'frames: (\d+)', st); n = int(m.group(1)) if m else len([c for c in r if c['type'] == 'image'])
    os.makedirs(out, exist_ok=True)
    for i in range(n):
        req = urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{jobs[key]}/download?index={i}', headers={'Authorization': 'Bearer dummy'})
        open(f'{out}/{i:02d}.png', 'wb').write(urllib.request.urlopen(req, context=ctx, timeout=120).read())
    open(f'{out}/done', 'w').write(st[:1500]); return True
if __name__ == '__main__':
    seeds = [int(s) for s in sys.argv[2:]] or [1]
    for k in ('dragon', 'wolf', 'cat'):
        for s in (1, 2, 3, 4):
            for seed in seeds:
                key = f'{k}_{s}_s{seed}'
                if sys.argv[1] == 'queue':
                    f = f'pets/{k}_{s}.png'
                    go(key, dict(first_frame_base64=b64(f), last_frame_base64=b64(f), frame_count=8, seed=seed, no_background=True,
                       description=MOVE[k] + (ELDER.get(k, '') if s == 4 else ''), subject_description=SUBJ[k],
                       initial_pose='standing or sitting still in three-quarter view facing right', direction='east', view='side'))
                else: print(key, 'ok' if fetch(key) else 'waiting')
