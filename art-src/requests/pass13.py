# Pass 13 (2026-12-20): home-screen app icon, docs/ART-REQUESTS-APPICON.md (Josh's pick: 4 variations of A and of B).
# python3 pass13.py queue [seeds] | fetch. Run from art-src/requests. Candidates in cand/p13/<key>/NN.png. Picks in pick13.py.
import sys, os, json
sys.path.insert(0, '.')
import pass12
from pass12 import go, fetch, b64
pass12.J = 'p13_jobs.json'; pass12.CAND = 'cand/p13'
pass12.jobs.clear(); pass12.jobs.update(json.load(open(pass12.J)) if os.path.exists(pass12.J) else {})
jobs = pass12.jobs
P = ('A square phone home-screen app icon, 128x128 pixel art in a storybook game style with soft shading, light from the upper left, a dark outline round the subject. '
     'FULL BLEED: the background colour fills every edge and corner, no border, no frame, no rounded corners, no drop shadow, no text, no letters. '
     'ONE bold subject, big, filling the middle of the icon and easy to read when tiny, kept a little in from the edges. ')
V = {
 'a1': ('A', 'kid/board', 'A rolled-up parchment quest scroll, tilted diagonally, with a big red wax seal on a ribbon. Background: a smooth warm orange to deep orange gradient (#ff8a2a).'),
 'a2': ('A', 'kid/board', 'A half-unrolled cream parchment scroll, its open paper showing one big bold gold star. Background: a warm golden yellow (#ffc94a).'),
 'a3': ('A', 'kid/board', 'A rolled-up cream parchment scroll with a white feather quill tucked behind it and a few small sparkles. Background: a deep rich red.'),
 'a4': ('A', 'kid/board', 'A rolled-up cream parchment scroll tied with a red ribbon bow, a small shiny gold coin and a small gold star tumbling out of it. Background: a teal green-blue.'),
 'b1': ('B', 'kid/qt-battle', 'A round red-and-gold shield with a big gold star in its middle, two steel swords crossed behind it with their hilts showing. Background: royal blue fading to navy.'),
 'b2': ('B', 'kid/qt-battle', 'A round wooden shield with iron rim and studs, a big bold gold star painted on its middle. Background: a warm bright orange (#ff8a2a).'),
 'b3': ('B', 'kid/qt-battle', 'A blue and gold kite shield (pointed at the bottom), a single steel sword standing behind it pointing straight up, its hilt below. Background: a warm sunset gradient, peach and orange to pink.'),
 'b4': ('B', 'kid/qt-battle', 'A round red-and-gold shield with a big gold star in its middle, framed by a green laurel wreath curving round it, no swords. Background: deep purple.'),
}
def refs(take, art):
    return [{'base64': b64(f'../appicon/mockups/{take}.png'), 'usage': 'a rough mockup of the idea and colours; draw it properly and bigger'},
            {'base64': b64(f'../../art/{art}.png'), 'usage': 'the game\'s own art: match its pixel art style, outline and shading'}]
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        for sd in [int(x) for x in sys.argv[2:]] or [1]:
            for k, (t, art, d) in V.items():
                go(f'{k}_s{sd}', 'create_image_pro', dict(description=P + d, width=128, height=128, no_background=False, seed=sd, reference_images=refs(t, art)))
    else:
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)
# Josh (2026-12-20) liked B3 best: four variations of it, drawn with the picked b3 as the reference.
V2 = {
 'b3a': 'The same blue and gold kite shield with a single steel sword standing behind it pointing straight up, drawn BIGGER and bolder so the shield fills most of the icon. The same warm sunset gradient background, peach and orange to pink.',
 'b3b': 'The same blue and gold kite shield, now with a bold gold star in its middle, the single steel sword standing behind it pointing straight up. Warm sunset background with a big soft glowing sun low behind the shield and a few small pink clouds.',
 'b3c': 'The same blue and gold kite shield with a single steel sword standing behind it pointing straight up, a bright sparkle glinting on the sword tip. Background: a dusk sky, deep blue at the top fading to warm orange at the bottom, a few small stars.',
 'b3d': 'The same blue and gold kite shield with a single steel sword standing behind it pointing straight up, the shield standing on a small green grassy hilltop at the bottom. Warm sunset gradient background, peach and orange to pink.',
}
if __name__ == '__main__' and sys.argv[1] == 'queue2':
    ref = [{'base64': b64('../appicon/b3.png'), 'usage': 'THIS icon, which Josh picked: keep its shield, sword, outline, pixel style and colours; change only what the description says'},
           {'base64': b64('../../art/kid/qt-battle.png'), 'usage': 'the game\'s own art: match its pixel art style, outline and shading'}]
    for sd in (1, 2):
        for k, d in V2.items(): go(f'{k}_s{sd}', 'create_image_pro', dict(description=P + d, width=128, height=128, no_background=False, seed=sd, reference_images=ref))
# Josh (2026-12-20): B3b, but with the ornate compass-star badge of B3/B3a on the shield, and a softer sun. Edits of the picked b3b.
E3 = ('Keep this icon exactly as it is (the kite shield, the sword, the sunset, the layout, the pixel style), with two changes: '
      '1) replace the plain gold star on the shield with the ornate gold compass-star badge from the reference: a round gold medallion with an eight-pointed gold star burst and a small star in its middle; '
      '2) make the sun behind the shield softer and less intense: smaller and dimmer, a gentle warm glow in peach and soft orange, not a bright white-yellow disc. No text.')
if __name__ == '__main__' and sys.argv[1] == 'edit3':
    for sd in (1, 2, 3):
        go(f'b3e_s{sd}', 'edit_image_pro_flash', dict(image_base64=b64('../appicon/b3b.png'), method='reference', description=E3, seed=sd, no_background=False,
           reference_image={'base64': b64('../appicon/b3a.png'), 'usage_description': 'copy the ornate gold compass-star badge on this shield'}))
