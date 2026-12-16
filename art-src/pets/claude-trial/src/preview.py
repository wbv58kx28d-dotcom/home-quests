import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from stages import *
from PIL import ImageDraw, ImageFont
def ramp(a,b,n=5):  # dark->light
    return [tuple(int(a[k]+(b[k]-a[k])*i/(n-1)) for k in range(3)) for i in range(n)]
PAL={
 'Reference (for recolour)':RAMPS,
 'Ember':dict(RAMPS,b=[(34,26,24),(52,42,37),(66,54,47),(91,76,67),(120,104,92)],c=[(120,34,18),(190,60,22),(236,104,22),(248,150,36),(253,196,70)],t=[(110,36,18),(200,80,24),(242,120,24),(252,170,46),(255,214,110)]),
 'Frost':dict(RAMPS,b=[(52,72,120),(84,112,170),(124,156,206),(170,198,232),(214,232,248)],c=[(150,160,176),(196,204,216),(226,232,240),(242,246,250),(255,255,255)],t=[(70,40,110),(110,62,160),(150,96,200),(190,140,230),(226,196,250)]),
 'Moss':dict(RAMPS,b=[(30,62,34),(46,90,44),(70,122,56),(104,156,72),(150,190,100)],c=[(150,126,82),(190,166,112),(218,198,140),(236,220,170),(250,240,206)],t=[(120,84,20),(170,124,30),(214,166,46),(240,204,82),(252,232,150)]),
}
sprites=[f() for f in STAGES]
names=['0 Egg','1 Baby','2 Young','3 Grown','4 Elder']
SC=4; cell=80*SC; pad=16; lab=34
ref=Image.open(__import__('os').path.join(__import__('os').path.dirname(__file__),'ref_pixellab.png')).convert('RGBA')
rows=list(PAL.items())
W=pad+ (cell+pad)*6; H=lab+pad+(cell+lab)*len(rows)+pad+ 80+lab
img=Image.new('RGBA',(W,H),(246,242,234,255)); d=ImageDraw.Draw(img)
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
except: F=f=ImageFont.load_default()
d.text((pad,8),'Pixel Lab reference',font=F,fill=(40,30,30))
for i,n in enumerate(names): d.text((pad+(cell+pad)*(i+1),8),'Claude: '+n,font=F,fill=(40,30,30))
y=lab+pad
for ri,(pn,ramps) in enumerate(rows):
    if ri==0:
        r=ref.resize((64*SC,64*SC),Image.NEAREST); img.alpha_composite(r,(pad+(cell-64*SC)//2,y+cell-64*SC))
    d.text((pad,y+cell+6),pn,font=f,fill=(90,80,80))
    for i,S in enumerate(sprites):
        im=S.image(ramps=ramps).resize((cell,cell),Image.NEAREST)
        x=pad+(cell+pad)*(i+1); d.rectangle([x,y,x+cell-1,y+cell-1],fill=(255,255,255,255))
        img.alpha_composite(im,(x,y))
    y+=cell+lab
d.text((pad,y),'Actual size (1x), Ember palette',font=f,fill=(90,80,80)); y+=24
img.alpha_composite(ref,(pad,y-0)) if False else img.alpha_composite(ref.resize((64,64),Image.NEAREST),(pad,y+10))
for i,S in enumerate(sprites): img.alpha_composite(S.image(ramps=PAL['Ember']),(pad+90+i*90,y))
img.save(sys.argv[1])
import os
os.makedirs(sys.argv[2],exist_ok=True)
for i,S in enumerate(sprites): S.image().save(f'{sys.argv[2]}/dragon_{i}.png')
