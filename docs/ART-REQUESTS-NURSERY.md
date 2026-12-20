# Art requests: the plant shelf (plan 39)

For the Pixel Lab session. Background: `docs/plans/39-plant-nursery.md`. A hero with a cottage buys a plant shelf, puts pots on it, plants seeds and waters them every day. Each plant grows through four sizes.

**Delivered 2026-12-20 (ninth Pixel Lab pass): all 87.** Made by `art-src/requests/nursery.py`, picks and padding in `picknursery.py` (sizes `_3` and `_2` were drawn with the picked `_4` as reference and ranked by `autopick9.py`; only the chosen takes are kept in `cand/p9`). Check sheet: `art-src/requests/pass9-sheet.png`. Wired 2026-12-20: the shelf, pots, plants, sprout, bubbles, fallen leaves and icons are in the game; `art-src/plants/droop.py` makes the thirsty and sick copies in `art/plants/dry/`. Still waiting for N3: `g_planter`, `gardener_hat`, `watering_can_deco`, `watering_can_gold` (in `art-src/plants/home/`) and `heartwood_*`.

Notes for wiring: the planter, the hat and the two watering cans wait in `art-src/plants/home/` until their pieces are in `PIECES` (`tests/home.test.js` wants every `art/home` picture to be a piece); move them to `art/home/` then. The new `plant_shelf.png` is 64×80 as asked, while `PIECES.plant_shelf` still says 64×96 with pot spots `ps` measured on `shelf_plain`, so both change when the stand-in goes. Plant pictures are 32×40 (heartwood_4 48×64) with the stem's bottom centre on x 15-16 of the last row and 3 px clear at each side; pots are 32×24 with the soil centre near x 16, y 6. The shelf was drawn facing the other wall and mirrored, like the other `side` pieces; its three steps descend along the wall. `watering_can_gold` is an edit of `watering_can_deco`, so the two match. The aloe and sea thrift stay short at their best (about 30 px).

87 pictures in all. **For the first build: sections 1 and 2, the sprout and the seven common plants at the top of section 3 (28 pictures).** The rest in any order; the favourites (marked ♥) before the others.

## Style

- As the home: Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the outline weight of `art/icons/*.png`. No words or letters.
- Use `art/home/plant_pot.png` and `art/home/sill_plant_1.png` to `_4.png` as reference images for scale and colour: these plants sit on the same tables and windowsills.
- Files go in `art/plants/`.

### Plants and pots are separate pictures

The game draws a pot and then the plant over it, so any plant can stand in any pot.

- **A plant picture is 32×40**, with **no pot and no soil**. The stem leaves the canvas at the **bottom centre** (x 15 to 16, the lowest row). A sprout fills about the bottom 10 px; a plant in bloom may use the whole height and width.
- **A pot picture is 32×24**, seen slightly from above like `plant_pot.png`, with dark soil showing in its mouth. The middle of the soil is at **x 16, y 6**: the game puts the plant's bottom centre there.
- The same kind must read as the same plant at each size: same leaf shape and colours, just more of it.
- Keep each plant's colours clean and saturated, and keep the plant **inside the canvas with 3 px clear at the left and right edges**. No drooping or sick versions are needed: a script bends each delivered picture over, presses it down and yellows it to make the thirsty and sick copies (`docs/plans/39-plant-nursery.md`, "A plant nobody waters"), and it needs that room at the sides.

## 1. The shelf and the planter (isometric, as the home's furniture)

Drawn for the left wall, front facing down-right, lowest corner on the bottom edge, like every piece in `docs/ART-REQUESTS-HOME.md`.

| | File | Canvas | What |
|---|---|---|---|
| [x] | `art/home/plant_shelf.png` | 64×80 | A low open plant stand of warm wood, 2 tiles along the wall and 1 out (a `side` piece, like `shelf_plain`). **Empty.** Three clear flat places for a pot, stepped or side by side, each at least 20 px wide, none hidden behind another. |
| [x] | `art/home/g_planter.png` | 64×48 | A wooden garden planter box full of dark soil, 2 tiles by 1, low enough that a 40 px plant stands well above it. **Empty**, two clear places to plant. |

## 2. Pots (32×24)

| | File | What |
|---|---|---|
| [x] | `art/plants/pot_clay.png` | Plain terracotta |
| [x] | `art/plants/pot_painted.png` | Terracotta painted with a simple blue and white pattern |
| [x] | `art/plants/pot_carved.png` | A small carved wooden tub |
| [x] | `art/plants/pot_glazed.png` | Shiny glazed pottery, sea green |

## 3. Plants (32×40 each, no pot)

One shared sprout, then three sizes for each kind: `_2` young (a few leaves, about 16 px tall), `_3` grown (full leaves, buds if it flowers, about 28 px), `_4` at its best (flowers open if it flowers; if it is a leafy house plant, simply bigger and fuller with a new leaf unfurling; up to 40 px).

♥ marks the real favourites of the person this is for. Draw those as the real house plant, recognisable at a glance by its leaf.

| | File | What |
|---|---|---|
| [x] | `art/plants/sprout.png` | Two small green seed leaves on a short stem. Used for every kind. |

