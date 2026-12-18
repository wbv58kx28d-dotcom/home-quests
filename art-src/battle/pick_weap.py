# Chosen takes for the bow and staff layers (s5_bowstaff.py): copies weapc/<w>__<body>_s<n> to weap/<w>__<body>.
# Seeds 1-2 drew the bow fully drawn (the arm moved, so the layer would carry unrecoloured sleeve); 3-4 hold it at rest.
import json, os, shutil
PICK = json.load(open('pick.json'))
SEED = {'bow': 3, 'longbow': 3, 'starbow': 3, 'staff': 1, 'oakstaff': 1, 'runestaff': 1}
OVER = {('longbow', 'human_heroic'): 4}
for w, s in SEED.items():
    for k in PICK:
        s_ = OVER.get((w, k), s); os.makedirs(f'weap/{w}__{k}', exist_ok=True)
        shutil.copy(f'weapc/{w}__{k}_s{s_}/00.png', f'weap/{w}__{k}/00.png')
print('ok')

# Try 3 (s7_bowswap.py): bows swapped in for the sword in the sword edit, so they sit in the fist. These replace the above.
SWAP = {'bow': {'human_heroic': 1, 'elf_heroic': 1, 'human_chibi': 1, 'orc_chibi': 2, 'elf_chibi': 1, 'orc_heroic': 2},
        'longbow': {'human_heroic': 1, 'elf_heroic': 1, 'human_chibi': 1, 'orc_chibi': 2, 'elf_chibi': 2, 'orc_heroic': 1},
        'starbow': {'human_heroic': 1, 'elf_heroic': 1, 'human_chibi': 2, 'orc_chibi': 1, 'elf_chibi': 1, 'orc_heroic': 1}}
for w, d in SWAP.items():
    for k, s_ in d.items(): shutil.copy(f'weapc/swap_{w}__{k}_s{s_}/00.png', f'weap/{w}__{k}/00.png')
print('swapped')
