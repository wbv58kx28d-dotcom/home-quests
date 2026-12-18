# Fetch the new hero-look edits (docs/ART-REQUESTS-HEROES.md): standing layers from ../heroes/layerjobs.json into
# ../heroes/layers/<part>__<base>__<seed>.png, battle parts from jobs.json into parts/part_<part>__<base>/.
import json, os, shutil, sys
from plb import fetch, jobs
NEW = ['hair_pigtails','hair_bob','hair_spacebuns','hair_sidepony','hair_wavy','hair_puffs','hair_curls','hair_halfup','hair_fishtail',
       'hat_bow','hat_flowers','hat_tiara','hat_pirate','hat_catears','hat_horns','hat_stars','face_freckles','face_cheeks','face_glasses','face_stars']
B = ['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
lj = json.load(open('../heroes/layerjobs.json')); ok = 0; n = 0
for p in NEW:
    for b in B:
        for s in (1, 2, 3):
            k = f'{p}__{b}__{s}'
            if k in lj:
                n += 1; out = f'../heroes/layers/{k}.png'
                if os.path.exists(out): ok += 1; continue
                jobs[k] = lj[k]
                if fetch(k, f'/tmp/hl/{k}'): shutil.copy(f'/tmp/hl/{k}/00.png', out); ok += 1
        k = f'part_{p}__{b}'
        if k in jobs:
            n += 1
            if fetch(k, f'parts/{p}__{b}'): ok += 1
print(ok, 'of', n)
