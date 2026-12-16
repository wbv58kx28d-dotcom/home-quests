import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from parts import *
def grown():
    S=Sprite()
    wing(S,(41,47),(30,13),[(34,26)],[(20,22),(15,34),(19,44),(28,49)],bias=-.35)
    S.add(tube([(28,59,5.5),(18,62,4.5),(12,69,3.5),(15,75,2.6),(25,77,2),(33,75,1.4)]),'b')
    S.add(poly([(32,72),(38,71),(36,77)]),'t')
    S.add(tube([(34,60,4),(37,68,2.8),(36,75,2.4)]),'b',bias=-.4); S.add(ell(38,76,3,1.6),'b',bias=-.4)
    S.add(tube([(53,61,3.5),(56,68,2.6),(56,75,2.2)]),'b',bias=-.4); S.add(ell(58,76,2.8,1.5),'b',bias=-.4)
    body=S.add(ell(41,59,15,9.5,-8),'b')
    S.add(ell(43,65,12,4.5,-8),'c',sep=False,clip=body)
    S.add(tube([(50,56,7.5),(55,46,5.8),(58,37,5)]),'b',sep=False)
    S.add(tube([(54,58,4),(58.5,48,3),(61.5,40,2.4)]),'c',sep=False)
    S.add(tube([(57,27,2.4),(52,21,1.6),(47,18,0.7)]),'t',bias=-.25)
    S.add(ell(60,31,8,6.8,10),'b',sep=False)
    S.add(tube([(64,31,4.8),(70,34,3.6),(73,35,3)]),'b',sep=False)
    S.add(tube([(63,37,2.2),(71,38,1.6)]),'c',sep=False)
    S.add(tube([(60,26,2.4),(56,19,1.6),(52,15,0.7)]),'t')
    S.add(tube([(56,32,1.2),(52,34,0.6)]),'t')  # cheek frill
    wing(S,(45,50),(37,13),[(41,28)],[(29,19),(22,30),(21,42),(28,50)])
    S.add(ell(32,62,7.5,8.5,-15),'b')   # thigh
    S.add(tube([(32,66,4),(31,72,2.8),(30,75,2.6)]),'b',sep=False)
    S.add(ell(32,76,3.6,1.8),'b')
    S.add(tube([(49,59,4.2),(49,67,3),(51,75,2.5)]),'b')
    S.add(ell(53,76,3.2,1.7),'b')
    S.render()
    scales(S,'b',3)
    eye(S,62,28,big=True)
    S.px(61,28,('b',0)); S.px(62,27,('b',0))  # brow
    S.px(73,33,('b',0)); S.line([(66,36),(72,36)],('b',0))
    for x,y in [(53,33),(51,38),(49,43),(47,47)]:
        S.add_tri=None
        S.px(x-1,y,('t',2)); S.px(x-2,y,('t',1)); S.px(x-2,y-1,('t',3)); S.px(x-3,y-1,('t',2)); S.px(x-3,y-2,('t',3))
    for x in (33,35,55,57,39,59): S.px(x,78,('k',2))
    return S
if __name__=='__main__':
    im=grown().image()
    im.save('/tmp/d3.png'); im.resize((480,480),Image.NEAREST).save('/tmp/d3x.png')
