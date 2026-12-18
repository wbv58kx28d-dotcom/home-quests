# Art requests: more hero looks

For the Pixel Lab session. Josh asked on 2026-12-18 for more hair styles and accessories, spread over the year so there is always a new look to unlock. The new hair, hat and face colours that need no art went in with this request (`look.js`). Everything below needs art.

**Delivered 2026-12-18 (Pixel Lab, all 240): standing layers in `art-src/heroes/layers/<part>__<base>__1.png`, battle parts in `art-src/battle/parts/<part>__<base>/00.png`; fetched by `art-src/battle/looks_fetch.py`, five re-takes in `looks_pick.py`. Not in the atlases yet: the code steps below are next.** Freckles and blush are faint by nature (6 to 40 changed pixels); check them in the game at size.

**Nothing waits on this art.** No code uses these parts yet. Once a part is delivered, a coding thread adds it to `LOOK` in `look.js`, to the part lists in the four scripts below, and rebuilds both atlases.

## How to make them (same as the first set)

Each part is one Pixel Lab `edit_image_pro_flash` edit on each of the **6 bald bases**, once for the standing hero and once for the battle pose. That makes **12 images per part**.

- **Standing:** add the part's prompt to `P` in `art-src/heroes/hero_layers.py` and run it. The edits are made on `art-src/heroes/bases/bald_<base>.png` and saved to `layers/<part>__<base>__1.png`.
- **Battle:** `art-src/battle/s3_layers.py` reads the same `P`. Run it to make `parts/part_<part>__<base>/00.png` on the weaponless guard pose.
- Bases: `human_heroic`, `orc_heroic`, `elf_heroic`, `human_chibi`, `orc_chibi`, `elf_chibi`.
- Prompt frame (already in the scripts): "Give this exact same character {prompt}. Change nothing else: keep the face, ears, skin, body, outfit, pose, outline and colours exactly the same."
- **Hair must be medium brown**, like the first eight styles. The game recolours hair from that tone into every hair colour. Hats and face extras keep their own colours.
- Check each one on all 6 bases before you move on. Long styles must not cover the eyes, and the chibi bases need the style to read at their size.

## 1. Hair styles (9 parts, 108 images)

The "Opens" column is the content level (1 to 30). `showLv` turns it into the level she sees: content 1 is level 1 and content 30 is level 60.

| [x] | Part | Prompt | Opens |
|---|---|---|---|
| [x] | `hair_pigtails` | medium brown hair in two high pigtails, one on each side of the head | 1 |
| [x] | `hair_bob` | a short rounded medium brown bob cut at the chin, with a straight fringe | 2 |
| [x] | `hair_spacebuns` | medium brown hair in two small round buns on top of the head, one on each side | 4 |
| [x] | `hair_sidepony` | medium brown hair in a ponytail tied on one side, falling over the shoulder | 6 |
| [x] | `hair_wavy` | long wavy medium brown hair falling past the shoulders | 9 |
| [x] | `hair_puffs` | medium brown hair in two big round afro puffs, one on each side of the head | 11 |
| [x] | `hair_curls` | very long medium brown ringlet curls falling to the middle of the back | 16 |
| [x] | `hair_halfup` | long medium brown hair, the top half tied back in a small knot and the rest falling loose | 24 |
| [x] | `hair_fishtail` | medium brown hair in one long thick fishtail braid over the shoulder | 28 |

## 2. Headgear (7 parts, 84 images)

| [x] | Part | Prompt | Opens |
|---|---|---|---|
| [x] | `hat_bow` | a big pink ribbon bow on top of the head | 1 |
| [x] | `hat_flowers` | a crown of small white, pink and yellow flowers around the head | 7 |
| [x] | `hat_tiara` | a small sparkling silver tiara with a blue gem | 13 |
| [x] | `hat_pirate` | a black pirate tricorn hat with a gold trim | 18 |
| [x] | `hat_catears` | a headband with two soft pointed cat ears | 21 |
| [x] | `hat_horns` | two small curved dragon horns, pale gold, growing from the head | 26 |
| [x] | `hat_stars` | a ring of small glowing golden stars floating above the head | 30 |

## 3. Face extras (4 parts, 48 images)

These go in the face slot, which today holds only facial hair. These four keep their own colours.

| [x] | Part | Prompt | Opens |
|---|---|---|---|
| [x] | `face_freckles` | a few light brown freckles across the nose and cheeks | 1 |
| [x] | `face_cheeks` | soft rosy pink blush on both cheeks | 1 |
| [x] | `face_glasses` | round thin gold-rimmed glasses | 5 |
| [x] | `face_stars` | fun star-shaped pink sunglasses | 14 |

**Total: 20 parts, 240 images.**

## Code after delivery (for the coding thread, not Pixel Lab)

- Add the part names to `PARTS` in `art-src/heroes/extract.py` and `art-src/battle/extract_b.py`, and to `P` in `art-src/heroes/atlas.py` and `PARTS` in `art-src/battle/atlas_b.py`. Long styles (`hair_wavy`, `hair_curls`, `hair_fishtail`, `hair_sidepony`) need the same `extra` crop room as `hair_long` and `hair_braids`.
- Rebuild (`python3 eyes.py && python3 extract.py && python3 atlas.py`, then `python3 extract_b.py && python3 atlas_b.py`) and paste both JSONs into `HERO_ART` and `BATTLE_ART` in `look.js`.
- Add the options to `LOOK` with the levels above, and give each one a small fallback grid like the others have.
- `heroPaint` recolours every `face_` layer in the hair colour. The four face extras must skip that. Rename the slot from "Facial hair" to "Face".
- Check how each new hat clips the hair (the `brim` rule in `heroPaint`). The bow, cat ears and stars should sit on top of the hair without cutting it, like the crown.
