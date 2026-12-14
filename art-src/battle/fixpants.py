# The orc chibi guard edit darkened its navy pants to near-black purple: shift those pixels back to navy.
import numpy as np,colorsys
from PIL import Image
def fix(a,y0):
    a=a.copy()
    for y in range(y0,a.shape[0]):
        for x in range(a.shape[1]):
            if not a[y,x,3]: continue
            h,l,s=colorsys.rgb_to_hls(*(a[y,x,:3]/255.))
            if 0.77<h<0.92 and l<.32:
                r,g,b=colorsys.hls_to_rgb(222/360,min(.4,l*1.25+.04),.16);a[y,x,:3]=[int(r*255),int(g*255),int(b*255)]
    return a
if __name__=='__main__':
    a=np.array(Image.open('eyes/orc_chibi.png').convert('RGBA'));Image.fromarray(fix(a,60)).save('eyes/orc_chibi.png')
