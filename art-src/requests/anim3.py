# Pass 3: animated strips (pet battle effects, level-up burst) and the star jar fills.
# python3 anim3.py queue | fetch. Run from art-src/requests. Frames go to cand/anim/<key>/NN.png.
import sys, os, re, json, base64, time, urllib.request, ssl
sys.path.insert(0, '..')
from pl import call
J = 'anim3_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
ctx = ssl.create_default_context(cafile=os.path.expanduser('~/.ccr/ca-bundle.crt'))
b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
def go(key, tool, args):
    if key in jobs: return
    while True:
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'concurrent' in t or 'rate limit' in t: time.sleep(15); continue
        print(key, 'FAIL', t[:400], flush=True); return
def fetch(key):
    out = f'cand/anim/{key}'
    if os.path.exists(f'{out}/done'): return True
    r = call('get_image', {'job_id': jobs[key]})['result']['content']
    st = [c['text'] for c in r if c['type'] == 'text'][0]
    if 'completed' not in st:
        if 'fail' in st.lower(): print(key, st[:300])
        return False
    m = re.search(r'frames: (\d+)', st); n = int(m.group(1)) if m else len([c for c in r if c['type'] == 'image'])
    os.makedirs(out, exist_ok=True)
    for i in range(max(n, 1)):
        req = urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{jobs[key]}/download?index={i}', headers={'Authorization': 'Bearer dummy'})
        open(f'{out}/{i:02d}.png', 'wb').write(urllib.request.urlopen(req, context=ctx, timeout=120).read())
    open(f'{out}/done', 'w').write(st[:1500]); return True
FX = {'fx_ember': ('cand/fx/fx_ember_s1.png', 6, 'the fireball flies from the left side to the right side of the frame and bursts into small sparks that fade'),
      'fx_guard': ('cand/fx/fx_guard_s1.png', 4, 'the glowing paw-print shield pops up bigger, shimmers, then fades away'),
      'fx_distract': ('cand/fx/fx_distract_s1.png', 6, 'the ball of yarn bounces across from left to right, the two little stars twinkle around it'),
      'levelup': ('cand/fx/levelup_s2.png', 6, 'the burst of gold stars opens outward to the edges of the frame and fades away')}
JAR = {'jar_0': 'Make the jar completely empty: no stars inside, the cork lid sitting closed on top, no sparkles. Keep the same jar, same size and same place on the canvas.',
       'jar_1': 'Fill the jar only a third of the way with golden stars, the cork lid sitting closed on top, no sparkles, no glow. Keep the same jar, same size and same place on the canvas.',
       'jar_2': 'Fill the jar two thirds of the way with golden stars, the cork lid sitting closed on top, a soft glow. Keep the same jar, same size and same place on the canvas.'}
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        for k, (src, n, d) in FX.items():
            for seed in (1, 2):
                go(f'{k}_s{seed}', 'animate_image', dict(first_frame_base64=b64(src), action=d, frame_count=n, seed=seed, no_background=True))
        for k, d in JAR.items():
            for seed in (1, 2):
                go(f'{k}_e{seed}', 'edit_image_pro_flash', dict(image_base64=b64('cand/jar/jar_3_s1.png'), description=d, seed=seed, no_background=True))
    else:
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting')
REDO = {'jar_0_r': ('cand/anim/jar_1_e1/00.png', 'Remove all the stars: the jar is completely empty, clear see-through glass with only a light glass outline and highlights, transparent inside so the background shows through. Same jar, same lid, same size and place.'),
        'jar_2_r': ('cand/anim/jar_1_e1/00.png', 'Add more golden stars so the jar is filled two thirds of the way up, a soft warm glow, lid still closed. Same jar, same size and place.'),
        'wish-yes_r': ('cand/goal/wish_s1.png', 'The gift box is now open: its lid lifted off to the side, ribbon loose, and one big shining gold star rising up out of the open box. Same gift, same colours.')}
if __name__ == '__main__' and sys.argv[1] == 'redo':
    for k, (src, d) in REDO.items():
        for seed in (1, 2):
            go(f'{k}{seed}', 'edit_image_pro_flash', dict(image_base64=b64(src), description=d, seed=seed, no_background=True))
