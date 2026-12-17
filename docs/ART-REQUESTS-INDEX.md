# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**Checked against `main` on 2026-12-17, after the second Pixel Lab pass and the builds up to pet battle abilities.** When you deliver something, tick it in its own doc and change its row here.

## Style for everything

Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`. Each doc below adds its own sizes and view.

## 1. Open: needed now

Nothing. The section 1 and 1b lists of 2026-12-17 were delivered the same day (third Pixel Lab pass, `art-src/requests/pick3.py`) and are listed in section 3.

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
| Pet battle ability icons (5) and the "used" puff | `art/icons/pabil_*.png` | The ability buttons show words |
| Pet battle assist effects: Ember, Guard, Distract | `art-src/pets/fx_*.png` | A text toast and a flash |
| Landmark and camp activity pictures (9 with `explore`) | `art/place/<id>.png` | `places.js` shows the compass or flame |
| Stat icons (6) | `art/icons/stat_*.png` | Three-letter codes |
| Level badges (6) and the level-up burst | `art/icons/rank_1..6.png`, `levelup.png` | A number in a ring |
| Route markers (3) | `art-src/sprites/route_*_1.png` | Nothing on the map |
| Wave 3 real-life art: 24 rewards, jars, ticket, hand-over; wish, goal pictures; library card, stamps, shelf; recipe book, step marks, dishes; active days | `art/reward/`, `art/kid/`, `art/town/library.png`, `kitchen.png` | Not built, or emoji and text; names go in `KID_ART` (`docs/ART-REQUESTS-REALLIFE.md` "Wiring needed") |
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
