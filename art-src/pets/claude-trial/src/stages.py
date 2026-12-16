import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from parts import *
from d3 import grown
def egg():
    S=Sprite()
    S.add(ell(40,74,16,4.5),'n',bias=-.2)               # back of nest
    e=S.add(ell(40,62,10,12.5),'b',soft=3.2)
    S.add(ell(40,73,15,3.6),'n',sep=True)                 # front rim of nest
    S.render()
    # speckles in accent
    for x,y in [(36,55),(43,52),(45,60),(38,63),(34,60),(42,67),(46,66),(39,50),(35,67)]:
        if S.zone[y,x]=='b': S.px(x,y,('t',2)); S.px(x+1,y,('t',3))
    # straw strands
    import random; r=random.Random(3)
    for i in range(22):
        x=r.randint(26,54); y=r.randint(71,76)
        if S.zone[y,x]=='n': S.px(x,y,('n',r.choice([1,3,4])))
    for x,y in [(25,72),(55,73),(27,75),(53,76)]: S.px(x,y,('n',2))
    S.px(36,52,WHITE); S.px(35,53,WHITE)   # shine
    S.post={(x,y):('c',3) for x,y in [(27,52),(53,49),(29,61),(52,58),(44,45)]}  # glow motes
    return S
def baby():
    S=Sprite()
    wing(S,(31,58),(20,47),[(25,52)],[(16,54),(18,60),(25,62)],bias=-.35,arm_r=(1.8,1))
    S.add(tube([(29,71,4.5),(21,73,3.4),(20,76,2.2),(27,77,1.8),(36,77,1.4),(44,76,1)]),'b')
    S.add(poly([(43,74),(48,75),(44,78)]),'t')
    body=S.add(ell(37,67,10,10),'b')
    S.add(ell(41,69,6,8),'c',sep=False,clip=body)
    wing(S,(34,59),(25,46),[(29,52)],[(21,52),(22,58),(28,62)],arm_r=(2,1))
    S.add(ell(32,71,6.5,6),'b')                                # thigh
    S.add(ell(38,75,4.2,2.2),'b')                               # foot
    S.add(tube([(44,64,2.4),(47,68,2),(47,71,1.8)]),'b')        # arm
    S.add(tube([(37,45,1.9),(34,40,1)]),'t')                    # horn nubs
    S.add(ell(42,52,12,10.5),'b',sep=False)                      # big head
    S.add(ell(51,57,5,4),'b',sep=False)                          # snout
    S.add(ell(50,60.5,3.6,1.2),'c',sep=False)
    S.add(tube([(44,43,2),(43,38,1)]),'t')
    S.render(); scales(S,'b',4)
    x,y=43,48
    E=['.WWt.','WWkkt','tkkkT','tkkWt','.ttt.']
    M={'W':WHITE,'k':('k',0),'t':('t',3),'T':('t',4)}
    for j,row in enumerate(E):
        for i,ch in enumerate(row):
            if ch=='.': S.px(x+i,y+j,'o'); continue
            c=M[ch]
            if ch=='t' and j>=3: c=('t',2)
            S.px(x+i,y+j,c)
    for i in range(1,4): S.px(x+i,y-1,'o'); S.px(x+i,y+5,'o')
    for j in range(1,4): S.px(x-1,y+j,'o'); S.px(x+5,y+j,'o')
    S.px(55,56,('b',0)); S.line([(51,59),(54,59)],('b',0))
    S.px(41,56,('b',4)); S.px(42,56,('b',4))
    for x in (39,41): S.px(x,77,('k',2))
    return S
def young():
    S=Sprite()
    wing(S,(37,52),(32,32),[(33,40)],[(24,38),(23,46),(28,52)],bias=-.35,arm_r=(2,1))
    S.add(tube([(28,61,4.5),(20,63,3.6),(14,67,2.8),(12,72,2),(15,75,1.4)]),'b')
    S.add(poly([(12,73),(18,74),(13,78)]),'t')
    S.add(tube([(31,63,3.4),(33,70,2.4),(32,75,2.2)]),'b',bias=-.4); S.add(ell(34,76,2.6,1.4),'b',bias=-.4)
    S.add(tube([(49,63,3),(51,70,2.2),(51,75,2)]),'b',bias=-.4); S.add(ell(53,76,2.4,1.4),'b',bias=-.4)
    body=S.add(ell(40,62,12.5,8,-6),'b')
    S.add(ell(42,67,10,3.6,-6),'c',sep=False,clip=body)
    S.add(tube([(47,59,6),(53,50,4.6),(56,43,4.2)]),'b',sep=False)
    S.add(tube([(51,61,3),(56,52,2.4),(59,45,2)]),'c',sep=False)
    S.add(tube([(55,35,1.8),(52,31,1.1),(50,30,0.6)]),'t',bias=-.25)
    S.add(ell(58,38,7.5,6.5,8),'b',sep=False)
    S.add(tube([(62,39,4.2),(68,41,3.2)]),'b',sep=False)
    S.add(tube([(61,44,1.8),(67,44.5,1.2)]),'c',sep=False)
    S.add(tube([(58,34,2),(56,30,1.3),(54,28,0.6)]),'t')
    wing(S,(42,55),(38,30),[(39,39)],[(30,35),(28,44),(33,53)],arm_r=(2.2,1))
    S.add(ell(33,64,6,7,-15),'b')
    S.add(tube([(33,67,3.4),(31,72,2.4),(30,75,2.2)]),'b',sep=False); S.add(ell(32,76,3,1.6),'b')
    S.add(tube([(47,62,3.4),(47,69,2.5),(48,75,2.2)]),'b'); S.add(ell(50,76,2.8,1.6),'b')
    S.render(); scales(S,'b',3)
    eye(S,60,36,big=True)
    S.px(69,40,('b',0)); S.line([(64,43),(68,43)],('b',0))
    for x,y in [(53,42),(50,48),(46,53)]:
        S.px(x-1,y,('t',2)); S.px(x-2,y-1,('t',3))
    for x in (31,34,49,52,36,55): S.px(x,78,('k',2))
    return S
