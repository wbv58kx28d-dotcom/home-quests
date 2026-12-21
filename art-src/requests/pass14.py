# Pass 14 (2026-12-21): card table campfires (docs/ART-REQUESTS-CARDS.md), sign-in skies (ART-REQUESTS-APPICON.md "Sign-in sky")
# and the rune board (ART-REQUESTS-RUNES.md).
# python3 pass14.py queue <group> [seeds] | fetch. Run from art-src/requests. Candidates in cand/p14/<key>/NN.png. Picks in pick14.py.
import sys, os, json
sys.path.insert(0, '.')
import pass12
from pass12 import go, fetch, b64
pass12.J = 'p14_jobs.json'; pass12.CAND = 'cand/p14'
pass12.jobs.clear(); pass12.jobs.update(json.load(open(pass12.J)) if os.path.exists(pass12.J) else {})
jobs = pass12.jobs
from PIL import Image
LOFI = ['#%02x%02x%02x' % c[:3] for c in sorted(c for _, c in Image.open('../lofi/palette.png').convert('RGB').getcolors(4096))]

# --- Card table campfires: 320x180 opaque (create_image_pro: 10 gens, 1 take)
CP = ('Cozy side-on 2D game scene backdrop, lo-fi storybook pixel art with soft warm shading, no people, no animals, no text. '
      'A small campfire is the star of the picture: a ring of stones set into the ground with a lively orange fire, EXACTLY in the middle left to right, low in the picture '
      '(its stones sit about 85 percent of the way down). The ground right round the fire is darker packed earth. Warm light only on the nearest grass and logs. '
      'Do NOT paint smoke, sparks or a big glow. Friendly and safe, never spooky: no dead trees, no ash, no bones. '
      'The top third of the picture is OPEN SKY ONLY, a smooth plain gradient with no trees, hills or big shapes reaching up into it. ')
CAMPS = {
 'meadow': 'Dusk: a meadow clearing at the edge of a friendly green wood (the wood low and to the sides), the sky a warm sunset gold and peach at the horizon turning pink then purple at the top. '
           'Two log benches either side of the fire, a lantern hanging on a short wooden post, a folded blanket on one log, a small basket of red apples, round green bushes.',
 'lake':   'Evening by a still lake: a pebbly shore across the front, calm water behind reflecting a pink and gold sky, a small wooden jetty off to one side, '
           'a red canoe pulled up on the bank, log benches by the fire, a kettle hanging on a little tripod over it, far low hills across the water.',
 'hill':   'Night on a grassy hilltop: a deep blue night sky with small sparse stars, soft green grass in the moonlight, a lone round leafy tree off to one side with a rope swing, '
           'far below in the valley a few cottages with warm lit windows, log benches round the fire and a lantern.',
}
def camp_refs():
    return [{'base64': b64('../../art/lofi/sill_room.png'), 'usage': 'the game\'s cozy lo-fi style: match its soft warm palette, clean pixel shapes and gentle shading'},
            {'base64': b64('../../art/scene/stargazers.png'), 'usage': 'a backdrop in the same set: match its side-on view, pixel scale and where the ground sits (ignore its colours)'}]
# --- Sign-in skies (opaque)
SP = ('A pixel art sunset sky, the whole picture is sky only: no ground, no hills, no buildings, no shield, no people, no text. '
      'A smooth banded gradient: soft mauve purple at the very top, through rose and warm orange, to warm gold at the very bottom. '
      'A big soft round sun, pale gold in the middle with soft orange rings round it, sitting low: its centre about 80 percent of the way down, in the middle left to right. '
      'A few small fluffy pink pixel clouds and tiny white sparkles, only in the top third. The middle band of the picture is quiet: plain soft colour, nothing in it. '
      'Same palette, banding and pixel size as the reference app icon. ')
SKIES = {'tall': (200, 400, 'Tall portrait picture.'), 'wide': (440, 300, 'Wide landscape picture.')}
def sky_refs(k):
    return [{'base64': b64('../appicon/final.png'), 'usage': 'the app icon: copy its sunset sky colours, banding, clouds, sparkles and pixel style exactly (ignore the shield and sword)'},
            {'base64': b64(f'../../art/app/splash-{k}.png'), 'usage': 'rough code-drawn layout: where the sun, clouds and quiet band go. Paint it properly'}]
