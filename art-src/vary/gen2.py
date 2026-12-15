# Pixel Lab: river water texture and cliff faces (pass 3: shallows, cliffs, rivers).
from gen import *
ocean = tiled(full_tile('ocean_sand', 0), 4)
rock = full_tile('grass_rock', 1)
rk = Image.new('RGBA', (64, 32))
for y in range(2):
    for x in range(4): rk.paste(rock, (16 * x, 16 * y))
for seed in (1, 2, 3):
    go(f'tex_river_{seed}', dict(description='Seamless tileable top-down pixel art texture of clear shallow river water flowing gently, lighter turquoise blue than the sea, soft ripples and small light glints, no objects, no banks, filling the whole square',
       width=128, height=128, no_background=False, seed=seed,
       style_image=dict(base64=b64(ocean), usage_description='Same pixel scale, shading style and outline as this sea tile, but lighter, clearer and calmer river water.')))
    go(f'cliff_{seed}', dict(description='Seamless horizontally tileable pixel art strip of a rocky cliff face seen from the front, top-down RPG overworld style: grey-purple rock with vertical cracks and ledges, lit from the top-left, lighter at the top edge and darker toward the bottom, filling the whole canvas edge to edge, no sky, no grass',
       width=128, height=32, no_background=False, seed=seed,
       style_image=dict(base64=b64(rk), usage_description='Match this rock tile: palette, pixel scale and shading.')))
