# Stage 1: turn each bald base three-quarters toward the right (rotate_image, south-east view).
from plb import *
from PIL import Image
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
os.makedirs('pad',exist_ok=True)
for k in B:
    c=Image.new('RGBA',(80,80));c.alpha_composite(Image.open(f'../heroes/bases/bald_{k}.png').convert('RGBA'),(6,0));c.save(f'pad/{k}.png')
    race,build=k.split('_')
    go(f'turn_{k}','rotate_image',{'image_base64':b64(f'pad/{k}.png'),'direction':'south','seed':1,
       'description':f'bald {race} adventurer, {"tall heroic" if build=="heroic" else "chibi"} proportions, orange leather tunic, navy pants, brown boots'})
