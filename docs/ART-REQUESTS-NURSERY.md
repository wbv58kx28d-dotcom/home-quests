# Art requests: the plant shelf (plan 39)

For the Pixel Lab session. Background: `docs/plans/39-plant-nursery.md`. A hero with a cottage buys a plant shelf, puts pots on it, plants seeds and waters them every day. Each plant grows through four sizes.

**Not urgent.** The shelf can't be bought before level 20 and no code uses these files yet. The build starts with stand-ins. When you deliver something, tick its row here and change the row in `docs/ART-REQUESTS-INDEX.md`.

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
| [ ] | `art/home/plant_shelf.png` | 64×80 | A low open plant stand of warm wood, 2 tiles along the wall and 1 out (a `side` piece, like `shelf_plain`). **Empty.** Three clear flat places for a pot, stepped or side by side, each at least 20 px wide, none hidden behind another. |
| [ ] | `art/home/g_planter.png` | 64×48 | A wooden garden planter box full of dark soil, 2 tiles by 1, low enough that a 40 px plant stands well above it. **Empty**, two clear places to plant. |

## 2. Pots (32×24)

| | File | What |
|---|---|---|
| [ ] | `art/plants/pot_clay.png` | Plain terracotta |
| [ ] | `art/plants/pot_painted.png` | Terracotta painted with a simple blue and white pattern |
| [ ] | `art/plants/pot_carved.png` | A small carved wooden tub |
| [ ] | `art/plants/pot_glazed.png` | Shiny glazed pottery, sea green |

## 3. Plants (32×40 each, no pot)

One shared sprout, then three sizes for each kind: `_2` young (a few leaves, about 16 px tall), `_3` grown (full leaves, buds if it flowers, about 28 px), `_4` at its best (flowers open if it flowers; if it is a leafy house plant, simply bigger and fuller with a new leaf unfurling; up to 40 px).

♥ marks the real favourites of the person this is for. Draw those as the real house plant, recognisable at a glance by its leaf.

| | File | What |
|---|---|---|
| [ ] | `art/plants/sprout.png` | Two small green seed leaves on a short stem. Used for every kind. |

