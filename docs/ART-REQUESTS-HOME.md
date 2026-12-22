# Art requests: the home (stream J, plan 23)

For the Pixel Lab session. Background: `docs/plans/23-home.md`. A hero buys a cottage in Hearthstead, fills fixed **spots** in each room with furniture and decorations, and adds rooms over the year.

**The rooms are isometric (Josh, 2026-12-17).** Josh compared the straight-on first check with the isometric trial (`docs/ART-REQUESTS-HOME-ISO-TRIAL.md`, `art-src/home/iso-trial/compare.png`) and picked isometric: it looks better and the furniture sits properly in the room. This file replaces the straight-on request. **File names have not changed. Sizes and the view have.**

**Not urgent (Josh, 2026-12-17).** A hero can't buy the cottage before level 10, about two weeks into play, so anything in `docs/ART-REQUESTS-INDEX.md` that is needed sooner comes first. When you do start, section 1 is enough for the first build.

No code uses these files yet. When you deliver something, tick its row here and change the row in `docs/ART-REQUESTS-INDEX.md`.

**Delivered 2026-12-18 (fifth Pixel Lab pass): all 79 isometric.** The 53 new ones were made with `art-src/requests/isohome.py` (every call gets the trial room, bed, table and a hero as reference images) and picked with `pickiso.py`; the check sheet is `art-src/home/check-1.png` (`isocheck.py`: six rooms furnished, pieces mirrored onto the right wall). The replaced straight-on files are in `art-src/home/straight/`. What changed from the brief, and what a coding thread should know:

- **Facing:** Pixel Lab drew most pieces with a front facing down-left (back to the right wall). Those were mirrored in `pickiso.py` so every file faces down-right, as asked: shelf, bookcase, wardrobe, toy chest, desk, armchair, stove, weapon rack, potion shelf. Mirrored back onto the right wall they read correctly (check sheet).
- **Room boxes:** the study, tower and bedroom backdrops match the trial box within about 4 px at the left and right corners; the bedroom's right wall slopes (the roof), so its right corner sits about 10 px further in. The kitchen took three tries (the first came out small); its floor is terracotta planks rather than square tiles. The garden's right side is a fence with a sky panel above it in place of a wall.
- Round or symmetric wall pieces (mirror, stained glass, wreath, plaque) are drawn face-on rather than skewed; they still sit on either wall.
- `reward_frame.png`'s clear window is about 17 px wide and 22 px tall, under the 24 asked: slant the reward picture at about 16 px.
- The bookshelf fill-ups (`books_2`, `books_3`) are edits of `books_1`, so the shelf stays the same.
- About 600 generations for this pass and the trial; about 460 left until 2027-01-14.

## What happens to the fourth pass (the 79 straight-on images)

They were made to the old brief and most can't be used in an isometric room. Per file:

| Group | Do |
|---|---|
| Section 5 (`art/town/landoffice.png`, `art/icons/home.png`, `home_1` to `home_4`) | **Keep.** They were never straight-on. |
| The small top pieces (marked **Keep** in the tables below) | **Keep, then check.** A small upright thing on a table reads fine from this angle. Lay each on the isometric table in the check sheet; redo only the ones that look pasted on. |
| The trial's `room_main`, `bed_plain`, `table_plain`, `wall_picture` | **Use them**: copy from `art-src/home/iso-trial/` to `art/home/`. `chair_plain`: mirror it left to right first (see "One facing"). |
| Everything else | **Redo** to this brief, under the same file name. |

Move the replaced straight-on files to `art-src/home/straight/` as a record, so `art/home/` only ever holds the isometric set.

## Style

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, light from the upper left, the outline weight of `art/icons/*.png`. The mood of `art/town/hearth.png`: warm wood, plaster, soft lamp light. A home a seven-year-old would want to live in.
- **Match the trial.** `art-src/home/iso-trial/room_main.png` and its four pieces are the anchor for angle, scale, outline and colour. Use them as reference images where the tool takes one.
- No words or letters in any picture.

