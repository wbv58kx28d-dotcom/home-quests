# The skin/tunic/pants colour classification from extract_b.py, as a function (used for the archer bodies).
import numpy as np
from scipy import ndimage
from extract_b_lib import *
def masks(base,k):
    A=base[...,3]>0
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
    return skin,tunic,pants
