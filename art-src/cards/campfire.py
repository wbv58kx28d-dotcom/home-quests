# Card table backdrops (docs/plans/51-card-table.md): Ashfall Camp's campfire ring lifted out and set into
# friendlier Pixel Lab scenes, as stand-ins until a campsite scene of its own is drawn (docs/ART-REQUESTS-CARDS.md).
# python3 art-src/cards/campfire.py   ->  art/cards/camp_<scene>.png (256x144)
from PIL import Image, ImageDraw

SRC = 'art/scene/ashfallcam.png'
RING = (178, 94, 218, 118)  # the stones and flames; the flames' middle is (198, 107)
# scene -> where the fire's middle goes, as a fraction of the picture
SPOTS = {'wayfarersr': (0.42, 0.87), 'stargazers': (0.55, 0.89), 'mill': (0.40, 0.91)}

ring = Image.open(SRC).convert('RGBA').crop(RING)
mask = Image.new('L', ring.size, 0)
ImageDraw.Draw(mask).ellipse((1, 4, 38, 23), fill=255)
ring.putalpha(mask)
for name, (fx, fy) in SPOTS.items():
    bg = Image.open(f'art/scene/{name}.png').convert('RGBA')
    bg.alpha_composite(ring, (round(fx * 256) - 20, round(fy * 144) - 13))
    bg.convert('RGB').save(f'art/cards/camp_{name}.png')
    print('art/cards/camp_%s.png' % name)