### The view

- Classic 2:1 isometric, seen from the room's open corner. Every floor edge and every furniture edge runs 2 px across for 1 px down, down-right or down-left. Uprights are vertical. No vanishing point.
- **One floor tile is a 32×16 diamond.** Sizes below are given in tiles.
- Scale: the hero sprite is 48 px wide and 76 px tall (`art/heroes.png`). A table top is about 28 to 34 px off the floor, a chair seat about 20 to 26 px, a door about 88 px tall. The trial's bed (84 px wide in its canvas) and table are the right size.

### The room box (the same in every room)

Every backdrop is 384×216, opaque, **empty**, and built on the trial's box so one set of spots fits all of them:

- The floor is a diamond **8 tiles along the right-hand wall and 6 tiles along the left-hand wall** (224 px wide, 112 px tall), centred, its bottom corner about 8 px above the bottom edge.
- Two walls 88 px tall rise from the two back edges and meet at the back corner.
- **The door is at the near end of the left wall** (the last tile and a half before the open edge). **One window is in the right wall, over tiles 5 to 7 counted from the back corner**, its sill about 40 px off the floor. Nothing else is built into the walls unless the row says so.
- Plain dark background (`#2e2b33`) outside the room.
- No furniture, no rug, nothing hung on the walls, nothing on the floor.

### One facing: everything is drawn for the left wall

The game mirrors a picture left to right to use it on the other side of the room. So each piece is drawn **once**:

- **Floor pieces** stand as if their back is against the **left wall**: the back is toward the upper left and the front faces down-right. (The trial's bed is right: headboard at the upper left. The trial's chair faces the other way, so mirror it.)
- **Wall pieces** hang flat on the **left wall**: top and bottom edges run up to the right at 2:1.
- Because of the mirroring, keep the lighting soft and even on pieces. A strong highlight on one side will look wrong when flipped.

### Canvases and where the piece sits

Transparent background. The piece's footprint is centred left to right and its **lowest corner touches the bottom edge** of the canvas, with nothing below it and no drawn ground shadow (the game adds one).

| Footprint (tiles: along the wall × out from it) | Canvas | Used for |
|---|---|---|
| 1 × 1, low | 32×32 | Small low things: stool, cushions, bowl, toy |
| 1 × 1 | 48×48 | Chairs, chests, small decorations |
| 1 × 1, tall | 48×80 | Tall thin things: candelabra, armour stand, lamp post |
| 2 × 1, low | 64×64 | Low pieces against a wall: desk, toy chest, stove. Also 2 × 2 tables |
| 2 × 1, tall | 64×96 | Tall pieces against a wall: shelves, bookcase, wardrobe, weapon rack |
| 2 × 4 | 96×96 | Beds (head against the wall, length out into the room) |
| Flat, 3 × 3 | 96×48 | Rugs: a flat diamond filling the canvas |
| Flat, 2 × 2 | 64×32 | The pond: a flat diamond filling the canvas |
| Wall | 48×48 | Things hung on the wall, centred, about 3 px clear on every side |
| Top | 32×32 (48×48 where the row says) | Small things that sit on a table or shelf: touching the bottom edge, centred |

Each piece must still read at half size on a dark panel (`#2e2b33`), because the same file is its icon in the shop and the picker.

## Check sheet (make it as you go, don't stop for it)

Josh has already picked the view from the trial, so there is no stop this time. After section 1, make `art-src/home/check-1.png`: the main room with the bed in the back corner, the shelf against the left wall, the **same shelf mirrored** against the right wall, the table with the candle on it, the chair, the rug, the picture on the left wall and mirrored on the right wall, and one hero frame. If a mirrored piece looks wrong or the kept top pieces look pasted on, fix that before section 2 and note what you changed at the top of this file. Make a sheet like it for each later section.

## 1. The first room and the plain furniture (phase H1: needed first)

