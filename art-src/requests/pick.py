# Copy the chosen Pixel Lab take of each request to the path the request names. Run from art-src/requests.
import os, shutil, colorsys
from collections import Counter
from PIL import Image
SPR, RAW, ICO = '../sprites', '../vary/raw', '../../art/icons'
PICK = {  # candidate -> destination
 'spr/sky_3': f'{SPR}/sky_3', 'spr/sky_4': f'{SPR}/sky_4',
 'spr/greatpeak_1_r': f'{SPR}/greatpeak_1', 'spr/greatpeak_2_r': f'{SPR}/greatpeak_2',
 'spr/greatsnow_1': f'{SPR}/greatsnow_1', 'spr/greatsnow_2': f'{SPR}/greatsnow_2',
 'spr/ridge_1': f'{SPR}/ridge_1', 'spr/ridge_2': f'{SPR}/ridge_2', 'spr/ridge_3': f'{SPR}/ridge_3',
 'spr/snowridge_1_r': f'{SPR}/snowridge_1', 'spr/snowridge_2_r': f'{SPR}/snowridge_2', 'spr/snowridge_3': f'{SPR}/snowridge_3',
 'spr/dune_1': f'{SPR}/dune_1', 'spr/dune_2': f'{SPR}/dune_2', 'spr/palm_1': f'{SPR}/palm_1', 'spr/palm_2': f'{SPR}/palm_2',
 'spr/boat_1_r': f'{SPR}/boat_1', 'spr/boat_2': f'{SPR}/boat_2', 'spr/jetty_1_r': f'{SPR}/jetty_1',
 'spr/seastack_1': f'{SPR}/seastack_1', 'spr/seastack_2': f'{SPR}/seastack_2', 'spr/lavapool_1': f'{SPR}/lavapool_1',
 'spr/moon_3': f'{SPR}/moon_3', 'spr/rift_3': f'{SPR}/rift_3',
 'tex/tex_scree_1_s1': f'{RAW}/tex_scree_1', 'tex/tex_drygrass_1_s31': f'{RAW}/tex_drygrass_1',
 'tex/tex_meadow_1_s1': f'{RAW}/tex_meadow_1', 'tex/tex_forestfloor_1_s11': f'{RAW}/tex_forestfloor_1',
 'tex/tex_dunegrass_1_s11': f'{RAW}/tex_dunegrass_1', 'tex/tex_scorched_1_s1': f'{RAW}/tex_scorched_1',
 'tex/tex_crust_1_s31': f'{RAW}/tex_crust_1', 'tex/tex_frost_1_s11': f'{RAW}/tex_frost_1',
 'tex/tex_ice_1_s11': f'{RAW}/tex_ice_1', 'tex/tex_marsh_1_s1': f'{RAW}/tex_marsh_1', 'tex/tex_mud_1_s31': f'{RAW}/tex_mud_1',
 'tex/tex_furrow_1_s32': f'{RAW}/tex_furrow_1', 'tex/tex_crop_1_s31': f'{RAW}/tex_crop_1', 'tex/tex_cobble_1_s11': f'{RAW}/tex_cobble_1',
 'tex/tex_grass_3_s3': f'{RAW}/tex_grass_3', 'tex/tex_rock_3_s13': f'{RAW}/tex_rock_3',
 'tex/tex_snow_3_s13': f'{RAW}/tex_snow_3', 'tex/tex_ash_3_s13': f'{RAW}/tex_ash_3',
 'tex/cliff_snow_1_s2': f'{RAW}/cliff_snow_1', 'tex/cliff_ash_1_s1': f'{RAW}/cliff_ash_1', 'tex/cliff_grass_1_s1': f'{RAW}/cliff_grass_1',
 'icon/cap_s1': f'{ICO}/cap', 'icon/hood_s2': f'{ICO}/hood', 'icon/helm_s1': f'{ICO}/helm', 'icon/gloves_s1': f'{ICO}/gloves',
 'icon/mitts_s1': f'{ICO}/mitts', 'icon/gauntlets_s1': f'{ICO}/gauntlets', 'icon/grain_s2': f'{ICO}/grain',
 'icon/obsidian_s1': f'{ICO}/obsidian', 'icon/star_s1': f'{ICO}/star', 'icon/trailpack_s2': f'{ICO}/trailpack',
 'icon/explorerpack_s1': f'{ICO}/explorerpack',
}
ARMOUR = {'cloth_head': 1, 'cloth_chest': 2, 'cloth_hands': 1, 'cloth_feet': 1, 'leather_head': 1, 'leather_chest': 1,
          'leather_hands': 1, 'leather_feet': 1, 'metal_head': 1, 'metal_chest': 1, 'metal_hands': 2, 'metal_feet': 1}
def hls(p): return colorsys.rgb_to_hls(*(v / 255 for v in p[:3]))
def armour(src, dst):
    """Red-dyed parts become the mask (white) and turn grey in the base, keeping their light and dark."""
    im = Image.open(src).convert('RGBA'); px = im.load()
    mask = Image.new('RGBA', im.size, (0, 0, 0, 255)); pm = mask.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, l, s = hls(px[x, y])
            if (h < 0.06 or h > 0.94) and s > 0.25 and 0.07 < l < 0.88:  # the red dye
                pm[x, y] = (255, 255, 255, 255); v = round(l * 255); px[x, y] = (v, v, v, a)
    im.save(dst + '.png'); mask.save(dst + '_mask.png')
def hedge(src, dst):
    """Full-width hedge strip; the pink flowers Pixel Lab added are painted over with the commonest nearby green."""
    im = Image.open(src).convert('RGBA'); px = im.load(); W, H = im.size
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a and r > g:
                near = Counter(px[(x + dx) % W, y + dy] for dx in range(-3, 4) for dy in range(-2, 3)
                               if 0 <= y + dy < H and px[(x + dx) % W, y + dy][3] and px[(x + dx) % W, y + dy][0] <= px[(x + dx) % W, y + dy][1])
                if near: px[x, y] = near.most_common(1)[0][0]
    im.save(dst + '.png')
if __name__ == '__main__':
    for k, d in PICK.items(): shutil.copy(f'cand/{k}.png', d + '.png')
    os.makedirs(f'{ICO}/armour', exist_ok=True)
    for k, s in ARMOUR.items(): armour(f'cand/armour/{k}_s{s}.png', f'{ICO}/armour/{k}')
    hedge('cand/tex/hedge_1_s2.png', f'{RAW}/hedge_1')
    print('copied', len(PICK), '+', len(ARMOUR), 'armour + hedge')
