# Art requests: the home (stream J, plan 23)

For the Pixel Lab session. Background: `docs/plans/23-home.md`. A hero buys a cottage in Hearthstead, fills fixed **spots** in each room with furniture and decorations, and adds rooms over the year.

No code uses these files yet, so nothing is blocked and nothing needs a stand-in today. Josh asked on 2026-12-17 for the art to be made ahead of the build. **79 images in all.** Make section 1 first and stop for a look (see "First check"); the rest is listed in the order the build needs it.

When you deliver something, tick its row here and change the row in `docs/ART-REQUESTS-INDEX.md`.

**Delivered 2026-12-18 (fourth Pixel Lab pass): all 79.** Files are in `art/home/`, plus `art/town/landoffice.png` and `art/icons/home.png`. Scripts: `art-src/requests/home.py` (prompts and jobs), `pickhome.py` (the chosen takes, trimmed and padded to the sizes here), `homepreview.py` (rooms laid out with a hero). Previews: `/mnt/project-files/home-quests/previews/home-art/` in the project. What a coding thread should know:

- Every piece is trimmed and padded to its canvas by `pickhome.py`: floor and top pieces touch the bottom edge, centred; wall pieces are centred.
- Every backdrop's wall meets the floor at y = 168 (`pickhome.py` lifts the wall and repeats a band of floor where Pixel Lab put the line lower).
- Pixel Lab draws a piece to fill whatever canvas it is given, so the scale was set by drawing each piece on a box near its real size (`DRAW` in `home.py`). The pieces sit together with the hero in `homepreview.py`; a table top is about 28 px and a chair seat about 18 px, a little under the numbers above.
- The beds, the rocking chair and the armchair came out turned a little toward the viewer (no take was a pure side view). They still sit on any floor spot.
- `reward_frame.png`: the clear window is about 26×27, not 32×32. Show the reward picture at 24×24 in the middle.
- `books_1.png` is the first three spines of the `books_2` take, so the three rows match.
- The four plants and the four outside pictures are edits of the first one (`edit_image_pro_flash`), so the pot and the viewpoint stay the same.
- The bedroom and the study have a wall lamp painted in; the kitchen wall has a patch of brick showing through the plaster at the right.

## Style

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, light from the upper left, the same outline weight as `art/icons/*.png`.
- The mood of `art/town/hearth.png` and `art/town/kitchen.png`: warm wood, plaster, soft lamp light. A home a seven-year-old would want to live in.
- **Everything in the rooms is seen straight on**, like a doll's house with the front wall taken off: a flat back wall and a floor. No corner view, no vanishing point. This is what lets any piece sit on any spot. (It is different from the town scenes, which are angled pictures. Only the pictures in section 5 are angled.)
- **One scale for everything in sections 1 to 4, 6 and 7:** the hero sprite is 48 px wide and 76 px tall (`art/heroes.png`). A chair seat is about 26 px off the floor, a table top about 34 px, a door about 88 px tall, a bed about 60 px long.
- No words or letters in any picture.

### The two kinds of picture

**Room backdrops** (section 1 and 6): 384×216, opaque, **empty**. The game draws the furniture on top, so a backdrop has no furniture, no rug, no pictures on the wall, nothing on the floor.

- The bottom 48 px is floor, seen slightly from above so it reads as a floor (boards or tiles running left to right). Above it is the back wall, flat.
- Keep the wall clear between x = 64 and x = 320. A door may sit at the far left and one window in the wall's upper half; nothing else is built in unless the row says so.
- The floor line (where wall meets floor) is level and at the same height in every room: y = 168.

**Pieces** (sections 2 to 4, 6, 7): transparent background, on a square canvas of the size in the row.

- **Floor pieces** stand on the floor: the piece touches the bottom edge of the canvas, centred left to right, with nothing below its feet. No drawn shadow on the ground (the game adds one).
- **Wall pieces** hang on the wall: centred in the canvas, about 3 px clear on every side.
- **Top pieces** sit on a table or a shelf: touching the bottom edge, like a floor piece, and small.
- Each piece must still read at half size on a dark panel (`#2e2b33`), because the same file is its icon in the shop and the picker.

Files go in `art/home/`. Names are final: the code will look for exactly these.

## First check (do this before the rest)

**Also make the isometric trial, then stop (Josh, 2026-12-17):** after these five, make the five in `docs/ART-REQUESTS-HOME-ISO-TRIAL.md` and its comparison picture. Don't carry on to the other 74 until Josh has picked a view from that comparison. Nothing in this file has changed: the names and sizes below stand. *(2026-12-18: the trial request arrived after the straight-on set of 79 was already made, so both exist. The trial and `compare.png` are in `art-src/home/iso-trial/`. If Josh picks isometric, this file is rewritten and the 79 are remade.)*