| ✓ | File | Canvas | Kind | What |
|---|---|---|---|---|
| ✓ | `room_main.png` | 384×216 | Backdrop | **From the trial.** The cottage's one room: honey floorboards, cream plaster, dark timber beam |
| ✓ | `bed_plain.png` | 96×96 | Floor | **From the trial.** A simple wooden bed, straw-coloured blanket, one pillow |
| ✓ | `table_plain.png` | 64×64 | Floor | **From the trial.** A plain square wooden table, bare top (top pieces sit on it) |
| ✓ | `chair_plain.png` | 48×48 | Floor | **From the trial, mirrored.** A plain wooden chair |
| ✓ | `stool.png` | 32×32 | Floor | A three-legged wooden stool |
| ✓ | `shelf_plain.png` | 64×96 | Floor | An open wooden shelf unit against the wall, three shelves holding a few plain pots and folded cloths, **its flat top left bare** (a top piece sits there), about 56 px tall |
| ✓ | `chest_plain.png` | 48×48 | Floor | A wooden storage chest with iron bands, lid shut |
| ✓ | `rug_plain.png` | 96×48 | Rug | A plain oval rag rug lying flat on the floor |
| ✓ | `candle.png` | 32×32 | Top | **Keep.** A lit candle in a brass holder |
| ✓ | `plant_pot.png` | 32×32 | Top | **Keep.** A leafy green plant in a clay pot |
| ✓ | `wall_picture.png` | 48×48 | Wall | **From the trial.** A small framed painting of green hills |
| ✓ | `wall_shelf.png` | 48×48 | Wall | A short wall shelf on two brackets, bare (a top piece sits on it) |

## 2. Crafted furniture (phase H2)

Made at the workshops, so each should look a clear step nicer than the plain set: carving, colour, metalwork.

| ✓ | File | Canvas | Kind | Craft | What |
|---|---|---|---|---|---|
| ✓ | `bed_carved.png` | 96×96 | Floor | Carpentry | A carved oak bed with a tall headboard, a red quilt |
| ✓ | `table_oak.png` | 64×64 | Floor | Carpentry | A sturdy oak table with turned legs, bare top |
| ✓ | `bookcase.png` | 64×96 | Floor | Carpentry | A tall carved bookcase against the wall, **full**: rows of books in many colours, a small globe on one shelf |
| ✓ | `wardrobe.png` | 64×96 | Floor | Carpentry | A two-door wardrobe with a carved leaf on each door |
| ✓ | `rocking_chair.png` | 48×48 | Floor | Carpentry | A rocking chair, a cushion on the seat |
| ✓ | `toy_chest.png` | 64×64 | Floor | Carpentry | A painted toy chest, lid open, a wooden sword and a ball poking out |
| ✓ | `desk.png` | 64×64 | Floor | Carpentry | A writing desk with one drawer, bare top |
| ✓ | `rug_woven.png` | 96×48 | Rug | Tailoring | A woven rug with a diamond pattern in red and blue, flat |
| ✓ | `tapestry.png` | 48×48 | Wall | Tailoring | A hanging tapestry of a sun over mountains, fringe at the bottom |
| ✓ | `cushions.png` | 32×32 | Floor | Tailoring | A pile of three plump cushions |
| ✓ | `banner.png` | 48×48 | Wall | Tailoring | A cloth pennant banner on a short pole, orange with a white star |
| ✓ | `armchair.png` | 48×48 | Floor | Tailoring | A soft stuffed armchair, green cloth |
| ✓ | `stove.png` | 64×64 | Floor | Smithing | A black iron stove with a glowing door and a short pipe |
| ✓ | `lantern_iron.png` | 32×32 | Top | Smithing | **Keep.** A small iron lantern, lit |
| ✓ | `weapon_rack.png` | 64×96 | Floor | Smithing | A wooden rack against the wall holding a sword, a bow and a staff upright |
| ✓ | `candelabra.png` | 48×80 | Floor | Smithing | A tall iron floor candelabra with three lit candles |
| ✓ | `mirror.png` | 48×48 | Wall | Glassworks | An oval mirror in a gilded frame, a soft glint |
| ✓ | `lamp_glass.png` | 32×32 | Top | Glassworks | **Keep.** A coloured glass lamp, lit |
| ✓ | `fishbowl.png` | 32×32 | Top | Glassworks | **Keep.** A round glass bowl with one orange fish |
| ✓ | `window_stained.png` | 48×48 | Wall | Glassworks | A small round stained-glass pane in a lead frame, glowing |
| ✓ | `fruit_bowl.png` | 32×32 | Top | Cooking | **Keep.** A wooden bowl of apples and pears |
| ✓ | `pie.png` | 32×32 | Top | Cooking | **Keep.** A golden pie on a plate, steam curl |
| ✓ | `herb_bundle.png` | 48×48 | Wall | Herbalist | Three bundles of drying herbs hanging from a peg (was 32×32) |
| ✓ | `potion_shelf.png` | 48×48 | Wall | Herbalist | A wall shelf with four small coloured potion bottles |

