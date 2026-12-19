# Plan 32: wire the delivered art (third pass)

**Goal:** every picture listed in `docs/ART-REQUESTS-INDEX.md` section 3 that a built feature can use is in the game, in place of its emoji, word tile, borrowed icon or CSS move. No new art, no new save keys, no new switches: each picture shows under the switch its feature already has. `STATE_V` stays where it is.

**Numbering:** 31 is taken by the seasons and weather plan (its own thread), so this is 32.

## What is wired

| Area (switch) | Pictures | Where they show |
|---|---|---|
| Story quests (`story`) | `art/story/<region>.png`, 7 | On the Story card beside the step, and over the ending in place of the landmark's activity picture. `STORY_PICS` in `story.js` lists the regions that have one |
| Crafting (`craft`) | `art/town/ws_<id>.png`, 6 | `WORKSHOP_SCENE` in `shop.js` now names all seven workshops. The Workshops sheet's banner is the town's first workshop (the market at Crossroads Keep); each other workshop's scene heads its own recipe list |
| Lessons (`lessons`) | `art/kid/lesson-*.png`, 5 | Subject pictures (`SUBJECTS[k].pic`) on the kid board, the board's lesson rows, the lesson box and the Admin list; the medal or the owl over the test result |
| Routines (`routines`) | `art/kid/rt-*.png`, `d-morning`, `d-evening` | Kid board rows (`KID_ART`), the grown-up board's row, a picture beside each tick box in the quest box (`openQuest` takes a picture as the objective's fourth field), the Admin card, the printed chart. `routinePic(id)` in `routines-rules.js` |
| Songbook (`songbook`) | `art/kid/song-*.png`, 5 | A picture per status on each song row, the book on the section header, the medal on the Performed shelf, the metronome on the kid board's practise row |
| Thank-yous (`thanks`) | `art/kid/thank*.png`, 7 | The letter on the kid board row and the box header, the open letter once given, a picture on each "what for" button, small ones on the Family list |
| Printables (`printables`) | `art/print/*.png`, 6 | The scroll on the quest card, the sun and moon on the routine chart (plus each item's picture), corners, banner and seal on the certificate, the star on coupon prices |
| Cook mode and shopping list (`cookmode`, `shoplist`) | `art/kid/timer.png`, `readaloud.png`, `basket.png` | On the timer and read-aloud buttons, and the shopping list header |
| Class battles (`classes`) | 38 icons, 11 strips | Element icons on the element tiles, the tier header, the Mend button and the hunting list; class badges on the fight header, the Classes card and the hunt card; the six bow and staff icons (`ITEMS`); the 16 monster parts (`MAT_ICON` is now empty); focus pips; the wind-up warning; the hunt and bounty signs. In a fight the class's move (`mv_slash` at the monster; `mv_arrow` and `mv_bolt` fly from the hero) is tinted with the element's colour through a CSS mask, then the element's hit (`fx_<element>`) plays on each monster struck; `fx_block` flashes when a big hit is blocked. `clsFx` in `combat.js`; nothing plays with reduced motion |
| Hero looks | 20 parts × 6 bodies, standing and battle | `art-src/heroes` and `art-src/battle` scripts list the parts; both atlases and `HERO_ART` / `BATTLE_ART` rebuilt; 9 hair styles, 4 face options, 7 headgear in `LOOK` at the levels in `docs/ART-REQUESTS-HEROES.md`. The face slot is now called "Face". Freckles, cheeks, glasses and star glasses keep their own colours (`FACE_OWN`); glasses are drawn over the eyes (`FACE_OVER`); the pirate hat trims hair above its brim like the helm |
| Pets (`pets`) | 18 trick strips (Grown stage) | `art-src/pets/atlas.py` masks them into `art/pets_tricks.png` with their colours in `pets.json` (`tricks`). A Grown pet plays its drawn trick in its own palette on the Pets screen and the Family list; other stages, and any pet before the sheet arrives, keep the CSS move. The sheet loads only when a Grown pet's tricks are shown |

## Rebuilding the art

- Heroes: `cd art-src/heroes && python3 extract.py && python3 atlas.py`, then `cd ../battle && python3 extract_b.py && python3 atlas_b.py`. Paste `art-src/heroes/out/heroart.json` and `art-src/battle/out/battleart.json` into `HERO_ART` and `BATTLE_ART` in `look.js`. Before this change both scripts rebuilt the atlases byte for byte, and the old columns are unchanged.
- Pets: `cd art-src/pets && python3 atlas.py` (writes all four pet sheets and `art/pets.json`).
- Both need numpy, scipy and pillow.

## Not in this plan

- Tool icons and `meal.png`: economy G5 is not built.
- Gathering-spot sprites: the map trio (gathering spots to the new places, then M7).
- Cobble texture and reef tiles: map pass V8 and more reef art.
- Armour on the hero: waits on Josh's look at the trial.
- The home's pictures: the home thread (plan 23).

## Notes for whoever looks next

- The face extras came out faint from Pixel Lab: freckles are a few pale dots, and on the three "heroic" bodies the glasses are a thin line. They are wired as drawn. A redraw would only replace `art-src/heroes/layers/face_*` and `art-src/battle/parts/part_face_*`, then the rebuild above.
- Tests: `tests/art.test.js` checks every picture named here has its file, and the trick sheet's size and colours.
