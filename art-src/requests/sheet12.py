# Pass 12 check sheets: the 24 hero scenes, and a stacked tower (base, 50 sections bottom to top, roof) on the four skies.
# Run from art-src/requests: python3 sheet12.py <outdir>
import sys, os
from PIL import Image, ImageDraw
A = '../../art/'
out = sys.argv[1] if len(sys.argv) > 1 else '.'
ids = ['mill','bramble','moon','tide','stones','tooth','rift','sky','gearlockpa','deepveinmi','stormwatch','giantsstai','cinderford','glasswalk','ashfallcam','sleepingca','frostgate','stargazers','gullwingsa','smugglersc','windmillro','wayfarersr','brine','cinder']
c = Image.new('RGB', (4 * 260, 6 * 148), (30, 30, 34))
for i, k in enumerate(ids): c.paste(Image.open(A + f'scene/{k}.png').convert('RGB'), ((i % 4) * 260 + 2, (i // 4) * 148 + 2))
c.resize((c.width * 2, c.height * 2), Image.NEAREST).save(f'{out}/scenes.png')
# tower: the skies end to end (sky_1 at the bottom), the tower up the middle
sky = Image.new('RGBA', (160, 1920))
for i in range(4): sky.paste(Image.open(A + f'tower/sky_{i + 1}.png').convert('RGBA'), (0, 1920 - 480 * (i + 1)))
H = 36 + 50 * 38 + 72
t = Image.new('RGBA', (160, H)); t.alpha_composite(sky.resize((160, H)), (0, 0))
y = H - 36; t.alpha_composite(Image.open(A + 'tower/base.png'), (40, y))
for p in range(10):
    for k in ('a', 'b', 'guard', 'c', 'ten'):
        y -= 38; t.alpha_composite(Image.open(A + f'tower/z{p}_{k}.png'), (48, y))
t.alpha_composite(Image.open(A + 'tower/roof.png'), (40, y - 72))
# side panel: the small pieces
s = Image.new('RGBA', (120, H), (30, 30, 34, 255)); yy = 10
for f in ('roof', 'base', 'plate_guard', 'banner_ten', 'stud', 'stud_lit', 'stud_guard', 'stud_guard_lit'):
    im = Image.open(A + f'tower/{f}.png'); s.alpha_composite(im, (10, yy)); yy += im.height + 10
full = Image.new('RGBA', (280, H)); full.alpha_composite(t); full.alpha_composite(s, (160, 0))
full.resize((560, H * 2), Image.NEAREST).save(f'{out}/tower-stack.png')
# a close-up of one part of each, 3x
z = Image.new('RGBA', (5 * 68 + 4, 10 * 42 + 4), (30, 30, 34, 255))
for p in range(10):
    for i, k in enumerate(('a', 'b', 'c', 'guard', 'ten')): z.alpha_composite(Image.open(A + f'tower/z{p}_{k}.png'), (4 + i * 68, 4 + (9 - p) * 42))
z.resize((z.width * 3, z.height * 3), Image.NEAREST).save(f'{out}/tower-sections.png')
