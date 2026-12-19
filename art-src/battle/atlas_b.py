# Build art/heroes_battle.png: per body row, 8 idle frames of body, 8 matching colour masks, then the
# hair/face/hat parts, the eye overlay and 3 weapons (all drawn at frame 0). Writes out/battleart.json
# with per-frame head and hand offsets (parts follow the head, weapons follow the hands).
import numpy as np,json,os
from PIL import Image
from scipy import ndimage
from fixpants import fix
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
PARTS=['hair_short','hair_long','hair_spiky','hair_pony','hair_bun','hair_curly','hair_mohawk','hair_braids','face_stubble','face_beard','face_mustache','hat_band','hat_helm','hat_hood','hat_wizard','hat_crown','hair_pigtails','hair_bob','hair_spacebuns','hair_sidepony','hair_wavy','hair_puffs','hair_curls','hair_halfup','hair_fishtail','face_freckles','face_cheeks','face_glasses','face_stars','hat_bow','hat_flowers','hat_tiara','hat_pirate','hat_catears','hat_horns','hat_stars']
WEAP=['sword','longsword','greatsword','bow','longbow','starbow','staff','oakstaff','runestaff']
F=8;C=80
PICK=json.load(open('pick.json'));META=json.load(open('out/meta.json'))
from eyes_b import SPEC
load=lambda f:np.array(Image.open(f).convert('RGBA')).astype(int)
def track(fr,ref,box,r=3):
    x0,y0,x1,y1=box;p=ref[y0:y1,x0:x1];best=None
    for dy in range(-r,r+1):
        for dx in range(-r,r+1):
            if y0+dy<0 or x0+dx<0 or y1+dy>C or x1+dx>C: continue
            e=np.abs(fr[y0+dy:y1+dy,x0+dx:x1+dx]-p).sum()+(abs(dx)+abs(dy))*50
            if best is None or e<best[0]: best=(e,dx,dy)
    return best[1],best[2]
def flowmask(fr,ref,cl,r=2):
    M=np.zeros((C,C),int);P=np.pad(ref,((r+1,r+1),(r+1,r+1),(0,0)));Fp=np.pad(fr,((1,1),(1,1),(0,0)))
    for y,x in zip(*np.nonzero(fr[...,3])):
        q=Fp[y:y+3,x:x+3];best=None
        for dy in range(-r,r+1):
            for dx in range(-r,r+1):
                e=np.abs(P[y+r+dy:y+r+dy+3,x+r+dx:x+r+dx+3]-q).sum()+(abs(dx)+abs(dy))*8
                if best is None or e<best[0]: best=(e,dx,dy)
        sy,sx=y+best[2],x+best[1]
        if 0<=sy<C and 0<=sx<C: M[y,x]=cl[sy,sx]
    return M
def shift(a,dx,dy):
    o=np.zeros_like(a);o[max(0,dy):C+min(0,dy),max(0,dx):C+min(0,dx)]=a[max(0,-dy):C-max(0,dy),max(0,-dx):C-max(0,dx)];return o
BOWS=('bow','longbow','starbow')
def grip_bow(out,hand,cl):
    """Cut the bow layer where the front hand's skin is, so the fingers close over it (the cut follows the hands
    in every frame, since the weapon moves with the hand offset). The bows are drawn in the fist (s7_bowswap.py)."""
    o=out.copy()
    hx,hy=int(hand[0]),int(hand[1]);box=np.zeros((C,C),bool);box[hy-5:hy+5,hx-6:hx+6]=True
    o[box&(cl==1)]=0;return o
    a=out[...,3]>0;ys,xs=np.nonzero(a);my=(ys.min()+ys.max())//2
    band=a[max(0,my-3):my+4];cx=np.nonzero(band.any(0))[0];rx=int(cx.max())  # riser: right-most column at mid-height
    dx=int(hand[0])-rx+2;dy=int(hand[1])-my
    dy=max(-ys.min(),min(C-1-ys.max(),dy));dx=max(-xs.min(),min(C-1-xs.max(),dx))
    o=np.zeros_like(out);o[max(0,dy):C+min(0,dy),max(0,dx):C+min(0,dx)]=out[max(0,-dy):C-max(0,dy),max(0,-dx):C-max(0,dx)]
    hx,hy=int(hand[0]),int(hand[1]);box=np.zeros((C,C),bool);box[hy-5:hy+5,hx-6:hx+6]=True
    o[box&(cl==1)]=0;return o
