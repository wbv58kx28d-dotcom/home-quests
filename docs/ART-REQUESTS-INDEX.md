# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**2026-12-21: open are the armour on the hero and the closed tower chests (section 1). Everything asked for before them has been made (fourteenth pass: the card table campsites, the sign-in skies and the rune board).** Checked against `main` on 2026-12-17, after the third Pixel Lab pass and the wiring build (`docs/plans/12-wire-delivered-art.md`). Rechecked file by file later the same day: every requested file was looked for at its path and size (337 files), and no open PR or branch holds Pixel Lab art that isn't on `main`.** Nothing from that check is left to make. The home's 79 (`docs/ART-REQUESTS-HOME.md`, isometric) were delivered on 2026-12-18 (section 3), and so were the 36 real-life bridge pictures (`docs/ART-REQUESTS-REALLIFE.md` section 7) and the rest of the class battle art (`docs/ART-REQUESTS-COMBAT.md` sections 1-4 and 6). When you deliver something, tick it in its own doc and change its row here.

## Style for everything

Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`. Each doc below adds its own sizes and view.

## 1. Open: needed now

- **Home-screen app icon** (2026-12-20): one 128×128 opaque picture; Josh picked ideas A (scroll) and B (shield): four variations each, `a1`-`a4` and `b1`-`b4`. Full request: `docs/ART-REQUESTS-APPICON.md`. **Delivered 2026-12-20 (thirteenth pass)**: the variations are in `art-src/appicon/`; Josh's final (a B3 kite shield with a compass-star badge on a soft sunset) is in `art/app/` in all four sizes.
- **Card table campfire** (2026-12-21): three cozy 320×180 campsite scenes with the fire centred low (dusk meadow, evening lake, starry hill). Full request: `docs/ART-REQUESTS-CARDS.md`. **Delivered 2026-12-21 (fourteenth pass)** and wired: `art/cards/camp_meadow.png`, `camp_lake.png`, `camp_hill.png`; the table picks one by the hour (`campAt` in `cards.js`: meadow by day, lake from an hour before sunset to two after, hill at night).
- **Sign-in sky** (2026-12-21): two opaque sunset skies (200×400 tall, 440×300 wide) behind the sign-in screen and "Who's playing?". Full request: `docs/ART-REQUESTS-APPICON.md` "Sign-in sky". **Delivered 2026-12-21 (fourteenth pass)**: painted over the stand-ins at `art/app/splash-tall.png` and `splash-wide.png`, in use.
- **Armour on the hero** (2026-12-21): the 12 armour pieces (cloth, leather and metal; head, chest, hands and feet) as layers on the hero's 6 bodies in 3 poses, in the heroes' current style. **Start with the first batch of 12 and stop for a check**; the full job is 216. Full request: `docs/ART-REQUESTS-GEAR.md` section 4.
- **Closed tower chests** (2026-12-21): two 48×48 icons, the floor chest and the Guardian chest with the lid shut, for the tap-to-open chest on the tower's win screen. Full request: `docs/ART-REQUESTS-TOWER.md` section 5. The open-lid pictures stand in with a wiggle until they land.

Everything else is made. Delivered on 2026-12-20 (twelfth pass): the 24 hero scene backdrops (`docs/ART-REQUESTS-SCENES.md`, `art/scene/`, wired, section 4) and the outside of Cloudclimb Tower, 62 lo-fi pictures (`docs/ART-REQUESTS-TOWER.md` section 4, `art/tower/`, wired, section 4). Delivered earlier on 2026-12-20 (tenth and eleventh passes) and listed in section 3: the My plants screen backdrops (`docs/ART-REQUESTS-NURSERY.md` section 6, now `art/plants/screen/`) and the cozy lo-fi windowsill with all 23 plant kinds (`docs/ART-REQUESTS-LOFI-SILL.md`, `art/lofi/`). The storybook's 12, the quest types' 14 and the home's 9 new keepsakes were made on 2026-12-19 and are in section 3 too.

## 2. Open: later

- **Family raid bosses and the family pot** (2026-12-21): 7 boss pictures at 96×96, a 320×96 card banner, 3 icons. Full request: `docs/ART-REQUESTS-COMBAT.md` section 7. For plan 52, built; stand-ins cover them.
- **The boss trophy** (2026-12-22): one 48×48 home piece, `art/home/boss_plaque.png`. Full request: `docs/ART-REQUESTS-HOME.md` section 3. For plan 52 step R4, built; the plain trophy plaque stands in.
- **The regions' Elites** (2026-12-21): 7 monster pictures, the size of `art/mon/*.png`. Full request: `docs/ART-REQUESTS-COMBAT.md` section 8. For plan 64, built; the region's monster with the Elite badge stands in.
- **Active play timer** (2026-12-23): 2 pictures at 64×64, `art/kid/play-park.png` and `play-dance.png`. Full request: `docs/ART-REQUESTS-REALLIFE.md` section 10. For plan 75, built; stand-ins cover them.
- **Chore monsters** (2026-12-22): 6 funny monster pictures at 96×96, `art/mon/chore_*.png`. Full request: `docs/ART-REQUESTS-COMBAT.md` section 9. For plan 67, built; ordinary monsters stand in.

- **Towns and villages** (2026-12-22): 3 map pictures and 3 scenes for Timber Hollow, Glimmer Cove and Frostgate. Full request: `docs/ART-REQUESTS.md` "Towns and villages". For plan 69, on the map; stand-ins cover them.

- **Iron ore in the early regions** (2026-12-23): 2 map pictures (an ore outcrop, Rustrock Quarry) and 1 scene. Full request: `docs/ART-REQUESTS-GATHER.md` section 4. Built; stand-ins cover them.

- **The ferry** (2026-12-22): one 48×48 icon, `art/icons/ferry.png`. Full request: `docs/ART-REQUESTS-CRAFT.md` section 4. For plan 68, built; the map's rowing boat stands in.

Nothing else is open. The rune board's 31 (stones, lit stones, Spark, ash, dull, marks, three trays, rank badges, class powers) were made on 2026-12-21 (fourteenth pass) and are in section 3. The outside of Cloudclimb Tower (62) was made on 2026-12-20 (twelfth pass) and is in section 4. The plant shelf's 87 and Cloudclimb Tower's 10 were made on 2026-12-20 (ninth pass) and are in section 3.

## 3. Delivered, but not wired into the game yet (code work, no new art)

The art is in the repo; a coding thread needs to copy or atlas it into `art/` and switch the code from the stand-in.

| What | Where it is | What the code still does |
|---|---|---|
| **The rune board** (2026-12-21, fourteenth pass): 7 stones and their `_on` lit versions, Spark and `spark_on`, ash, dull, 5 marks (`m_*`), the tray in three class colours, `rank_tough`, `rank_elite`, `pow_whirl`, `pow_swap`, `pow_transmute` | `art/runes/`, `art/icons/` | **In use** (wired 2026-12-21): stones, marks and trays in `runes.css`, badges and power icons in `runes.js`. `dull.png` is shown only as the lock cut from it. Notes in `docs/ART-REQUESTS-RUNES.md` |
| **Cozy lo-fi windowsill** (2026-12-20, eleventh pass): `sill_room` 320×180, four skies, four sill pots (`pots.json` gives each pot's soil point), the sprout and all 23 kinds at three sizes, 48×64 | `art/lofi/`, palette `art-src/lofi/palette.png` | **In use**: the My plants page draws its shelves as windowsills (`docs/ART-REQUESTS-LOFI-SILL.md` section 4). The isometric home keeps `art/plants/` |
| My plants screen backdrops (tenth pass): 3 layouts × 3 walls | `art/plants/screen/` | Not used: the lo-fi windowsill took their place on the My plants page |
| The plant shelf (2026-12-20, ninth pass): shelf and garden planter, 4 pots, the sprout and 23 plants at three sizes, 5 icons, 6 small pieces (87) | `art/plants/`, `art/home/plant_shelf.png`, `art-src/plants/home/` (`g_planter`, `watering_can_deco`, `watering_can_gold`, `gardener_hat`: move them to `art/home/` when they join `PIECES`, since `tests/home.test.js` wants every picture there to be a piece), `art/icons/watering_can.png`, `seed_packet.png`, `plant_food.png`, `plant_tonic.png`, `plant_book.png` | **In use** (N1 and N2): the plants, pots, shelf and icons, with drooped copies from `droop.py`. Still waiting for N3: the garden planter and the four small home pieces in `art-src/plants/home/`. Notes at the top of `docs/ART-REQUESTS-NURSERY.md` |
| Quest types: 7 reward symbols and the Battle button picture (2026-12-19, eighth pass) | `art/icons/rw_*.png`, `art/kid/qt-battle.png` | **In use** (plan 35 steps 3 and 4): the symbols on the quest type headers and the "I need" chips (`questtypes`), the picture on the Battle screen and its buttons (`battlehub`) |
| More home keepsakes: medal boards (3), class path banners (3), music stand, routine chart, reading lamp (2026-12-19, eighth pass) | `art/home/` | **In use** (H4, PR 146) |
| Armour base icons with colour masks (cloth, leather, metal × head, chest, hands, feet) | `art/icons/armour/` | **In use** (plan 16): `art-src/armour/sets.py` recolours them into the 84 set icons, `art/icons/set_<region>_<type>_<slot>.png` |
| Cobble ground texture | `art-src/vary/raw/tex_cobble_1.png` | Not used: it is for main roads, which is map pass V8 (a change to what a road is) |
| Reef tile set | `art-src/tiles/ocean_reef.*` | Wired in `build.py` but off (`REEF=1` to look). The set has one full reef tile, so a patch reads as a slab of the same tile; it wants a few more interior tiles or a reef texture before it goes on the map (`docs/plans/13-map-build-catchup.md`) |
| The home, isometric: 6 room backdrops, 64 furniture, decoration, keepsake and garden pieces, 3 pet things, 4 outside pictures, the Land office scene and the `home.png` icon (2026-12-18, fifth Pixel Lab pass) | `art/home/`, `art/town/landoffice.png`, `art/icons/home.png` | **In use** (H1 to H4, PRs 133 and 146; the 3 pet things wait for H5). Notes are at the top of `docs/ART-REQUESTS-HOME.md`; check sheet `art-src/home/check-1.png`. The old straight-on set is in `art-src/home/straight/` as a record |
| Tool icons (axe, pick, rod, sickle) and `meal.png` | `art/icons/` | Tools **in use** (plan 68; tiers 2 and 3 are recoloured by `art-src/gear/tools_gems.py`). `meal.png` is not used |
| Armour on the hero (trial) | `art-src/battle/armour-trial/` | Trial only: it proved the method. The real layers are asked for in section 1 |
| Hero battle loop with bow and staff | `art/heroes_battle.png`, `BATTLE_ART` | **In use** when one of the six is equipped |

## 4. Done and in use

- The outside of Cloudclimb Tower (`docs/ART-REQUESTS-TOWER.md` section 4, twelfth pass): all 62 on the tower page. Each floor's section comes from `towerSecArt` (`tower-rules.js`); roof, foot, runner studs, Guardian plate, tenth-floor banner and the four skies are in `tower.css`.
- Hero scene backdrops (`docs/ART-REQUESTS-SCENES.md`, twelfth pass): 22 landmarks and camps plus street-level Brine and Cinder, in `PLACE_ART` (`scene-rules.js`), so every place on the map has its own picture behind the hero.
- Seasonal festivals (`docs/ART-REQUESTS-SEASONS.md`, tenth pass): 4 keepsake badges on the festival card, the kid board and the keepsake toast; 4 Hearthstead decorations on the map while a festival runs (needs `livemap` and `seasons`).
- Wired 2026-12-20 (ninth pass art, plan 40): Cloudclimb Tower's sign on its card, a floor's chest and the Guardian's gilded chest, the Guardian crown badge and floor mark, the trophy in the pack and on the tower page's goals, the roped-off stairs beside "the stairs up open again tomorrow", the three battle backdrops by floor (`towerBackdrop` in `tower-rules.js`: 1-30, 31-60, 61-100), and `art/kid/tower.png` beside the tower page's title (the kid board has no tower card of its own).

- Wired 2026-12-19 (eighth pass art):
  - Storybook: the book on the kid board's Play card, the New chapter ribbon, a vignette per chapter (page and contents; the emoji shows if a file is missing), and the vine frame round the printed cover.
  - Quest types: `qt-daily`, `qt-fest`, `qt-rep`, `qt-chain`, `qt-path`, `qt-offer` on the type card headers (`TYPES` in `questtypes-rules.js`).

- Gathering-spot sprites (grove, pier, field, obsidian, crystal): drawn by `build.py` beside each spot in `SPOTS` (`docs/plans/33-map-spots-fog.md`), on the map at the next build. The pier's baked sea and sand square is keyed out at build time.
- Wired 2026-12-19 (`docs/plans/32-wire-delivered-art-3.md`):
  - Real-life bridges (routines, songbook, thank-yous, printables), lesson pictures, cook mode buttons and the shopping basket.
  - Story pictures on the Story card and the ending; the six workshop scenes on the Workshops sheet (`WORKSHOP_SCENE`).
  - Class battles: element and class icons, bows and staffs, monster parts, focus pips, wind-up, hunt and bounty; the move and hit strips play in a fight.
  - Hero looks: the 20 new parts in both atlases and in `LOOK` (the face extras came out faint; see the plan's notes).
  - Pet trick strips: masked into `art/pets_tricks.png`, played by a Grown pet.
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
