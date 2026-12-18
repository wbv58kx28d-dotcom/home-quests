# Trial (2026-12-18, docs/ART-REQUESTS-GEAR.md section 4): metal chest and helm as edits on one body (human heroic),
# standing (../heroes/bases) and in the battle guard pose; armour_trial.py cuts the layer and lays it over the 8 idle frames.
from plb import *
PICK=json.load(open('pick.json'))
D=('Dress this exact same character in {d}. Change nothing else: keep the face, eyes, skin, arms, legs, pants, boots, pose, '
   'outline and colours of everything else exactly the same.')
ARM={'chest':'a fitted polished steel breastplate over the tunic, with a leather strap at each shoulder and small rivets',
     'helm':'a rounded polished steel helm with a short nose guard, the face still showing',
     'both':'a fitted polished steel breastplate with small rivets over the tunic and a rounded polished steel helm with a short nose guard, the face still showing'}
SRC={'stand':'../heroes/bases/bald_human_heroic.png','battle':PICK['human_heroic']}
if __name__=='__main__':
    for v,f in SRC.items():
        for a,d in ARM.items():
            for sd in (1,2):
                key=f'armour_{a}__{v}_s{sd}'
                if sys.argv[1]=='queue': go(key,'edit_image_pro_flash',{'image_base64':b64(f),'method':'text','no_background':True,'seed':sd,'description':D.format(d=d)})
                else: print(key, fetch(key,f'armour/{a}__{v}_s{sd}'))