Make `room_main.png`, `bed_plain.png`, `table_plain.png`, `chair_plain.png` and `wall_picture.png`. Lay the four pieces on the room (bed and table on the floor line, the chair beside the table, the picture on the wall) next to one hero frame. If they look like one picture (same outline, same light, the chair fits the hero), carry on. If not, fix the brief here before making the other 74.

## 1. The first room and the plain furniture (phase H1: needed first)

| ✓ | File | Size | Kind | What |
|---|---|---|---|---|
| ✓ | `room_main.png` | 384×216 | Backdrop | The cottage's one room, empty. Honey-coloured floorboards, cream plaster wall with dark timber beams at the top, a plank door at the far left, one four-pane window upper right with daylight and a hint of green hills |
| ✓ | `bed_plain.png` | 64×64 | Floor | A simple wooden bed seen from the side, straw-coloured blanket, one pillow |
| ✓ | `table_plain.png` | 64×64 | Floor | A plain square wooden table, bare top (top pieces sit on it) |
| ✓ | `chair_plain.png` | 48×48 | Floor | A plain wooden chair seen from the side |
| ✓ | `stool.png` | 32×32 | Floor | A three-legged wooden stool |
| ✓ | `shelf_plain.png` | 64×64 | Floor | An open wooden shelf unit, three bare shelves (top pieces sit on it) |
| ✓ | `chest_plain.png` | 48×48 | Floor | A wooden storage chest with iron bands, lid shut |
| ✓ | `rug_plain.png` | 64×64 | Floor | A plain oval rag rug lying flat, seen from the same slight angle as the floor, in the bottom 20 px of the canvas |
| ✓ | `candle.png` | 32×32 | Top | A lit candle in a brass holder, small warm glow |
| ✓ | `plant_pot.png` | 32×32 | Top | A leafy green plant in a clay pot |
| ✓ | `wall_picture.png` | 48×48 | Wall | A small framed painting of green hills |
| ✓ | `wall_shelf.png` | 48×48 | Wall | A short wall shelf on two brackets, bare (a top piece sits on it) |

## 2. Crafted furniture (phase H2)

Made at the workshops, so each should look a clear step nicer than the plain set: carving, colour, metalwork.

| ✓ | File | Size | Kind | Craft | What |
|---|---|---|---|---|---|
| ✓ | `bed_carved.png` | 64×64 | Floor | Carpentry | A carved oak bed with a tall headboard, a red quilt |
| ✓ | `table_oak.png` | 64×64 | Floor | Carpentry | A sturdy oak table with turned legs, bare top |
| ✓ | `bookcase.png` | 64×64 | Floor | Carpentry | A tall bookcase, **empty shelves** (her books are drawn on by the game, section 4) |
| ✓ | `wardrobe.png` | 64×64 | Floor | Carpentry | A two-door wardrobe with a carved leaf on each door |
| ✓ | `rocking_chair.png` | 48×48 | Floor | Carpentry | A rocking chair seen from the side, a cushion on the seat |
| ✓ | `toy_chest.png` | 48×48 | Floor | Carpentry | A painted toy chest, lid open, a wooden sword and a ball poking out |
| ✓ | `desk.png` | 64×64 | Floor | Carpentry | A writing desk with one drawer, bare top |
| ✓ | `rug_woven.png` | 64×64 | Floor | Tailoring | A woven rug with a diamond pattern in red and blue, flat, bottom 20 px of the canvas like `rug_plain` |
| ✓ | `tapestry.png` | 48×48 | Wall | Tailoring | A hanging tapestry of a sun over mountains, fringe at the bottom |
| ✓ | `cushions.png` | 32×32 | Floor | Tailoring | A pile of three plump cushions |
| ✓ | `banner.png` | 48×48 | Wall | Tailoring | A cloth pennant banner on a short pole, orange with a white star |
| ✓ | `armchair.png` | 48×48 | Floor | Tailoring | A soft stuffed armchair seen from the side, green cloth |
| ✓ | `stove.png` | 64×64 | Floor | Smithing | A black iron stove with a glowing door and a short pipe |
| ✓ | `lantern_iron.png` | 32×32 | Top | Smithing | A small iron lantern, lit |
| ✓ | `weapon_rack.png` | 64×64 | Floor | Smithing | A wooden rack holding a sword, a bow and a staff upright |
| ✓ | `candelabra.png` | 48×48 | Floor | Smithing | A tall iron floor candelabra with three lit candles |
| ✓ | `mirror.png` | 48×48 | Wall | Glassworks | An oval mirror in a gilded frame, a soft glint |
| ✓ | `lamp_glass.png` | 32×32 | Top | Glassworks | A coloured glass lamp, lit, blue and amber panes |
| ✓ | `fishbowl.png` | 32×32 | Top | Glassworks | A round glass bowl with one orange fish |
| ✓ | `window_stained.png` | 48×48 | Wall | Glassworks | A small round stained-glass window pane in a lead frame, glowing |
| ✓ | `fruit_bowl.png` | 32×32 | Top | Cooking | A wooden bowl of apples and pears |
| ✓ | `pie.png` | 32×32 | Top | Cooking | A golden pie on a plate, steam curl |
| ✓ | `herb_bundle.png` | 32×32 | Wall | Alchemy | Three bundles of drying herbs hanging from a peg |
| ✓ | `potion_shelf.png` | 48×48 | Wall | Alchemy | A wall shelf with four small coloured potion bottles |

