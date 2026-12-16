# Art requests: start here

One list of every piece of art the game is waiting for, so a Pixel Lab session can find it all in one place. Each row points to the doc that holds the full request (sizes, file names, prompts, style). Pixel Lab makes the art; Claude threads only post-process it (masks, palettes, atlases) and wire it into the code.

**Checked against `main` on 2026-12-16 (after PR 61).** When you deliver something, tick it in its own doc and change its row here.

## Style for everything

Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`. Each doc below adds its own sizes and view.

## 1. Open: needed now (the code runs on stand-ins today)

| Priority | What | Count | Full request | Today the game shows |
|---|---|---|---|---|
| 1 | Refined goods and meal icons: plank, ingot, leather, ration, stew, feast | 6 at 48×48 | `docs/ART-REQUESTS-CRAFT.md` section 1 | Copies of `wood`, `ore`, `hide`, `pouch`, `pot`, `potion` under the new names. Overwrite those files. |
| 2 | Bridges: stone, timber, footbridge, ford, ash and ice, straight and diagonal | 16 files | `docs/ART-REQUESTS.md` "Bridges" | The old `bridgeh_31` / `bridgev_31`, and nothing on diagonals |
| 3 | Pet idle loops for P5 (pet beside the hero on the map and in battle) | 12 strips of 8 frames at 80×80 | `art-src/pets/README.md` Step 7 | Static stage sprites (P5 not built yet) |
| 4 | Landmarks for the new map places (from `docs/MAP-PLACES.md`) | 10 at 96×96 | `docs/ART-REQUESTS.md` "New places" | Default camp and tower sprites |
| 5 | Paw print and empty-slot icons for the Pets screen | 3 at 32×32 | `docs/ART-REQUESTS-UI.md` | A text paw and a ♥ |
| 6 | Kid sign-in secret pictures (optional polish) | 9 at 64×64 | `docs/KID-MODE-ART.md` section D | The normal icons, which work fine |

## 2. Open: later (no code uses them yet)

| What | Count | Full request | Needed for |
|---|---|---|---|
| Pet battle assist effects: Ember, Guard, Distract | 3 short strips | `art-src/pets/README.md` Step 8 (optional) | P5 |
| Workshop scenes: sawmill, great kitchen, market, glassworks, herbalist, tailor, tannery | 7 at 256×144 | `docs/ART-REQUESTS-CRAFT.md` section 2 | Crafting polish (the sheet uses `smithy.png`) |
| Tool icons: axe, pick, rod, sickle | 4 at 48×48 | `docs/ART-REQUESTS-CRAFT.md` section 3 | Economy G5 (tools) |
| Gathering-spot map sprites: grove, fishing pier, field, obsidian field, crystal outcrop | 5 landmarks | `docs/ART-REQUESTS-GATHER.md` section 3 | When the spots move to the new places |
| Armour on the hero: metal chest and helm, standing and the 8 battle frames | 1 trial | `docs/ART-REQUESTS-GEAR.md` section 4 | Before gear G3c |
| A "my own goal" picture for kid-proposed quests | 1 at 64×64 | `docs/KID-MODE-ART.md` section C | When kid-proposed quests are built |

## 3. Delivered, but not wired into the game yet (code work, no new art)

The art is in the repo; a coding thread needs to copy or atlas it into `art/` and switch the code from the stand-in.

| What | Where it is | What the code still does |
|---|---|---|
| Pet icons: six ability icons, treat, stable sign, bond hearts, the three finds, the two halves | `art-src/pets/icons/` (48×48) | `ABIL_ICON` in `pets.js` borrows `compass`, `book`, `gear`, `pouch`, `sword`, `star`; the treat image is missing so it's hidden; `SHOPS.stable` in `shop.js` uses `heart` for its sign |
| Stable scene and hedgerow scene | `art-src/pets/stable.png`, `art-src/pets/hedgerow.png` (256×144) | The Stable banner falls back to `art/town/trainer.png`; the hedgerow isn't shown |
| Rarity frames | `art/icons/frame_*.png` | `gear.js` draws a CSS border in the rarity colour |
| Armour base icons with colour masks (cloth, leather, metal × head, chest, hands, feet) | `art/icons/armour/` | Not used until gear G3c (regional sets) |

## 4. Done and in use

- Map painting pass, ground textures, coast tile sets, Moonwell and Ember Rift: `docs/ART-REQUESTS.md` (PR 43 and the 2026-12-16 pass).
- Gear head and hands icons: `docs/ART-REQUESTS-GEAR.md` section 1.
- Gathering material and pack icons: `docs/ART-REQUESTS-GATHER.md` sections 1 and 2.
- Kid board pictures by kind and for the built-in quests: `docs/KID-MODE-ART.md` sections A and B.
- Pet stage sprites, masks, atlas, hatch and peek strips: `art-src/pets/README.md` Steps 1 to 3.
- Heroes and battle poses: `art-src/heroes/README.md`, `art-src/battle/README.md`.

## Adding a new request

Put the full request in the doc for its area (or a new `docs/ART-REQUESTS-<AREA>.md`), then add one row to section 1 or 2 here. Say what the game shows until it lands, so nothing is blocked on art.
