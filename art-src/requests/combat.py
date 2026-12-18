# Pass 6b (2026-12-18): docs/ART-REQUESTS-COMBAT.md sections 1, 2, 3, 4 and 6 (class battles: icons and hit effects).
# python3 combat.py queue icons|fx1|fx2 | fetch | pick. Run from art-src/requests. Candidates in cand/combat/<key>/NN.png.
# Icons: create_image_pro (25 takes at 48 px, 64 at 24). Effects: a key frame with create_image_pro, then animate_image
# (6 frames, in place) from the chosen key frame; pick lays the frames out as an 80x80 strip like art/pets/fx_ember.png.
import sys, os, re, json, time, urllib.request
sys.path.insert(0, '.')
from home import call, b64, ctx
from pickhome import piece
from PIL import Image
J = 'combat_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def go(key, tool, args):
    if key in jobs: return
    for _ in range(60):
        r = call(tool, args); c = r.get('result', {}).get('content', [{}]); t = c[0].get('text', '') if c else json.dumps(r)[:400]
        m = re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})', t)
        if m: jobs[key] = m.group(1); json.dump(jobs, open(J, 'w'), indent=0); print('queued', key, flush=True); return
        if 'limit' in t.lower(): time.sleep(20); continue
        print(key, 'FAIL', t[:600], flush=True); return
def fetch(key):
    out = f'cand/combat/{key}'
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
ICON = ('Fantasy RPG game icon, single object centred with about 3 px clear on each side, bold simple silhouette that reads at 18 px on a dark panel, '
        'dark outline, storybook pixel art with soft shading, light from the upper left, transparent background, no text: ')
IREF = [{'base64': b64('../../art/icons/' + n + '.png'), 'usage': 'a finished icon in this set: match its outline weight, palette, shading and how much of the canvas it fills'}
        for n in ('sword', 'pouch', 'potion')]
ICONS = {  # file name in art/icons: (size, prompt)
 'el_fire': (48, 'a single bright orange-red flame with a small spark'),
 'el_leaf': (48, 'one broad green leaf with a curled stem'),
 'el_water': (48, 'a round blue water drop with a white glint'),
 'el_stone': (48, 'a chunky grey-brown rock with one crack'),
 'el_storm': (48, 'a yellow lightning bolt under a small dark storm cloud'),
 'el_light': (48, 'a soft golden sun-star with short rays'),
 'el_shadow': (48, 'a violet crescent moon with a wisp of dark mist'),
 'el_mend': (48, 'a pale green heart with a small sparkle'),
 'bow': (48, 'a plain pale wooden short bow, strung, diagonal'),
 'longbow': (48, 'a taller dark yew wood longbow with a wrapped leather grip, strung, diagonal'),
 'starbow': (48, 'an elegant bow with a glowing pale blue string and small star studs, diagonal'),
 'staff': (48, 'a plain wooden staff with a knot at the top, diagonal'),
 'oakstaff': (48, 'a carved oak staff holding a small blue crystal at its head, diagonal'),
 'runestaff': (48, 'a dark staff with glowing runes and a floating gold star at its head, diagonal'),
 'class_knight': (48, 'a small heater shield badge with a sword across it'),
 'class_ranger': (48, 'a small heater shield badge with a bow and arrow on it'),
 'class_mage': (48, 'a small heater shield badge with a staff and a star on it'),
 'p_wolf': (48, 'a rolled silver-grey fur pelt'),
 'p_boar': (48, 'one curved ivory boar tusk'),
 'p_goblin': (48, 'a dented brass belt buckle'),
 'p_spider': (48, 'a wooden spool of shining white thread'),
 'p_treant': (48, 'a small piece of wood with a glowing amber core'),
 'p_bandit': (48, 'a tin badge with a crossed-out crown on it'),
 'p_crab': (48, 'a red-orange crab shell plate'),
 'p_pirate': (48, 'a gold coin with a tiny anchor stamped on it'),
 'p_gnoll': (48, 'a bone-and-bead charm on a cord'),
 'p_harpy': (48, 'a long teal feather with a purple tip'),
 'p_golem': (48, 'a round stone with a glowing blue centre'),
 'p_troll': (48, 'a clump of thick green moss with tiny mushrooms'),
 'p_imp': (48, 'a small coal glowing orange'),
 'p_salamander': (48, 'a black reptile scale with glowing orange edges'),
 'p_wyvern': (48, 'a pale blue icy dragon scale'),
 'p_wraith': (48, 'a small swirl of pale light inside a glass vial'),
 'focus_on': (24, 'a small shining gold gem'),
 'focus_off': (24, 'an empty dark gem socket, a round dark hole in a grey setting'),
 'windup': (48, 'a red-orange exclamation mark burst, jagged spiky outline'),
 'hunt': (48, 'a wooden signpost with a paw print on it'),
 'bounty': (48, 'a parchment wanted poster with a monster silhouette and a star'),
}
FX = {  # file in art/battle: (key frame prompt, how it moves)
 'fx_fire': ('a bright burst of orange flame', 'the flame bursts outward, flickers and fades to embers'),
 'fx_leaf': ('a swirl of green leaves', 'the leaves spin round in a swirl and scatter outward, fading'),
 'fx_water': ('a big blue water splash', 'the water splashes up, droplets fly outward and fall away'),
 'fx_stone': ('grey rocks bursting up out of the ground', 'the rocks burst up, hang for a moment and crumble down in dust'),
 'fx_storm': ('a yellow lightning bolt striking down', 'the lightning strikes down, flashes bright, crackles and fades'),
 'fx_light': ('a golden flash with rays', 'the golden flash opens out with rays and fades away'),
 'fx_shadow': ('a puff of violet mist', 'the violet mist puffs out, swirls and thins away'),
 'mv_slash': ('a curved white sword slash arc', 'the white slash arc sweeps across and fades'),
 'mv_arrow': ('a white arrow streaking from left to right with a motion trail', 'the arrow streaks across from left to right and fades'),
 'mv_bolt': ('a white ball of magic flying left to right with a trail', 'the ball of magic flies from left to right with sparkles and fades'),
 'fx_block': ('a round glowing shield flash', 'the round shield flashes bright, shimmers and fades'),
}
FXP = 'Pixel art battle hit effect, single frame, centred, bright, storybook pixel art, transparent background, no character, no text: '
FXREF = [{'base64': b64(Image.open('../../art/pets/fx_ember.png').convert('RGBA').crop((80, 0, 160, 80))), 'usage': 'an effect from this game: match its style, outline and scale'}]
PICK = {    # icon: (index, 'main')
 'el_fire': (0,), 'el_leaf': (0,), 'el_water': (0,), 'el_stone': (1,), 'el_storm': (9,), 'el_light': (0,), 'el_shadow': (3,), 'el_mend': (0,),
 'bow': (6,), 'longbow': (0,), 'starbow': (8,), 'staff': (3,), 'oakstaff': (3,), 'runestaff': (7,),
 'class_knight': (1,), 'class_ranger': (2,), 'class_mage': (4,),
 'p_wolf': (0,), 'p_boar': (0,), 'p_goblin': (6,), 'p_spider': (6,), 'p_treant': (2,), 'p_bandit': (0,), 'p_crab': (0,),
 'p_pirate': (0,), 'p_gnoll': (0,), 'p_harpy': (0,), 'p_golem': (0,), 'p_troll': (0,), 'p_imp': (0,), 'p_salamander': (1,),
 'p_wyvern': (4,), 'p_wraith': (0,), 'focus_on': (1,), 'focus_off': (0,), 'windup': (2,), 'hunt': (0,), 'bounty': (3,),
}
FXPICK = {'fx_fire': 0, 'fx_leaf': 4, 'fx_water': 1, 'fx_stone': 2, 'fx_storm': 4, 'fx_light': 0, 'fx_shadow': 0,
          'mv_slash': 1, 'mv_arrow': 0, 'mv_bolt': 0, 'fx_block': 3}  # effect: key frame index