def elder():
    S=Sprite()
    # far wing part spread, high
    wing(S,(37,42),(20,5),[(26,19)],[(8,15),(5,28),(10,38),(22,44)],bias=-.4,arm_r=(2.6,1.2))
    S.add(tube([(26,57,6.5),(15,60,5.2),(8,67,4),(10,74,3),(20,77,2.2),(30,76,1.4)]),'b')
    S.add(poly([(28,72),(36,71),(32,78)]),'t')
    S.add(tube([(34,58,4.6),(38,67,3.4),(37,75,2.8)]),'b',bias=-.4); S.add(ell(40,76,3.4,1.8),'b',bias=-.4)
    S.add(tube([(56,60,4),(60,68,3),(60,75,2.6)]),'b',bias=-.4); S.add(ell(62,76,3.2,1.7),'b',bias=-.4)
    body=S.add(ell(42,56,18,11,-10),'b')
    S.add(ell(45,63,14,5,-10),'c',sep=False,clip=body)
    S.add(tube([(53,52,8.5),(59,40,6.6),(62,29,5.6)]),'b',sep=False)
    S.add(tube([(58,55,4.5),(63,43,3.4),(66,33,2.6)]),'c',sep=False)
    # big swept horns
    S.add(tube([(60,19,3),(54,12,2.2),(47,8,1.4),(42,8,0.7)]),'t',bias=-.25)
    S.add(ell(64,22,9,7.5,10),'b',sep=False)
    S.add(tube([(68,23,5.4),(75,26,4),(77,27,3.4)]),'b',sep=False)
    S.add(tube([(67,29,2.4),(75,30,1.8)]),'c',sep=False)
    S.add(tube([(63,17,3.2),(58,9,2.4),(52,4,1.6),(47,3,0.8)]),'t')
    # beard / chin tuft (cream)
    S.add(tube([(64,30,2.2),(63,35,1.4),(61,38,0.8)]),'c')
    # near wing, part spread
    wing(S,(46,47),(34,6),[(39,23)],[(22,15),(18,28),(20,39),(32,47)],arm_r=(3,1.3))
    S.add(ell(32,61,9,10,-15),'b')
    S.add(tube([(32,66,5),(31,72,3.4),(30,75,3)]),'b',sep=False); S.add(ell(33,76,4.2,2),'b')
    S.add(tube([(53,58,5),(53,67,3.6),(55,75,3)]),'b'); S.add(ell(57,76,3.8,1.9),'b')
    S.render(); scales(S,'b',3)
    # calm, half-closed eye: lid line over a narrow iris
    x,y=66,20
    for i in range(-1,4): S.px(x+i,y-1,'o')
    for i in range(0,3): S.px(x+i,y,('b',0))
    S.px(x,y+1,('t',3)); S.px(x+1,y+1,('t',4)); S.px(x+2,y+1,('k',0))
    S.px(x-1,y-2,('b',4)); S.px(x,y-2,('b',4))   # brow highlight
    S.px(77,25,('b',0)); S.line([(71,29),(76,29)],('b',0))
    # long whiskers (cream), trailing from snout
    S.line([(73,28),(76,31),(77,35),(76,39),(78,42)],('c',3))
    S.line([(70,28),(70,32),(68,36),(69,40)],('c',2))
    for x,y in [(57,27),(55,33),(53,39),(50,45)]:
        S.px(x-1,y,('t',2)); S.px(x-2,y,('t',1)); S.px(x-2,y-1,('t',3)); S.px(x-3,y-1,('t',2)); S.px(x-3,y-2,('t',3))
    for x in (34,37,58,61,41,64): S.px(x,78,('k',2))
    return S
STAGES=[egg,baby,young,grown,elder]
if __name__=='__main__':
    import os
    os.makedirs('/tmp/out',exist_ok=True)
    ims=[f().image() for f in STAGES]
    for i,im in enumerate(ims): im.save(f'/tmp/out/dragon_{i}.png')
    W=Image.new('RGBA',(80*5*5,80*5),(255,255,255,255))
    for i,im in enumerate(ims): W.alpha_composite(im.resize((400,400),Image.NEAREST),(i*400,0))
    W.save('/tmp/strip.png')
    for i,im in enumerate(ims):
        a=np.array(im)[...,3]; ys=np.nonzero(a.any(1))[0]; print(i,'height',ys[-1]-ys[0]+1,'rows',ys[0],ys[-1])