# --- Runes
RP = ('Pixel art game tile icon, 48x48, storybook pixel art, light from the upper left, transparent background outside the tile. ')
BLANK = ('ONE single square rune stone tile seen straight on, filling the whole canvas edge to edge, with slightly rounded corners: '
         'dark warm-grey slate (#26242b) with a little subtle texture, a thin bevelled rim round all four edges, and a plain empty smooth face in the middle. '
         'No symbol, no carving, no glow, no text. Strong clean dark outline.')
ICONS = {
 'rank_tough': (24, 'A small bronze heater shield badge with a single sharp spike on top, simple and bold, dark outline. Game rank icon.'),
 'rank_elite': (24, 'A small friendly cartoon skull wearing a little gold crown, violet and lilac colours, cute not scary, dark outline. Game rank icon.'),
 'pow_whirl': (48, 'A steel sword pointing up in the middle of a swirling ring of pale blue-white wind, dynamic, bold dark outline. Game power icon.'),
 'pow_swap': (48, 'Two bold curved arrows chasing each other in a circle, one orange and one green, showing two things trading places. Game power icon, dark outline.'),
 'pow_transmute': (48, 'A purple wizard staff with a glowing crystal top, standing in front of four small glowing square tiles arranged in a plus shape (up, down, left, right). Game power icon, dark outline.'),
}
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'queue':
        g = a[1]; seeds = [int(x) for x in a[2:] if x.isdigit()] or [1]
        only = [x for x in a[2:] if not x.isdigit()]
        for sd in seeds:
            if g == 'camp':
                for k, d in CAMPS.items():
                    if not only or k in only:
                        go(f'camp_{k}_s{sd}', 'create_image_pro', dict(description=CP + d, width=320, height=180, no_background=False, seed=sd,
                           palette=LOFI, palette_name='cozy lo-fi', reference_images=camp_refs()))
            if g == 'sky':
                for k, (w, h, d) in SKIES.items():
                    if not only or k in only:
                        go(f'sky_{k}_s{sd}', 'create_image_pro', dict(description=SP + d, width=w, height=h, no_background=False, seed=sd, reference_images=sky_refs(k)))
            if g == 'blank':
                go(f'blank_s{sd}', 'create_image_pro', dict(description=RP + BLANK, width=48, height=48, seed=sd,
                   reference_images=[{'base64': b64('../../art/icons/el_fire.png'), 'usage': 'the game\'s icon style: outline weight and shading'}]))
            if g == 'icons':
                for k, (s, d) in ICONS.items():
                    if not only or k in only:
                        go(f'{k}_s{sd}', 'create_image_pro', dict(description=d, width=s, height=s, seed=sd,
                           reference_images=[{'base64': b64('../../art/icons/rank_1.png' if os.path.exists('../../art/icons/rank_1.png') else '../../art/icons/el_fire.png'), 'usage': 'the game\'s icon style: outline weight, shading and pixel scale'}]))
    else:
        for k in jobs: print(k, 'ok' if fetch(k) else 'waiting', flush=True)

# --- Rune stones: each is an edit of the one picked blank stone (art-src/runes/blank.png), so all share one outline (Pro Flash edit 48px: 5 gens).
EL = {
 'fire':   ('#ff7a4a', 'a bright orange and yellow flame'),
 'leaf':   ('#6fcf62', 'a bright green leaf with a pale vein'),
 'stone':  ('#c9bfd0', 'a pale lilac-grey cracked rock chunk, light and clearly readable'),
 'storm':  ('#ffd24a', 'a bold bright yellow lightning bolt, no cloud'),
 'water':  ('#5aa9ff', 'a bright blue water drop with a white shine'),
 'light':  ('#ffe9a8', 'a small bright pale-gold sun with short rays'),
 'shadow': ('#b58cff', 'a pale violet crescent moon'),
}
EDIT = ('Keep this dark slate square stone tile exactly: same size, same outline, same rounded corners, same dark face. Two changes: '
        '1) the thin rim round all four edges now glows in {c} (a bright thin line of that colour with a faint soft halo just inside it); '
        '2) in the middle of the face, a big clear carved symbol about 30 pixels tall: {s}, bright and easy to read against the dark stone. No text.')
LIT = ('Keep this rune stone tile exactly: same outline, same symbol, same size. Make it LIT UP: the whole face filled with a warm glow of {c}, brighter in the middle, '
       'the rim now a bright cream colour, and the symbol at full brightness with a pale outline so it still reads on the glowing face. No text.')
