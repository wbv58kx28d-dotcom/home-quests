# Art trial: the home's first check, isometric (stream J, plan 23)

**Done, and isometric won (Josh, 2026-12-17).** The trial is in `art-src/home/iso-trial/`. `docs/ART-REQUESTS-HOME.md` is now the isometric request and uses these five pictures as its anchor. Kept as a record.

For the Pixel Lab session. **A trial, 5 images, then stop.** Josh asked on 2026-12-17 to see the home's "first check" in an isometric view as well, so the two views can be compared side by side before the other 74 images are made.

- The straight-on first check in `docs/ART-REQUESTS-HOME.md` is unchanged. Make it as written.
- Make these five as well, and stop after both sets. Don't start the rest of `ART-REQUESTS-HOME.md` until Josh has picked a view.
- These files are for comparing only. No code uses them. They go in `art-src/home/iso-trial/`, **not** `art/home/`, so they can't be mistaken for the real set.

## The view

- A classic 2:1 isometric room seen from a corner: two back walls that meet in the middle of the picture and a diamond floor. Use Pixel Lab's isometric setting if it has one for the tool in use; if it only has "high top-down" or similar, say so and stop, because that is a different view.
- Every floor edge and every furniture edge runs at 2 px across for 1 px down, either down-right or down-left. Uprights are vertical. No vanishing point.
- One floor tile is a 32×16 diamond.
- The same scale as the straight-on set: the hero sprite is 48 px wide and 76 px tall (`art/heroes.png`), a table top about 34 px off the floor, a chair seat about 26 px, a door about 88 px tall.
- Same style as the straight-on set: Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, light from the upper left, the outline weight of `art/icons/*.png`, the warm mood of `art/town/hearth.png`. No words or letters.

## The five images

| ✓ | File (in `art-src/home/iso-trial/`) | Size | What |
|---|---|---|---|
| ✓ | `room_main.png` | 384×216, opaque | The cottage's one room, **empty**, seen from the corner. The floor is a diamond 8 tiles along the right-hand wall and 6 tiles along the left-hand wall (224 px wide, 112 px tall), centred, its bottom corner about 8 px above the bottom edge. Two walls 88 px tall rise from the two back edges: cream plaster with a dark timber beam along the top. Honey-coloured floorboards. A plank door at the near end of the left wall, one four-pane window in the right wall with daylight. Plain dark background (`#2e2b33`) outside the room. No furniture, no rug, nothing on the walls |
| ✓ | `bed_plain.png` | 96×96, transparent | The simple wooden bed from the straight-on set (straw-coloured blanket, one pillow), isometric. It covers 2 by 4 floor tiles: the headboard at the upper left, the bed's length running down-right |
| ✓ | `table_plain.png` | 64×64, transparent | The plain square wooden table, bare top, isometric, covering 2 by 2 tiles |
| ✓ | `chair_plain.png` | 48×48, transparent | The plain wooden chair, isometric, covering 1 tile, its back toward the upper right (so it faces down-left, toward the viewer) |
| ✓ | `wall_picture.png` | 48×48, transparent | The small framed painting of green hills, skewed to hang flat on the **left** wall (its top and bottom edges run up-right at 2:1) |

For the four pieces: the lowest corner of the piece's footprint sits at the bottom centre of the canvas, nothing below it, no drawn ground shadow.

## The check

Make one comparison picture, `art-src/home/iso-trial/compare.png`:

- **Left:** the straight-on first check from `ART-REQUESTS-HOME.md` (the four pieces laid on `room_main.png`, next to one hero frame).
- **Right:** the same four pieces laid on the isometric room (bed against the left wall, table near the right wall, chair beside the table, picture on the left wall), with the same hero frame standing on the floor. The hero is drawn side-on and will look a little flat in this room. Leave it like that: seeing how well or badly it sits is part of the test.

Then say in a line or two how it went: whether Pixel Lab held the same angle on all five without hand-fixing, and how many tries each took. That matters as much as the look, because the full set is 79 images.

## How it went (2026-12-18)

Made with `art-src/requests/isotrial.py` (jobs) and `isocompare.py` (the comparison). The picked takes are trimmed and padded to the sizes above; nothing was hand-fixed.

- Pixel Lab held the 2:1 angle on all five with `create_image_pro` and the angle in the prompt (that tool has no isometric switch). One call each: the room was the only take of its call and was right first time; the bed call gave 4 takes, all usable; the table 16, the chair and the picture 25, nearly all on the angle. Picked: bed 0, table 1, chair 0, picture 0.
- `create_image_pixflux` with its `isometric` switch was tried beside it for the four pieces (1 generation each) and was worse: a grey ground block under the bed, table and chair, and a picture drawn lying down. Not used.
- Scale: the table came out large (its top is near the hero's chest), the chair and bed fit. A full set would need the same box-size trick as the straight-on set.
- About 75 generations for the trial.

## What happens next

Josh picks a view from `compare.png`. If he picks isometric, `ART-REQUESTS-HOME.md` is rewritten for it before anything else is made (sizes and file kinds change; wall pieces need a left-wall drawing that the game mirrors). If he picks straight-on, this folder is left as a record and the main request carries on as written.
