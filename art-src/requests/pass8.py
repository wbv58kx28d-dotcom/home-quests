# Pass 8 (2026-12-19): the storybook (docs/ART-REQUESTS-STORYBOOK.md), quest types (docs/ART-REQUESTS-UI.md "Quest types")
# and the nine new home keepsakes (docs/ART-REQUESTS-HOME.md section 4b).
# python3 pass8.py queue <group...> | fetch. Groups: book, qt, rw, home, edits (needs home picked first).
# Run from art-src/requests. Candidates in cand/p8/<key>/NN.png. Picks in pick8.py.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
J = 'p8_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower() or 'concurrent' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/p8/{key}'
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
# Vignettes sit on cream paper and print on white: light colours, ink-light.
BOOKP = KIDP.replace('warm bright colours', 'light, airy colours with no large dark areas (it sits on cream paper and is printed)')
BOOK = {
 'kind': 'two small hands holding a red heart, with a broom leaning behind them',
 'wise': 'an open book with a tiny brown owl sitting on the pages',
 'brave': 'a small round wooden shield with a wooden toy sword crossed behind it',
 'strong': 'a winding path over a green hill with a brown walking boot in front',
 'explorer': 'a rolled parchment map with a brass compass lying on top',
 'cook': 'a little frying pan with a golden pancake flipping up out of it',
 'bard': 'a wooden lute with two music notes floating up',
 'clever': 'a small open toolbox with a gear and a pencil sticking out',
 'busy': 'a yellow shooting star with a sparkly tail over a small green hill',
 'storybook': 'a closed red storybook with a gold star on the cover and a ribbon bookmark hanging out of the pages',
}
QT = {
 'qt-daily': 'a sun rising over a small calendar page',
 'qt-fest': 'a string of colourful festival flags with a glowing paper lantern',
 'qt-rep': 'a broom with two curved arrows circling around it',
 'qt-chain': 'three linked parchment scroll pieces in a row, the last ending in a small skull badge',
 'qt-path': 'a winding trail leading up to a red banner on a green hill',
 'qt-offer': 'a sealed letter with a red wax seal and a feather quill',
 'qt-battle': 'two crossed swords over a round shield',
}
RWP = ('Tiny bold game UI icon, 32x32 pixel art, ONE simple chunky shape that fills the canvas and reads at 20 pixels, thick dark outline, '
       'flat bright colour with one highlight, no fine detail, transparent background, no text: ')
IREF = [{'base64': b64('../../art/icons/' + n + '.png'), 'usage': 'a finished icon in this set: match its outline weight, shading and how it fills the canvas'}
        for n in ('coin', 'boots', 'shield')]
RW = {
 'rw_star': 'one gold five-pointed star',
 'rw_xp': 'one bright green upward arrow chevron',
 'rw_ap': 'one brown walking boot seen from the side',
 'rw_gold': 'one gold coin',
 'rw_gear': 'a short sword crossed over a round shield',
 'rw_abil': 'one glowing purple magic spark rune',
 'rw_pet': 'one light blue paw print',
}
MISC = {
 'newchapter': ('create_image_pro', dict(description='Pixel art: a little curled paper ribbon banner, bright yellow, completely EMPTY with no writing, wide and short, its curled ends tucked behind, '
                'filling the whole width of the canvas, storybook pixel art, dark outline, transparent background, no text.', width=64, height=32, no_background=True, seed=1, reference_images=KREF[:1])),
 'book-frame': ('create_image_pro', dict(description='Pixel art page border for a printed storybook cover on WHITE paper: a thin square frame running round all four edges of the canvas, '
                'made of thin green vines with small leaves, a small gold star in each of the four corners, the whole middle completely EMPTY and transparent, '
                'ink-light: thin lines, light colours, symmetrical, transparent background, no text.', width=256, height=256, no_background=True, seed=1)),
}
# Home keepsakes (section 4b), isometric, drawn against the trial set like isohome.py.
from isohome import REF as HREF, ISO, WALL, FREE
HOME = {
 'lesson_medals_1': (48, 48, 'wall', 'A small wooden board with three brass hooks in a row. ONE round gold medal on a blue ribbon hangs on the first hook; the other two hooks are empty. A tiny sparkle.'),
 'path_banner_knight': (48, 48, 'wall', 'A cloth banner hanging from a short wooden rod, swallow-tailed at the bottom, deep red with a small silver shield on it.'),
 'music_stand': (48, 80, 'free', 'A slim wooden music stand on three legs holding an open sheet of music, one gold music note sparkling above it, 1 tile.'),
 'routine_chart': (48, 48, 'wall', 'A small wooden-framed chart: a smiling yellow sun on the top half and a sleepy crescent moon on the bottom half, a row of tiny green ticks beside each.'),
 'reading_lamp': (32, 32, 'free', 'A small brass table reading lamp with a warm glowing shade and a tiny closed book lying beside its foot.'),
}
EDITS = {  # key: (source picked file, edit prompt)
 'lesson_medals_2': ('lesson_medals_1', 'The same wooden board with TWO medals now: the gold medal on the blue ribbon on the first hook and a gold medal on a green ribbon on the second hook; the third hook stays empty. Same board, same size, same place on the canvas.'),
 'lesson_medals_3': ('lesson_medals_1', 'The same wooden board with THREE medals now: gold medals on a blue ribbon, a green ribbon and a red ribbon, one on each hook. Same board, same size, same place on the canvas.'),
 'path_banner_ranger': ('path_banner_knight', 'The same banner recoloured forest green, with a small gold leaf on it in place of the shield. Same rod, shape, size and place on the canvas.'),
 'path_banner_mage': ('path_banner_knight', 'The same banner recoloured royal blue, with a small silver star on it in place of the shield. Same rod, shape, size and place on the canvas.'),
}
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        what = sys.argv[2:]
        if 'book' in what:
            for k, d in BOOK.items(): go(k, 'create_image_pro', dict(description=BOOKP + d, width=64, height=64, no_background=True, seed=1, reference_images=KREF))
            for k, (t, a) in MISC.items(): go(k, t, a)
        if 'qt' in what:
            for k, d in QT.items(): go(k, 'create_image_pro', dict(description=KIDP + d, width=64, height=64, no_background=True, seed=1, reference_images=KREF))
        if 'rw' in what:
            for k, d in RW.items(): go(k, 'create_image_pro', dict(description=RWP + d, width=32, height=32, no_background=True, seed=1, reference_images=IREF))
        if 'home' in what:
            for k, (w, h, kind, p) in HOME.items():
                go(k, 'create_image_pro', dict(description=ISO + p + (WALL if kind == 'wall' else FREE), width=w, height=h, no_background=True, seed=1, reference_images=HREF))
        if 'edits' in what:
            for k, (src, d) in EDITS.items():
                for sd in (1, 2): go(f'{k}_e{sd}', 'edit_image_pro_flash', dict(image_base64=b64(f'../../art/home/{src}.png'), description=d, seed=sd, no_background=True))
    else:
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
