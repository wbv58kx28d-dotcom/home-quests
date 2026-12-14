# Repaint the eyes of the six bald bases as clean, mirrored pixel eyes.
import numpy as np, sys, os
from PIL import Image
D=(56,42,43); W=(236,232,226); P=(45,46,64)
VAR=sys.argv[1] if len(sys.argv)>1 else 'a'
def paint(k,c2,skin,clear,eye,brow=None,extra=()):
    """c2 = 2*centre column (mirror x -> c2-x). clear: (x0,x1,y0,y1) box on the LEFT side, filled with skin then mirrored.
    eye: list of (x,y,colour) for the left eye. extra: (x,y,colour) painted as given (not mirrored)."""
    a=np.array(Image.open(f'bases/bald_{k}.png').convert('RGBA'))
    x0,x1,y0,y1=clear
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            for xx in (x,c2-x): a[y,xx,:3]=skin
    L=np.zeros_like(a)
    for x,y,col in brow or []:
        for xx in (x,c2-x): a[y,xx,:3]=col
    for x,y,col in eye:
        for xx in (x,c2-x): a[y,xx,:3]=col; L[y,xx,:3]=col; L[y,xx,3]=255
    for x,y,col in extra: a[y,x,:3]=col; L[y,x,:3]=col; L[y,x,3]=255
    Image.fromarray(a).save(f'eyes/bald_{k}.png'); Image.fromarray(L).save(f'eyes/eyes_{k}.png')
# heroic: lash row on top, then white + pupil (variant a) or pupil + pupil (variant b)
low=(lambda xo,xi,y:[(xo,y,W),(xi,y,P)]) if VAR=='a' else (lambda xo,xi,y:[(xo,y,P),(xi,y,P)])
paint('human_heroic',60,(244,196,147),(26,29,25,28),[(27,26,D),(28,26,D)]+low(27,28,27),brow=[(27,25,(150,88,60)),(28,25,(150,88,60))])
paint('elf_heroic',58,(241,192,151),(25,28,25,28),[(26,26,D),(27,26,D)]+low(26,27,27),brow=[(26,25,(186,112,74)),(27,25,(186,112,74))])
# orc heroic keeps its eyes; only the red pixels under them go
a=np.array(Image.open('bases/bald_orc_heroic.png').convert('RGBA'))
for x,y in ((27,26),(32,26)): a[y,x,:3]=(143,141,84)
Image.fromarray(a).save('eyes/bald_orc_heroic.png')
L=np.zeros_like(a); rgb=a[...,:3].astype(int); lum=rgb.mean(-1)
for y in range(23,26):
    for x in range(24,37):
        if lum[y,x]<75 or lum[y,x]>235: L[y,x]=a[y,x]
Image.fromarray(L).save('eyes/eyes_orc_heroic.png')
# chibi: lash row, then white column + 2 pupil columns
def chibi(xo,ytop,rows): 
    e=[(xo+i,ytop,D) for i in range(3)]
    for r in range(1,rows+1): e+=[(xo,ytop+r,W),(xo+1,ytop+r,P),(xo+2,ytop+r,P)]
    return e
paint('human_chibi',62,(249,206,166),(24,29,41,46),chibi(25,41,5))
paint('elf_chibi',60,(248,205,164),(23,28,42,46),chibi(24,42,4))
# orc chibi: eyes plus small tusks moved off the eyes
paint('orc_chibi',59,(158,169,103),(22,28,41,47),chibi(24,41,4))
print('ok',VAR)
