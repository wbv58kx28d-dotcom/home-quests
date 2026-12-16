from px import *
def wing(S,sh,tip,fingers,ends,zone_m='c',bias=0.0,arm_r=(2.6,1.2)):
    """sh=shoulder, tip=wing tip, fingers=list of joint->end, ends define the trailing edge."""
    pts=[sh,tip]+ends+[(sh[0]-4,sh[1]+1)]
    m=poly(pts)
    # scallops between finger ends
    edge=[tip]+ends
    for (x0,y0),(x1,y1) in zip(edge,edge[1:]):
        mx,my=(x0+x1)/2,(y0+y1)/2; r=np.hypot(x1-x0,y1-y0)/2
        # push circle centre outward (away from shoulder)
        dx,dy=mx-sh[0],my-sh[1]; d=np.hypot(dx,dy)+1e-6
        m&=~((XX-(mx+dx/d*r*0.7))**2+(YY-(my+dy/d*r*0.7))**2<=(r*0.85)**2)
    S.add(m,zone_m,bias=bias-0.1,soft=1.6,rimdark=True)
    j=fingers[0]
    S.add(tube([(sh[0],sh[1],arm_r[0]),(j[0],j[1],arm_r[0]*0.75),(tip[0],tip[1],arm_r[1])]),'b',sep=False,bias=bias)
    for e in ends:
        S.add(tube([(j[0],j[1],1.0),(e[0],e[1],0.6)]),'b',sep=False,bias=bias-0.15,soft=1)
    return m
def scales(S,zone='b',step=3,mask=None):
    for y in range(N):
        for x in range(N):
            if S.zone[y,x]!=zone or S.lev[y,x]<2: continue
            if mask is not None and not mask[y,x]: continue
            if (x+ (y//step%2)*(step//2+1))%step==0 and y%step==0:
                S.lev[y,x]-=1
def eye(S,x,y,big=False,zone='t'):
    # x,y = top-left of iris
    if big:
        S.px(x,y,WHITE); S.px(x+1,y,('t',4)); S.px(x+2,y,('t',3))
        S.px(x,y+1,('t',3)); S.px(x+1,y+1,('k',0)); S.px(x+2,y+1,('k',0))
        S.px(x,y+2,('t',2)); S.px(x+1,y+2,('k',0)); S.px(x+2,y+2,('t',1))
        for i in range(-1,4): S.px(x+i,y-1,'o')
    else:
        S.px(x,y,WHITE); S.px(x+1,y,('t',3)); S.px(x,y+1,('t',2)); S.px(x+1,y+1,('k',0))
        for i in range(-1,3): S.px(x+i,y-1,'o')
def spine(S,x,y,h=2):
    for i in range(h):
        S.px(x,y-i,('t',3 if i==h-1 else 2)); S.px(x-1,y-i+1 if i else y,('t',1))
