"""Cut the small padlock out of the dull stone (art/runes/dull.png) into art/runes/lock.png.

The board shows an unopened element as its own stone, greyed, with this lock in a corner, so the
element still reads (a dull rune still chains). Run from the repo root: python3 art-src/runes/lock.py
"""
from PIL import Image

src = Image.open('art/runes/dull.png').convert('RGBA')
face = src.getpixel((8, 24))  # the plain grey face around the lock
box = src.crop((16, 13, 32, 31))
out = Image.new('RGBA', box.size, (0, 0, 0, 0))
for y in range(box.height):
    for x in range(box.width):
        p = box.getpixel((x, y))
        if abs(p[0] - face[0]) + abs(p[1] - face[1]) + abs(p[2] - face[2]) > 24:
            out.putpixel((x, y), p)
out = out.crop(out.getbbox())
out.save('art/runes/lock.png')
print('art/runes/lock.png', out.size)
