# Cuts a flat scene into depth layers and fills in what each layer was hiding.
# python3 art-src/scene-depth/cut.py [folder for a look at the layers] (needs numpy, scipy, pillow)
# reads art/battle/<scene>.png, writes art/battle/depth/<scene>.png: the layers stacked, back to front. The outlines are
# drawn by hand for these pictures, so a repainted scene needs new ones. scene-depth.js says how far each layer slides.
import os,sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
SRC=ROOT+'/art/battle/';OUT=SRC+'depth/'
def poly(sz,*ps):
    m=Image.new('L',sz);d=ImageDraw.Draw(m)
    for p in ps:d.polygon(p,fill=1)
    return np.array(m,bool)
def flood(ok): # the part of ok that touches the top edge
    l,_=nd.label(ok);t=set(l[0])-{0};return np.isin(l,list(t))
def fill(a,hole,valid): # holes take the picture beside them, mirrored, so texture and rows carry on
    out=a.copy();H,W=hole.shape;left=[]
    for y in range(H):
        v=np.where(valid[y])[0]
        if not len(v):left.append(y);continue
        for x in np.where(hole[y])[0]:
            i=np.searchsorted(v,x);L=v[i-1] if i>0 else None;R=v[i] if i<len(v) else None
            opts=[]
            if L is not None:opts.append((x-L,2*L-x+1,L))
            if R is not None:opts.append((R-x,2*R-x-1,R))
            opts.sort();done=False
            for d,s,e in opts:
                if 0<=s<W and valid[y,s]:out[y,x]=a[y,s];done=True;break
            if not done:out[y,x]=a[y,opts[0][2]]
    for y in left:
        k=y
        while k<H-1 and k in left:k+=1
        out[y]=out[k]
    return out
def close(m,n):
    p=np.pad(m,n+1,mode='edge');return nd.binary_closing(p,iterations=n)[n+1:-n-1,n+1:-n-1]
def crumbs(m,n=14): # loose bits too small to be part of the layer
    l,k=nd.label(m,np.ones((3,3)));c=np.bincount(l.ravel());c[0]=0;return m&(c<n)[l]
