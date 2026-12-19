import json
from PIL import Image
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
P=['body','mask','eyes','hair_short','hair_long','hair_spiky','hair_pony','hair_bun','hair_curly','hair_mohawk','hair_braids','face_stubble','face_beard','face_mustache','hat_band','hat_helm','hat_hood','hat_wizard','hat_crown','hair_pigtails','hair_bob','hair_spacebuns','hair_sidepony','hair_wavy','hair_puffs','hair_curls','hair_halfup','hair_fishtail','face_freckles','face_cheeks','face_glasses','face_stars','hat_bow','hat_flowers','hat_tiara','hat_pirate','hat_catears','hat_horns','hat_stars']
X0,Y0,W,H=6,2,48,76
A=Image.new('RGBA',(len(P)*W,len(B)*H),(0,0,0,0))
for i,k in enumerate(B):
  for j,p in enumerate(P):
    im=Image.open(f'eyes/eyes_{k}.png' if p=='eyes' else f'out/{k}/{p}.png').convert('RGBA').crop((X0,Y0,X0+W,Y0+H))
    if p=='mask':  # keep mask only where body is opaque, alpha 255 there
      b=Image.open(f'out/{k}/body.png').convert('RGBA').crop((X0,Y0,X0+W,Y0+H))
      im.putalpha(b.getchannel('A'))
    A.paste(im,(j*W,i*H))
A.save('../../art/heroes.png',optimize=True)
meta=json.load(open('out/meta.json'))
out={'w':W,'h':H,'bases':B,'parts':P,'ref':{k:meta[k]['ref'] for k in B},'hair':{k:meta[k]['layers'] for k in B}}
open('out/heroart.json','w').write(json.dumps(out,separators=(',',':')))
print(A.size)
