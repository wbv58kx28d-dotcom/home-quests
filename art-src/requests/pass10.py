# Pass 10 (2026-12-20): the My plants screen (docs/ART-REQUESTS-NURSERY.md section 6) and the seasonal festivals
# (docs/ART-REQUESTS-SEASONS.md). python3 pass10.py queue <walls|boards|window|floor|hanger|badges|deco|edits> | fetch.
# Opaque pictures (walls, floor) need no_background=False said outright: left out, Pro cuts a background away.
# Run from art-src/requests. Candidates in cand/p10/<key>/NN.png. Picks in pick10.py.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
J = 'p10_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower() or 'concurrent' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/p10/{key}'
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

FRONT = ('Storybook pixel art with soft shading, seen from the front and a little above (not isometric, no perspective lines), '
         'light from the upper left in front of the wall, clean pixels at the scale of a 32 px wide flower pot, no text. ')
POT = [{'base64': b64('../../art/plants/pot_clay.png'), 'usage': 'pixel scale and camera only (a 32 px wide pot): do not draw any pot'}]
WALLP = FRONT + ('A bare inside wall filling the WHOLE canvas edge to edge, fully opaque, nothing on it at all: no shelves, no plants, no pictures, '
                 'no nails, no cracks, no floor, no window frame. Gentle, quiet texture so things in front of it read clearly. ')
WALLS = {
 'wall_evening': 'Warm orange plaster lit by late evening sun. A darker dusky mauve shade falls across the upper right corner with a soft diagonal edge running from the top middle down to the right side.',
 'wall_morning': 'Pale cream plaster with the soft slanted light of a four-pane window thrown across it: four soft bright rectangles in a slanted grid, very gentle.',
 'wall_sage': 'Sage green upright wooden board panelling, each board about 22 px wide with thin dark seams between, a soft band of light down the left side.',
}
BOARDP = FRONT + ('A plain wooden wall shelf board seen from the front and a little above, filling the FULL width of the canvas from the left edge to the right edge, transparent background, '
                  'no pots, no plants, no shadow on the wall. From the top: the flat top face of the board (about 9 px, its back edge slightly darker), '
                  'then the front edge of the board (about 6 px, a light upper line and a dark lower line), then small wooden brackets underneath reaching down to the bottom. ')
BOARDS = {'board_3': (168, 'warm walnut wood with grain along its length, two brackets under it, one near each end'),
          'board_2': (116, 'warm walnut wood with grain along its length, two brackets under it, one near each end'),
          'board_1': (64, 'warm walnut wood with grain along its length, ONE bracket under the middle')}
WINP = FRONT + ('A cozy wooden window with four panes seen straight from the front, transparent background outside the frame, no plants, no pots, no curtains. '
                'The frame fills the width except a little margin at each side and starts at the very top of the canvas. Underneath it a deep wooden window sill '
                'running the FULL width of the canvas, its flat top face and front edge drawn like a shelf board, near the bottom of the canvas. ')
WINS = {'window': 'Through the glass: a warm simple evening sky, peach and soft orange, over soft far purple hills, with a pale low sun.'}
FLOORP = FRONT + ('A strip filling the whole canvas: along the top a plain painted skirting board, below it warm wooden floorboards seen from the front and a little above, '
                  'running left to right, fully opaque, nothing standing on it.')
HANGP = FRONT + ('A knotted macrame cord plant hanger, cream cotton cords, seen from the front, transparent background, NO pot in it: a small metal ceiling hook at the top centre, '
                 'a ring under it, four cords coming down and spreading, knotted in the middle, and at the bottom the cords gathering into an EMPTY cradle with a tassel below.')
CURTP = FRONT + ('ONLY a pair of short gathered cream linen curtains hanging from a thin wooden rail across the very top of the canvas, each curtain tied back to its side '
                 'with a little band, the whole middle of the canvas EMPTY and transparent, no window, no wall, transparent background.')
BADGEP = ('Game keepsake badge, 64x64 pixel art: a round medal or rosette she would be proud to pin on, about 52 px across, centred, storybook pixel art with soft shading, '
          'dark outline, light from the upper left, transparent background, no text, no letters: ')
BADGES = {
 'badge_frostfire': 'a round medal with a white snowflake over a small warm orange flame, on a blue and orange ribbon',
 'badge_blossom': 'a rosette of pink blossom petals around a little green sprout in the middle, on a pink ribbon',
 'badge_midsummer': 'a round gold medal with a glowing paper lantern and a tiny sun, on a gold ribbon',
 'badge_harvest': 'a round medal with a smiling orange pumpkin under a big orange moon, on a russet ribbon',
}
DECOP = ('Top-down three-quarter view pixel art decorations for a village square on a fantasy world map, same view and pixel scale as the reference town sprites, '
         'transparent background, no buildings, no ground texture, no people, no text. The whole MIDDLE of the canvas is EMPTY and transparent; '
         'all the pieces stand around the four edges: wooden posts at the corners with things strung between them, and small things on the ground at the edges. '
         'Lanterns are drawn unlit, with no glow. ')
DECOS = {
 'deco_frostfire': 'strings of small warm-coloured lanterns hung between four wooden posts around the square, snow on top of the posts, a little unlit bonfire log pile in a stone ring at one edge',
 'deco_blossom': 'garlands of pink and white blossom strung between four wooden posts, a few flower pots at the edges, a small maypole with coloured ribbons at one edge',
 'deco_midsummer': 'round paper lanterns in yellow, orange and red on strings between four wooden posts, a checked picnic blanket at one edge',
 'deco_harvest': 'pumpkins and a small haystack at the corners, a string of autumn leaves and small lanterns between four wooden posts, a basket of red apples',
}
SPR = [{'base64': b64('../sprites/' + n + '.png'), 'usage': 'the map view, outline and pixel scale to match exactly'} for n in ('anvil_1', 'boat_1')]
IREF = [{'base64': b64('../../art/icons/' + n + '.png'), 'usage': 'a finished icon in this set: outline weight and shading'} for n in ('laurel', 'shield')]
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        w = sys.argv[2:]
        if 'walls' in w:
            for k, d in WALLS.items():
                for sd in (1, 2): go(f'{k}_n{sd}', 'create_image_pro', dict(description=WALLP + d, width=192, height=256, seed=sd, no_background=False, reference_images=POT))
        if 'boards' in w:
            for k, (wd, d) in BOARDS.items(): go(k, 'create_image_pro', dict(description=BOARDP + d + '.', width=wd, height=32, no_background=True, seed=1, reference_images=POT))
        if 'window' in w:
            for k, d in WINS.items(): go(k, 'create_image_pro', dict(description=WINP + d, width=112, height=120, no_background=True, seed=1, reference_images=POT))
            go('window_curtain', 'create_image_pro', dict(description=CURTP, width=112, height=120, no_background=True, seed=1))
        if 'floor' in w:
            for sd in (1, 2, 3): go(f'floor_n{sd}', 'create_image_pro', dict(description=FLOORP, width=192, height=24, seed=sd, no_background=False, reference_images=POT))
        if 'hanger' in w: go('hanger', 'create_image_pro', dict(description=HANGP, width=32, height=72, no_background=True, seed=1, reference_images=POT))
        if 'badges' in w:
            for k, d in BADGES.items(): go(k, 'create_image_pro', dict(description=BADGEP + d + '.', width=64, height=64, no_background=True, seed=1, reference_images=IREF))
        if 'deco' in w:
            for k, d in DECOS.items(): go(k, 'create_image_pro', dict(description=DECOP + d + '.', width=160, height=128, no_background=True, seed=1, reference_images=SPR))
    elif sys.argv[1] == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
