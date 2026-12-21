# Art requests: the rune board

For plan 50 (`docs/plans/50-rune-board.md`, switch `runes`). Not urgent: the board works today with stones drawn in CSS and the element icons (`art/icons/el_*.png`). Style as in `docs/ART-REQUESTS-INDEX.md`, with one difference: this is a night scene. Josh picked the look from mockups on 2026-12-21: **square dark stones with a glowing rim in the element's colour, on a dark tray, clear symbols, strong contrast between the runes and the background.**

**Delivered 2026-12-21 (fourteenth Pixel Lab pass) and wired the same day**: every file below is at its path (`art/runes/`, `art/icons/rank_tough.png`, `rank_elite.png`, `pow_*.png`). How they were made: one blank stone (`art-src/runes/blank.png`) repainted per element with `edit_image_pro_flash`, so all share one outline; the lit versions are edits of the picked stones; marks are overlays (`m_hex` lifted from the Shadow stone's rim in code, `m_frost` Pixel Lab corners plus a thin ice sheet, `m_glare` the pixels a glare edit changed). The tray was drawn once (`tray.png`, transparent outside its edge) and recoloured in code for the Mage and Ranger. Scripts: `art-src/requests/pass14.py`, `pick14.py`. How they're wired (`runes.css`): each cell draws its stone as a background (`--st`, `--st-on` when lit) with a mark (`--mk`) and the strong-against gem (`--wk`) laid over it, at 90% of the cell so the chain's line shows in the gaps; the tray is the board's background in the class's colour, padded 11.1% so the stones sit on its carved 6×6 grid (about 37 to 298 px). A dull rune is its own stone greyed with a small lock (`art/runes/lock.png`, cut from `dull.png` by `art-src/runes/lock.py`) so the element still reads; `dull.png` itself is not shown. Rank badges sit in the Tough/Elite tag, power icons on the power button.

Everything here is our own design: carved stone tiles with our seven element symbols. Not a copy of any game's tiles.

## 1. Rune stones (the main ask)

One square stone per element, 48×48, transparent corners. A dark warm-grey slate tile (about `#26242b`, neutral enough to sit on a charcoal, a purple or a green tray) with slightly rounded corners and a thin rim that glows in the element's colour. The element's symbol sits in the middle, bright and readable on the dark stone, about 30 px tall. Today's Leaf, Stone, Storm and Shadow icons are too dark for this, so their symbols need a brighter redraw here.

| File | Element | Rim colour | Symbol |
|---|---|---|---|
| `art/runes/fire.png` | Fire | `#ff7a4a` | A flame |
| `art/runes/leaf.png` | Leaf | `#6fcf62` | A leaf, bright green |
| `art/runes/stone.png` | Stone | `#c9bfd0` | A pale cracked rock |
| `art/runes/storm.png` | Storm | `#ffd24a` | A lightning bolt (the cloud can go: the bolt reads better) |
| `art/runes/water.png` | Water | `#5aa9ff` | A water drop |
| `art/runes/light.png` | Light | `#ffe9a8` | A small sun |
| `art/runes/shadow.png` | Shadow | `#b58cff` | A crescent moon, pale violet |

Each stone also needs a **lit** version for a rune in the chain, same name with `_on` (`art/runes/fire_on.png`): the stone's face filled with a warm glow of its colour, a cream rim, the symbol at full brightness.

## 2. Special runes

| File | What | Look | Stand-in today |
|---|---|---|---|
| `art/runes/spark.png` and `spark_on.png` | A Spark: links any runes | A stone with a cream rim and a small many-coloured star that carries all seven colours | `art/icons/star.png` |
| `art/runes/ash.png` | A burnt rune: can't be chained | A cracked, crumbling grey stone with no rim glow and a little ember dust | A dashed dark square |
| `art/runes/dull.png` | An element not opened yet | A plain grey stone with a small padlock, to lay under the symbol | A grey filter and a CSS lock |

## 3. Marks laid over a stone

48×48, transparent, drawn to sit on top of any stone.

| File | What | Look | Stand-in today |
|---|---|---|---|
| `art/runes/m_hex.png` | Hexed: bursts when its count runs out | A violet rune ring around the stone's edge, leaving the top left corner free for the count | A violet glow and a number badge |
| `art/runes/m_frost.png` | Frozen: can't be chained | A sheet of pale blue ice with frost at the corners, the symbol still showing through | A blue tint |
| `art/runes/m_shock.png` | Charged: stings when chained | Small yellow sparks jumping round the rim | A dotted yellow rim |
| `art/runes/m_glare.png` | Glare: the symbol is hidden | A blinding white-gold burst that covers the whole face | A pale stone with a question mark |
| `art/runes/m_weak.png` | Strong against the aimed monster | A small gold gem set in the top right corner | A gold dot |

## 4. The tray and the fight's own pieces

| File | What | Look | Stand-in today |
|---|---|---|---|
| `art/runes/tray.png` | The board the stones sit on, 336×336 for 6 by 6 stones with gaps, as a 9-slice frame | A near-black stone slab with a faint carved grid and a thin edge, in three colours to match the hero's class: warm charcoal for the Knight (about `#131215`, `tray.png`), dusk plum for the Mage (about `#110e15`, `tray_mage.png`) and deep moss for the Ranger (about `#0c1412`, `tray_ranger.png`) | A CSS panel |
| `art/icons/rank_tough.png` | A Tough monster's badge, 24×24 | A bronze shield with a spike | A text tag |
| `art/icons/rank_elite.png` | An Elite's badge, 24×24 | A violet crowned skull, friendly not scary | A text tag |
| `art/icons/pow_whirl.png` | Knight's power, 48×48 | A sword in a ring of wind | Text only |
| `art/icons/pow_swap.png` | Ranger's power, 48×48 | Two arrows trading places | Text only |
| `art/icons/pow_transmute.png` | Mage's power, 48×48 | A staff over a plus shape of four glowing tiles | Text only |

## Notes for making them

- All seven stones should share one outline, so the board reads as a set: draw one blank stone first and repaint it for each element, as the tower sections were done.
- Check them on the real background: `/mnt/project-files/rune-chain/looks/prototype-3-look-E.png` shows the look, and the playable prototype source is in `/mnt/project-files/rune-chain/src/`.
