# Submits one Pixel Lab edit job per part and base (bald base + text prompt); fetch results
# with get_image and save them as layers/<part>__<base>__<seed>.png.
import sys; sys.path.insert(0,'..')
from pl import call
import re,json,base64,time,os,sys
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
P={
 'hair_short':'short tidy medium brown hair',
 'hair_long':'long straight medium brown hair falling past the shoulders',
 'hair_spiky':'spiky medium brown hair',
 'hair_pony':'medium brown hair pulled back into a ponytail',
 'hair_bun':'medium brown hair tied up in a round top bun',
 'hair_curly':'big voluminous curly medium brown hair',
 'hair_mohawk':'a medium brown mohawk, the sides of the head shaved',
 'hair_braids':'medium brown hair in two long braids hanging over the shoulders',
 'face_stubble':'light medium brown stubble along the jaw',
 'face_beard':'a full short medium brown beard',
 'face_mustache':'a medium brown mustache',
 'hat_band':'a red cloth headband around the forehead',
 'hat_helm':'a simple round iron helmet',
 'hat_hood':'a dark purple cloth hood over the head',
 'hat_wizard':'a tall pointed dark blue wizard hat with a wide brim',
 'hat_crown':'a small golden crown',
}
jobs=json.load(open('layerjobs.json')) if os.path.exists('layerjobs.json') else {}
seed=int(sys.argv[1]) if len(sys.argv)>1 else 1
for k in B:
    img=base64.b64encode(open(f'bases/bald_{k}.png','rb').read()).decode()
    for part,d in P.items():
        key=f'{part}__{k}__{seed}'
        if key in jobs: continue
        while True:
            r=call('edit_image_pro_flash',{'image_base64':img,'method':'text','no_background':True,'seed':seed,
              'description':f'Give this exact same character {d}. Change nothing else: keep the face, ears, skin, body, outfit, pose, outline and colours exactly the same.'})
            t=r['result']['content'][0]['text']; m=re.search(r'"job_id": "([^"]+)"',t)
            if m: jobs[key]=m.group(1); break
            if 'concurrent' not in t: print(key,t[:300]); break
            time.sleep(12)
        json.dump(jobs,open('layerjobs.json','w'),indent=0)
print(len(jobs))
