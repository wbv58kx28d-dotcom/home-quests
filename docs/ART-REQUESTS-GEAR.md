# Art requests: gear and the Armoury (stream E)

For the Pixel Lab session. The code is in place and runs on stand-ins; each file below replaces a stand-in at the same path, so no code change is needed when the art lands. Background: `docs/ECONOMY.md`, "The gear screen" and "How armour looks on the hero".

Style: the same as `art/icons/*.png` today ("Storybook detail", anchor `art-src/style-anchor.png`): 48×48 PNG, transparent background, the item centred with about 3 px clear on each side, read well at 36 to 64 px on a dark panel (`#2e2b33`).


**Status (2026-12-16, stream G):** sections 1 to 3 are in. Section 1 replaced the stand-ins. Section 2's armour was drawn with its dyeable parts in bright red; `art-src/requests/pick.py` cut the masks from the red and turned those parts grey, keeping their light and dark, so recolour them the way `heroPaint()` does (set colour times the grey). Section 3's frames are drawn by `art-src/requests/frames.py` (an exact 4 px rim, the 40×40 window clear except for the gem, which hangs 3 px into it; Pixel Lab's edits redrew the rim too thin at this size, so the gem and flourishes are hand-set pixels). Section 4 is still open.

**Status 2026-12-16:** sections 1 to 3 are delivered (Pixel Lab pass). Frames and armour icons are not wired into the code yet (`docs/ART-REQUESTS-INDEX.md` section 3). Section 4 is open, later.

## 1. Head and hands icons (needed now, in shops behind the gear switch)

Six items, one icon each. Today the head ones are copies of `hat.png` and the hands ones copies of `fist.png`.

| File | Item | Look |
|---|---|---|
| `art/icons/cap.png` | Leather cap | Brown leather cap, simple stitched seams |
| `art/icons/hood.png` | Scholar’s hood | Soft cloth hood, deep blue, a little gold trim |
| `art/icons/helm.png` | Iron helm | Plain round iron helm with a nose guard |
| `art/icons/gloves.png` | Work gloves | A pair of tan leather work gloves |
| `art/icons/mitts.png` | Kitchen mitts | A pair of quilted cloth oven mitts, red and cream |
| `art/icons/gauntlets.png` | Iron gauntlets | A pair of riveted iron gauntlets |

## 2. Armour base icons with a colour mask (for regional sets, G3c)

Twelve: head, chest, hands, feet in cloth, leather and metal. Each is drawn once in neutral greys, with a second mask image marking which pixels take the set's colour, the same way hero tunics are recoloured (`heroPaint()` in `look.js`). The game will recolour them per region (21 sets).

| Files | Pieces |
|---|---|
| `art/icons/armour/cloth_{head,chest,hands,feet}.png` and `..._mask.png` | Hood, robe or tunic, wraps or gloves, soft shoes |
| `art/icons/armour/leather_{head,chest,hands,feet}.png` and `..._mask.png` | Cap, jerkin, bracers, boots |
| `art/icons/armour/metal_{head,chest,hands,feet}.png` and `..._mask.png` | Helm, breastplate or mail, gauntlets, sabatons |

Mask: same size, white where the set colour goes, black elsewhere. Keep metal's mask to trim and cloth parts so the metal stays metal.

## 3. Rarity frames (G3a; a CSS border stands in today)

Five 48×48 frames drawn around an icon, transparent in the middle (a 40×40 window), one per rarity. Same shape, different colour and finish:

| File | Rarity | Colour | Finish |
|---|---|---|---|
| `art/icons/frame_normal.png` | Normal | Grey `#a7a3ad` | Plain |
| `art/icons/frame_uncommon.png` | Uncommon | Green `#4fc85a` | Plain |
| `art/icons/frame_rare.png` | Rare | Blue `#4a9bf0` | A small gem at the top |
| `art/icons/frame_epic.png` | Epic | Purple `#b77cf2` | Gem plus corner flourishes |
| `art/icons/frame_legendary.png` | Legendary | Orange `#ff8a2a` | Gem, flourishes and a soft outer glow |

The rarity's name is always shown next to the frame in text, so the frames needn't carry words.

## 4. Later: armour on the hero (trial before G3c)

**Trial made 2026-12-18 (`art-src/battle/s6_armour.py`, `armour_trial.py`; results in `art-src/battle/armour-trial/`).** A steel breastplate and helm were added by edit to the human heroic body, standing and in the battle guard, and cut out as layers (what changed). `preview.png` shows them on the standing hero and over the 8 idle frames (helm follows the head offset, breastplate the mean of head and hand offsets). It holds together, so the same method can make the real armour layers per body; the layers are drawn in steel and not colour-masked yet.

From `ECONOMY.md`: a metal chest and helm on one body, standing and in the 8-frame battle pose, made with the layer method in `art-src/heroes/hero_layers.py`. Not needed yet; stream G adds the armour layer to the hero painter first.

## 5. Stat icons (G3b, built behind the `gearstats` switch)

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** All six `stat_*.png` are in `art/icons/`.

Gear now adds to the six stats, and the Hero screen and every gear tile show lines like "+3 STR". A 7-year-old doesn't read three-letter codes. One small icon per stat, shown beside the number everywhere. 32×32, matching the outline of `art/icons/`, each mostly in its stat's colour so the colour still carries the meaning. They must read at 16 px.

| File | Stat | Colour | What |
|---|---|---|---|
| `art/icons/stat_str.png` | Strength | `#ff8a6b` | A flexed arm |
| `art/icons/stat_end.png` | Endurance | `#62c96d` | A running shoe with a small heart |
| `art/icons/stat_flx.png` | Flexibility | `#8fc8ff` | A ribbon in a loop, mid-twirl |
| `art/icons/stat_int.png` | Mind | `#c49bff` | A lit lantern with a small star inside |
| `art/icons/stat_cre.png` | Craft | `#f4c34f` | A paintbrush crossed with a small hammer |
| `art/icons/stat_cha.png` | Bond | `#ff6b7a` | Two small hearts linked |

**Wired 2026-12-17:** `statIco` in `core.js`, used by `hero.js` (the stat list and the web chart's corners), the header strip and `gear.js` (tile lines, the compare sheet, shop and crafting lines).

