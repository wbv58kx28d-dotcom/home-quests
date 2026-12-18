# Archer stance (Josh, 2026-12-18: the bow must be held by its frame, ready to shoot). Stage A: pose each eye-fixed
# guard body as an archer holding a plain bow by the middle of its frame (2 seeds). Stage B removes the bow so the
# tiers can be layered like the swords. python3 s8_archer.py poseq|posef|plainq|plainf
from plb import *
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
POSE=('Change only the arms: the same bald character, still turned three-quarters toward the right with the same legs, head and face, '
      'now holds a plain wooden bow out toward the right side of the image in the front hand, the fist closed around the middle of '
      'the bow\'s wooden frame, the bow standing upright, the back hand drawing the string back toward the chest with an arrow nocked, '
      'ready to shoot. Keep the face, head, ears, skin, outfit, colours, outline and size exactly the same.')
PLAIN=('Remove the bow and the arrow completely. Keep both arms and hands exactly where they are, the front fist still closed as if '
       'gripping something and the back hand still near the chest. Change nothing else: keep the face, body, outfit, pose, outline and colours exactly the same.')
APICK={'human_heroic':1,'orc_heroic':1,'elf_heroic':1,'human_chibi':1,'orc_chibi':1,'elf_chibi':1}
PPICK={'human_heroic':1,'orc_heroic':2,'elf_heroic':1,'human_chibi':1,'orc_chibi':2,'elf_chibi':1}   # chosen archer_plain take
TPICK={'longbow':{'human_heroic':1,'orc_heroic':1,'elf_heroic':2,'human_chibi':1,'orc_chibi':1,'elf_chibi':2},
       'starbow':{'human_heroic':1,'orc_heroic':1,'elf_heroic':1,'human_chibi':1,'orc_chibi':1,'elf_chibi':1}}
D={'human':'a bald human adventurer','orc':'a bald green orc adventurer','elf':'a bald elf adventurer with pointed ears'}
IDLE=('archer idle loop: holds the aim steady, breathing, shoulders rise and fall slightly, the front fist stays held out in the same place, '
      'the back hand stays at the chest, feet stay planted, returns to the starting pose')
TIERS={'longbow':'a taller dark yew longbow with a wrapped leather grip','starbow':'an elegant bow with a glowing pale blue string and small gold star studs'}
TIER=('Replace the plain wooden bow with {d}, held the same way by the middle of its frame in the same front fist, the same arrow nocked. '
      'Change nothing else: keep the face, body, outfit, arms, hands, pose, outline and colours exactly the same.')
if __name__=='__main__':
    c=sys.argv[1]; only=sys.argv[2:] or B
    for k in only:
        for s in (1,2):
            if c=='poseq': go(f'archer_{k}_{s}','edit_image_pro_flash',{'image_base64':b64(f'eyes/{k}.png'),'method':'text','no_background':True,'seed':s,'description':POSE})
            if c=='posef': print(k,s,fetch(f'archer_{k}_{s}',f'archer/{k}_{s}'))
            src=f'archer/{k}_{APICK[k]}/00.png'
            if c=='plainq': go(f'archerplain_{k}_{s}','edit_image_pro_flash',{'image_base64':b64(src),'method':'text','no_background':True,'seed':s,'description':PLAIN})
            if c=='plainf': print(k,s,fetch(f'archerplain_{k}_{s}',f'archer_plain/{k}_{s}'))
            if c=='idleq' and s==1:
                r,b=k.split('_')
                go(f'archeridle_{k}','animate_image_pixminimax',{'first_frame_base64':b64(f'archer_plain/{k}_{PPICK[k]}/00.png'),'description':IDLE,'frame_count':8,'seed':1,'direction':'east',
                   'subject_description':f'{D[r]}{" with chibi proportions" if b=="chibi" else ""} in an orange leather tunic, navy pants and brown boots, the front fist held out as if holding a bow, the back hand at the chest',
                   'initial_pose':'archer stance turned three-quarters toward the right, front arm held out, feet apart'})
            if c=='idlef' and s==1: print(k,fetch(f'archeridle_{k}',f'archer_idle/{k}'))
            for w,d in TIERS.items():
                if c=='tierq': go(f'archertier_{w}__{k}_{s}','edit_image_pro_flash',{'image_base64':b64(src),'method':'text','no_background':True,'seed':s,'description':TIER.format(d=d)})
                if c=='tierf': print(k,w,s,fetch(f'archertier_{w}__{k}_{s}',f'archer_tier/{w}__{k}_{s}'))
