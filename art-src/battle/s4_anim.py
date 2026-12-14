# Stage 4: animate each eye-fixed weaponless guard body with a PixMiniMax combat idle (8 frames).
from plb import *
D={'human':'a bald human adventurer','orc':'a bald green orc adventurer','elf':'a bald elf adventurer with pointed ears'}
IDLE='battle-ready idle loop: holds the fighting guard steady, breathing, shoulders rise and fall slightly, hands stay together in front, feet stay planted, returns to the starting pose'
for k in sys.argv[1:]:
    r,b=k.split('_')
    go(f'idle_{k}','animate_image_pixminimax',{'first_frame_base64':b64(f'eyes/{k}.png'),'description':IDLE,'frame_count':8,'seed':1,'direction':'east',
       'subject_description':f'{D[r]}{" with chibi proportions" if b=="chibi" else ""} in an orange leather tunic, navy pants and brown boots, empty hands held together as if gripping a sword',
       'initial_pose':'fighting guard turned three-quarters toward the right, feet apart, both hands together in front'})