def bg(a,sky): # one plain colour a row, from the sky's commonest colour
    H,W,_=a.shape;o=np.zeros_like(a);last=None
    for y in range(H):
        p=a[y][sky[y]]
        if len(p)>12:
            u,c=np.unique((p//10),axis=0,return_counts=True);s=p[(p//10==u[c.argmax()]).all(1)];last=np.median(s,0)
        o[y]=last
    return o
def save(name,layers,meta):
    H,W=layers[0][1].shape;o=np.zeros((H*len(layers),W,4),np.uint8)
    for i,(c,m) in enumerate(layers):o[i*H:(i+1)*H,:,:3]=np.where(m[...,None],c,0);o[i*H:(i+1)*H,:,3]=m*255
    Image.fromarray(o).save(OUT+name+'.png',optimize=True);meta.update(w=W,h=H,n=len(layers));return meta
def load(n):
    a=np.array(Image.open(SRC+n+'.png').convert('RGB')).astype(int);return a,a.sum(2)/3,(a.shape[1],a.shape[0])
out={}
# ---- the vale ----
a,l,sz=load('vale');W,H=sz;Y,X=np.mgrid[:H,:W]
near=poly(sz,[(0,0),(8,2),(13,8),(17,6),(27,6),(35,12),(36,17),(43,19),(45,28),(42,37),(36,42),(28,44),(22,46),(19,52),(28,55),(34,53),(36,56),(44,53),(58,54),(62,58),(62,76),(46,75),(30,76),(12,76),(0,79)],
  [(249,0),(241,2),(234,10),(232,17),(226,22),(226,28),(222,34),(224,42),(231,46),(226,50),(224,55),(208,55),(204,54),(192,54),(185,58),(185,76),(206,74),(212,78),(226,80),(249,80)])
sky=flood((l>142)&(a[...,2]>a[...,1]-40)&(a[...,2]>100)&(Y<33)&~(near&(l<140)))
near&=~sky
S=bg(a,sky&(a[...,2]>225)&(a[...,0]<150));cl=sky&(np.abs(a-S).sum(2)>42)
far=~sky&~near&(Y<39)
land=(Y>=38)
fgp=poly(sz,[(0,113),(30,112),(38,116),(58,122),(52,126),(66,132),(64,141),(0,141)],[(249,110),(230,111),(222,118),(214,126),(204,130),(196,136),(176,141),(249,141)],[(114,141),(118,131),(128,122),(142,122),(150,130),(152,141)])
green=(a[...,1]>=a[...,0]-6)|(l<75)|((l>205)&(a[...,2]>150))
fg=fgp&close(green,2)&(Y>108)
farS=~sky&~near&(Y<39);x=crumbs(farS);near|=x&((X<60)|(X>200));farS&=~x
farfill=fill(a,near&(Y<39)&(Y>=27),farS);farM=farS|(near&(Y<39)&(Y>=np.minimum(30,30)))
cm=cl;cf=a.copy()
landV=land&~near&~fg
out['vale']=save('vale',[(S,np.ones_like(sky)),(cf,cm),(farfill,farM),(fill(a,land&~landV,landV),land),(a,near),(a,fg)],dict(hor=37,near=78))
# ---- the wood ----
a,l,sz=load('wood');W,H=sz;Y,X=np.mgrid[:H,:W]
near=poly(sz,[(0,0),(76,0),(77,6),(74,12),(66,16),(58,22),(50,23),(49,17),(42,23),(40,30),(41,45),(44,56),(50,64),(58,72),(68,80),(76,85),(60,89),(40,91),(0,93)],
  [(131,0),(134,7),(140,10),(148,14),(158,12),(176,14),(190,20),(197,30),(198,48),(200,60),(196,72),(180,80),(168,86),(190,89),(248,92),(248,0)])
mid=poly(sz,[(41,45),(50,50),(77,50),(79,62),(84,70),(92,78),(97,85),(76,87),(68,82),(58,74),(44,58)],[(198,38),(186,40),(172,45),(157,48),(150,55),(140,58),(128,62),(125,72),(119,79),(135,85),(168,88),(182,82),(200,72),(202,50)])&~near
light=((a[...,1]>150)&(a[...,1]>a[...,0]-25)&(l>118))|(l>190)
sky=flood(light&(Y<47)&(X>62)&(X<150))
near&=~sky
S=bg(a,sky&(a[...,0]<165)&(a[...,1]>a[...,0]+30))
cl=sky&(np.abs(a-S).sum(2)>70)
land=Y>=79;fgp=poly(sz,[(0,102),(12,103),(18,108),(20,118),(34,116),(44,119),(38,126),(33,133),(45,134),(52,128),(68,125),(68,134),(74,142),(0,142)],
  [(206,107),(222,105),(236,112),(232,104),(238,97),(248,94),(248,142),(150,142),(155,131),(166,129),(173,138),(184,132),(181,124),(188,117),(196,121),(204,126),(212,124),(219,122),(208,113)])
fg=fgp&close((l<74)|((Y>128)&(X>176)),2)
farS=~sky&~near&~mid&(Y<81);x=crumbs(farS);near|=x;farS&=~x;farM=farS|((near|mid)&(Y<81)&((Y>14)|(X>158)|(X<58)|((Y>7)&((X>146)|(X<62)))))
midV=mid;landV=land&~near&~mid&~fg
ff=fill(a,farM&~farS,farS);ff[:15]=np.where((farS[:15])[...,None],a[:15],ff[29:14:-1])
ff[:23,:75]=np.where((farS[:23,:75])[...,None],a[:23,:75],ff[45:22:-1,:75])
out['wood']=save('wood',[(S,np.ones_like(sky)),(a,cl),(ff,farM),(fill(a,land&~landV,landV),land),(fill(a,near&(Y>40),midV),mid|(near&(Y>46)&(Y<86)&(X>14)&(X<234)&nd.binary_dilation(mid,iterations=14))),(a,near),(a,fg)],dict(hor=72,near=90,mid=86))
# ---- the ashlands ----
a,l,sz=load('ash');W,H=sz;Y,X=np.mgrid[:H,:W]
row=np.array([np.median(a[y,100:145],0) for y in range(H)]);S=np.repeat(row[:,None],W,1);S[42:]=S[41]
sky=flood((np.abs(a-S).sum(2)<24)&(Y<58))
big=poly(sz,[(190,0),(202,0),(208,12),(226,12),(236,26),(256,46),(256,92),(226,90),(200,85),(170,81),(163,62),(165,48),(178,38),(190,18),(200,12)])&~sky
side=poly(sz,[(0,20),(10,22),(18,32),(30,30),(31,36),(26,44),(30,54),(36,44),(42,36),(47,40),(50,60),(56,74),(62,84),(50,90),(0,93)],[(147,78),(150,52),(154,42),(160,46),(168,58),(176,70),(172,80),(150,79)])&~sky
big&=~side
land=Y>=66
fgp=poly(sz,[(0,120),(4,112),(9,106),(13,107),(18,115),(22,126),(28,130),(34,142),(0,142)],[(62,142),(70,134),(84,133),(94,137),(100,142)],[(138,142),(146,136),(153,132),(158,128),(168,130),(174,138),(176,142)],[(205,142),(209,134),(214,132),(219,138),(228,124),(231,112),(236,107),(243,111),(248,124),(256,132),(256,142)])
fg=fgp&(Y>104)
farS=~sky&~side&~big&(Y<68);x=crumbs(farS);farS&=~x;farM=farS|((side|big)&(Y<68)&(Y>47))
landV=land&~side&~big&~fg
out['ash']=save('ash',[(S,np.ones_like(sky)),(fill(a,farM&~farS,farS),farM),(fill(a,land&~landV,landV),land),(fill(a,side&(Y>30),big),big|(side&(Y>56)&(Y<84)&(X>=151))),(a,side),(a,fg)],dict(hor=58,near=88))
def box(x0,y0,x1,y1):return (X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1)
# ---- the coast ----
a,l,sz=load('coast');W,H=sz;Y,X=np.mgrid[:H,:W];r,g,b=a[...,0],a[...,1],a[...,2]
blue=(b>r+25)&(b>=g-8);pale=(l>195)
rock=~blue&~pale
cliff=poly(sz,[(0,0),(32,18),(33,40),(40,41),(45,46),(48,39),(60,39),(66,48),(70,60),(82,62),(90,68),(96,73),(88,74),(60,74),(32,76),(35,82),(28,85),(20,88),(19,92),(10,90),(0,92)])&~((blue|pale)&~nd.binary_erosion(close(rock,1),iterations=1))
cliff=close(cliff&~(Y<18),1)&(rock|(X<30)|(Y>45));cliff&=~crumbs(cliff,60)
stk=(poly(sz,[(88,64),(98,51),(103,51),(114,63)])|poly(sz,[(198,69),(208,55),(217,55),(225,69)])|poly(sz,[(229,69),(238,56),(248,56),(249,69)]))&rock
stk=close(stk,2);stk&=~crumbs(stk,20)
stk2=close(poly(sz,[(94,76),(101,66),(107,66),(115,76)])&rock,2)
shore=close(poly(sz,[(206,93),(212,84),(222,80),(228,75),(238,74),(243,79),(249,80),(249,91),(240,91),(222,94)])&((l<150)&~blue),2)&poly(sz,[(206,93),(212,84),(222,80),(228,75),(238,74),(243,79),(249,80),(249,91),(240,91),(222,94)])
shore|=close(poly(sz,[(62,92),(65,84),(70,86),(74,82),(86,81),(89,92)])&(l<165)&~blue,2)
sky=(Y<41)&~cliff&~(box(195,28,249,41)&rock)
isl=box(197,28,249,43)&(l<168)&~(blue&(Y>40));sky=(Y<41)&~cliff&~isl
S=bg(a,sky&(b>225)&(r<160));cl=sky&(np.abs(a-S).sum(2)>42)
land=(Y>=41)|isl
fgp=poly(sz,[(0,103),(8,101),(10,108),(8,113),(20,119),(32,125),(50,129),(66,136),(80,137),(100,135),(112,141),(0,141)],[(249,102),(242,102),(232,108),(228,113),(240,118),(222,118),(216,126),(206,131),(190,130),(176,138),(160,141),(249,141)])
sand=(r>200)&(g>160)&(b>110)
fg=close(fgp&~sand,2)&fgp;fg&=~crumbs(fg,20)
fg&=~box(0,100,27,118)
hid=cliff|stk|stk2|shore|fg
V=land&~hid
out['coast']=save('coast',[(S,np.ones_like(sky)),(a,cl),(fill(a,land&~V,V),land),(a,stk),(fill(a,shore,cliff),cliff|stk2),(a,shore),(a,fg)],{})
# ---- the crags ----
a,l,sz=load('crag');W,H=sz;Y,X=np.mgrid[:H,:W];r,g,b=a[...,0],a[...,1],a[...,2]
air=((b>g+4)&(b>r+12)&(l>75))|(l>200)
gap=poly(sz,[(38,0),(214,0),(214,30),(205,30),(203,41),(192,45),(190,60),(181,62),(170,70),(166,82),(152,93),(134,93),(124,86),(115,82),(110,70),(106,62),(100,45),(90,40),(84,34),(76,40),(72,30),(66,14),(56,14),(48,16),(46,12),(38,8)])
hill=poly(sz,[(114,68),(180,72),(163,82),(152,93),(136,93),(122,86),(114,80)])
sk0=air&(Y<93)&(X>34);sky=(gap&air)|hill
lab,_=nd.label(sk0|hill);keep=set(lab[:,60:200][ (sky)[:,60:200]])-{0};sky=np.isin(lab,list(keep))
sky=close(sky,1)&((l>70)|hill)&~(poly(sz,[(168,61),(172,61),(180,74),(184,92),(158,92),(163,80)])&(l<96))
inn=~sky&(Y<94)
low=inn
mt=poly(sz,[(70,41),(84,32),(100,36),(104,31),(117,36),(146,16),(180,37),(192,31),(206,36),(210,93),(70,93)])
S=bg(a,sky&(b>225)&(r<150)&~mt);S[45:]=S[44];cl=sky&~mt&(np.abs(a-S).sum(2)>36)
farV=sky&mt&~((Y<42)&(np.abs(a-S).sum(2)<26));farV&=~crumbs(farV,30);cl&=~crumbs(cl,12);farM=farV|(inn&mt&(Y>44))
front=inn&(poly(sz,[(0,60),(4,56),(12,68),(30,80),(62,88),(62,78),(70,66),(76,62),(86,61),(92,62),(95,52),(99,44),(107,62),(110,70),(136,94),(0,94)],[(150,94),(166,82),(168,66),(171,62),(176,66),(180,50),(187,60),(190,56),(205,57),(214,62),(217,62),(226,74),(229,52),(236,52),(242,56),(246,48),(254,48),(254,94)]))
back=inn&~front;x=crumbs(back,60);back&=~x;farV=farV|(x&mt);farM|=x&mt;back&=~((b>g+10)&(l>120)&(Y<32))
land=Y>=92
fgp=poly(sz,[(0,120),(6,121),(14,130),(22,138),(28,142),(0,142)],[(150,142),(160,136),(170,140),(196,137),(212,138),(214,130),(222,128),(230,134),(244,124),(254,119),(254,142)])
fg=fgp&~((r>185)&(g>140)&(b<130)&(l>130)&~box(214,128,228,138));fg=close(fg,1)&fgp;fg&=~crumbs(fg,30)
V=land&~((front|hill|sky)&(Y<94))&~fg
out['crag']=save('crag',[(S,np.ones_like(sky)),(a,cl),(fill(a,farM&~farV,farV),farM),(fill(a,front,back),back|(front&(Y<88)&((X<88)|(X>196))&(Y>40))),(fill(a,land&~V,V),land),(a,front),(a,fg)],{})
# ---- the peaks ----
a,l,sz=load('peaks');W,H=sz;Y,X=np.mgrid[:H,:W];r,g,b=a[...,0],a[...,1],a[...,2]
grn=(g>b+30)&(g>=r-14)&(l<150)|(l<75)
ridge=(Y>62)&(Y<86)&close(grn,1)|box(188,73,199,83)&(Y>=74)|((Y>=84)&(Y<87));ridge&=~crumbs(ridge,20)
land=Y>=84
top1=np.interp(np.arange(W),[0,8,20,30,45,60,75,90,100,115,130,145,155,165,175,190,206],[38,40,46,52,53,55,54,55,57,58,56,56,53,47,50,55,54])
top2=np.interp(np.arange(W),[0,15,30,44,52,60,72,86,97,108,120,135,150,162,175,188,206],[62,61,53,63,66,66,71,74,69,62,61,65,59,60,58,56,62])
def bank(t):
    m=np.zeros((H,W),bool)
    for x in range(W): # the edge sits on the nearest step from grey up to lit cloud
        y0=int(t[x]);c=[(l[y,x]-l[y-2,x],-abs(y-y0),y) for y in range(max(38,y0-4),y0+5)];m[max(c)[2]:88,x]=True
    return nd.median_filter(m,size=(3,5))
b1,b2=bank(top1),bank(top2)
cloudV=~nd.binary_dilation(ridge,iterations=2)&(Y<84)
A=fill(a,~cloudV&(Y<90),cloudV)
A[84:]=A[83]
fgp=poly(sz,[(168,118),(172,108),(180,103),(188,104),(196,98),(206,95),(206,121),(160,121)],[(134,121),(138,113),(144,121)],[(76,121),(82,115),(88,121)],[(0,121),(0,117),(20,118),(40,121)])
fg=fgp&((l<108)|poly(sz,[(171,119),(174,108),(181,104),(188,105),(196,115),(198,119)]));fg=close(fg,1)&fgp;fg&=~crumbs(fg,12)
V=land&~fg
out['peaks']=save('peaks',[(A,np.ones_like(land)),(A,b1),(A,b2),(fill(a,land&~V,V),land),(a,ridge),(a,fg)],{})
# ---- the plains ----
a,l,sz=load('plains');W,H=sz;Y,X=np.mgrid[:H,:W];r,g,b=a[...,0],a[...,1],a[...,2]
hill=poly(sz,[(0,29),(33,30),(34,27),(39,27),(40,30),(60,31),(76,30),(78,27),(80,31),(112,32),(130,36),(150,33),(180,30),(182,27),(185,30),(192,34),(189,17),(207,16),(209,34),(212,31),(230,27),(253,30),(253,142),(0,142)])
light=((b>g-40)&(l>165)&((b>r+8)|(l>196)))|((b>200)&(r<170))
mill=poly(sz,[(188,32),(194,25),(189,18),(191,16),(198,22),(205,16),(209,18),(203,25),(209,32),(204,33),(204,41),(194,41),(195,31)])
sky=flood(((light&~mill)|(light&mill&(b>205)&(r<240)&(b>g)))&(Y<38))
tree=close((poly(sz,[(0,16),(14,16),(22,22),(29,32),(29,38),(34,45),(33,55),(38,58),(46,68),(47,74),(0,76)]))&~sky&~((r>190)&(b<120)),1)
tree|=poly(sz,[(0,20),(10,18),(20,24),(26,34),(30,50),(28,58),(0,58)])
tree&=~sky;tree&=~(crumbs(tree,40));sky&=~tree
S=bg(a,sky&(b>225)&(r<150));cl=sky&(np.abs(a-S).sum(2)>40)
fen=poly(sz,[(0,78),(56,78),(57,92),(0,92)],[(205,80),(209,77),(242,77),(253,82),(253,92),(205,92)])&(l<112)&~((r>140));fen=fen&~crumbs(fen,20)
land=~sky&~(tree&(Y<=28));land&=~crumbs(land,12)
fgp=poly(sz,[(0,116),(12,116),(20,121),(40,122),(60,129),(80,134),(90,139),(90,142),(0,142)],[(253,119),(230,122),(212,124),(200,130),(182,134),(168,142),(253,142)])
fg=close(fgp&((g>=r-4)|(l<95)),2)&fgp|(poly(sz,[(16,128),(22,122),(30,128),(34,130),(46,136),(46,140),(16,134)],[(210,138),(216,132),(226,127),(236,128),(232,136),(222,140)]));fg&=~crumbs(fg,14)
hid=tree|fen|fg;V=land&~hid
out['plains']=save('plains',[(S,np.ones_like(sky)),(a,cl),(fill(a,(land|tree&(Y>28))&~V,V),land|(tree&(Y>28))),(a,tree),(a,fen),(a,fg)],{})
# ---- the tower's halls ----
for n in('tower_1','tower_2'):
    a,l,sz=load(n);W,H=sz;Y,X=np.mgrid[:H,:W]
    win=poly(sz,[(46,66),(46,32),(49,26),(53,23),(57,24),(61,31),(61,66)],[(117,65),(117,31),(120,26),(124,24),(131,24),(135,27),(138,32),(138,65)],[(194,66),(194,32),(197,27),(201,24),(204,24),(207,28),(209,31),(209,66)])
    edge=np.interp(np.arange(W),[0,20,34,60,82,83,100,101,155,156,173,174,205,220,221,238,239,255],[118,112,108,102,100,103,103,99,99,103,103,100,103,106,109,109,111,114]).astype(int)
    wall=Y<edge[None,:].repeat(H,0)
    view=win&~((a[...,0]>a[...,1]+6)|(l<(70 if n=='tower_1' else 150))) # no arch or sill in it
    pil=wall&(box(86,0,101,110)&(Y>=30)|box(83,92,100,110)|box(154,30,171,110)|box(155,92,173,110))
    fl=~wall;floorM=Y>=98
    V=wall&~win&~pil
    out[n]=save(n,[(fill(a,~view&box(30,16,225,72),view),box(30,16,225,72)),(fill(a,floorM&~fl,fl),floorM),(fill(a,pil,V),wall&~win),(a,pil)],{})
a,l,sz=load('tower_3');W,H=sz;Y,X=np.mgrid[:H,:W]
P=lambda m:set(map(tuple,a[m]))
isin=lambda S:np.array([[tuple(p) in S for p in row] for row in a])
sp=isin(P(box(112,0,190,40)|box(136,44,172,57)))
inside=poly(sz,[(14,0),(241,0),(242,81),(15,81)])
inside&=~((Y>78)&(box(74,0,91,99)|box(164,0,181,99)))
sky=flood(sp&inside&(Y<70));sky|=crumbs(inside&~sky&(Y<45),6)
cp=isin(P(box(20,40,235,78)))
gapm=close(cp&box(14,88,240,103)&~(l>195),1)&box(14,88,240,103);gapm&=~crumbs(gapm,20)
cl=(inside&~sky)|gapm
skyV=sky;S=fill(a,(Y<67)&~skyV,skyV)
rows=np.where(skyV.sum(1)>8)[0].max();S[rows+1:]=S[rows]
CV=cl.copy();cf=a.copy();CV&=(X>16)&(X<238)
cm=inside&~sky;cm[76:]=True
cm[:,:15]=cm[:,29:14:-1];cm[:,241:]=cm[:,240:225:-1]
cf=fill(cf,cm&~CV,CV);cf[80:88]=cf[79:71:-1]
for y in range(104,H):cf[y]=cf[103]
floorM=Y>=108;fl=Y>=111
rail=~inside&~gapm&(Y<111)
out['tower_3']=save('tower_3',[(S,np.ones_like(sky)),(cf,cm),(fill(a,floorM&~fl,fl),floorM),(a,rail)],{})
if len(sys.argv)>1: # every layer on pink
  for n in out:
    im=Image.open(OUT+n+'.png');m=out[n];k=2;c=3;o=Image.new('RGB',(m['w']*k*c+8,(m['h']*k+4)*3),'#ff40ff')
    for i in range(m['n']):
        t=im.crop((0,i*m['h'],m['w'],(i+1)*m['h'])).resize((m['w']*k,m['h']*k),0);o.paste(t,(i%c*(m['w']*k+4),i//c*(m['h']*k+4)),t)
    o.save(f'{sys.argv[1]}/l-{n}.png')
print(out)