| | Kind | Files | At its best it looks like |
|---|---|---|---|
| | **Common (first build)** | | |
| [x] | Succulent ♥ | `succulent_2`, `_3`, `_4` | A plump blue-green echeveria rosette with pink leaf tips, a few baby rosettes beside it and one thin stalk of small coral flowers |
| [x] | Snake plant ♥ | `snake_2`, `_3`, `_4` | Tall stiff sword leaves, dark green banded with light green and edged in yellow; tall and full, new shoots at the base |
| [x] | Aloe ♥ | `aloe_2`, `_3`, `_4` | A spiky rosette of thick grey-green toothed leaves with one tall orange flower stalk |
| [x] | Philodendron ♥ | `philodendron_2`, `_3`, `_4` | A heartleaf philodendron: glossy green heart-shaped leaves on trailing stems spilling to both sides |
| [x] | Fern | `fern_2`, `_3`, `_4` | A full arching fern, lush, with curled new fronds |
| [x] | Daisy | `daisy_2`, `_3`, `_4` | A clump of white daisies with yellow middles |
| [x] | Mint | `mint_2`, `_3`, `_4` | Bushy bright green mint with small pale purple flower spikes |
| | **Uncommon** | | |
| [x] | Sunflower ♥ | `sunflower_2`, `_3`, `_4` | One tall sunflower, big head facing the viewer |
| [x] | Peace lily ♥ | `peacelily_2`, `_3`, `_4` | Dark glossy pointed leaves with three white hooded flowers (spathes) held above them |
| [x] | Scindapsus ♥ | `scindapsus_2`, `_3`, `_4` | A satin pothos: matt dark green heart-shaped leaves splashed with silver, trailing over the sides |
| [x] | Rubber plant ♥ | `rubber_2`, `_3`, `_4` | An upright stem with large thick oval leaves, very dark glossy green with a burgundy underside, one red sheath at the tip |
| [x] | Red prayer plant ♥ | `prayer_2`, `_3`, `_4` | Low spreading oval leaves, green with a darker feathered middle and bright red veins, a few leaves folded upward |
| [x] | String of pearls ♥ | `pearls_2`, `_3`, `_4` | Long hanging strings of small round green beads spilling well down both sides (they will hang over the pot; let them reach the bottom corners of the canvas) |
| [x] | Lavender | `lavender_2`, `_3`, `_4` | A grey-green mound with many purple spikes |
| [x] | Little pine | `pine_2`, `_3`, `_4` | A bonsai pine with a bent trunk and flat pads of needles |
| [x] | Sea thrift | `thrift_2`, `_3`, `_4` | A grassy cushion with round pink flower heads on thin stems |
| | **Rare** | | |
| [x] | Monstera ♥ | `monstera_2`, `_3`, `_4` | Big split and holed deep green leaves on long stalks, three or four of them, one new leaf still rolled |
| [x] | Fiddle leaf fig ♥ | `fiddle_2`, `_3`, `_4` | A slim trunk with large violin-shaped wavy leaves, bright green with pale veins, like a little indoor tree |
| [x] | Bird of paradise ♥ | `paradise_2`, `_3`, `_4` | Tall paddle leaves like a small banana plant with one orange and blue crane-shaped flower |
| [x] | Moonflower | `moonflower_2`, `_3`, `_4` | A twining vine with large white trumpet flowers and a faint blue glow |
| [x] | Ember bloom | `ember_2`, `_3`, `_4` | A dark, almost black-leaved plant with flowers like glowing coals, orange and red |
| | **Showpiece** | | |
| [x] | Star lily | `starlily_2`, `_3`, `_4` | A tall lily with silver-blue star-shaped flowers and a few sparkles |
| [x] | Heartwood tree | `heartwood_2`, `_3`, `_4` | A small tree with a thick trunk and a round crown of heart-shaped leaves, pink blossom at its best. Garden only, so `_4` may be **48×64** (bottom centre still the base of the trunk) |

## 4. Icons (48×48, as `art/icons/*.png`)

| | File | What |
|---|---|---|
| [x] | `art/icons/watering_can.png` | A small tin watering can. The daily's picture and the water button |
| [x] | `art/icons/seed_packet.png` | A paper seed packet, plain cream front with a blank panel (the game tints it by rarity and puts the plant on the panel) |
| [x] | `art/icons/plant_food.png` | A small sack with a green leaf mark, a little scoop |
| [x] | `art/icons/plant_tonic.png` | A small dropper bottle of green liquid with a leaf |
| [x] | `art/icons/plant_book.png` | A green cloth book with a pressed leaf on the cover |

## 5. Small pieces

