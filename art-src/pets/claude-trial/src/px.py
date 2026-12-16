# tiny pixel-art "sculpting" engine: parts -> zone map -> lit, quantised ramps -> outline
import numpy as np
from scipy import ndimage
from PIL import Image
N=80
RAMPS={ # reference palette (game recolours these three families)
 'b':[(110,40,18),(165,66,22),(214,104,32),(240,145,52),(252,186,96)],
 'c':[(168,140,104),(206,180,136),(232,212,168),(246,234,200),(255,248,228)],
 't':[(16,70,78),(26,108,112),(40,150,146),(78,192,178),(150,230,214)],
 'k':[(26,16,20),(46,34,40),(70,58,62),(100,90,92),(140,132,134)], # claws / dark bits (neutral)
 'n':[(60,66,40),(84,92,52),(110,118,66),(140,146,86),(170,174,112)], # nest straw (olive, off-family)
}
OUT=(28,16,20)
WHITE=(250,250,246)
YY,XX=np.mgrid[0:N,0:N]+0.5
def ell(cx,cy,rx,ry,rot=0):
    a=np.radians(rot); x=XX-cx; y=YY-cy
    u=x*np.cos(a)+y*np.sin(a); v=-x*np.sin(a)+y*np.cos(a)
    return (u/rx)**2+(v/ry)**2<=1
def tube(pts,steps=6):
    m=np.zeros((N,N),bool)
    for (x0,y0,r0),(x1,y1,r1) in zip(pts,pts[1:]):
        L=max(1,int(np.hypot(x1-x0,y1-y0)*steps))
        for i in range(L+1):
            t=i/L; x=x0+(x1-x0)*t; y=y0+(y1-y0)*t; r=r0+(r1-r0)*t
            m|=(XX-x)**2+(YY-y)**2<=r*r
    return m
def poly(pts):
    from matplotlib.path import Path
    p=Path(pts); return p.contains_points(np.c_[XX.ravel(),YY.ravel()]).reshape(N,N)
class Sprite:
    def __init__(s,light=(-.55,-.75,.6)):
        s.parts=[]; s.L=np.array(light)/np.linalg.norm(light)
    def add(s,mask,zone,bias=0.0,sep=True,soft=None,flat=False,clip=None,rimdark=False):
        if clip is not None: mask=mask&clip
        s.parts.append(dict(m=mask,z=zone,bias=bias,sep=sep,soft=soft,flat=flat,rimdark=rimdark)); return mask
    def render(s,outline=True):
        zone=np.full((N,N),'',dtype=object); lev=np.zeros((N,N),int); pid=-np.ones((N,N),int)
        for i,p in enumerate(s.parts):
            m=p['m']
            if not m.any(): continue
            area=m.sum(); sig=p['soft'] or max(1.0,min(4.0,np.sqrt(area)/5))
            g=ndimage.gaussian_filter(m.astype(float),sig)
            gy,gx=np.gradient(g); nx,ny=-gx,-gy
            mag=np.hypot(nx,ny)+1e-6; k=np.clip(mag*sig*2.2,0,0.95)
            nx,ny=nx/mag*k,ny/mag*k; nz=np.sqrt(np.clip(1-nx*nx-ny*ny,0,1))
            d=nx*s.L[0]+ny*s.L[1]+nz*s.L[2]
            v=d+p['bias'] if not p['flat'] else np.full_like(d,0.45+p['bias'])
            l=np.digitize(v,[0.0,0.32,0.62,0.86])  # 0..4
            l=np.clip(l,1,4) if p['z']!='k' else np.clip(l,0,3)
            zone[m]=p['z']; lev[m]=l[m]; pid[m]=i
        # separation lines: pixel of a back part touching a front part -> darkest
        cross=[[0,1,0],[1,1,1],[0,1,0]]
        for i,p in enumerate(s.parts):
            if not p['sep']: continue
            m=pid==i
            nb=ndimage.binary_dilation(m,structure=cross)&(pid<i)&(pid>=0)
            lev[nb]=0
        # darken membrane / thin-part rims that touch empty space (reads as thickness)
        empty=pid<0
        rim=ndimage.binary_dilation(empty,structure=cross)&~empty
        for i,p in enumerate(s.parts):
            if p.get('rimdark'):
                m=(pid==i)&rim; lev[m]=np.maximum(lev[m]-1,1)
        s.zone,s.lev,s.pid=zone,lev,pid
        s.extra={}
        return s
    def px(s,x,y,col):  # direct pixel: col = ('b',lvl) or rgb tuple
        s.extra[(x,y)]=col
    def line(s,pts,col):
        for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
            n=max(abs(x1-x0),abs(y1-y0),1)
            for i in range(n+1):
                s.px(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n),col)
    def image(s,ramps=RAMPS,outline=True,out=OUT):
        img=np.zeros((N,N,4),np.uint8)
        for z,r in ramps.items():
            if z in ('o','w'): continue
            for l in range(5):
                m=(s.zone==z)&(s.lev==l); img[m,:3]=r[l]; img[m,3]=255
        for (x,y),c in s.extra.items():
            if not(0<=x<N and 0<=y<N): continue
            if c=='clear': img[y,x]=0; continue
            if isinstance(c[0],str):
                rgb=ramps[c[0]][c[1]] if c[0] in ramps else c
            else: rgb=c
            if c=='o': rgb=out
            img[y,x,:3]=rgb; img[y,x,3]=255
        if outline:
            a=img[...,3]>0
            o=ndimage.binary_dilation(a,structure=[[0,1,0],[1,1,1],[0,1,0]])&~a
            img[o,:3]=out; img[o,3]=255
        for (x,y),c in getattr(s,'post',{}).items():
            rgb=ramps[c[0]][c[1]] if isinstance(c[0],str) else c
            img[y,x,:3]=rgb; img[y,x,3]=255
        return Image.fromarray(img)
