import sys, os, json, base64, io, time
sys.path.insert(0, '..')
from pl import call
from PIL import Image
jobs = json.load(open('jobs.json')); os.makedirs('raw', exist_ok=True)
for k, jid in jobs.items():
    if os.path.exists(f'raw/{k}.png'): continue
    r = call('get_image', dict(job_id=jid))['result']['content']
    st = [c['text'] for c in r if c['type'] == 'text'][0]; img = [c for c in r if c['type'] == 'image']
    if img: Image.open(io.BytesIO(base64.b64decode(img[0]['data']))).save(f'raw/{k}.png'); print('got', k)
    elif 'fail' in st.lower(): print('FAILED', k, st[:200])
print(sum(os.path.exists(f'raw/{k}.png') for k in jobs), '/', len(jobs))