SPECIAL = {
 'spark': 'Keep this dark slate square stone tile exactly (same size, outline, rounded corners). The rim now glows bright cream; in the middle a small bold eight-pointed star whose points are seven different colours: orange, green, lilac, yellow, blue, pale gold and violet, with a white middle. No text.',
 'ash':   'Keep this square stone tile\'s size and outline, but make it a burnt, cracked, crumbling grey stone: ash grey face with dark cracks across it, chipped corners, no glow on the rim, a few tiny orange ember specks and grey dust. No symbol, no text.',
 'dull':  'Keep this square stone tile\'s size and outline, but make it a plain dull mid-grey stone with no glow at all, and a small simple grey-silver padlock in the middle (about 16 pixels tall). No text.',
}
MARKS = {
 'm_hex':   'A violet magic rune ring: a thin glowing purple band with small carved rune marks running round the edge of a 48x48 square tile, about 3 pixels in from the edge, with a GAP left open in the top left corner. Only the ring, the middle is empty and transparent.',
 'm_frost': 'A frame of pale blue ice and white frost crystals growing in from all four corners of a 48x48 square, thick at the corners and thin along the edges. The middle is empty and transparent.',
 'm_shock': 'Small bright yellow electric sparks and tiny zigzag crackles jumping round the edges of a 48x48 square: a few short sparks along each side and at the corners. The middle is empty and transparent.',
 'm_glare': 'A blinding white and pale gold burst of light: a big round starburst with long rays covering a 48x48 square tile almost edge to edge, bright white in the middle.',
 'm_weak':  'One small shiny faceted gold gem, about 12 pixels wide, in a little gold setting, sitting in the TOP RIGHT corner of a 48x48 canvas. Everything else is empty and transparent.',
}
TRAY = ('A square game board tray seen straight on, filling the whole canvas edge to edge: a near-black charcoal stone slab (#131215) with a thin raised bevelled stone edge round the outside, '
        'and a faint shallow carved grid of 6 by 6 square cells across the face (each cell about 48 pixels, thin carved lines between). Very dark and plain so bright tiles placed on it stand out. '
        'Light from the upper left, subtle stone texture, no symbols, no text, no glow.')
if __name__ == '__main__' and sys.argv[1] == 'runes':
    g = sys.argv[2]; seeds = [int(x) for x in sys.argv[3:] if x.isdigit()] or [1]
    base = b64('../runes/blank.png')
    for sd in seeds:
        if g == 'el':
            for k, (c, s) in EL.items():
                go(f'el_{k}_s{sd}', 'edit_image_pro_flash', dict(image_base64=base, description=EDIT.format(c=c, s=s), seed=sd, no_background=True))
        if g == 'special':
            for k, d in SPECIAL.items():
                go(f'sp_{k}_s{sd}', 'edit_image_pro_flash', dict(image_base64=base, description=d, seed=sd, no_background=True))
        if g == 'lit':
            for k, (c, s) in list(EL.items()) + [('spark', ('#fff2d0', ''))]:
                go(f'lit_{k}_s{sd}', 'edit_image_pro_flash', dict(image_base64=b64(f'../runes/{k}.png'), description=LIT.format(c=c), seed=sd, no_background=True))
        if g == 'marks':
            for k, d in MARKS.items():
                go(f'{k}_s{sd}', 'create_image_pro', dict(description='Pixel art game overlay effect, light from the upper left. ' + d, width=48, height=48, seed=sd,
                   reference_images=[{'base64': base, 'usage': 'the stone tile this overlay is laid on top of: fit its edges exactly'}]))
        if g == 'tray':
            go(f'tray_s{sd}', 'create_image_pro', dict(description=TRAY, width=336, height=336, no_background=False, seed=sd,
               reference_images=[{'base64': base, 'usage': 'the stone tiles that sit on this tray: match their stone style and pixel scale'}]))
