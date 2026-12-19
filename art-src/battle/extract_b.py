import numpy as np, json, colorsys, os
from PIL import Image
from scipy import ndimage
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
HEADH={'human_heroic':16,'orc_heroic':18,'elf_heroic':17,'human_chibi':27,'orc_chibi':26,'elf_chibi':26}
PICK=json.load(open('pick.json'))
PARTS=['hair_short','hair_long','hair_spiky','hair_pony','hair_bun','hair_curly','hair_mohawk','hair_braids','face_stubble','face_beard','face_mustache','hat_band','hat_helm','hat_hood','hat_wizard','hat_crown','hair_pigtails','hair_bob','hair_spacebuns','hair_sidepony','hair_wavy','hair_puffs','hair_curls','hair_halfup','hair_fishtail','face_freckles','face_cheeks','face_glasses','face_stars','hat_bow','hat_flowers','hat_tiara','hat_pirate','hat_catears','hat_horns','hat_stars']
OWN_FACE=('face_freckles','face_cheeks','face_glasses','face_stars')
def hls(c): return colorsys.rgb_to_hls(*(np.asarray(c[:3])/255))
def cmean(hd,w):
    a=np.radians(hd); return float(np.degrees(np.arctan2((np.sin(a)*w).sum(),(np.cos(a)*w).sum()))%360)
