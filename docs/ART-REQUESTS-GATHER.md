# Art requests: gathering and the pack (stream D)

For the Pixel Lab session. The code is in place and runs on stand-ins; each file below replaces a stand-in at the same path, so no code change is needed when the art lands. Background: `docs/ECONOMY.md`, "Materials", "Gathering" and "The pack".

Style: the same as `art/icons/*.png` today ("Storybook detail", anchor `art-src/style-anchor.png`): 48×48 PNG, transparent background, the item centred with about 3 px clear on each side, read well at 18 to 64 px on a dark panel (`#2e2b33`). The material icons show at 18 px in a line of text, so keep the shape bold.


**Status (2026-12-16, stream G):** sections 1 and 2 are in and replaced the stand-ins. Section 3 is still open.

**Status 2026-12-16:** sections 1 and 2 are delivered and in use. Section 3's refined goods moved to `docs/ART-REQUESTS-CRAFT.md`; the spot sprites are open, later.

## 1. New material icons (needed now, on the Gather card behind the gathering switch)

Three materials that only come from gathering spots. Today they are recoloured copies of `herb.png`, `ore.png` and `crystal.png`.

| File | Material | Look |
|---|---|---|
| `art/icons/grain.png` | Grain | A tied sheaf of golden wheat, a few loose ears |
| `art/icons/obsidian.png` | Obsidian | A chunk of glossy black volcanic glass with sharp facets and a faint red glint |
| `art/icons/star.png` | Star crystal | A pale gold, softly glowing crystal shard with a tiny star sparkle |

## 2. Pack icons (needed now, sold at the Outfitter behind the gathering switch)

Today both are recoloured copies of `pouch.png`. Every hero starts with a satchel that has no icon of its own, so only two are needed.

| File | Item | Look |
|---|---|---|
| `art/icons/trailpack.png` | Trail pack | A brown canvas backpack with a rolled blanket strapped on top |
| `art/icons/explorerpack.png` | Explorer's pack | A large green framed pack with side pouches, a lantern and a coil of rope |

## 3. Later (G2 and when the spots move to the new places)

**Delivered 2026-12-18 (seventh Pixel Lab pass, `art-src/requests/later7.py`):** `art/icons/meal.png` (the other four refined goods were already there) and the five spot sprites as `art-src/sprites/gather_grove_1.png`, `gather_pier_1`, `gather_field_1`, `gather_obsidian_1`, `gather_crystal_1` (48×48 like `mine_11`). Not placed on the map yet (`build.py`).

Not needed yet; listed so one Pixel Lab session can plan for them.

| What | Count | Size |
|---|---|---|
| Refined goods: plank, ingot, leather, meal, ration | 5 | 48×48 |
| Gathering-spot map sprites: grove, fishing pier, field, obsidian field, crystal outcrop (the mine entrance prop exists) | 5 | as landmarks (`art-src/sprites/`) |

## 4. Iron ore in the early regions (2026-12-23)

The first four regions each have a small iron ore spot. Stand-ins cover all three, so nothing waits on them.

| Done | File | Size | What | Stand-in |
|---|---|---|---|---|
| [ ] | `art-src/sprites/gather_ore_1.png` | 48×48 | An iron ore outcrop: a few broken grey boulders with rust-red bands of iron, a pick leaning on one. From above at a slant like the other `gather_*_1.png`, transparent, readable at half size | `mine_12.png` |
| [ ] | `art-src/sprites/quarry_1.png` | 96×96 | Rustrock Quarry: a small open pit in a green meadow, stepped grey rock streaked rust red, a timbered way in, a little cart of red stones, one lantern | `mine_12.png` |
| [ ] | `art/scene/rustrockqu.png` | 256×144 | Rustrock Quarry from the ground: the red-streaked rock face, the timbered way in and the cart, flat trodden earth along the bottom for the hero to stand on. Opaque, like the other `art/scene/` pictures | the vale's battle picture |

To wire: `gather_ore_1.png` is picked up by `build.py` by itself. `quarry_1` goes in `NAME_ART` (`editor-rules.js`), the Map editor's art list (`editor.js`) and the place's art picker. The scene goes in `PLACE_ART` (`scene-rules.js`).
