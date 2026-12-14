# Hand-paint clean eyes on the turned guard bodies (Josh: heroic style A, chibi style B; Pixel Lab smears tiny eyes).
# Writes eyes/<base>.png (body with the eye area cleared and repainted) and eyes/eyes_<base>.png (eye overlay).
import numpy as np,json,os
from PIL import Image
D=(56,42,43); W=(236,232,226); P=(45,46,64)
# clear boxes (x0,x1,y0,y1 inclusive), skin sample, eyes [(x,y) top-left], brows
SPEC={
 'human_heroic':dict(clear=[(35,42,27,29)],skin=(34,26),eyes=[(36,28),(41,28)],w=2,brows=[(36,27),(37,27),(41,27),(42,27)],bc=(150,88,60)),
 'elf_heroic':  dict(clear=[(36,43,27,29)],skin=(35,25),eyes=[(37,28),(41,28)],w=2,brows=[(37,27),(38,27),(41,27),(42,27)],bc=(186,112,74)),
 'orc_heroic':  dict(clear=[(38,44,25,27)],skin=(36,23),eyes=[(39,25),(43,25)],w=3,ws=[3,2]),
 'human_chibi': dict(clear=[(36,41,41,46),(45,47,41,46)],skin=(34,43),eyes=[(38,41),(46,41)],n=5),
 'orc_chibi':   dict(clear=[(37,41,41,47),(46,49,42,47)],skin=(34,45),eyes=[(39,43),(47,43)],n=4),
 'elf_chibi':   dict(clear=[(36,41,42,46),(45,48,42,46)],skin=(34,44),eyes=[(38,42),(46,42)],n=4),
}
def paint(k,src):
    s=SPEC[k];a=np.array(Image.open(src).convert('RGBA'));L=np.zeros_like(a)
    sk=tuple(a[s['skin'][1],s['skin'][0],:3])
    for x0,x1,y0,y1 in s['clear']:
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                if a[y,x,3]: a[y,x,:3]=sk
    for x,y in s.get('brows',[]): a[y,x,:3]=s['bc']
    if 'chibi' in k: cells=[(c,r,(W if (r,c)==(1,0) else P)) for r in range(0,s['n']+1) for c in (0,1)]
    else: cells=[(i,0,D) for i in range(s['w'])]+[(0,1,W)]+[(i,1,P) for i in range(1,s['w'])]
    for j,(ex,ey) in enumerate(s['eyes']):
        if 'ws' in s: w=s['ws'][j];cells=[(i,0,D) for i in range(w)]+[(0,1,W)]+[(i,1,P) for i in range(1,w)]
        for dx,dy,col in cells: a[ey+dy,ex+dx,:3]=col;L[ey+dy,ex+dx,:3]=col;L[ey+dy,ex+dx,3]=255
    return a,L
if __name__=='__main__':
    os.makedirs('eyes',exist_ok=True);pick=json.load(open('pick.json'))
    for k,f in pick.items():
        if not SPEC.get(k): continue
        a,L=paint(k,f);Image.fromarray(a).save(f'eyes/{k}.png');Image.fromarray(L).save(f'eyes/eyes_{k}.png')
    from PIL import Image as I
    ks=[k for k in pick if SPEC.get(k)];S=8
    out=I.new('RGBA',(len(ks)*2*200,240),(40,40,50,255))
    for i,k in enumerate(ks):
        im=I.open(f'eyes/{k}.png');a=np.array(im)[:,:,3];ys,xs=np.where(a>0);top=ys.min();cx=int(np.median(xs[ys<top+12]))
        out.alpha_composite(I.open(pick[k]).convert('RGBA').crop((cx-12,top,cx+13,top+30)).resize((200,240),I.NEAREST),(i*400,0))
        out.alpha_composite(im.crop((cx-12,top,cx+13,top+30)).resize((200,240),I.NEAREST),(i*400+200,0))
    out.save('/tmp/eyes_b.png')