if __name__ == '__main__':
    cmd = sys.argv[1]; what = sys.argv[2:]
    if cmd == 'queue':
        if 'icons' in what:
            for k, (s, d) in ICONS.items():
                go(k, 'create_image_pro', dict(description=ICON + d, width=s, height=s, no_background=True, seed=1, reference_images=IREF))
        if 'fx1' in what:
            for k, (d, _) in FX.items():
                go(k + '_key', 'create_image_pro', dict(description=FXP + d, width=80, height=80, no_background=True, seed=1, reference_images=FXREF))
        if 'fx2' in what:
            for k, i in FXPICK.items():
                for sd in (1, 2):
                    go(f'{k}_anim{sd}', 'animate_image', dict(first_frame_base64=b64(f'cand/combat/{k}_key/{i:02d}.png'), action=FX[k][1],
                       frame_count=6, seed=sd, no_background=True))
    elif cmd == 'fetch':
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
    elif cmd == 'pick':
        for k, (i, *m) in PICK.items():
            s = ICONS[k][0]; piece(f'cand/combat/{k}/{i:02d}.png', 'wall', (s, s), 'main' in m).save(f'../../art/icons/{k}.png'); print('wrote', k)

# Strips: frames 0-5 of the chosen animation, the last two faded so the burst ends clean. mv_bolt came out cyan,
# so it is made grey-white like the other two moves (the game tints moves with the element colour).
ANIMPICK = {'fx_fire': 2, 'fx_leaf': 1, 'fx_water': 1, 'fx_stone': 2, 'fx_storm': 2, 'fx_light': 2, 'fx_shadow': 1,
            'mv_slash': 2, 'mv_arrow': 2, 'mv_bolt': 1, 'fx_block': 1}
FADE = [1, 1, 1, 1, .7, .35]
def strips():
    from PIL import Image, ImageOps
    os.makedirs('../../art/battle', exist_ok=True)
    for k, sd in ANIMPICK.items():
        st = Image.new('RGBA', (80 * 6, 80))
        for f in range(6):
            im = Image.open(f'cand/combat/{k}_anim{sd}/{f:02d}.png').convert('RGBA')
            if k == 'mv_bolt':
                g = ImageOps.autocontrast(ImageOps.grayscale(im)).point(lambda v: 90 + v * 165 // 255)
                im = Image.merge('RGBA', (g, g, g, im.getchannel('A')))
            a = im.getchannel('A').point(lambda v, m=FADE[f]: int(v * m)); im.putalpha(a)
            st.paste(im, (80 * f, 0))
        st.save(f'../../art/battle/{k}.png'); print('strip', k)
if __name__ == '__main__' and sys.argv[1] == 'strips': strips()
