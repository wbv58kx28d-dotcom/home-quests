# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**Checked against `main` on 2026-12-17, after the third Pixel Lab pass and the wiring build (`docs/plans/12-wire-delivered-art.md`). Rechecked file by file later the same day: every requested file was looked for at its path and size (337 files), and no open PR or branch holds Pixel Lab art that isn't on `main`.** What is still to make is section 2: 44 images, none of them blocking a build, plus the hero's bow and staff battle loop (`docs/ART-REQUESTS-COMBAT.md` section 5, not blocking). The home's 79 (`docs/ART-REQUESTS-HOME.md`, isometric) were delivered on 2026-12-18 (section 3), and so were the 36 real-life bridge pictures (`docs/ART-REQUESTS-REALLIFE.md` section 7) and the rest of the class battle art (`docs/ART-REQUESTS-COMBAT.md` sections 1-4 and 6). When you deliver something, tick it in its own doc and change its row here.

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
| Lessons: math, spelling and reading pictures, a pass medal, a try-again owl | 5 at 64×64 | `docs/ART-REQUESTS-REALLIFE.md` section 8 | Plan 26 (switch `lessons`): emoji stand in |
| Story pictures: one per region's story | 7 at 96×96 | `docs/ART-REQUESTS.md` "Story pictures" | Polish for story quests (plan 15; the landmark's activity picture stands in) |
| Class battles: the hero's battle loop holding a bow and a staff (3 tiers each, 6 body types) | 6 weapon layers | `docs/ART-REQUESTS-COMBAT.md` section 5 | Plan C1: Rangers and Mages show the sword strip today |
| Hero looks: 9 hair styles (pigtails, bob, space buns, side ponytail, wavy, puffs, long curls, half-up, fishtail), 7 headgear (bow, flower crown, tiara, pirate hat, cat ears, dragon horns, star ring), 4 face extras (freckles, blush, glasses, star sunglasses). Added 2026-12-18 | 20 parts × 6 bodies × standing + battle = 240 layers | `docs/ART-REQUESTS-HEROES.md` | More looks to unlock through the year (Josh, 2026-12-18). No code uses them yet |

## 3. Delivered, but not wired into the game yet (code work, no new art)

The art is in the repo; a coding thread needs to copy or atlas it into `art/` and switch the code from the stand-in.

| What | Where it is | What the code still does |
|---|---|---|
| Armour base icons with colour masks (cloth, leather, metal × head, chest, hands, feet) | `art/icons/armour/` | **In use** (plan 16): `art-src/armour/sets.py` recolours them into the 84 set icons, `art/icons/set_<region>_<type>_<slot>.png` |
| Cobble ground texture | `art-src/vary/raw/tex_cobble_1.png` | Not used: it is for main roads, which is map pass V8 (a change to what a road is) |
| Reef tile set | `art-src/tiles/ocean_reef.*` | Wired in `build.py` but off (`REEF=1` to look). The set has one full reef tile, so a patch reads as a slab of the same tile; it wants a few more interior tiles or a reef texture before it goes on the map (`docs/plans/13-map-build-catchup.md`) |
| The home, isometric: 6 room backdrops, 64 furniture, decoration, keepsake and garden pieces, 3 pet things, 4 outside pictures, the Land office scene and the `home.png` icon (2026-12-18, fifth Pixel Lab pass) | `art/home/`, `art/town/landoffice.png`, `art/icons/home.png` | No code yet (plan `docs/plans/23-home.md`). Notes for wiring are at the top of `docs/ART-REQUESTS-HOME.md`; check sheet `art-src/home/check-1.png`. The old straight-on set is in `art-src/home/straight/` as a record |
| Real-life bridges: 18 routine pictures, 5 songbook, 7 thank-you, 6 printables | `art/kid/d-*`, `rt-*`, `song-*`, `thank-*`; `art/print/*` | Plan 24: swap the emoji and plain borders for these (switches `routines`, `songbook`, `thanks`, `printables`) |
| Class battles: 38 icons (8 elements, 6 bows and staffs, 3 class badges, 16 monster parts, focus pips, windup, hunt, bounty) and 11 effect strips (7 element hits, 3 moves, block) | `art/icons/<name>.png`, `art/battle/<name>.png` | Plan C1 (switch `classes`): swap the word tiles, borrowed icons and number pops; the moves animate in place, so the code moves them (notes at the top of `docs/ART-REQUESTS-COMBAT.md`) |
| Workshop banners for the other six workshops | (still to draw: section 2) | The Workshops sheet shows the kitchen where a town's first workshop is the kitchen (Port Brine) and the smithy elsewhere; each new scene is one line in `WORKSHOP_SCENE` in `shop.js` |

## 4. Done and in use

- Wired 2026-12-17 (`docs/plans/14-pet-hatch-strips.md`): the pet hatch and peek strips (`art/pets_hatch.png`, played when a find hatches), and `art/town/kitchen.png` over Port Brine's Workshops sheet.
- Wired 2026-12-17 (`docs/plans/13-map-build-catchup.md`), all in `build.py`, on the map at the next Map editor publish:
  - Diagonal bridges (stone and timber, both slants): a trail may cross a river at their slant where that sits squarer to the river.
  - Jetty (up to three, on beaches by Saltreach's places) and lava pools (scattered in the Ashen Wastes).
  - Hedge strip (colours Goldmeadow's hedges), grass cliff face (where grass tops a cliff), marsh (lake shores and river mouths), ice (glacier patches and frozen rivers in Starfall).
  - Sea cliff tile set, in place of the short rock wall where rock meets the sea.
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
- Pet stage sprites, masks and atlas, and the hatch and peek strips: `art-src/pets/README.md` Steps 1 to 3.
- Pet idle loops, battle effect strips and battle ability icons: `art-src/pets/README.md` Steps 7 to 9 (wired in pets P5).
- Pet icons (six ability icons, treat, Stable sign, bond hearts, the two halves, the three finds), copied from `art-src/pets/icons/` to `art/icons/`: `art-src/pets/README.md` Steps 4 to 6.
- Stable scene and hedgerow scene, copied to `art/town/stable.png` and `art/town/hedgerow.png`.
- Rarity frames `art/icons/frame_*.png`, laid over gear icons in the Armoury.
- Heroes and battle poses: `art-src/heroes/README.md`, `art-src/battle/README.md`.

## Adding a new request

Put the full request in the doc for its area (or a new `docs/ART-REQUESTS-<AREA>.md`), then add one row to section 1 or 2 here. Say what the game shows until it lands, so nothing is blocked on art.
