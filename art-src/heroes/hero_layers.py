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
 'hair_pigtails':'medium brown hair in two high pigtails, one on each side of the head',
 'hair_bob':'a short rounded medium brown bob cut at the chin, with a straight fringe',
 'hair_spacebuns':'medium brown hair in two small round buns on top of the head, one on each side',
 'hair_sidepony':'medium brown hair in a ponytail tied on one side, falling over the shoulder',
 'hair_wavy':'long wavy medium brown hair falling past the shoulders',
 'hair_puffs':'medium brown hair in two big round afro puffs, one on each side of the head',
 'hair_curls':'very long medium brown ringlet curls falling to the middle of the back',
 'hair_halfup':'long medium brown hair, the top half tied back in a small knot and the rest falling loose',
 'hair_fishtail':'medium brown hair in one long thick fishtail braid over the shoulder',
 'hat_bow':'a big pink ribbon bow on top of the head',
 'hat_flowers':'a crown of small white, pink and yellow flowers around the head',
 'hat_tiara':'a small sparkling silver tiara with a blue gem',
 'hat_pirate':'a black pirate tricorn hat with a gold trim',
 'hat_catears':'a headband with two soft pointed cat ears',
 'hat_horns':'two small curved dragon horns, pale gold, growing from the head',
 'hat_stars':'a ring of small glowing golden stars floating above the head',
 'face_freckles':'a few light brown freckles across the nose and cheeks',
 'face_cheeks':'soft rosy pink blush on both cheeks',
 'face_glasses':'round thin gold-rimmed glasses',
 'face_stars':'fun star-shaped pink sunglasses',
}
jobs=json.load(open('layerjobs.json')) if os.path.exists('layerjobs.json') else {}
seed=int(sys.argv[1]) if len(sys.argv)>1 else 1
ONLY=sys.argv[2:]   # part names to queue (default all)
for k in B:
    img=base64.b64encode(open(f'bases/bald_{k}.png','rb').read()).decode()
    for part,d in P.items():
        if ONLY and part not in ONLY: continue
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
