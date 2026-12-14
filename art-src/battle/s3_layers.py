# Stage 3: on each chosen weaponless guard pose, add each hair/face/hat part and each weapon (one edit per part),
# so the parts can be cut out as layers (like ../heroes/hero_layers.py).
from plb import *
import shutil
PICK=json.load(open('pick.json'))   # body -> nosword file

src=open('../heroes/hero_layers.py').read();P=eval(src[src.index('P={'):src.index('}\n',src.index('P={'))+1][2:])
WEAP={'longsword':'a long steel longsword with a cross guard','greatsword':'a big two-handed greatsword with glowing blue runes on the blade','sword':'an iron short sword'}
only=sys.argv[1:] or list(PICK)
for k in only:
    img=b64(PICK[k])
    for part,d in P.items():
        go(f'part_{part}__{k}','edit_image_pro_flash',{'image_base64':img,'method':'text','no_background':True,'seed':1,
          'description':f'Give this exact same character {d}. Change nothing else: keep the face, ears, skin, body, outfit, pose, hands, outline and colours exactly the same.'})
    for w,d in WEAP.items():
        go(f'weap_{w}__{k}','edit_image_pro_flash',{'image_base64':img,'method':'text','no_background':True,'seed':1,
          'description':f'Put {d} in this character\'s hands, held in the same grip, pointing up toward the right side of the image. Change nothing else: keep the face, body, outfit, pose, hands, outline and colours exactly the same.'})