## 3. Decorations from the stories and from battles (phase H4)

One decoration per region, given when that region's story is finished, in the region's colour (from the armour sets, `docs/plans/16-armour-sets.md`).

| ✓ | File | Canvas | Kind | Region (colour) | What |
|---|---|---|---|---|---|
| ✓ | `deco_vale.png` | 48×48 | Floor | Emberhollow Vale (`#d9713a`) | A small stone hearth-lantern with a warm orange flame |
| ✓ | `deco_wood.png` | 48×48 | Floor | Whisperwood (`#5c8f3f`) | A mossy log with glowing green mushrooms growing on it |
| ✓ | `deco_coast.png` | 48×48 | Top | Saltreach Coast (`#2f9fb0`) | **Keep.** A ship in a bottle on a little stand |
| ✓ | `deco_plains.png` | 48×48 | Wall | Goldmeadow (`#d9a528`) | A harvest wreath of golden wheat and poppies |
| ✓ | `deco_crag.png` | 48×48 | Floor | Ironcrag Highlands (`#5d6f8f`) | A split geode on a stone base, blue-grey crystals inside |
| ✓ | `deco_ash.png` | 48×48 | Floor | Ashen Wastes (`#8c2f2f`) | A black obsidian brazier with deep red embers |
| ✓ | `deco_peaks.png` | 48×48 | Top | Starfall Peaks (`#8f7be0`) | **Keep.** A star globe on a brass stand |

For trophies and armour the game draws an icon it already has on top, so leave the middle bare:

| ✓ | File | Canvas | Kind | What |
|---|---|---|---|---|
| ✓ | `plaque.png` | 48×48 | Wall | A wooden shield-shaped trophy plaque on the left wall, **bare** in the middle: a clear patch of plain wood about 24 px wide and 24 px tall, slanted with the wall. The game slants a monster icon to match |
|  | `boss_plaque.png` | 48×48 | Wall | **Asked 2026-12-22.** A grander `plaque.png` for a family raid boss (plan 52): the same slant, a darker board with a gold rim and a small gold crown carved at the top, **bare** in the middle, about 32 px wide and 30 px tall. `plaque.png` stands in |
| ✓ | `armour_stand.png` | 48×80 | Floor | A bare wooden armour stand: a post, a crossbar for shoulders and a round head block. The game draws a chest piece on it |
| ✓ | `trophy_cup.png` | 32×32 | Top | **Keep.** A small gold cup with two handles |

## 4. Keepsakes from real life (phase H4)

These can't be bought or made. They appear because of something she did in real life, so they should feel special: a little brighter than the furniture, a small sparkle is fine.

