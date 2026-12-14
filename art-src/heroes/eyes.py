# Repaint the eyes of the six bald bases as clean, mirrored pixel eyes (styles from eyevar.py).
# Josh's pick (Dec 14): heroic A (dark lash, white fleck outside, pupil inside), chibi B (dark oval, one shine pixel).
import os
from PIL import Image
from eyevar import BASES, make
STYLE={'heroic':'A','chibi':'B'}
os.makedirs('eyes',exist_ok=True)
for k in BASES:
    a,L=make(k,STYLE['chibi' if 'chibi' in k else 'heroic'])
    Image.fromarray(a).save(f'eyes/bald_{k}.png'); Image.fromarray(L).save(f'eyes/eyes_{k}.png')
print('ok')
