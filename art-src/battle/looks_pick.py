# Re-takes for the new hero looks: these seed-2 takes replace seed 1 where seed 1 was weak
# (orc heroic bob read as bald, elf chibi wavy covered an eye, tiaras and the elf flower crown too faint).
import shutil
STAND = [('hair_bob', 'orc_heroic'), ('hair_wavy', 'elf_chibi')]          # ../heroes/layers/<p>__<b>__2.png -> __1
BATTLE = [('hat_tiara', 'human_heroic'), ('hat_tiara', 'elf_chibi'), ('hat_flowers', 'elf_heroic')]  # parts_alt/<p>__<b>_s2 -> parts/<p>__<b>
for p, b in STAND: shutil.copy(f'../heroes/layers/{p}__{b}__2.png', f'../heroes/layers/{p}__{b}__1.png')
for p, b in BATTLE: shutil.copy(f'parts_alt/{p}__{b}_s2/00.png', f'parts/{p}__{b}/00.png')
print('ok')