| ✓ | File | Canvas | Kind | Earned by | What |
|---|---|---|---|---|---|
| ✓ | `books_1.png` | 48×48 | Floor | Finishing books | **Changed: now her own little bookshelf, not a row of spines.** A small two-shelf bookshelf painted sky blue with a gold star on the side, about 36 px tall, holding **three** books |
| ✓ | `books_2.png` | 48×48 | Floor | | The same bookshelf, about half full: seven books, one leaning |
| ✓ | `books_3.png` | 48×48 | Floor | | The same bookshelf, full on both shelves, a little stack of two more on top |
| ✓ | `family_dish.png` | 32×32 | Top | Cooking a real recipe | **Keep.** A covered serving dish with a silver dome lid and a small red heart on the handle |
| ✓ | `ribbon_frame.png` | 48×48 | Wall | Finishing a goal she set | A framed blue rosette ribbon with two tails |
| ✓ | `reward_frame.png` | 48×48 | Wall | Claiming a real reward she saved for | A golden picture frame on the left wall, **empty**: a clear window about 24 px wide and 24 px tall, slanted with the wall. The game slants the reward's picture to match |
| ✓ | `sill_plant_1.png` | 32×32 | Top | Active days | **Keep.** A clay pot with one small green sprout |
| ✓ | `sill_plant_2.png` | 32×32 | Top | | **Keep.** The same pot, a young plant with six leaves |
| ✓ | `sill_plant_3.png` | 32×32 | Top | | **Keep.** The same pot, a bushy plant with buds |
| ✓ | `sill_plant_4.png` | 32×32 | Top | | **Keep.** The same pot, in full flower |
| ✓ | `star_shelf.png` | 48×48 | Wall | Stars earned | A small wall shelf holding a glass jar of glowing gold stars (match `art/reward/jar_3.png`) |

### 4b. More keepsakes (asked 2026-12-19, phase H4; delivered 2026-12-19)

Same style, view and sparkle as the rest of section 4. Nine pictures. The game shows `trophy_cup` or `ribbon_frame` in their place until the code switches. Delivered in the eighth pass (`art-src/requests/pass8.py` group `home`, `pick8.py`): the medal boards 2 and 3 and the ranger and mage banners are edits of `lesson_medals_1` and `path_banner_knight`, so they line up. Pieces sit like the rest of section 4 (wall pieces centred, floor pieces with their foot at the bottom centre).

| ✓ | File | Canvas | Kind | Earned by | What |
|---|---|---|---|---|---|
| ✓ | `lesson_medals_1.png` | 48×48 | Wall | Lessons | A small wooden board on the left wall with three brass hooks, slanted with the wall. **One** round gold medal on a blue ribbon hangs on the first hook; the other two hooks are empty |
| ✓ | `lesson_medals_2.png` | 48×48 | Wall | | The same board with **two** medals: blue ribbon and green ribbon |
| ✓ | `lesson_medals_3.png` | 48×48 | Wall | | The same board with **three** medals: blue, green and red ribbons |
| ✓ | `path_banner_knight.png` | 48×48 | Wall | Finishing a class path chapter | A cloth banner hanging from a short wooden rod on the left wall, swallow-tailed at the bottom, deep red with a small silver shield on it |
| ✓ | `path_banner_ranger.png` | 48×48 | Wall | | The same banner in forest green with a small gold leaf on it |
| ✓ | `path_banner_mage.png` | 48×48 | Wall | | The same banner in royal blue with a small silver star on it |
| ✓ | `music_stand.png` | 48×80 | Floor | Performing a song | A slim wooden music stand holding an open sheet of music, one gold music note sparkling above it |
| ✓ | `routine_chart.png` | 48×48 | Wall | Morning and evening routines | A small framed chart on the left wall: a smiling sun on the top half, a sleepy moon on the bottom half, a row of tiny green ticks beside each |
| ✓ | `reading_lamp.png` | 32×32 | Top | Reading time | A small brass reading lamp with a warm glowing shade and a tiny closed book beside its foot |

