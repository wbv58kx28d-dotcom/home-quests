# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**Checked against `main` on 2026-12-17, after the second Pixel Lab pass and the builds up to pet battle abilities.** When you deliver something, tick it in its own doc and change its row here.

## Style for everything

Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`. Each doc below adds its own sizes and view.

## 1. Open: needed now (the code runs on stand-ins today)

The earlier list was all delivered on 2026-12-17 (sections 3 and 4). These are new, from the features built on 2026-12-17 (quest edit, levels to 60, gear stats, routes, landmark and camp activities, pet battle abilities).

| Priority | What | Count | Full request | Today the game shows |
|---|---|---|---|---|
| 1 | Pet battle ability icons: Ember, Distract, Sharp eyes, Guard, Quick paws | 5 at 48×48 | `art-src/pets/README.md` Step 9 | Buttons with words only |
| 2 | Pet battle assist effects: Ember, Guard, Distract (moved up from "later": the abilities are built) | 3 short strips | `art-src/pets/README.md` Step 8 | A text toast and a flash |
| 3 | Landmark and camp activity pictures | 8 at 64×64 | `docs/ART-REQUESTS.md` "Things to do at places" | The compass or flame icon on every card |
| 4 | Stat icons: STR, END, FLX, INT, CRE, CHA | 6 at 32×32 | `docs/ART-REQUESTS-GEAR.md` section 5 | Three-letter codes in a colour |
| 5 | Level milestone badges, one per ten levels to 60 | 6 at 64×64 | `docs/ART-REQUESTS-UI.md` "Levels" | A number in a ring |
| 6 | Route markers for the map: destination flag, stop dot, "waiting here" tent | 3 at 32×32 | `docs/ART-REQUESTS.md` "Route markers" | The route in words on the place card; nothing on the map |

## 1b. Open: needed for wave 3, the real-life half (not built yet; art first helps the build)

All in `docs/ART-REQUESTS-REALLIFE.md`. In the order the builds are planned.

| Priority | What | Count | Section | Today the game shows |
|---|---|---|---|---|
| 1 | Reward pictures for the Treasure Shop | 24 at 64×64 | 1 | An emoji a grown-up types |
| 2 | Star jar in four fills, reward ticket, hand-over picture | 6 at 64×64 | 2 | A progress bar and text |
| 3 | "My own goal" picture, wish tile, wish granted, and 12 goal pictures for "My goal" | 15 at 64×64 | 3 | Not built |
| 4 | Library card, book stamps, library scene, shelf plank | 5, mixed sizes | 4 | A text form |
| 5 | Recipe book, helper and grown-up step marks, kitchen scene, 8 dish pictures | 12, mixed sizes | 5 | Not built |
| 6 | Active-day stamps, best-week rosette, days medal | 5 | 6 | Not built |

## 2. Open: later (no code uses them yet)

| What | Count | Full request | Needed for |
|---|---|---|---|
| Workshop scenes: sawmill, great kitchen, market, glassworks, herbalist, tailor, tannery | 7 at 256×144 | `docs/ART-REQUESTS-CRAFT.md` section 2 | Crafting polish (the sheet uses `smithy.png`) |
| Tool icons: axe, pick, rod, sickle | 4 at 48×48 | `docs/ART-REQUESTS-CRAFT.md` section 3 | Economy G5 (tools) |
| Gathering-spot map sprites: grove, fishing pier, field, obsidian field, crystal outcrop | 5 landmarks | `docs/ART-REQUESTS-GATHER.md` section 3 | When the spots move to the new places |
| Armour on the hero: metal chest and helm, standing and the 8 battle frames | 1 trial | `docs/ART-REQUESTS-GEAR.md` section 4 | Before gear G3c |

## 3. Delivered, but not wired into the game yet (code work, no new art)

The art is in the repo; a coding thread needs to copy or atlas it into `art/` and switch the code from the stand-in.

| What | Where it is | What the code still does |
|---|---|---|
| Armour base icons with colour masks (cloth, leather, metal × head, chest, hands, feet) | `art/icons/armour/` | Not used until gear G3c (regional sets) |
| Bridges: stone (straight and both diagonals), timber (straight and both diagonals), footbridge, two fords, ash and ice | `art-src/sprites/{stone,wood,foot,ash,ice}bridge_*_1.png`, `ford_1.png`, `ford_2.png` | `build.py` still draws `bridgeh_31` / `bridgev_31`; pick by river width, angle and region (`docs/ART-REQUESTS.md` "Bridges") |
| Pet idle loops, 12 strips of 8 frames at 80×80 | `art-src/pets/<kind>_<stage>_idle.png` | Not masked or atlased yet (`atlas.py`); the Pets screen, the map and the battle row all show the still sprite |
| Landmarks for the ten new map places | `art-src/sprites/<place>_1.png` (gearlock, stair, cinderford, glasswalk, ashfall, frostgate, stargazer, gullwing, cove, wayfarer) | Not in `ART` in `editor.js`, so not in the Map editor's art picker yet |
| Paw print and empty-slot paw icons | `art/icons/paw.png`, `paw_empty.png` | `pets.js` still draws `PAW` |
| Kid sign-in secret pictures | `art/kid/pin-*.png` (9) | Not in `KID_ART` in `kid.js`, so the sign-in still shows the 48 px icons |

## 4. Done and in use

- Refined goods and meal icons (plank, ingot, leather, ration, stew, feast), overwriting the stand-ins: `docs/ART-REQUESTS-CRAFT.md` section 1 (2026-12-17).
- Map painting pass, ground textures, coast tile sets, Moonwell and Ember Rift: `docs/ART-REQUESTS.md` (PR 43 and the 2026-12-16 pass).
- Gear head and hands icons: `docs/ART-REQUESTS-GEAR.md` section 1.
- Gathering material and pack icons: `docs/ART-REQUESTS-GATHER.md` sections 1 and 2.
- Kid board pictures by kind and for the built-in quests: `docs/KID-MODE-ART.md` sections A and B.
- Pet stage sprites, masks, atlas, hatch and peek strips: `art-src/pets/README.md` Steps 1 to 3.
- Pet icons (six ability icons, treat, Stable sign, bond hearts, the two halves, the three finds), copied from `art-src/pets/icons/` to `art/icons/`: `art-src/pets/README.md` Steps 4 to 6.
- Stable scene and hedgerow scene, copied to `art/town/stable.png` and `art/town/hedgerow.png`.
- Rarity frames `art/icons/frame_*.png`, laid over gear icons in the Armoury.
- Heroes and battle poses: `art-src/heroes/README.md`, `art-src/battle/README.md`.

## Adding a new request

Put the full request in the doc for its area (or a new `docs/ART-REQUESTS-<AREA>.md`), then add one row to section 1 or 2 here. Say what the game shows until it lands, so nothing is blocked on art.
