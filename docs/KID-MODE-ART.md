# Kid mode art requests (Pixel Lab)

Kid mode (stream A) shows each quest as a big picture tile, 64 px on screen. Until this art lands it uses the 48 px icons in `art/icons/` and the board's little drawn sprites, which read poorly at that size (every chore is the same broom). This list is for the Pixel Lab session.

## Style

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, the same outline weight as `art/icons/*.png`.
- **64×64 canvas**, the object filling about 52 px, centred, a little light from the top left.
- One clear object or a small scene a 7-year-old recognises at a glance. No text, no hands holding things unless the list says so.
- Cheerful, warm colours; it sits on a dark panel (`#25232a`), so avoid very dark outlines on dark objects.

**Status (2026-12-16, stream G):** sections A and B are in (`art/kid/`, all 20 names in `KID_ART`). Sources: `art-src/requests/` (`gen.py` section `kid`, every candidate take in `cand/kid/`).

## Where the files go

- Final PNGs: `art/kid/<name>.png`, with the name exactly as in the tables below.
- Sources, prompts and any script: `art-src/kid/` with a short README, like `art-src/heroes/`.
- Then add each name to `KID_ART` near the top of the kid board section in `kid.js` (one line), so the tile uses it. A quest's own picture wins over its kind's picture, which wins over the old icon.

## A. Pictures by kind (12): one per kind of quest

Used for any quest of that kind without its own picture, including quests the family makes.

| # | Name | Describe it as |
|---|---|---|
| 1 | `hearth` | A broom and a dustpan with a little sparkle: tidying up |
| 2 | `fellow` | Two board-game pieces and a heart: doing something together |
| 3 | `lore` | An open storybook with a bookmark ribbon |
| 4 | `bard` | A small wooden ocarina with three music notes floating up |
| 5 | `tink` | A screwdriver crossed with a small cog, a tiny spark between them |
| 6 | `cook` | A mixing bowl with a wooden spoon and a puff of flour |
| 7 | `iron` | A pair of small sneakers mid-jump with motion lines (exercise) |
| 8 | `walk` | A sneaker on a dotted path with a little flag at the end |
| 9 | `road` | A tiny compass on a rolled map (the road quest on the way to a town) |
| 10 | `dish` | A stack of clean plates with soap bubbles |
| 11 | `boss` | A friendly little dragon peeking over a golden trophy (a quest's big last step) |
| 12 | `board` | A quest scroll with a wax seal (any other quest) |

## B. Pictures for the built-in chores and family quests (8)

| # | Name | Quest | Describe it as |
|---|---|---|---|
| 13 | `s-k` | Clean the kitchen | A shiny kitchen counter with a spray bottle and a sponge |
| 14 | `s-b` | Clean the bathroom | A sparkling sink and tap with a scrub brush |
| 15 | `s-l` | Tidy the living room | A sofa with plumped cushions and a toy basket |
| 16 | `s-bd` | Reset the bedroom | A made bed with a teddy bear on the pillow |
| 17 | `s-g` | Garage push | A cardboard box with a bike wheel and a broom leaning on it |
| 18 | `s-bg` | Board game together | A game board with two pawns and a die |
| 19 | `s-pz` | Puzzle session | Four jigsaw pieces fitting together, one half lifted |
| 20 | `s-art` | Art project together | A paint palette with a brush and a crayon |

## C. Later (not needed now)

A picture for each new real-life quest the family adds can follow the same naming (`art/kid/<quest id>.png`). Kid-proposed quests (stream A, step 5) may want a "my own goal" picture; that will be listed here when it's built.

## Priority

Make section A first (12 images): it covers every tile. Then B.