The three bookshelves are one bookshelf filling up, so make them as edits of one picture, as the plants were.

## 5. The pictures outside the rooms (phases H1 and H3)

**Keep all six as delivered.** `art/town/landoffice.png` (256×144), `art/icons/home.png` (48×48), `art/home/home_1.png` to `home_4.png` (256×144).

## 6. More rooms and the garden (phase H3)

Backdrops, 384×216, empty, **on the room box above**: same floor diamond, same wall height, door and window in the same places. Only the materials change.

| ✓ | File | What |
|---|---|---|
| ✓ | `room_kitchen.png` | A kitchen: terracotta floor tiles, cream tiles to waist height with plaster above, a row of bare iron hooks under the beam on the left wall. No stove, no table |
| ✓ | `room_bed.png` | A bedroom under the roof: blue-grey plaster, darker boards, a **round** window (same place), the beam on the right wall sloping down a little toward the front |
| ✓ | `room_study.png` | A study: dark wood panelling to half height, deep green wall above, a tall arched window (same place), a stone floor |
| ✓ | `room_tower.png` | The tower room: grey stone walls, pale boards, a narrow pointed window (same place) with a night sky and stars |
| ✓ | `garden.png` | The garden, outdoors, same diamond: grass with a short dirt path from where the door would be. In place of the left wall, the cottage's plaster wall with the back door at its near end; in place of the right wall, a low wooden fence with hills and sky above it. Empty: no plants, no bench |

Garden pieces (they stand on the grass, drawn like floor pieces):

| ✓ | File | Canvas | What |
|---|---|---|---|
| ✓ | `g_flowers.png` | 64×64 | A flower bed edged with stones, red and yellow flowers (2 × 1 tiles) |
| ✓ | `g_veg.png` | 64×64 | A small vegetable patch: carrots, a cabbage, a bean pole (2 × 1 tiles) |
| ✓ | `g_tree.png` | 64×96 | A young apple tree with a few red apples (was 64×64) |
| ✓ | `g_bench.png` | 64×64 | A wooden garden bench, its back to the wall (2 × 1 tiles) |
| ✓ | `g_birdbath.png` | 48×48 | A stone birdbath with a small blue bird on the rim |
| ✓ | `g_scarecrow.png` | 48×80 | A friendly scarecrow with a straw hat and a patched coat (was 64×64) |
| ✓ | `g_lamp.png` | 48×80 | A wooden post with a hanging lantern, lit (was 48×48) |
| ✓ | `g_pond.png` | 64×32 | A small pond with a lily pad, a flat diamond |

## 7. Pet things (phase H5)

The pet itself is the pet's own sprite (`art/pets.png`), drawn by the game.

| ✓ | File | Canvas | Kind | What |
|---|---|---|---|---|
| ✓ | `pet_bed.png` | 48×48 | Floor | A round wicker pet basket with a soft blue cushion, low, **empty**, in the bottom 24 px of the canvas |
| ✓ | `pet_bowl.png` | 32×32 | Floor | A small clay food bowl with a paw print on the side |
| ✓ | `pet_toy.png` | 32×32 | Floor | A knotted rope toy and a red ball |

## Count

| | Images |
|---|---|
| All files | 79, the same names as before |
| Kept from the fourth pass (section 5 and the top pieces) | 21 |
| Taken from the trial | 5 |
| **To make** | **53** |

## For the coding thread that wires it

- Spots, the catalogue and prices are in the build plan (`docs/plans/23-home.md`). If a piece is dropped or renamed there, change it here first.
- Post-processing only: check each piece's lowest corner touches the bottom edge and is centred; a half-size icon check; measure where the top of each table, desk, shelf and wall shelf is, for the top spots.
- The game mirrors pieces with CSS for right-hand spots and slants icons onto `plaque` and `reward_frame`.
- Colour variants (a blue bed, a green rug) can come later by mask, the way armour does; not asked for here.
