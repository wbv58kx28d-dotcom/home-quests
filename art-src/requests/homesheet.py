# Contact sheet of every candidate of the given keys: python3 homesheet.py out.png key... [--scale N]
# Each candidate drawn on the dark panel (#2e2b33), numbered, at N x size.
import sys, os, glob
from PIL import Image, ImageDraw
args = sys.argv[1:]; scale = 2; mx = 99
if '--max' in args: i = args.index('--max'); mx = int(args[i + 1]); del args[i:i + 2]
if '--scale' in args: i = args.index('--scale'); scale = int(args[i + 1]); del args[i:i + 2]
out, keys = args[0], args[1:]
rows = []
for k in keys:
    fs = sorted(glob.glob(f'cand/home/{k}/[0-9]*.png'))[:mx]
    rows.append((k, [Image.open(f).convert('RGBA') for f in fs]))
cw = max(im.width for _, ims in rows for im in ims) * scale + 6
ch = max(im.height for _, ims in rows for im in ims) * scale + 16
per = max(1, min(16, 1600 // cw))
H = sum(((len(ims) + per - 1) // per) * ch + 14 for _, ims in rows)
sheet = Image.new('RGBA', (per * cw, H), (46, 43, 51, 255)); d = ImageDraw.Draw(sheet); y = 0
for k, ims in rows:
    d.text((2, y), k, fill=(255, 200, 120)); y += 14
    for i, im in enumerate(ims):
        x = (i % per) * cw; yy = y + (i // per) * ch
        big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
        sheet.paste(big, (x + 3, yy + 12), big); d.text((x + 3, yy), str(i), fill=(200, 200, 200))
    y += ((len(ims) + per - 1) // per) * ch
sheet.save(out); print(out, sheet.size)
