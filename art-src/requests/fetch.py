# Download finished jobs from jobs.json into cand/<key>.png. Run from art-src/requests.
import sys, os, json, base64, io
sys.path.insert(0, '..')
from pl import call
from PIL import Image
jobs = json.load(open('jobs.json'))
left = 0
for k, jid in jobs.items():
    out = f'cand/{k}.png'
    if os.path.exists(out): continue
    os.makedirs(os.path.dirname(out), exist_ok=True)
    r = call('get_image', dict(job_id=jid)).get('result', {}).get('content', [])
    st = ' '.join(c['text'] for c in r if c['type'] == 'text'); im = [c for c in r if c['type'] == 'image']
    if im: Image.open(io.BytesIO(base64.b64decode(im[0]['data']))).save(out); print('got', k)
    elif 'fail' in st.lower(): print('FAILED', k, st[:200])
    else: left += 1
print(sum(os.path.exists(f'cand/{k}.png') for k in jobs), '/', len(jobs), 'done;', left, 'still running')
