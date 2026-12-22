# 65. Reward chests open in 3D

Switch `chest3d` (off), group Treasure and rewards. No new save keys, no new art, no library.

## What shows

A closed chest waits on the result screen with "Tap to open". The tap fills the screen with the fight's own backdrop and a 3D chest: it rattles, bursts open and throws out coins and the things won. Dragging turns it. "Nice!" (or a tap once everything has landed, or Escape) closes it, and the result screen under it then lists what was inside.

| Where | Chest | When |
| --- | --- | --- |
| Tower, a new floor | Wooden, or gilded for a Guardian | Every first clear, as before |
| Tower, a cleared floor | The same | Only when the win finds a Guardian trophy or a recipe |
| An Elite ([plan 64](64-ranks-legendary.md)) | Gilded | Every win |
| Map monster she fights | Gilded | The win finds a piece of gear (`dropPct`) |
| Map monster or hunt | Wooden | The win finds the region's own material (`craftRegionPct`, needs `craft`) |
| Good Week (7 Good Days in a row) | Gilded | Every time; it opens over the quest's rewards table |

Nothing about what a win pays has changed. The loot is in the save before the chest shows, so closing the page early loses nothing. A monster worn down by quests and steps has no fight screen, so its loot stays in the message.

With the switch off, tower chests open flat as before and the other wins list their loot in the victory line. The same happens on a browser with no WebGL: the tap opens the list.

## How it is drawn

`chest3d.js` is plain WebGL. It draws the shapes at pixel-art size, one picture pixel to a whole number of screen pixels. The first pass writes a palette row and a tone for each pixel; the second adds the dark outline and looks the colour up in palettes taken from the game's chest and coin art. The camera is flat (no perspective), like the icons. Loot is the game's own 48 x 48 icons cut out as solid pieces, and they land facing front, pixel for pixel. Five at most fly out; the list has them all.

`chest.js` has the screen around it. To put a chest on another win, set `bt.chest = { gold, head, bg, loot: [{ ic, n, t }], lost }` before `battleEnd`, or call `showChest()` with the same object from anywhere. The Test lab has a button for each chest.

`prefers-reduced-motion` skips the rattle, the coins and the spinning. The canvas gives its WebGL context back when it closes.

Tests: `tests/plan65.test.js` (every picture a chest can need exists and fits).