## 3. Decorations from the stories and from battles (phase H4)

One decoration per region, given when that region's story is finished. Each uses its region's colour (from the armour sets, `docs/plans/16-armour-sets.md`), so a visitor can tell where it came from.

| ✓ | File | Size | Kind | Region (colour) | What |
|---|---|---|---|---|---|
| ✓ | `deco_vale.png` | 48×48 | Floor | Emberhollow Vale (`#d9713a`) | A small stone hearth-lantern with a warm orange flame |
| ✓ | `deco_wood.png` | 48×48 | Floor | Whisperwood (`#5c8f3f`) | A mossy log with glowing green mushrooms growing on it |
| ✓ | `deco_coast.png` | 48×48 | Top | Saltreach Coast (`#2f9fb0`) | A ship in a bottle on a little stand, teal sea inside |
| ✓ | `deco_plains.png` | 48×48 | Wall | Goldmeadow (`#d9a528`) | A harvest wreath of golden wheat and poppies |
| ✓ | `deco_crag.png` | 48×48 | Floor | Ironcrag Highlands (`#5d6f8f`) | A split geode on a stone base, blue-grey crystals inside |
| ✓ | `deco_ash.png` | 48×48 | Floor | Ashen Wastes (`#8c2f2f`) | A black obsidian brazier with deep red embers |
| ✓ | `deco_peaks.png` | 48×48 | Top | Starfall Peaks (`#8f7be0`) | A star globe on a brass stand, violet with tiny gold stars |

For trophies and armour, the game draws an icon it already has on top of these, so leave the middle bare:

| ✓ | File | Size | Kind | What |
|---|---|---|---|---|
| ✓ | `plaque.png` | 48×48 | Wall | A wooden shield-shaped trophy plaque, **bare** in the middle (a 28×28 clear area of plain wood) |
| ✓ | `armour_stand.png` | 64×64 | Floor | A bare wooden armour stand: a post, a crossbar for shoulders and a round head block |
| ✓ | `trophy_cup.png` | 32×32 | Top | A small gold cup with two handles |

## 4. Keepsakes from real life (phase H4)

These can't be bought or made. They appear because of something she did in real life, so they should feel special: a little brighter than the furniture, a small sparkle is fine.