| | File | Size | What |
|---|---|---|---|
| [x] | `art/plants/thirsty.png` | 16×16 | A blue water drop in a small white bubble |
| [x] | `art/plants/sick.png` | 16×16 | A small sticking plaster in a white bubble |
| [x] | `art/plants/fallen_leaves.png` | 32×12 | Five or six small fallen leaves lying scattered, as if on soil and spilling over a pot's rim, in a plain mid green (the script tints them to each plant). Laid over the pot of a thirsty or sick plant |
| [x] | `art/home/watering_can_deco.png` | 32×32 | A watering can to stand on a table (a `top` piece; plant book reward) |
| [x] | `art/home/gardener_hat.png` | 48×48 | A straw gardener's hat hung on the left wall (a `wall` piece; plant book reward) |
| [x] | `art/home/watering_can_gold.png` | 32×32 | The same watering can in gold with a sparkle (a `top` piece; plant book reward) |

## 6. The My plants screen (front view): walls, boards, a window

**New, 2026-12-20. Not delivered.** 14 pictures. Josh picked the look from mock-ups: a cozy sunlit wall with plain wall shelves, seen **from the front and a little above**, the same camera as the pots (their rims show as an ellipse and the left and right sides match). **Not isometric**, unlike the home's furniture. His reference was three succulents on a wall shelf against a warm orange wall with a diagonal band of late sun.

The screen is built from layers so the shelves can be laid out in more than one way: a wall, then boards and a window placed over it by the game, then the pots and plants standing on them. Look at `art-src/plants/screen-layouts-ref.png` first: three layouts made with rough stand-ins (`screen-layouts-ref.py`). The camera, sizes and where the pots stand are right in it; the wall, wood and window are placeholders to be beaten.

Rules for every picture here:

- Pixel Lab "Storybook detail", the same pixel size as `art/plants/pot_clay.png` (a pot is 32 px wide; a board is drawn to that scale, no bigger pixels).
- Light from the **upper left, in front of the wall**.
- **No plants, no pots, no shadows of plants** anywhere: the game adds each plant and makes its shadow from the plant's own shape, so it follows the plant as it grows or droops.
- **No shadow under a board or the sill on the wall** either (the game darkens the wall under them, so a board works on any wall). Shading on the wood itself is wanted.
- Files go in `art/plants/screen/`.

### Walls (192×256, no transparency)

A bare inside wall filling the whole canvas, nothing on it and no floor: only plaster or panelling and light. Keep the texture gentle, so plants read clearly in front of it, and keep it free of anything with a fixed place (no nails, pictures or cracks that a board might half cover).

| | File | What |
|---|---|---|
| [ ] | `wall_evening.png` | Warm orange plaster in late sun. A darker dusky-mauve shade falls across the upper right corner with a soft diagonal edge, as in the reference. **Make this one first.** |
| [ ] | `wall_morning.png` | Pale cream plaster with the soft light of a four-pane window thrown across it at a slant |
| [ ] | `wall_sage.png` | Sage green board panelling (upright boards about 22 px wide), a band of soft light down the left side |

### Boards (transparent, the top face seen from above)

A plain wall shelf. From the top of the canvas: **9 rows of top face** (the wood seen from above, the back edge a touch darker where it meets the wall), then a **6 row front edge** with a light upper line and a dark lower line, then its brackets reaching down to row 27. The board fills the full width of the canvas. Pots stand with their feet on **row 5**, so that row must be clear, flat wood all the way along.

| | File | Canvas | What |
|---|---|---|---|
| [ ] | `board_3.png` | 168×32 | Room for three pots (their middles at x 34, 84, 134). Two brackets, clear of those. Warm walnut wood with grain along its length. |
| [ ] | `board_2.png` | 116×32 | Room for two pots (x 34, 84). Two brackets. |
| [ ] | `board_1.png` | 64×32 | Room for one pot (x 32). One bracket in the middle. |
| [ ] | `board_3_light.png`, `board_2_light.png`, `board_1_light.png` | as above | The same three in pale honey wood with black iron brackets |

### A window with a sill (transparent outside the frame)

| | File | Canvas | What |
|---|---|---|---|
| [ ] | `window.png` | 112×120 | A cozy wooden window, four panes, seen from the front. The frame is 96 wide, centred, from the top of the canvas down to row 99. Through the glass: an evening sky over soft far hills, warm and simple, nothing sharp enough to fight the plants in front of it. Under it a **deep sill the full 112 wide**, drawn like a board: top face rows 100 to 108, front edge rows 109 to 114. Two pots stand on it (middles at x 30 and 82, feet on row 105), so the lower panes sit behind them. |
| [ ] | `window_day.png` | 112×120 | The same window with a bright morning sky and green hills, for the morning and sage walls |
| [ ] | `window_curtain.png` | 112×120 | Only a pair of short gathered curtains and their rail, to lay over either window: tied back to the sides, covering no more than 14 px of glass at each side and nothing below row 70. Cream linen. |

### A floor and a hanger

| | File | Canvas | What |
|---|---|---|---|
| [ ] | `floor.png` | 192×24 | A skirting board (the top 6 rows) and a strip of wooden floorboards seen from the same camera, to lay along the bottom of any wall. A big floor pot will stand on it later. |
| [ ] | `hanger.png` | 32×72 | A knotted cord plant hanger, to hold one of the 32×24 pots: a small ceiling hook at the top centre, cords coming down to a cradle. Only the cords that pass **in front of** the pot and the hook and cords above it: the pot sits with its top at row 48, and the game draws the pot first and this over it. |

