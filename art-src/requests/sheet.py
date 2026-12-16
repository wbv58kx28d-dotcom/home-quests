# Contact sheet: python3 sheet.py out.png scale files...
import sys
from PIL import Image, ImageDraw
out, sc, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGBA') for f in fs]
cw = max(i.width for i in ims) * sc + 10; ch = max(i.height for i in ims) * sc + 22
cols = max(1, min(len(ims), 1800 // cw)); rows = (len(ims) + cols - 1) // cols
sh = Image.new('RGBA', (cols * cw, rows * ch), (46, 43, 51, 255)); d = ImageDraw.Draw(sh)
for n, (f, i) in enumerate(zip(fs, ims)):
    x, y = n % cols * cw, n // cols * ch
    sh.alpha_composite(i.resize((i.width * sc, i.height * sc), Image.NEAREST), (x + 5, y + 18))
    d.text((x + 5, y + 3), f.split('/')[-1][:28], fill=(230, 230, 230))
sh.save(out)