def load(f): return np.array(Image.open(f).convert('RGBA')).astype(int)
meta={}
for k in B:
    os.makedirs(f'out/{k}',exist_ok=True)
    base=load(f'eyes/{k}.png'); A=base[...,3]>0
    orig=load(PICK[k])   # layers are cut against the base Pixel Lab edited
    H_,W_=A.shape; top=int(np.nonzero(A.any(1))[0][0]); chin=top+HEADH[k]; heroic='heroic' in k
    rgb=base[...,:3]
    hl=np.zeros((H_,W_,3))
    for y,x in zip(*np.nonzero(A)): hl[y,x]=hls(rgb[y,x])
    h,l,s=hl[...,0]*360,hl[...,1],hl[...,2]
    below=np.zeros_like(A); below[chin+4:,:]=True
    pants=A&below&(h>190)&(h<270)&(l>.18)
    prow=[y for y in range(H_) if pants[y].sum()>=3]
    ptop,pbot=prow[0],prow[-1]
    if 'orc' in k: skin=A&(h>50)&(h<95)&(s>.15)&(l>.3)
    else:
        # skin colours are the light warm colours found on the face
        face=np.zeros_like(A); face[top:chin,:]=True
        cand=A&(l>.55)&(h>20)&(h<36)&(s>.45)
        pal={tuple(c) for c in rgb[cand&face]}
        skin=A&np.array([[tuple(rgb[y,x]) in pal for x in range(W_)] for y in range(H_)])&(l>.55)
        # plus the face's own shading (cheeks, ears, lips), but not the outline or the eyes
        head=np.zeros_like(A); head[top-1:(50 if 'chibi' in k else chin-1),:]=True
        skin|=A&head&(h>=4)&(h<=40)&(l>=.34)&(l<=.95)&(s>=.3)
        # below the chin keep only real skin patches (hands, neck), not tunic highlights
        low=skin.copy(); low[:chin-1,:]=False
        lab,n=ndimage.label(low,structure=np.ones((3,3)))
        for i in range(1,n+1):
            m_=lab==i; ys,xs=np.nonzero(m_); bw,bh=np.ptp(xs)+1,np.ptp(ys)+1
            if m_.sum()<5 or bw<3 or bh<3 or m_.sum()/(bw*bh)<.55: skin[m_]=False
    torso=np.zeros_like(A); torso[chin-1:pbot-1,:]=True
    warm=((h>=355)|(h<=30))
    tunic=A&torso&~skin&~pants&warm&(s>=.25)&(l>=.27)&(l<=.72)
    # drop specks
    lab,n=ndimage.label(tunic)
    if n:
        sz=ndimage.sum(tunic,lab,range(1,n+1)); tunic=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>=3])
    meta_rows=(ptop,pbot)
    for name,m in (('skin',skin),('tunic',tunic),('pants',pants)):
        lab,n=ndimage.label(m); 
    mask=np.zeros((H_,W_,4),np.uint8); mask[...,0]=skin*255; mask[...,1]=tunic*255; mask[...,2]=pants*255; mask[...,3]=255
    Image.fromarray(mask).save(f'out/{k}/mask.png')
    Image.fromarray(base.astype(np.uint8)).save(f'out/{k}/body.png')
    ref={}
    for name,m in (('skin',skin),('tunic',tunic),('pants',pants)):
        ref[name]=[cmean(h[m],s[m]+1e-3),float(np.mean(s[m])),float(np.mean(l[m]))] if m.any() else None
    skinpal=np.array(sorted({tuple(c) for c in rgb[skin&(l>.55)]})) if (skin&(l>.55)).any() else np.zeros((0,3))
    meta[k]={'ref':ref,'layers':{}}
    rep=(np.abs(base[...,:3]-orig[...,:3]).sum(-1)>0)|(load(f'eyes/eyes_{k}.png')[...,3]>0)
    eyezone=ndimage.binary_dilation(rep,structure=np.ones((3,3)))&skin|rep
    ey=np.nonzero(rep.any(1))[0]; lowface=np.zeros_like(A); lowface[ey.min()-1:,:]=True
    for p in PARTS:
        E=load(f'parts/{p}__{k}/00.png')
        dc=np.abs(E[...,:3]-orig[...,:3]).sum(-1)
        changed=(E[...,3]>0)&((~A)|(dc>(22 if p in OWN_FACE else 45)))   # face extras are faint: a lower bar
        zone=np.zeros_like(A)
        extra={'hair_long':26 if heroic else 16,'hair_braids':28 if heroic else 18,'hair_curly':8 if heroic else 6,'hat_hood':12 if heroic else 6,
               'hair_wavy':26 if heroic else 16,'hair_curls':28 if heroic else 18,'hair_fishtail':28 if heroic else 18,'hair_sidepony':26 if heroic else 16,
               'hair_halfup':26 if heroic else 16,'hair_puffs':8 if heroic else 6,'hair_pigtails':12 if heroic else 8}.get(p,4 if heroic else 2)
        own=p in OWN_FACE   # face extras that keep their own colours (freckles, cheeks, glasses, star glasses)
        if own: zone[top:chin+(2 if heroic else 1),:]=True
        elif p.startswith('face'): zone[(top+chin)//2:chin+(5 if heroic else 3),:]=True
        else: zone[:chin+extra,:]=True
        lay=changed&zone
        # the eyes were repainted by hand: drop anything the edit left in and around the old eyes (glasses sit there)
        if p not in ('face_glasses','face_stars'): lay&=~eyezone
        if p.startswith('hat_') and p!='hat_hood': lay&=~(skin&lowface)
        if skinpal.size and not p.startswith('hat_hood') and p not in ('face_cheeks','face_freckles'):
            d=np.min(np.abs(E[...,None,:3]-skinpal[None,None]).sum(-1),axis=-1)
            lay&=~((d<30)&A)          # repainted face skin is not part of the layer
        lab,n=ndimage.label(lay,structure=np.ones((3,3)))
        if n:
            sz=ndimage.sum(lay,lab,range(1,n+1))
            lay=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>=4])
        out=np.zeros_like(E); out[lay]=E[lay]
        Image.fromarray(out.astype(np.uint8)).save(f'out/{k}/{p}.png')
        if p.startswith(('hair','face')):
            hh=np.array([hls(c) for c in E[lay][:,:3]]) if lay.any() else np.zeros((1,3))
            meta[k]['layers'][p]=[cmean(hh[:,0]*360,hh[:,2]+1e-3),float(hh[:,2].mean()),float(hh[:,1].mean())]
json.dump(meta,open('out/meta.json','w'),indent=1)
print('ok')
