# docs/ART-REQUESTS-HOME-ISO-TRIAL.md: the home's first check in a 2:1 isometric view (5 images, a trial).
# python3 isotrial.py queue | fetch. Run from art-src/requests. Candidates in cand/home/iso/<key>/NN.png.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
import home
from home import call, b64, ctx
from PIL import Image
J = 'iso_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?(?:job_id|room_id)"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = [tool, m.group(1)]; json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:800], flush=True); return
ISO = ('Classic 2:1 isometric pixel art (every edge runs 2 pixels across for 1 pixel down, uprights vertical, no vanishing point), '
       'storybook pixel art with soft shading, warm wood, dark outline, light from the upper left, no text. ')
PIECE = ' Transparent background, no floor, no drawn ground shadow; the lowest corner of its footprint at the bottom centre of the canvas.'
REF = [{'base64': b64('../../art/town/kitchen.png'), 'usage': 'art style, palette, outline and shading of the wooden furniture'},
       {'base64': b64(Image.open('../../art/heroes.png').convert('RGBA').crop((0, 0, 48, 76))), 'usage': 'pixel scale only: this hero is 76 px tall and stands in the same room'}]
PIECES = {
 'bed_plain': (96, 96, 'A simple wooden bed with a straw-coloured blanket and one white pillow, covering 2 by 4 isometric floor tiles, the headboard at the upper left and its length running down to the right.'),
 'table_plain': (64, 64, 'A plain square wooden table with a bare top and four legs, covering 2 by 2 isometric floor tiles.'),
 'chair_plain': (48, 48, 'A plain wooden chair with a ladder back, covering 1 isometric floor tile, its back toward the upper right so it faces down-left toward the viewer.'),
 'wall_picture': (48, 48, 'A small framed painting of green hills, drawn skewed to hang flat on the LEFT wall of an isometric room: its top and bottom edges run up to the right at 2:1, its sides vertical.'),
}
ROOM = ('An isometric cottage room seen from the corner: two back walls meeting in the middle of the picture and a diamond floor of honey-coloured floorboards, '
        'the floor 8 tiles along the right-hand wall and 6 along the left-hand wall, centred. Walls of cream plaster with a dark timber beam along the top. '
        'A plank door at the near end of the left wall, one four-pane window with daylight in the right wall. The room is completely EMPTY: no furniture, no rug, nothing on the walls. '
        'Plain flat dark background (#2e2b33) outside the room.')
def fetch(key):
    tool, jid = jobs[key]; out = f'cand/home/iso/{key}'
    if os.path.exists(f'{out}/done'): return True
    if tool == 'create_room':
        r = call('get_room', {'room_id': jid})['result']['content']; st = ' '.join(c['text'] for c in r if c['type'] == 'text')
        urls = re.findall(r'https://\S+?\.png', st)
        if not urls:
            if 'fail' in st.lower(): print(key, st[:400])
            return False
        os.makedirs(out, exist_ok=True)
        for i, u in enumerate(urls[:4]):
            open(f'{out}/{i:02d}.png', 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'Authorization': 'Bearer dummy'}), context=ctx, timeout=120).read())
        open(f'{out}/done', 'w').write(st[:3000]); return True
    home.jobs[key] = jid; ok = home.fetch(key)
    if ok:
        os.makedirs('cand/home/iso', exist_ok=True); os.replace(f'cand/home/{key}', out)
    return ok
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        go('room_main_pro', 'create_image_pro', dict(description=ISO + ROOM, width=384, height=216, no_background=False, seed=1,
           reference_images=[{'base64': b64('../../art/town/kitchen.png'), 'usage': 'art style, palette, warmth and pixel scale only (not the view or the furniture)'}]))
        go('room_main_room', 'create_room', dict(theme='An empty cottage room with honey-coloured floorboards and cream plaster walls with a dark timber beam along the top, no furniture at all.',
           doors=[{'side': 'w', 'col': 0, 'row': 3}], view='isometric', tile_size=32))
        for k, (w, h, p) in PIECES.items():
            go(f'{k}_pro', 'create_image_pro', dict(description=ISO + p + PIECE, width=w, height=h, no_background=True, seed=1, reference_images=REF))
            go(f'{k}_pixflux', 'create_image_pixflux', dict(description='isometric ' + p + PIECE, width=w, height=h, no_background=True, isometric=True,
               outline='single color black outline', shading='medium shading', detail='medium detail'))
    else:
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
