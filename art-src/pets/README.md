# Pet art: requests for Pixel Lab

Art the pets need (plan: `docs/PETS.md`, "Art asset list"). This file is the request list: generate the images with Pixel Lab, put them in this folder under the names below, and open a PR. The pets code already runs on placeholders (`petSprite()` in `pets.js` draws a coloured circle with a letter), so nothing is blocked while the art is made. Once the images are in, the pets stream writes the mask and atlas scripts (`extract.py`, `atlas.py`, like `art-src/heroes/`) and swaps the placeholder for the atlas.

## Style for every image

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`.
- Transparent background. Same outline weight as `art/mon/*.png`.
- Three-quarter view, facing the same way as the hero's battle pose in `art/heroes_battle.png`, feet on a common ground line near the bottom of the canvas.
- **One fixed reference palette for every sprite**, so the game can recolour them (the way heroes are recoloured): three clearly different hue families, with shading kept inside each.

| Zone | Reference colour | Dragon | Wolf | Cat |
|---|---|---|---|---|
| Body | orange | Scales | Coat | Coat |
| Second | cream | Belly and wing skin | Underfur and muzzle | Markings and paws |
| Accent | teal | Horns, spines, eyes | Eyes and collar | Eyes and collar |

Keep other colours (outline, nest, log, basket, eye whites) out of those three hue families so the zones cut cleanly.

**Status (2026-12-16, stream G):** steps 1 to 4 are in this folder. Josh picked Grown dragon A, wolf C and cat B (all takes: `../requests/cand/pet/`); the other stages are Pixel Lab edits of those (`../requests/petstages.py`), the strips edits of stage 0 (`../requests/strips.py`). The egg, log and basket at stage 0 came out larger than 28 px; scale them in the atlas if they look too big. Also here: the six P4 ability icons in `icons/`, `stable.png` (P3) and the optional `hedgerow.png`. Masks and atlas: `python3 atlas.py` (numpy, scipy, pillow) cuts the orange / cream / teal zones into masks and writes `../../art/pets.png` (row per kind; stage sprites, then their masks) and `../../art/pets.json` (reference colours). `pets.js` loads both and recolours in the browser. Stage 0 only recolours the egg or the face peeking out (`BOX0`), never the nest, log or basket. `PREVIEW=1` writes a mask check sheet to `/tmp/pet-masks.png`.

**Wired in (2026-12-17):** the icons in `icons/` are copied to `art/icons/` and `stable.png` / `hedgerow.png` to `art/town/` (flattened to RGB), and the game uses them: ability icons, treat, Stable sign and banner, bond hearts, the two half labels, the find waiting for room, and the hedgerow on the starter quest. If an icon here is redrawn, copy it across again.

## Step 1: three Grown sprites for Josh to pick (do these first)

80×80 canvas, creature about 62 px tall. Make two or three takes of each and let Josh choose before going on.

| File | Describe it as |
|---|---|
| `dragon_3.png` | Grown dragon: full wings folded, proud stance, spines down the back |
| `wolf_3.png` | Grown wolf: full coat, strong chest, tail level, standing guard |
| `cat_3.png` | Grown cat: sleek, sitting tall, tail curled round its paws |

## Step 2: the other twelve stage sprites

Derive each from the picked Grown sprite with Pixel Lab's image edit, so the markings and face stay the same animal. 80×80 canvas; creature height by stage: 0 about 28 px, 1 about 36, 2 about 48, 4 about 76.

| File | Describe it as |
|---|---|
| `dragon_0.png` | A large speckled dragon egg in a small nest of straw, faint warm glow (egg in the body colour, speckles in the accent) |
| `dragon_1.png` | Baby dragon: big head, huge eyes, stubby wings and tail, sitting |
| `dragon_2.png` | Young dragon: longer neck, small horns, wings half grown, standing |
| `dragon_4.png` | Elder dragon: larger horns, wings part spread, long whiskers, calm and wise |
| `wolf_0.png` | A shy wolf pup peeking from a hollow log, only face and paws showing |
| `wolf_1.png` | Wolf pup: round, fluffy, oversized paws, sitting with tilted head |
| `wolf_2.png` | Young wolf: lanky legs, big ears, alert, standing |
| `wolf_4.png` | Elder wolf: thick mane-like ruff, a noble face, larger and broader |
| `cat_0.png` | A shy kitten peeking out of a basket, eyes and ears showing |
| `cat_1.png` | Kitten: tiny, round, tail straight up, sitting |
| `cat_2.png` | Young cat: slim, long tail, playful crouch |
| `cat_4.png` | Elder cat: large and fluffy like a forest cat, ear tufts, a regal sit |

## Step 3: the hatch and peek moments

Short strips, each frame 80×80, saved as one PNG per strip with the frames side by side (left to right). Start from the stage 0 and stage 1 sprites so the first and last frames match them.

| File | Frames | What |
|---|---|---|
| `dragon_hatch.png` | 6 | Egg wobbles, cracks, top lifts off, baby looks out |
| `wolf_peek.png` | 4 | Pup edges out of the log |
| `cat_peek.png` | 4 | Kitten climbs out of the basket |

**Wired in (2026-12-17, `docs/plans/14-pet-hatch-strips.md`):** `atlas.py` packs the three strips into `../../art/pets_hatch.png` (a row per kind: frames, then masks) with a `hatch` block in `pets.json`. The nest, log and basket are the same browns as the creatures, so the masks come from boxes listed frame by frame (`HATCH_BOX` in `atlas.py`); a new take of a strip needs its boxes checked (`PREVIEW=1 python3 atlas.py` writes `/tmp/pet-hatch-masks.png`). The game plays the strip once in the pet's colours when a find hatches (`openHatch`, `petHatch` in `pets.js`), and falls back to the wobble if the sheet hasn't loaded.

## Step 4: icons

48×48, matching `art/icons/`. Normal colours here (not the reference palette). Put them in `icons/`.

| File | What |
|---|---|
| `egg_dragon.png`, `find_wolf.png`, `find_cat.png` | The three finds, for the starter choice and toasts |
| `heart_full.png`, `heart_empty.png` | Bond hearts |
| `half_real.png` | A small house or book: the real-life half |
| `half_adventure.png` | A small sword or map: the adventure half |
| `treat.png` | A pet biscuit |
| `stable.png` | A stable door, for the town button (see Step 5 for where it goes) |

## Optional

| File | What |
|---|---|
| `hedgerow.png` | 256×144, matching `art/town/`: a hedgerow at dusk with something rustling, for the starter quest |

## Step 5: the Stable (P3, in the game now with stand-ins)

| File | Size | What |
|---|---|---|
| `art/town/stable.png` | 256×144, matching `art/town/smithy.png` and `outfit.png` | Inside a warm stable: straw on the floor, a hanging lantern, three empty wooden stalls, a hay loft. Cosy, no animals in it (the player's pets are drawn by the game). One image serves every town. Until it exists the Stable's banner borrows `trainer.png`. |
| `art/icons/treat.png` | 48×48, matching `art/icons/` | A pet biscuit shaped like a bone or a paw. Shown next to the treat count on the Pets screen; hidden until it exists. |
| `art/icons/stable.png` | 48×48, matching `art/icons/` | A red stable door with a horseshoe, for the Stable sign in town. Until it exists the sign uses `heart.png` (change `ic` in `SHOPS.stable`, `shop.js`, when it lands). |

## Step 6: ability icons (P4a, in the game now with stand-ins)

48×48, matching `art/icons/`, put in `art/icons/` as `abil_<type>.png`. Until they exist the game borrows `compass`, `book`, `gear`, `pouch`, `sword` and `star` (`ABIL_ICON` in `pets.js`; switch it to the new names when they land).

| File | What |
|---|---|
| `abil_travel.png` | A small winged boot on a dotted trail |
| `abil_prof.png` | An open book with a sparkle |
| `abil_craft.png` | A tiny anvil and hammer |
| `abil_loot.png` | A paw print on a small sack |
| `abil_battle.png` | A paw print on a round shield |
| `abil_star.png` | A gold star held in a paw |

**Delivery note (2026-12-16):** Steps 4 to 6 are made (`icons/`, `stable.png`, `hedgerow.png`) but still need copying into `art/icons/` and `art/town/` and the code switched from the stand-ins. That is code work, listed in `docs/ART-REQUESTS-INDEX.md` section 3.

## Step 7: idle loops (P5, the pet beside the hero on the map and in battle)

**Delivered 2026-12-17:** the 12 `<kind>_<stage>_idle.png` strips are in this folder (`idle.py` queues PixMiniMax with the last frame pinned to the still, `../requests/pick2.py` builds the strips; raw frames in `idle_raw/`). Frame 8 returns to the still, so the loop plays 1 to 8 and repeats. Not cut into masks or the atlas yet; check that `atlas.py` finds the reference colours in every frame (Pixel Lab can drift a shade).

**Wired in (2026-12-17, pets P5):** `atlas.py` cuts every frame into masks and writes `../../art/pets_idle.png` (a row per kind and stage; 8 frames, then their 8 masks) with one set of reference colours per strip in `pets.json` (`idle`). The colours held: no strip drifted more than a degree of hue from its still. Four frames of `cat_2_idle` have no teal at all (the eyes are shut and the collar is hidden), which is fine; a frame with no body or second zone would stop the script. The game plays the loops beside the hero (scene strip, battle, world map) and on the Pets screen.

An 8-frame idle loop at 80×80 for stages 1 to 4 of each kind: 12 strips, frames side by side, one PNG per strip. Make them the way the hero idles were (`art-src/battle/s4_anim.py`, Pixel Lab animation from the still): breathing, a tail or wing flick, one blink. Start every strip from the stage sprite in this folder, in the same reference palette (orange / cream / teal) so the masks still cut. Frame 1 and frame 8 should match so the loop is seamless. Same facing as the stage sprites; the map shows the same frames scaled down, so no separate map art is needed.

| Files | What |
|---|---|
| `dragon_1_idle.png` to `dragon_4_idle.png` | Breathing, a wing shuffle, a blink; the elder's whiskers sway |
| `wolf_1_idle.png` to `wolf_4_idle.png` | Breathing, an ear flick, a tail wag, a blink |
| `cat_1_idle.png` to `cat_4_idle.png` | Breathing, a tail curl, a slow blink |

Masks for every frame are made by script (`atlas.py`), not by Pixel Lab.

## Step 8: battle assist effects (P5; the abilities are built, so these are wanted now)

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** `fx_ember.png` (6), `fx_guard.png` (4) and `fx_distract.png` (6) are in this folder. Pixel Lab animated them in place, so `pick3.py` adds the travel across the frame and drops the dark leftovers of the fade.

**Wired in (2026-12-17, pets P5):** copied to `../../art/pets/fx_*.png` and played over the battle scene by `combat.js` (`petFx`). If a strip is redrawn, copy it across again and keep the frame count in `combat.css` (`.bfx.<name>`, `steps(n)`) in step; `tests/art.test.js` checks it.

Short strips at 80×80, normal colours, transparent background. P5 should fall back to a text toast and a flash until they exist.

| File | Frames | What |
|---|---|---|
| `fx_ember.png` | 6 | A small burst of orange dragon fire flying left to right, ending in sparks |
| `fx_guard.png` | 4 | A pale blue paw-print shield popping up and fading |
| `fx_distract.png` | 6 | A ball of yarn bouncing across with two little stars |

## Step 9: battle ability icons (P5, in the game now as words)

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** All six `pabil_*.png` are in `art/icons/`; the buttons still show words until the code uses them.

**Wired in (2026-12-17, pets P5):** the row's buttons and notes show the pictures, and a used ability gets the grey puff.

The five battle abilities are built (`docs/plans/07-pet-battle-abilities.md`). In a fight a row under the health bars has one button per ability, and today each button is words only ("Ember: free hit"). 48×48, matching `art/icons/`, put in `art/icons/` as `pabil_<id>.png`. They must read at 24 px on a button and be easy to tell apart from each other.

| File | Ability | What |
|---|---|---|
| `pabil_ember.png` | Ember (dragon): one free hit | A small orange flame puff with a tiny dragon snout behind it |
| `pabil_distract.png` | Distract (cat): more time | A ball of yarn with a small clock face and a plus spark |
| `pabil_eyes.png` | Sharp eyes: a hint | Two bright cat-like eyes with a sparkle, one answer card ticked |
| `pabil_guard.png` | Guard (wolf): blocks the first hit | A round blue shield with a wolf's head on it |
| `pabil_paws.png` | Quick paws: longer timers | Two running paw prints with speed lines and an hourglass |

Also wanted for the same row: `pabil_used.png`, 48×48, a grey sleeping "zzz" puff, laid over an ability that's been used this fight.

## Step 10: trick animations (optional, P6; nothing waits on these)

**Made 2026-12-18 (`pets/tricks.py`):** all 18 strips are `pets/<kind>_3_<trick>.png`. PixMiniMax only makes multiples of 4 frames, so they are **8 frames** (640×80), first and last the still. Not masked into the atlas or wired yet.

Pets learn six tricks (`docs/plans/11-pets-family.md`). Today each trick is a move of the whole sprite done in CSS (a hop, a flip of direction, a squash, a turn), which works but isn't drawn. If wanted later: a 6-frame strip at 80×80 per trick for the Grown stage of each kind first (18 strips), from the stage sprite, in the reference palette (orange / cream / teal) so `atlas.py` can mask them, first and last frame matching the still.

| Files | Trick | What |
|---|---|---|
| `<kind>_3_hop.png` | Hop | Two small jumps on the spot |
| `<kind>_3_spin.png` | Spin | Turns once on the spot |
| `<kind>_3_bow.png` | Take a bow | Front legs down, head low, back up |
| `<kind>_3_roll.png` | Roll over | Rolls onto its back and up again |
| `<kind>_3_dance.png` | Dance | Sways side to side on its back legs |
| `<kind>_3_flip.png` | Backflip | A full backflip, landing on its feet |