cols=2*F+len(PARTS)+1+len(WEAP);headbox={}
atlas=np.zeros((len(B)*C,cols*C,4),np.uint8);off={};heads={};hands={}
for r,k in enumerate(B):
    body0=load(f'out/{k}/body.png');mask0=load(f'out/{k}/mask.png');A=body0[...,3]>0
    cl=np.zeros((C,C),int);cl[mask0[...,0]>127]=1;cl[mask0[...,1]>127]=2;cl[mask0[...,2]>127]=3
    ys,xs=np.nonzero(A);top=ys.min();hb=(int(np.median(xs[ys<top+8]))-8,top,int(np.median(xs[ys<top+8]))+9,top+(12 if 'heroic' in k else 18))
    # hands: skin pixels below the head
    # hands: where the stand-in sword's hilt sits (bottom-left end of the blade's largest piece)
    E=load(f'weap/sword__{k}/00.png');o_=load(PICK[k]);d=(E[...,3]>0)&((o_[...,3]==0)|(np.abs(E[...,:3]-o_[...,:3]).sum(-1)>45));d[:top+8]=False;d[ys.max()-10:]=False
    lab,n=ndimage.label(d,structure=np.ones((3,3)));sz=ndimage.sum(d,lab,range(1,n+1));d=lab==1+int(np.argmax(sz))
    wy,wx=np.nonzero(d);i_=np.argmax(wy-wx);ab=(wx[i_]-6,wy[i_]-5,wx[i_]+5,wy[i_]+5)
    print(k,'head',hb,'hands',ab)
    # eye patch to keep crisp on every frame
    eyebox=[(x0,x1,y0,y1) for x0,x1,y0,y1 in SPEC[k]['clear']]
    headbox[k]=[int(v) for v in hb]
    o=[]
    for i in range(F):
        fr=body0 if i==0 else load(f'idle/{k}/{i:02d}.png')
        if k=='orc_chibi' and i: fr=fix(fr.astype(np.uint8),60).astype(int)
        hdx,hdy=track(fr,body0,hb);adx,ady=track(fr,body0,ab)
        if i:
            for x0,x1,y0,y1 in eyebox:   # paste frame 0's clean eye area, moved with the head
                for y in range(y0-1,y1+2):
                    for x in range(x0,x1+1):
                        if body0[y,x,3] and 0<=y+hdy<C and 0<=x+hdx<C: fr[y+hdy,x+hdx]=body0[y,x]
        M=cl if i==0 else flowmask(fr,body0,cl)
        m=np.zeros((C,C,4),int);m[...,3]=np.where(fr[...,3]>0,255,0);m[M==1,0]=255;m[M==2,1]=255;m[M==3,2]=255
        atlas[r*C:(r+1)*C,i*C:(i+1)*C]=fr;atlas[r*C:(r+1)*C,(F+i)*C:(F+i+1)*C]=m
        o.append([hdx,hdy,adx,ady])
    off[k]=o;print(k,o,flush=True)
    for j,p in enumerate(PARTS): atlas[r*C:(r+1)*C,(2*F+j)*C:(2*F+j+1)*C]=load(f'out/{k}/{p}.png')
    atlas[r*C:(r+1)*C,(2*F+len(PARTS))*C:(2*F+len(PARTS)+1)*C]=load(f'eyes/eyes_{k}.png')
    orig=load(PICK[k]);face=np.zeros((C,C),bool);face[:hb[3]+2]=True
    for j,w in enumerate(WEAP):
        E=load(f'weap/{w}__{k}/00.png');ch=(E[...,3]>0)&((orig[...,3]==0)|(np.abs(E[...,:3]-orig[...,:3]).sum(-1)>45))&~(face&(cl==1))
        lab,n=ndimage.label(ch,structure=np.ones((3,3)))
        if n: sz=ndimage.sum(ch,lab,range(1,n+1));ch=np.isin(lab,[q+1 for q,v in enumerate(sz) if v>=6])
        out=np.zeros_like(E);out[ch]=E[ch]
        if w in BOWS: out=grip_bow(out,(wx[i_],wy[i_]),cl)
        atlas[r*C:(r+1)*C,(2*F+len(PARTS)+1+j)*C:(2*F+len(PARTS)+2+j)*C]=out

