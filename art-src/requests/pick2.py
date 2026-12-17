# Pass 2 (2026-12-17, ART-REQUESTS-INDEX section 1): copy the chosen takes and build the pet idle strips.
# Run from art-src/requests after gen.py craft paw pin bridge place foot2, fetch.py and ../pets/idle.py fetch.
import os, shutil
from PIL import Image
SPR, ICO, KID, PET = '../sprites', '../../art/icons', '../../art/kid', '../pets'
PICK = {
 'craft/plank_s1': f'{ICO}/plank', 'craft/ingot_s2': f'{ICO}/ingot', 'craft/leather_s1': f'{ICO}/leather',
 'craft/ration_s1': f'{ICO}/ration', 'craft/stew_s1': f'{ICO}/stew', 'craft/feast_s1': f'{ICO}/feast',
 'paw/paw_s1': f'{ICO}/paw', 'paw/paw_empty_s1': f'{ICO}/paw_empty',
 'pin/heart_s1': f'{KID}/pin-heart', 'pin/boots_s1': f'{KID}/pin-boots', 'pin/potion_s2': f'{KID}/pin-potion',
 'pin/star_s1': f'{KID}/pin-star', 'pin/sun_s2': f'{KID}/pin-sun', 'pin/fish_s2': f'{KID}/pin-fish',
 'pin/feather_s2': f'{KID}/pin-feather', 'pin/crystal_s1': f'{KID}/pin-crystal', 'pin/compass_s2': f'{KID}/pin-compass',
 'bridge/stonebridge_h_1_s1': f'{SPR}/stonebridge_h_1', 'bridge/stonebridge_v_1_s1': f'{SPR}/stonebridge_v_1',
 'bridge/stonebridge_d1_1_s1': f'{SPR}/stonebridge_d1_1', 'bridge/stonebridge_d2_1_s1': f'{SPR}/stonebridge_d2_1',
 'bridge/woodbridge_h_1_s2': f'{SPR}/woodbridge_h_1', 'bridge/woodbridge_v_1_s2': f'{SPR}/woodbridge_v_1',
 'bridge/woodbridge_d1_1_s2': f'{SPR}/woodbridge_d1_1', 'bridge/woodbridge_d2_1_s2': f'{SPR}/woodbridge_d2_1',
 'bridge/footbridge_h_1_s1': f'{SPR}/footbridge_h_1', 'bridge/footbridge_v_1_s2': f'{SPR}/footbridge_v_1',
 'bridge/ford_1_s2': f'{SPR}/ford_1', 'bridge/ford_2_s1': f'{SPR}/ford_2',
 'bridge/ashbridge_h_1_s1': f'{SPR}/ashbridge_h_1', 'bridge/ashbridge_v_1_s1': f'{SPR}/ashbridge_v_1',
 'bridge/icebridge_h_1_s1': f'{SPR}/icebridge_h_1', 'bridge/icebridge_v_1_s1': f'{SPR}/icebridge_v_1',
 'place/gearlock_1_s1': f'{SPR}/gearlock_1', 'place/stair_1_s1': f'{SPR}/stair_1', 'place/cinderford_1_s2': f'{SPR}/cinderford_1',
 'place/glasswalk_1_s1': f'{SPR}/glasswalk_1', 'place/ashfall_1_s2': f'{SPR}/ashfall_1', 'place/frostgate_1_s1': f'{SPR}/frostgate_1',
 'place/stargazer_1_s2': f'{SPR}/stargazer_1', 'place/gullwing_1_s1': f'{SPR}/gullwing_1', 'place/cove_1_s1': f'{SPR}/cove_1',
 'place/wayfarer_1_s2': f'{SPR}/wayfarer_1',
}
for src, dst in PICK.items():
    os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(f'cand/{src}.png', dst + '.png')
# Idle strips: generated frames 1..8 side by side; frame 8 is pinned back to the still, so the loop is seamless.
for k in ('dragon', 'wolf', 'cat'):
    for s in (1, 2, 3, 4):
        d = f'{PET}/idle_raw/{k}_{s}_s1'; strip = Image.new('RGBA', (80 * 8, 80))
        for i in range(8): strip.alpha_composite(Image.open(f'{d}/{i + 1:02d}.png').convert('RGBA'), (80 * i, 0))
        strip.save(f'{PET}/{k}_{s}_idle.png')
print('done')
