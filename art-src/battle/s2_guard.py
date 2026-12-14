# Stage 2: pose each turned body in a sword guard toward the right (edit_image_pro_flash), 2 seeds.
from plb import *
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
G=('Change only the pose: the same bald character, still turned three-quarters toward the right, now stands in a ready fighting guard, '
   'feet apart, knees slightly bent, an iron sword held up in front in his hands pointing toward the right side of the image. '
   'Keep the face, head, ears, skin, outfit, colours, outline and size exactly the same.')
for k in B:
    for s in (1,2):
        go(f'guard_{k}_{s}','edit_image_pro_flash',{'image_base64':b64(f'turn/{k}/01.png'),'method':'text','no_background':True,'seed':s,'description':G})
