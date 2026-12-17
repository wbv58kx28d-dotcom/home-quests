# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**Checked against `main` on 2026-12-17, after the third Pixel Lab pass and the wiring build (`docs/plans/12-wire-delivered-art.md`). Rechecked file by file later the same day: every requested file was looked for at its path and size (337 files), and no open PR or branch holds Pixel Lab art that isn't on `main`.** What is still to make is section 2: 37 images, none of them blocking a build. When you deliver something, tick it in its own doc and change its row here.

## Style for everything

Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`. Each doc below adds its own sizes and view.

## 1. Open: needed now

Nothing. The section 1 and 1b lists of 2026-12-17 were delivered the same day (third Pixel Lab pass, `art-src/requests/pick3.py`) and are listed in section 3.

## 2. Open: later (no code uses them yet)

| What | Count | Full request | Needed for |
|---|---|---|---|
| Workshop scenes: sawmill, market, glassworks, herbalist, tailor, tannery (the great kitchen is delivered as `art/town/kitchen.png`) | 6 at 256×144 | `docs/ART-REQUESTS-CRAFT.md` section 2 | Crafting polish (the sheet uses `smithy.png`) |
| Tool icons: axe, pick, rod, sickle | 4 at 48×48 | `docs/ART-REQUESTS-CRAFT.md` section 3 | Economy G5 (tools) |
| Gathering-spot map sprites: grove, fishing pier, field, obsidian field, crystal outcrop | 5 landmarks | `docs/ART-REQUESTS-GATHER.md` section 3 | When the spots move to the new places |
| Pet trick animations: hop, spin, bow, roll over, dance, backflip for the Grown dragon, wolf and cat (optional) | 18 strips of 6 frames at 80×80 | `art-src/pets/README.md` Step 10 | Replaces the CSS moves; nothing waits on it |
| Armour on the hero: metal chest and helm, standing and the 8 battle frames | 1 trial | `docs/ART-REQUESTS-GEAR.md` section 4 | Before gear G3c |
| Cook mode and shopping list button icons: timer, read-aloud, basket | 3 at 32×32 | `docs/ART-REQUESTS-REALLIFE.md` section 5 | Polish for plan L2 (the buttons are words today) |

## 3. Delivered, but not wired into the game yet (code work, no new art)

The art is in the repo; a coding thread needs to copy or atlas it into `art/` and switch the code from the stand-in.

| What | Where it is | What the code still does |
|---|---|---|
| Armour base icons with colour masks (cloth, leather, metal × head, chest, hands, feet) | `art/icons/armour/` | Not used until gear G3c (regional sets) |
| Diagonal bridges: stone and timber, both diagonals | `art-src/sprites/stonebridge_d1_1.png`, `stonebridge_d2_1.png`, `woodbridge_d1_1.png`, `woodbridge_d2_1.png` | Not used: `build.py` only lets a trail cross water straight (east-west or north-south). They wait for a router that can cross at an angle (`docs/plans/12-wire-delivered-art.md` section 12) |
| Map pieces from the first pass: jetty, lava pool, hedge strip, grass cliff face, and the ice, marsh and cobble ground textures | `art-src/sprites/jetty_1.png`, `lavapool_1.png`; `art-src/vary/raw/hedge_1.png`, `cliff_grass_1.png`, `tex_ice_1.png`, `tex_marsh_1.png`, `tex_cobble_1.png` | `build.py` doesn't read them: no `scatter` line for the jetty or lava pool, hedges and grass cliffs are still painted, and no ground uses the three textures (cobble waits for V8 roads). `docs/ART-REQUESTS.md` says what each needs |
| Sea cliff and reef tile sets | `art-src/tiles/ocean_cliff.*`, `ocean_reef.*` | Not in `PAIRS` in `build.py` (only `ocean_snow` and `ocean_ash` were added) |
| Pet hatch and peek strips | `art-src/pets/dragon_hatch.png` (6 frames), `wolf_peek.png`, `cat_peek.png` (4 each) | Not in `atlas.py` or the game: the hatch moment wobbles the stage 0 sprite and pops in stage 1 with CSS (`openHatch` in `pets.js`). The frames carry the reference colours, so they need masks like the idle strips |
| Great kitchen as a workshop banner | `art/town/kitchen.png` (in use on the recipe book) | The Workshops sheet shows `smithy.png` for every workshop; best switched when the other six scenes land |

## 4. Done and in use

- Wired 2026-12-17 (`docs/plans/12-wire-delivered-art.md`):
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
- Pet stage sprites, masks and atlas: `art-src/pets/README.md` Steps 1 and 2 (Step 3's hatch and peek strips are delivered but not used, section 3).
- Pet idle loops, battle effect strips and battle ability icons: `art-src/pets/README.md` Steps 7 to 9 (wired in pets P5).
- Pet icons (six ability icons, treat, Stable sign, bond hearts, the two halves, the three finds), copied from `art-src/pets/icons/` to `art/icons/`: `art-src/pets/README.md` Steps 4 to 6.
- Stable scene and hedgerow scene, copied to `art/town/stable.png` and `art/town/hedgerow.png`.
- Rarity frames `art/icons/frame_*.png`, laid over gear icons in the Armoury.
- Heroes and battle poses: `art-src/heroes/README.md`, `art-src/battle/README.md`.

## Adding a new request

Put the full request in the doc for its area (or a new `docs/ART-REQUESTS-<AREA>.md`), then add one row to section 1 or 2 here. Say what the game shows until it lands, so nothing is blocked on art.
