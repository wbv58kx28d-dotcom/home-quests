# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**Checked against `main` on 2026-12-17, after the third Pixel Lab pass and the wiring build (`docs/plans/09-wire-delivered-art.md`).** When you deliver something, tick it in its own doc and change its row here.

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
| Armour base icons with colour masks (cloth, leather, metal × head, chest, hands, feet) | `art/icons/armour/` | Not used until gear G3c (regional sets) |
| Diagonal bridges: stone and timber, both diagonals | `art-src/sprites/stonebridge_d1_1.png`, `stonebridge_d2_1.png`, `woodbridge_d1_1.png`, `woodbridge_d2_1.png` | Not used: `build.py` only lets a trail cross water straight (east-west or north-south). They wait for a router that can cross at an angle (`docs/plans/09-wire-delivered-art.md` section 12) |
| Pet idle loops, 12 strips of 8 frames at 80×80 | `art-src/pets/<kind>_<stage>_idle.png` | Not masked or atlased yet (`atlas.py`); the Pets screen, the map and the battle row all show the still sprite |

## 4. Done and in use

- Wired 2026-12-17 (`docs/plans/09-wire-delivered-art.md`):
  - Kid sign-in secret pictures (`art/kid/pin-*.png`, in `KID_ART`).
  - Paw prints on the Pets screen (`art/icons/paw.png`, `paw_empty.png`).
  - Landmark and camp activity pictures (`art/place/`), on the place card and the game screen.
  - Stat icons (`art/icons/stat_*.png`): Hero bars, the stat web, the header strip, gear lines.
  - Level badges and the level-up burst (`art/icons/rank_*.png`, `levelup.png`): the Hero screen's ring and a level-up moment.
  - Route markers, copied to `art/icons/route_flag.png`, `route_stop.png`, `route_wait.png`, drawn over a planned route on the map.
  - Reward pictures (`art/reward/`): a picture grid in the reward editor saves `pic`; the shelf, goal card, requests and inbox show it. Star jar on the savings cards, ticket on a bought reward, hand-over picture on the inbox.
  - Wish and goal pictures (`art/kid/wish.png`, `wish-yes.png`, `mygoal.png`, `g-*.png`): the wish card, and a picture-led "My goal" form.
  - `art/town/library.png` and `kitchen.png`: banners on the library card and the recipe book.
  - Bridges (straight pieces and fords): `build.py` picks by ground and span. They show on the map at the next Map editor publish.
  - Landmarks for the ten new places: in the Map editor's art picker, and picked by name when the list in `docs/MAP-PLACES.md` is pasted.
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
