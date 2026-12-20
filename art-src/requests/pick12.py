# Pass 12 picks: hero scene backdrops (docs/ART-REQUESTS-SCENES.md). Run from art-src/requests: python3 pick12.py
# Rejected takes: bramble_s1 and stones_s1 came with a white frame, sleepingca_s1 a white bottom row, stargazers_s2 wrote the place's name on a sign.
import os
from PIL import Image
PICK = {'mill': 2, 'bramble': 2, 'moon': 1, 'tide': 2, 'stones': 2, 'tooth': 1, 'rift': 1, 'sky': 1, 'gearlockpa': 1, 'deepveinmi': 2,
        'stormwatch': 1, 'giantsstai': 2, 'cinderford': 2, 'glasswalk': 2, 'ashfallcam': 1, 'sleepingca': 2, 'frostgate': 1, 'stargazers': 1,
        'gullwingsa': 2, 'smugglersc': 1, 'windmillro': 1, 'wayfarersr': 1, 'brine': 2, 'cinder': 1}
def border(im):
    # rows/columns at the edges that are nearly all white
    px = im.load(); W, H = im.size; bad = []
    for name, cells in (('top', [(x, 0) for x in range(W)]), ('bottom', [(x, H - 1) for x in range(W)]), ('left', [(0, y) for y in range(H)]), ('right', [(W - 1, y) for y in range(H)])):
        if sum(min(px[c][:3]) > 235 for c in cells) > 0.6 * len(cells): bad.append(name)
    return bad
if __name__ == '__main__':
    os.makedirs('../../art/scene', exist_ok=True)
    for k, s in PICK.items():
        im = Image.open(f'cand/p12/{k}_s{s}/00.png').convert('RGBA')
        assert im.size == (256, 144), (k, im.size)
        a = im.getchannel('A'); assert a.getextrema()[0] == 255, (k, 'see-through')
        for side in border(im):  # a stray white edge line (stargazers): copy the row or column next to it
            W, H = im.size
            box, src = {'top': ((0, 0, W, 1), (0, 1, W, 2)), 'bottom': ((0, H - 1, W, H), (0, H - 2, W, H - 1)),
                        'left': ((0, 0, 1, H), (1, 0, 2, H)), 'right': ((W - 1, 0, W, H), (W - 2, 0, W - 1, H))}[side]
            im.paste(im.crop(src), box[:2]); print('  fixed edge', k, side)
        im.convert('RGB').save(f'../../art/scene/{k}.png'); print('wrote', k)
