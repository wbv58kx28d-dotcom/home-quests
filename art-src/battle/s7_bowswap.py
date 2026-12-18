# Bows, try 3 (Josh, 2026-12-18: the bow floats instead of sitting in the hands). Start from the sword edit, where the
# hands already grip a hilt, and swap the sword for the bow so the bow's grip lands in the same fist.
from plb import *
PICK=json.load(open('pick.json'))
BOWS={'bow':'a small plain pale wooden short bow with a string','longbow':'a dark yew longbow with a wrapped leather grip and a string',
      'starbow':'an elegant bow with a glowing pale blue string and small star studs'}
T=('Replace the sword with {d}. The hands keep exactly the same grip and hold the bow by the middle of its grip, the bow standing upright '
   'in front of the body, short enough that its top stays below the chin. Change nothing else: keep the face, body, outfit, pose, hands, outline and colours exactly the same.')
if __name__=='__main__':
    for k in PICK:
        for w,d in BOWS.items():
            for sd in (1,2):
                key=f'swap_{w}__{k}_s{sd}'
                if sys.argv[1]=='queue': go(key,'edit_image_pro_flash',{'image_base64':b64(f'weap/sword__{k}/00.png'),'method':'text','no_background':True,'seed':sd,'description':T.format(d=d)})
                else: print(key, fetch(key,f'weapc/swap_{w}__{k}_s{sd}'))