| | Kind | Files | At its best it looks like |
|---|---|---|---|
| | **Common (first build)** | | |
| [ ] | Succulent ♥ | `succulent_2`, `_3`, `_4` | A plump blue-green echeveria rosette with pink leaf tips, a few baby rosettes beside it and one thin stalk of small coral flowers |
| [ ] | Snake plant ♥ | `snake_2`, `_3`, `_4` | Tall stiff sword leaves, dark green banded with light green and edged in yellow; tall and full, new shoots at the base |
| [ ] | Aloe ♥ | `aloe_2`, `_3`, `_4` | A spiky rosette of thick grey-green toothed leaves with one tall orange flower stalk |
| [ ] | Philodendron ♥ | `philodendron_2`, `_3`, `_4` | A heartleaf philodendron: glossy green heart-shaped leaves on trailing stems spilling to both sides |
| [ ] | Fern | `fern_2`, `_3`, `_4` | A full arching fern, lush, with curled new fronds |
| [ ] | Daisy | `daisy_2`, `_3`, `_4` | A clump of white daisies with yellow middles |
| [ ] | Mint | `mint_2`, `_3`, `_4` | Bushy bright green mint with small pale purple flower spikes |
| | **Uncommon** | | |
| [ ] | Sunflower ♥ | `sunflower_2`, `_3`, `_4` | One tall sunflower, big head facing the viewer |
| [ ] | Peace lily ♥ | `peacelily_2`, `_3`, `_4` | Dark glossy pointed leaves with three white hooded flowers (spathes) held above them |
| [ ] | Scindapsus ♥ | `scindapsus_2`, `_3`, `_4` | A satin pothos: matt dark green heart-shaped leaves splashed with silver, trailing over the sides |
| [ ] | Rubber plant ♥ | `rubber_2`, `_3`, `_4` | An upright stem with large thick oval leaves, very dark glossy green with a burgundy underside, one red sheath at the tip |
| [ ] | Red prayer plant ♥ | `prayer_2`, `_3`, `_4` | Low spreading oval leaves, green with a darker feathered middle and bright red veins, a few leaves folded upward |
| [ ] | String of pearls ♥ | `pearls_2`, `_3`, `_4` | Long hanging strings of small round green beads spilling well down both sides (they will hang over the pot; let them reach the bottom corners of the canvas) |
| [ ] | Lavender | `lavender_2`, `_3`, `_4` | A grey-green mound with many purple spikes |
| [ ] | Little pine | `pine_2`, `_3`, `_4` | A bonsai pine with a bent trunk and flat pads of needles |
| [ ] | Sea thrift | `thrift_2`, `_3`, `_4` | A grassy cushion with round pink flower heads on thin stems |
| | **Rare** | | |
| [ ] | Monstera ♥ | `monstera_2`, `_3`, `_4` | Big split and holed deep green leaves on long stalks, three or four of them, one new leaf still rolled |
| [ ] | Fiddle leaf fig ♥ | `fiddle_2`, `_3`, `_4` | A slim trunk with large violin-shaped wavy leaves, bright green with pale veins, like a little indoor tree |
| [ ] | Bird of paradise ♥ | `paradise_2`, `_3`, `_4` | Tall paddle leaves like a small banana plant with one orange and blue crane-shaped flower |
| [ ] | Moonflower | `moonflower_2`, `_3`, `_4` | A twining vine with large white trumpet flowers and a faint blue glow |
| [ ] | Ember bloom | `ember_2`, `_3`, `_4` | A dark, almost black-leaved plant with flowers like glowing coals, orange and red |
| | **Showpiece** | | |
| [ ] | Star lily | `starlily_2`, `_3`, `_4` | A tall lily with silver-blue star-shaped flowers and a few sparkles |
| [ ] | Heartwood tree | `heartwood_2`, `_3`, `_4` | A small tree with a thick trunk and a round crown of heart-shaped leaves, pink blossom at its best. Garden only, so `_4` may be **48×64** (bottom centre still the base of the trunk) |

## 4. Icons (48×48, as `art/icons/*.png`)

| | File | What |
|---|---|---|
| [ ] | `art/icons/watering_can.png` | A small tin watering can. The daily's picture and the water button |
| [ ] | `art/icons/seed_packet.png` | A paper seed packet, plain cream front with a blank panel (the game tints it by rarity and puts the plant on the panel) |
| [ ] | `art/icons/plant_food.png` | A small sack with a green leaf mark, a little scoop |
| [ ] | `art/icons/plant_tonic.png` | A small dropper bottle of green liquid with a leaf |
| [ ] | `art/icons/plant_book.png` | A green cloth book with a pressed leaf on the cover |

## 5. Small pieces

| | File | Size | What |
|---|---|---|---|
| [ ] | `art/plants/thirsty.png` | 16×16 | A blue water drop in a small white bubble |
| [ ] | `art/plants/sick.png` | 16×16 | A small sticking plaster in a white bubble |
| [ ] | `art/plants/fallen_leaves.png` | 32×12 | Five or six small fallen leaves lying scattered, as if on soil and spilling over a pot's rim, in a plain mid green (the script tints them to each plant). Laid over the pot of a thirsty or sick plant |
| [ ] | `art/home/watering_can_deco.png` | 32×32 | A watering can to stand on a table (a `top` piece; plant book reward) |
| [ ] | `art/home/gardener_hat.png` | 48×48 | A straw gardener's hat hung on the left wall (a `wall` piece; plant book reward) |
| [ ] | `art/home/watering_can_gold.png` | 32×32 | The same watering can in gold with a sparkle (a `top` piece; plant book reward) |
