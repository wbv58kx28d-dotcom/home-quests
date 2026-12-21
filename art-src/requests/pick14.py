# Pass 14 picks (2026-12-21): python3 pick14.py [stones|lit|marks|icons|scenes|tray]. Run from art-src/requests after pass14.py fetch.
import sys, colorsys
from PIL import Image
C = 'cand/p14'; R = '../../art/runes'
def take(k, i=0): return Image.open(f'{C}/{k}/{i:02d}.png').convert('RGBA')
def fix_corner(im):
    # the picked blank stone has a chip in its bottom-left corner that every edit kept: mirror the clean bottom-right corner over it
    br = im.crop((36, 36, 48, 48)).transpose(Image.FLIP_LEFT_RIGHT)
    im = im.copy(); im.paste(br, (0, 36)); return im
STONES = {'fire': 'el_fire_s2', 'leaf': 'el_leaf_s2', 'stone': 'el_stone_s1', 'storm': 'el_storm_s1', 'water': 'el_water_s1',
          'light': 'el_light_s2', 'shadow': 'el_shadow_s2', 'spark': 'sp_spark_s2', 'ash': 'sp_ash_s2', 'dull': 'sp_dull_s1'}
def strip(im):
    # mark takes came back drawn on a stone: drop the dark, grey stone pixels and keep the coloured overlay
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if l < 0.32 or (s < 0.18 and l < 0.6): px[x, y] = (0, 0, 0, 0)
    return im
MARKS = {'m_hex': ('m_hex_s1', 13), 'm_frost': ('m_frost_s1', 4), 'm_shock': ('m_shock_s1', 4), 'm_glare': ('m_glare_s1', 10), 'm_weak': ('m_weak_s1', 0)}
if __name__ == '__main__':
    g = sys.argv[1]
    if g == 'stones':
        for k, src in STONES.items():
            im = take(src); im = fix_corner(im) if k != 'ash' else im
            im.save(f'{R}/{k}.png'); im.save(f'../runes/{k}.png')
    if g == 'marks':
        for k, (src, i) in MARKS.items(): strip(take(src, i)).save(f'{R}/{k}.png')
LIT = {'fire': 'lit_fire_s2', 'leaf': 'lit_leaf_s1', 'stone': 'lit_stone_s1', 'storm': 'lit_storm_s1', 'water': 'lit_water_s1',
       'light': 'lit_light_s1', 'shadow': 'lit_shadow_s2', 'spark': 'lit_spark_s3'}
def masked(im, base):
    # keep the lit take inside the stone's own shape (the Spark take came back on white)
    a = base.getchannel('A'); im = im.copy(); im.putalpha(a); return im
def diff(ed, base, t=40):
    # a mark = the pixels an edit changed on a finished stone
    out = Image.new('RGBA', ed.size, (0, 0, 0, 0)); e, b, o = ed.load(), base.load(), out.load()
    for y in range(ed.height):
        for x in range(ed.width):
            p, q = e[x, y], b[x, y]
            if p[3] > 128 and sum(abs(p[i] - q[i]) for i in range(3)) > t: o[x, y] = p
    return out
def hex_ring():
    # the Shadow stone's violet rim, lifted off the stone, brightened, notched with rune ticks, the top left corner left open for the count
    sh = Image.open(f'{R}/shadow.png').convert('RGBA'); s = sh.load()
    out = Image.new('RGBA', sh.size, (0, 0, 0, 0)); o = out.load()
    for y in range(48):
        for x in range(48):
            r, g, b, a = s[x, y]
            edge = min(x, y, 47 - x, 47 - y)
            if a < 128 or edge > 5 or (x < 16 and y < 16): continue
            h, l, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if sat > 0.25 and l > 0.3:
                tick = ((x + y) // 3) % 3 == 0
                o[x, y] = (122, 72, 214, 255) if tick else (min(255, r + 40), min(255, g + 30), 255, 255)
            elif edge in (1, 2) and not (x < 18 and y < 18):
                o[x, y] = (150, 100, 255, 110)   # soft violet haze just inside the band
    return out
def frost():
    # corners from the Pixel Lab take plus a thin sheet of pale ice over the face so the symbol still shows
    m = strip(take('m_frost_s1', 4)); sheet = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    base = Image.open('../runes/blank.png').convert('RGBA')
    for y in range(48):
        for x in range(48):
            if base.getpixel((x, y))[3] > 128 and 3 <= x <= 44 and 3 <= y <= 44: sheet.putpixel((x, y), (190, 230, 255, 70 if (x - y) % 9 else 110))
    sheet.alpha_composite(m); return sheet
def tint(im, target, base=(0x13, 0x12, 0x15)):
    # keep each pixel's lightness, take the hue and saturation of the class colour
    th, tl, ts = colorsys.rgb_to_hls(*[c / 255 for c in target])
    out = im.copy().convert('RGB'); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            h, l, s = colorsys.rgb_to_hls(*[c / 255 for c in px[x, y]])
            px[x, y] = tuple(int(c * 255) for c in colorsys.hls_to_rgb(th, l, max(s, ts) * 0.9))
    return out
ICONS = {'rank_tough': ('rank_tough_s1', 36), 'rank_elite': ('rank_elite_s1', 7), 'pow_whirl': ('pow_whirl_s1', 11),
         'pow_swap': ('pow_swap_s1', 15), 'pow_transmute': ('pow_transmute_s1', 18)}
SCENES = {# campsites: the second try (camp2, RPG scene style, 256x144); the first lo-fi takes stay in cand/p14/camp_*
          '../../art/cards/camp_meadow.png': 'camp2_meadow_s1', '../../art/cards/camp_lake.png': 'camp2_lake_s1', '../../art/cards/camp_hill.png': 'camp2_hill_s1',
          '../../art/app/splash-tall.png': 'sky_tall_s1', '../../art/app/splash-wide.png': 'sky_wide_s1'}
if __name__ == '__main__':
    if g == 'lit':
        for k, src in LIT.items():
            base = Image.open(f'{R}/{k}.png').convert('RGBA'); im = take(src)
            im = fix_corner(im) if k != 'spark' else im
            masked(im, base).save(f'{R}/{k}_on.png')
    if g == 'marks':
        hex_ring().save(f'{R}/m_hex.png'); frost().save(f'{R}/m_frost.png')
        diff(take('m_glaree_s2'), Image.open(f'{R}/fire.png').convert('RGBA')).save(f'{R}/m_glare.png')
    if g == 'tray':
        # the take has a white margin: key it out so the slab sits on the page (transparent outside its edge)
        t = take('tray_s2'); px = t.load()
        for y in range(t.height):
            for x in range(t.width):
                if min(px[x, y][:3]) > 235: px[x, y] = (0, 0, 0, 0)
        print('tray bbox', t.getbbox()); t.save(f'{R}/tray.png')
        for name, col in (('tray_mage', (0x11, 0x0e, 0x15)), ('tray_ranger', (0x0c, 0x14, 0x12))):
            im = tint(t, col); im.putalpha(t.getchannel('A')); im.save(f'{R}/{name}.png')
    if g == 'icons':
        for k, (src, i) in ICONS.items(): take(src, i).save(f'../../art/icons/{k}.png')
    if g == 'scenes':
        for out, src in SCENES.items(): take(src).convert('RGB').save(out)
