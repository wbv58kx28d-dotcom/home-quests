# Eye style mockups: paint each style onto the six bald bases (+ short hair) for comparison.
import numpy as np, sys
from PIL import Image, ImageDraw
D=(56,42,43); W=(236,232,226); P=(45,46,64)
BASES={ # c2 (mirror), left clear box (x0,x1,y0,y1), skin, outer col, top row, eye width, rows(chibi)
 'human_heroic':dict(c2=60,clear=(26,29,25,28),skin=(244,196,147),xo=27,y0=26,w=2,brow=[(27,25),(28,25)],bc=(150,88,60)),
 'orc_heroic':  dict(c2=59,clear=(25,29,24,26),skin=(161,159,92),xo=26,y0=24,w=3),
 'elf_heroic':  dict(c2=58,clear=(25,28,25,28),skin=(241,192,151),xo=26,y0=26,w=2,brow=[(26,25),(27,25)],bc=(186,112,74)),
 'human_chibi': dict(c2=62,clear=(24,29,41,46),skin=(249,206,166),xo=25,y0=41,n=5),
 'orc_chibi':   dict(c2=59,clear=(22,28,41,47),skin=(158,169,103),xo=24,y0=41,n=4),
 'elf_chibi':   dict(c2=60,clear=(23,28,42,46),skin=(248,205,164),xo=24,y0=42,n=4),
}
def heroic(style,w):
    inner=list(range(1,w))
    if style=='A': return [(i,0,D) for i in range(w)]+[(0,1,W)]+[(i,1,P) for i in inner]
    if style=='B': return [(i,0,D) for i in range(w)]+[(i,1,P) for i in range(w)]
    if style=='C': return [(i,0,D) for i in range(w)]+[(i,1,P) for i in inner]
def chibi(style,n):
    if style=='A': return [(i,0,D) for i in range(3)]+[(c,r,W if c==0 else P) for r in range(1,n+1) for c in range(3)]
    if style=='B': return [(c,r,(W if (r,c)==(1,1) else P)) for r in range(0,n+1) for c in (1,2)]
    if style=='C': return [(c,r,P) for r in range(1,n+1) for c in (1,2)]
def make(k,style):
    b=BASES[k]; a=np.array(Image.open(f'bases/bald_{k}.png').convert('RGBA')); L=np.zeros_like(a)
    x0,x1,y0,y1=b['clear']
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            for xx in (x,b['c2']-x): a[y,xx,:3]=b['skin']
    for x,y in b.get('brow',[]):
        for xx in (x,b['c2']-x): a[y,xx,:3]=b['bc']
    cells=chibi(style,b['n']) if 'chibi' in k else heroic(style,b['w'])
    for dx,dy,col in cells:
        x=b['xo']+dx; y=b['y0']+dy
        for xx in (x,b['c2']-x): a[y,xx,:3]=col; L[y,xx,:3]=col; L[y,xx,3]=255
    return a,L
if __name__=='__main__':
    import os
    S=6
    for build in ('heroic','chibi'):
        ks=[k for k in BASES if build in k]
        box=(16,12,44,40) if build=='heroic' else (8,22,52,60)
        cw,ch=(box[2]-box[0])*S,(box[3]-box[1])*S
        out=Image.new('RGBA',(60+3*(cw+10)+3*(60*2+10),3*(ch+10)+10),(40,40,50,255)); d=ImageDraw.Draw(out)
        for r,st in enumerate('ABC'):
            d.text((10,r*(ch+10)+ch//2),st,fill=(240,200,120,255))
            for c,k in enumerate(ks):
                a,L=make(k,st); im=Image.fromarray(a)
                hair=Image.open(f'out/{k}/hair_short.png').convert('RGBA'); im.alpha_composite(hair); im.alpha_composite(Image.fromarray(L))
                out.alpha_composite(im.crop(box).resize((cw,ch),Image.NEAREST),(40+c*(cw+10),r*(ch+10)+5))
                out.alpha_composite(im.resize((120,160),Image.NEAREST),(40+3*(cw+10)+c*130,r*(ch+10)+5+(ch-160)//2))
        out.save(f'eyevar/{build}.png'); print(build,out.size)
