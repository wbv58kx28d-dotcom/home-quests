# 14. The pet hatch and peek strips, and the kitchen on its own workshop

Two small pieces of delivered art that the game doesn't use yet (`docs/ART-REQUESTS-INDEX.md` section 3). No new switch: the strips are part of `pets`, the banner part of `craft`.

## 1. Hatch and peek strips

**Today:** when a find is ready, `openHatch` in `pets.js` wobbles the stage 0 sprite, fades it out and pops in the baby. The drawn strips sit unused in `art-src/pets/`: `dragon_hatch.png` (6 frames: the egg wobbles, cracks, the top lifts, the baby looks out), `wolf_peek.png` and `cat_peek.png` (4 frames each: the pup or kitten comes out of the log or basket).

**Build:**

- `art-src/pets/atlas.py` packs the three strips into `art/pets_hatch.png` (a row per kind; frames, then their colour masks) and adds a `hatch` block to `art/pets.json` (frames per kind, reference colours per strip).
- The masks can't be cut by colour alone. The nest, the log and the basket are the same warm browns as the creatures (the kitten outside the basket measures the same hue and saturation as the wicker). So each frame lists the boxes the creature is in (`HATCH_BOX`); only those recolour, and the prop stays as drawn. This is what stage 0 already does with one box (`BOX0`).
- `pets.js`: `petHatchUrl(kind, palette)` paints the strip in the pet's palette, the same way the idle loops are painted. The sheet (79 KB) is fetched when a pet that hasn't hatched yet is drawn on the Pets screen, so it is there by the time the button is pressed.
- `openHatch` plays the strip once (0.3 s a frame for the egg, 0.45 s for the pup and kitten, 1.8 s in all, the length of today's wobble), holds the last frame, then fades to the baby popping in, as now. If the sheet isn't there (slow network, failed fetch), today's wobble plays instead.
- Reduced motion: no stepping; the last frame shows, then the baby.

**Not changed:** the rules (`hatch()` in `pets-rules.js`), saves, the naming form, what the family feed says.

## 2. The kitchen banner

The Workshops sheet shows `smithy.png` over every workshop. `art/town/kitchen.png` is delivered (the recipe book uses it). The kitchen workshop gets it now; the other six scenes are still to draw (index section 2) and keep the smithy until they land. The banner is picked from a small table by workshop type, so each new scene is one line.

## Checks

- `python3 atlas.py` leaves `art/pets.png` and `art/pets_idle.png` byte for byte as they are.
- `tests/art.test.js`: the hatch sheet is the size `pets.json` says, every kind has a frame count and reference colours.
- Smoke (headless, with the harness in the project files): for each kind, a find made ready with the Test lab hatches with the strip in the default colours and in a second palette; screenshots of the first, middle and last frames. The Workshops sheet shows the kitchen on the kitchen and the smithy elsewhere.
- `npm test`, lint, format.
