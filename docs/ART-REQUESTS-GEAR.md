# Art requests: gear and the Armoury (stream E)

For the Pixel Lab session. The code is in place and runs on stand-ins; each file below replaces a stand-in at the same path, so no code change is needed when the art lands. Background: `docs/ECONOMY.md`, "The gear screen" and "How armour looks on the hero".

Style: the same as `art/icons/*.png` today ("Storybook detail", anchor `art-src/style-anchor.png`): 48×48 PNG, transparent background, the item centred with about 3 px clear on each side, read well at 36 to 64 px on a dark panel (`#2e2b33`).


**Status (2026-12-16, stream G):** sections 1 to 3 are in. Section 1 replaced the stand-ins. Section 2's armour was drawn with its dyeable parts in bright red; `art-src/requests/pick.py` cut the masks from the red and turned those parts grey, keeping their light and dark, so recolour them the way `heroPaint()` does (set colour times the grey). Section 3's frames are drawn by `art-src/requests/frames.py` (an exact 4 px rim, the 40×40 window clear except for the gem, which hangs 3 px into it; Pixel Lab's edits redrew the rim too thin at this size, so the gem and flourishes are hand-set pixels). Section 4 is open, and needed now.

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

## 4. Armour on the hero (needed now)

**The style is settled (2026-12-21): the heroes stay exactly as they are.** Three lo-fi restyles were compared with today's art at app sizes and today's art won. So armour is drawn to match the current heroes: same pixel size, same dark outline, same shading, same proportions. The hero is not redrawn and `art-src/lofi/palette.png` does not apply here.

The 2026-12-18 trial (`art-src/battle/s6_armour.py`, `armour_trial.py`, results in `art-src/battle/armour-trial/`) showed the method works: edit a piece onto the plain body, cut out the pixels that changed, lay that layer over the hero. The trial was plain steel on one body; these are the real layers.

### What to draw

Twelve pieces, the same twelve as the icons in `art/icons/armour/`, so what she wears looks like what she crafted. Look at the matching icon before each piece.

| [x] | Part | Prompt |
|---|---|---|
| [ ] | `arm_cloth_head` | a soft bright red cloth hood, the face fully showing |
| [ ] | `arm_cloth_chest` | a bright red cloth robe over the tunic, reaching the knees, with a plain light grey sash |
| [ ] | `arm_cloth_hands` | bright red cloth wraps around both hands and wrists |
| [ ] | `arm_cloth_feet` | soft bright red cloth shoes in place of the boots |
| [ ] | `arm_leather_head` | a snug bright red leather cap with a light grey stitched edge, the face fully showing |
| [ ] | `arm_leather_chest` | a fitted bright red leather jerkin over the tunic, laced at the front with light grey cord |
| [ ] | `arm_leather_hands` | bright red leather bracers on both forearms with light grey buckles |
| [ ] | `arm_leather_feet` | sturdy bright red leather boots with light grey buckles in place of the boots |
| [ ] | `arm_metal_head` | a rounded polished steel helm with a bright red band around the brow, open at the front so both eyes and the whole face show |
| [ ] | `arm_metal_chest` | a polished steel breastplate and small steel shoulder plates over the tunic, with bright red trim |
| [ ] | `arm_metal_hands` | polished steel gauntlets on both hands and forearms, with a bright red cuff |
| [ ] | `arm_metal_feet` | polished steel sabatons and shin guards in place of the boots, with a bright red strap |

**Bright red means "takes the set's colour".** Claude cuts the red out as a mask and the game dyes it for each of the seven regions, as the icons do. Metal stays steel; only its trim is red. Draw no other red.

### On which bodies and poses

Each piece goes on all **6 bald bodies** in **3 poses**, 18 images a piece, **216 in all**:

| Pose | Start from | Save as |
|---|---|---|
| Standing | `art-src/heroes/bases/bald_<base>.png` | `art-src/heroes/armour/<part>__<base>.png` |
| Battle guard (sword, staff) | the weaponless pose named for the body in `art-src/battle/pick.json` | `art-src/battle/armour/<part>__<base>/00.png` |
| Archer (bows) | the chosen take in `art-src/battle/archer_plain/` (`PPICK` in `s8_archer.py`) | `art-src/battle/armour_arch/<part>__<base>/00.png` |

Bases: `human_heroic`, `orc_heroic`, `elf_heroic`, `human_chibi`, `orc_chibi`, `elf_chibi`.

Use `edit_image_pro_flash` with the trial's prompt frame: "Dress this exact same character in {prompt}. Change nothing else: keep the face, eyes, skin, arms, legs, pants, boots, pose, outline and colours of everything else exactly the same." For the feet pieces leave "boots" out of the keep list, and for the hands pieces leave out "arms".

### Order: test one set first

1. **First batch, 12 images:** the four metal pieces on `human_heroic`, all three poses. Stop there. Claude cuts the layers and checks them over the moving battle frames, with hair, and dyed in all seven colours.
2. **Then the other 204**, one armour type at a time.

### Check each picture

- The body, face and pose haven't moved by a pixel; only the piece is new. A shifted body makes the cut-out dirty.
- One piece per picture. A chest piece must not bring gloves or a helm with it.
- Both eyes stay clear, on the chibi bodies too.
- The piece still reads at the hero's smallest full-body size, 48 pixels wide.
- Elf ears may poke out of or sit under the head pieces, but the same way in all three poses.

### Code after delivery (not Pixel Lab)

- Cut the layers and masks (the trial's `cut()`, with the red split into a mask), add them as new columns to both atlases, and rebuild.
- `heroPaint()` in `look.js` draws feet, chest and hands over the body, then hair, face and eyes, then the head piece. A worn head piece takes the place of the hat she picked and clips the hair by the `brim` rule.
- In battle the head piece follows the head offset, hands follow the hands offset, the chest follows the mean of the two (as in the trial), and feet stay put. Check the feet over every idle frame.
- The "show my own colours" switch from `docs/ECONOMY.md` ("How armour looks on the hero") also hides the armour, so she can keep the outfit she chose.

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