# Marks, second try: edit a finished stone and keep only the pixels that changed (pick14 diff), so the mark fits the stone exactly.
MARK_EDIT = {
 'm_hex':   ('water', 'Keep this stone tile exactly. Add only: a glowing violet magic rune band lying ON the stone\'s rim all round its outer edge (about 3 pixels wide, small carved violet rune marks in it), '
                      'running round the top, right, bottom and left edges but BROKEN OFF and missing in the top left corner, leaving that corner plain. Do not change the symbol or the middle.'),
 'm_glare': ('fire',  'Keep this stone tile\'s outline and rim exactly. Cover the whole inner face with a blinding white and pale gold burst of light, centred, so bright the symbol is hidden completely: white in the middle, gold rays to the rim.'),
}
if __name__ == '__main__' and sys.argv[1] == 'markedit':
    for sd in [int(x) for x in sys.argv[2:]] or [1]:
        for k, (st, d) in MARK_EDIT.items():
            go(f'{k}e_s{sd}', 'edit_image_pro_flash', dict(image_base64=b64(f'../runes/{st}.png'), description=d, seed=sd, no_background=True))
# Spark lit, second try: the first two dropped the stone and kept only the star.
SPARK_LIT = ('Keep this whole square stone tile, its outline, rim and many-coloured star exactly where they are. Light it up: fill the stone\'s square face with a soft warm cream-white glow, '
             'brighter in the middle, the rim bright cream, the star at full brightness with a thin dark outline so it still reads. The square tile must stay, edge to edge. No text.')
if __name__ == '__main__' and sys.argv[1] == 'sparklit':
    for sd in (3, 4): go(f'lit_spark_s{sd}', 'edit_image_pro_flash', dict(image_base64=b64('../runes/spark.png'), description=SPARK_LIT, seed=sd, no_background=False))

# --- Campsites, second try (Josh 2026-12-21: the first set didn't match the RPG art). What drifted: the locked lo-fi palette gave
# flat banded skies and few colours, and the fire ring was seen from above. Redrawn like art/scene/*: 256x144 (the scenes' own pixel
# scale), side-on, layered depth (ground strip, props, far hills, painted clouds), full palette, with the scene set as references.
CP2 = ('Side-on 2D game scene backdrop, detailed storybook RPG pixel art with soft shading and rich colour, the same style as the reference scenes: '
       'painted clouds, layered distance (far hills, middle trees, near ground), textured grass and dirt. No people, no animals, no text. '
       'The bottom quarter is flat open ground seen straight from the side, running the full width. '
       'A small campfire sits ON that ground EXACTLY in the middle left to right: a low ring of stones with a lively orange fire, seen from the side, not from above. '
       'A trampled darker dirt patch round it, a log bench either side. No smoke, no sparks, no big glow. Friendly, cozy and safe, never spooky: no dead trees, no ash. '
       'Keep the upper third open sky (clouds are fine, no trees or hills reaching up into it). ')
CAMPS2 = {
 'meadow': ('vale', 'mill', 'Dusk in a meadow clearing at the edge of a green wood: the sky a warm sunset of gold and peach low down, rose and soft purple higher up, with painted sunset clouds; '
            'green trees low on both sides, a lantern hanging on a short wooden post near the fire, a folded red blanket on one log, a small basket of red apples.'),
 'lake':   ('vale', 'cinderford', 'Evening by a calm lake: the near ground a grassy, pebbly shore; behind it still water reflecting a pink and gold sunset sky with painted clouds, '
            'a small wooden jetty off to one side, a red canoe pulled up on the bank, low wooded hills across the water, a kettle on a little tripod over the fire.'),
 'hill':   ('plains', 'stargazers', 'Late evening on a grassy hilltop: a deep blue sky with the first small stars and a soft last glow low on the horizon, gentle painted night clouds; '
            'a lone big leafy oak off to one side with a rope swing, rolling hills below with a few cottages with warm lit windows far away, a lantern by the fire.'),
}
def camp2_refs(region, scene):
    return [{'base64': b64(f'../../art/scene/{scene}.png'), 'usage': 'a finished scene in this set: match its art style, detail, palette richness, side-on view, pixel scale and where the ground sits'},
            {'base64': b64('../../art/scene/stargazers.png'), 'usage': 'how this set paints evening light and a dusk sky'},
            {'base64': b64(f'../../art/battle/{region}.png'), 'usage': 'the region\'s backdrop: grass, trees and ground style'}]
if __name__ == '__main__' and sys.argv[1] == 'camp2':
    for sd in [int(x) for x in sys.argv[2:]] or [1]:
        for k, (rg, sc, d) in CAMPS2.items():
            go(f'camp2_{k}_s{sd}', 'create_image_pro', dict(description=CP2 + d, width=256, height=144, no_background=False, seed=sd, reference_images=camp2_refs(rg, sc)))
