# Stage 5 (2026-12-18, docs/ART-REQUESTS-COMBAT.md section 5): bow and staff weapon layers on each weaponless guard pose,
# same method as s3_layers.py (one edit per weapon; atlas_b.py cuts what changed). Two seeds each; pick in pick_weap.json.
from plb import *
PICK=json.load(open('pick.json'))
BOW='Put {d} in this character\'s hands exactly where they already are, the bow held upright in front of the body at rest, not drawn, the string relaxed, the arms and hands not moving at all. Change nothing else: keep the face, body, outfit, pose, outline and colours exactly the same.'
STAFF='Put {d} in this character\'s hands, held in the same grip, the staff standing upright with its head at the top toward the right side of the image. Change nothing else: keep the face, body, outfit, pose, outline and colours exactly the same.'
WEAP={'bow':(BOW,'a plain pale wooden short bow with a string'),'longbow':(BOW,'a tall dark yew longbow with a wrapped leather grip and a string'),
      'starbow':(BOW,'an elegant bow with a glowing pale blue string and small star studs'),'staff':(STAFF,'a plain wooden staff with a knot at the top'),
      'oakstaff':(STAFF,'a carved oak staff holding a small blue crystal at its head'),'runestaff':(STAFF,'a dark staff with glowing runes and a floating gold star at its head')}
if __name__=='__main__':
    cmd=sys.argv[1]; SEEDS=[int(x) for x in sys.argv[2:]] or [1,2]; ONLY=('bow','longbow','starbow') if 3 in SEEDS else WEAP
    for k in PICK:
        for w,(t,d) in WEAP.items():
            if w not in ONLY: continue
            for sd in SEEDS:
                key=f'weap_{w}__{k}_s{sd}'
                if cmd=='queue': go(key,'edit_image_pro_flash',{'image_base64':b64(PICK[k]),'method':'text','no_background':True,'seed':sd,'description':t.format(d=d)})
                else: print(key, fetch(key,f'weapc/{w}__{k}_s{sd}'))
