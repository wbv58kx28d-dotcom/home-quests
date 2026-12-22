# 72. Fight scenes with depth

Switch `scenedepth` (off), group Battles and pets. No save key, no Firestore rule change, no library, no new Pixel Lab art.

## What shows

The backdrop of a fight is drawn as layers at different distances. Near ones slide further than far ones, so the flat picture reads as a place.

- The view drifts slowly, pans in as the fight opens, leans in and shakes a little on every hit, and follows a sideways drag on the scene.
- The fighters move with the ground under their feet.
- Each scene has moving air: clouds and their shadows, swaying grass, mist and light in Whisperwood, embers and breathing lava in the Ashlands, light on the waves at the coast, gusts over the wheat, and flickering torches in the tower.

All ten backdrops have it: the seven regions and the tower's three. Towns, places, the Me tab and the pets banner still use flat pictures; they are the next batches.

## When it steps back

The flat picture stays under the canvas, and is what shows with the switch off, with no WebGL 2, or if a picture does not load. If a device draws fewer than 22 frames a second it first draws fewer pixels, then stops the moving air, then goes back to the flat picture. With `prefers-reduced-motion` nothing moves by itself; a drag still looks around.

The Test lab can show the frames a second in the corner of the scene.

## How it works

- `art-src/scene-depth/cut.py` cuts a flat backdrop into layers and fills in what each one hid by mirroring the row beside it. The outlines are drawn by hand per picture, so **a repainted backdrop needs its outlines looked at and the script run again**. It writes `art/battle/depth/<scene>.png`, the layers stacked back to front.
- `scene-depth-rules.js` has a line per scene (`SCENES`): the layers, how far each slides, and which air it gets. In `scene-depth.js`, one WebGL 2 rectangle and one shader draw it. The ground has no single distance, so each row slides a little more than the row above.
- `combat.js` calls `mountDepth()` after it draws a fight and `kickDepth()` when a hit lands.

To add a scene: outlines in `cut.py`, run it, add its line to `SCENES`, and call `mountDepth(box, name)`.

Tests: `tests/plan72.test.js`.