| ✓ | File | Size | Kind | Earned by | What |
|---|---|---|---|---|---|
| ✓ | `books_1.png` | 48×16 | Top | Finishing books | Three book spines in different colours, standing upright in a row, to sit on one shelf of `bookcase.png` or `shelf_plain.png` |
| ✓ | `books_2.png` | 48×16 | Top | | Seven book spines, filling half the row, one leaning |
| ✓ | `books_3.png` | 48×16 | Top | | A full row of book spines, twelve or so, many colours |
| ✓ | `family_dish.png` | 32×32 | Top | Cooking a real recipe | A covered serving dish with a silver dome lid and a small red heart on the handle |
| ✓ | `ribbon_frame.png` | 48×48 | Wall | Finishing a goal she set | A framed blue rosette ribbon with two tails |
| ✓ | `reward_frame.png` | 48×48 | Wall | Claiming a real reward she saved for | A golden picture frame, **empty** (a 32×32 clear window; the game shows the reward's picture inside) |
| ✓ | `sill_plant_1.png` | 32×32 | Top | Active days | A clay pot with one small green sprout |
| ✓ | `sill_plant_2.png` | 32×32 | Top | | The same pot, a young plant with six leaves |
| ✓ | `sill_plant_3.png` | 32×32 | Top | | The same pot, a bushy plant with buds |
| ✓ | `sill_plant_4.png` | 32×32 | Top | | The same pot, in full flower, yellow and pink |
| ✓ | `star_shelf.png` | 48×48 | Wall | Stars earned, all time | A small wall shelf holding a glass jar of glowing gold stars (match `art/reward/jar_3.png`) |

The four plants are one pot growing, so make them as edits of one picture (the star jars were done this way, `art-src/requests/anim3.py`).

## 5. The pictures outside the rooms (phases H1 and H3)

These are angled scene pictures like `art/town/*.png`, not straight-on.

| ✓ | File | Size | What |
|---|---|---|---|
| ✓ | `art/town/landoffice.png` | 256×144 | The Land office in Hearthstead, in the style of `art/town/stable.png`: a small timber office with a counter, rolled maps and deeds on shelves, a big brass key on a hook, a friendly clerk. The banner of the shop where the cottage is bought |
| ✓ | `art/icons/home.png` | 48×48 | The Land office's sign and the "My home" button: a little cottage with a red roof and a lit window. Transparent background, matching `art/icons/` |
| ✓ | `art/home/home_1.png` | 256×144 | Her home from outside, size 1: a small one-room thatched cottage on a grassy plot in the Vale, a path to the door, smoke from the chimney |
| ✓ | `art/home/home_2.png` | 256×144 | Size 2: the same cottage from the same spot with a second room built on the right |
| ✓ | `art/home/home_3.png` | 256×144 | Size 3: the same again with an upper floor added and a fenced garden in front |
| ✓ | `art/home/home_4.png` | 256×144 | Size 4: the same again with a small round tower at one end, a weathervane on top |

The four outside pictures are one house growing: same viewpoint, same plot, same time of day. Make them as edits of `home_1` if Pixel Lab allows.

## 6. More rooms and the garden (phase H3)

Backdrops, 384×216, empty, by the rules under "Style". The floor line stays at y = 168 in every one.

| ✓ | File | What |
|---|---|---|
| ✓ | `room_kitchen.png` | A kitchen: terracotta floor tiles, a wall of cream tiles to waist height with plaster above, a window upper left, a row of bare iron hooks under the beam. No stove, no table |
| ✓ | `room_bed.png` | A bedroom under the roof: blue-grey plaster, the ceiling sloping down at the right, a round window, darker boards |
| ✓ | `room_study.png` | A study: dark wood panelling to half height, deep green wall above, a tall arched window upper right, a stone floor |
| ✓ | `room_tower.png` | The tower room: a curved stone wall (still drawn flat), a narrow pointed window with a night sky and stars, pale boards, a hanging iron ring for a lamp |
| ✓ | `garden.png` | The garden, outdoors: the bottom 48 px is grass with a dirt path, above it a low wooden fence with hills and sky behind, the cottage wall at the far left. Empty: no plants, no bench |

Garden pieces (floor pieces, they stand on the grass):

| ✓ | File | Size | What |
|---|---|---|---|
| ✓ | `g_flowers.png` | 64×64 | A flower bed edged with stones, red and yellow flowers |
| ✓ | `g_veg.png` | 64×64 | A small vegetable patch: carrots, a cabbage, a bean pole |
| ✓ | `g_tree.png` | 64×64 | A young apple tree with a few red apples |
| ✓ | `g_bench.png` | 64×64 | A wooden garden bench seen from the front |
| ✓ | `g_birdbath.png` | 48×48 | A stone birdbath with a small blue bird on the rim |
| ✓ | `g_scarecrow.png` | 64×64 | A friendly scarecrow with a straw hat and a patched coat |
| ✓ | `g_lamp.png` | 48×48 | A wooden post with a hanging lantern, lit |
| ✓ | `g_pond.png` | 64×64 | A small round pond with a lily pad, flat, in the bottom 24 px of the canvas |

## 7. Pet things (phase H5)

The pet itself is the pet's own sprite (`art/pets.png`), drawn by the game.

| ✓ | File | Size | Kind | What |
|---|---|---|---|---|
| ✓ | `pet_bed.png` | 48×48 | Floor | A round wicker pet basket with a soft blue cushion, low, **empty**, in the bottom 24 px of the canvas |
| ✓ | `pet_bowl.png` | 32×32 | Floor | A small clay food bowl with a paw print on the side |
| ✓ | `pet_toy.png` | 32×32 | Floor | A knotted rope toy and a red ball |

## Count

| Section | Images |
|---|---|
| 1. First room and plain furniture | 12 |
| 2. Crafted furniture | 24 |
| 3. Story decorations, trophies | 10 |
| 4. Keepsakes | 11 |
| 5. Outside pictures | 6 |
| 6. Rooms and garden | 13 |
| 7. Pet things | 3 |
| **All** | **79** |

## For the coding thread that wires it

- Spots, the catalogue and prices are set in the build plan (H0), from this list. If a piece is dropped or renamed there, change it here first.
- Post-processing only: trim check (floor pieces touch the bottom edge), a half-size icon check, an atlas if the count makes one worthwhile.
- Colour variants (a blue bed, a green rug) can come later by mask, the way armour does; not asked for here.
