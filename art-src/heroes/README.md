# Hero art

Pixel Lab art for the heroes (60x80 canvas, cropped to 48x76 in the atlas).

- `bases/bald_<race>_<build>.png`: the six bald bases (human, orc, elf; heroic and chibi).
- `layers/<part>__<base>__1.png`: each base with one hair style, facial hair or hat added (Pixel Lab `edit_image_pro_flash`, `hero_layers.py`).
- `eyevar.py` + `eyes.py`: repaint each base's eyes by hand as clean mirrored pixels (heroic style A, chibi style B, Josh's pick) (writes `eyes/bald_*.png` and an `eyes/eyes_*.png` overlay that the site draws above hair and beards).
- `extract.py`: cuts each part out as its own layer (pixels that differ from the bald base) and builds colour masks (red skin, green tunic, blue pants) into `out/`.
- `atlas.py`: packs body, mask, eyes and the 16 layers for every base into `../../art/heroes.png` and writes `out/heroart.json` (colour references). Paste that JSON into `HERO_ART` in `look.js` if it changes.

Rebuild: `python3 eyes.py && python3 extract.py && python3 atlas.py`.
