# Plan 9: the pet beside the hero (pets P5, the pictures)

**Goal:** the companion is alive wherever the hero is. It breathes, blinks and flicks its tail beside the hero on every screen, follows the hero's figure on the world map, and in a fight it is big enough to see, hops when it helps and its move is shown.

**From:** `docs/PETS.md` P5. Plan 7 built the five battle abilities with a still sprite; this is the other half. Checked against `main` after PR 79.

## What she sees

| Where | Before | After |
|---|---|---|
| The scene strip on top of every screen, the party scene, the kid banner | A still pet beside the hero | The idle loop |
| The Pets screen | A still, large | The idle loop, large |
| The world map | The hero's figure alone | The pet at the hero's side, in its own colours, moving. It stays with the hero on the road. Eggs and foundlings stay home. |
| Battle | A 46 px still in the corner | The pet at 88 px (120 px on a wide screen) with its loop. It hops when it uses an ability. |
| Ember | "−24" pops on the monster | Fire flies from the pet to the monster, then the number |
| Distract | "Distracted!" | A ball of yarn bounces across to the monster |
| Guard | "Pip blocked it!" | A paw-print shield pops over the hero |
| The ability row | Words | The Pixel Lab picture on each button; a used one greys out under the "zzz" puff |

Sharp eyes and Quick paws have no effect strip (none was asked for): the hint crossing out answers and the longer timer are the effect.

## How it's built

- **Atlas.** `art-src/pets/atlas.py` also cuts the 12 delivered idle strips, frame by frame, with the same colour test as the stills, into `art/pets_idle.png`: a row per kind and stage, 8 frames then their 8 masks (1280×960, 228 KB). `art/pets.json` gains an `idle` block with one set of reference colours per strip, taken over all 8 frames, so a recoloured loop can't flicker. `art/pets.png` is unchanged. A frame that has lost its body or second zone stops the script; a lost accent zone is only noted (a blink hides the eyes).
- **`pets.js`.** The recolour loop becomes one function, `paint()`, used for a still and for a whole strip. `petSprite(pet, size, {idle: true})` draws the loop as a background strip stepped through by CSS, the way the battle hero is. The strip is a long data URL, so it lives in one stylesheet rule per kind, stage and palette and the sprite only names the class. Loops keep time with the clock (a negative `animation-delay`), so a redraw doesn't snap them back to frame 1. The idle sheet is fetched the first time a pet that has a loop is drawn; until then, and if it fails, the still shows.
- **The map.** A new plug-in in `core.js`, `mapActor(fn)`: `fn(w)` returns SVG for a figure. `travel.js` calls `mapActors()` and stands the answer at the hero's side (the far side from where family members stand) with the same ground shadow. Pets answer with a clipped `<svg>` holding the strip as one wide `<image>` that CSS slides along. `travel.js` doesn't import `pets.js`.
- **Battle.** `combat.js` asks the scene actor for a bigger sprite. `petFx(kind)` adds one element to the scene that plays a strip once (`art/pets/fx_*.png`, copied from `art-src/pets/`) and removes itself; Ember and Distract also travel from the pet's side to the monster's.
- **Reduced motion:** no loops, no effect strips; the words still pop.
- No new save keys, no rules change, nothing outside `flag('pets')`.

## Tests

- `tests/art.test.js`: the idle sheet's size matches `pets.json`; every strip has body and second colours; the CSS steps the same number of frames; every ability picture and effect strip exists, and each strip's frame count matches its CSS rule.
- Headless, with a dragon, a wolf and a cat: the loop runs in the scene strip, on the Pets screen and in battle; the pet stands by the hero on the map and its frame changes; Ember, Distract and Guard each show their strip and clean up; used abilities show the puff; no console errors.

## Art

Nothing new to ask for. This wires three delivered sets: the idle loops (Step 7), the effect strips (Step 8) and the ability pictures (Step 9) in `art-src/pets/README.md`.

## Left for P6

Other family members' pets beside their figures on the map and on the party list.