# Archer rows (s8_archer.py): each body in a drawn-bow stance with its own 8-frame idle, used for the three bows.
# Parts and eyes are the guard ones moved by how far the head sits from the guard head; the bow tiers are what each
# pose edit changed against the bow-less archer body. JSON: arch[base] = {row, off, head}.
from s8_archer import APICK,PPICK,TPICK
from arch_masks import masks
arch={};rows=[]
for i,k in enumerate(B):
    plain=load(f'archer_plain/{k}_{PPICK[k]}/00.png');guard=load(f'out/{k}/body.png');hb=headbox[k]
    x0,y0,x1,y1=hb;p=guard[y0:y1,x0:x1];best=None
    for dy in range(-8,9):
        for dx in range(-8,9):
            if y0+dy<0 or x0+dx<0 or y1+dy>C or x1+dx>C: continue
            e=np.abs(plain[y0+dy:y1+dy,x0+dx:x1+dx]-p).sum()
            if best is None or e<best[0]: best=(e,dx,dy)
    hx0,hy0=best[1],best[2];hbA=[hb[0]+hx0,hb[1]+hy0,hb[2]+hx0,hb[3]+hy0]
    sk,tu,pa=masks(plain,k);cl=np.zeros((C,C),int);cl[sk]=1;cl[tu]=2;cl[pa]=3
    # front fist: the right-most body pixels above the belt
    A_=plain[...,3]>0;ys,xs=np.nonzero(A_[:hbA[3]+14]);j=np.argmax(xs);fx,fy=xs[j],ys[j];ab=(fx-7,fy-4,fx+1,fy+5)
    row=np.zeros((C,cols*C,4),np.uint8);o=[]
    for f in range(F):
        fr=plain if f==0 else load(f'archer_idle/{k}/{f:02d}.png')
        hdx,hdy=track(fr,plain,hbA);adx,ady=track(fr,plain,ab)
        M=cl if f==0 else flowmask(fr,plain,cl)
        m=np.zeros((C,C,4),int);m[...,3]=np.where(fr[...,3]>0,255,0);m[M==1,0]=255;m[M==2,1]=255;m[M==3,2]=255
        row[:,f*C:(f+1)*C]=fr;row[:,(F+f)*C:(F+f+1)*C]=m;o.append([hdx,hdy,adx,ady])
    for j_,pn in enumerate(PARTS): row[:,(2*F+j_)*C:(2*F+j_+1)*C]=shift(load(f'out/{k}/{pn}.png'),hx0,hy0)
    row[:,(2*F+len(PARTS))*C:(2*F+len(PARTS)+1)*C]=shift(load(f'eyes/eyes_{k}.png'),hx0,hy0)
    for w in BOWS:
        src=f'archer/{k}_{APICK[k]}/00.png' if w=='bow' else f'archer_tier/{w}__{k}_{TPICK[w][k]}/00.png'
        E=load(src);ch=(E[...,3]>0)&((plain[...,3]==0)|(np.abs(E[...,:3]-plain[...,:3]).sum(-1)>45))
        lab,n=ndimage.label(ch,structure=np.ones((3,3)))
        if n: sz=ndimage.sum(ch,lab,range(1,n+1));ch=np.isin(lab,[q+1 for q,v in enumerate(sz) if v>=6])
        out=np.zeros_like(E);out[ch]=E[ch];c_=2*F+len(PARTS)+1+WEAP.index(w);row[:,c_*C:(c_+1)*C]=out
    rows.append(row);arch[k]={'row':len(B)+i,'off':o,'head':[int(v) for v in hbA]};print('archer',k,(hx0,hy0),o,flush=True)
atlas=np.vstack([atlas]+rows)
Image.fromarray(atlas).save('../../art/heroes_battle.png')
ref={k:META[k]['ref'] for k in B};hair={k:META[k]['layers'] for k in B}
json.dump({'w':C,'h':C,'frames':F,'bases':B,'parts':PARTS,'weapons':WEAP,'off':off,'head':headbox,'ref':ref,'hair':hair,'arch':arch},open('out/battleart.json','w'),separators=(',',':'))
print('atlas',atlas.shape)
