# Art requests: the card table's campfire

For the card table (`cards.js`, plan 51, switch `cards`). Thirty-One is played over a full-screen campfire scene, with the cards floating on dark glass. Josh, 2026-12-21: keep the fire, but Ashfall Camp's grey tents and dead trees read as a bit spooky. Until this lands, the table uses Ashfall Camp's fire ring cut out and set into other scenes (`art-src/cards/campfire.py` makes `art/cards/camp_*.png`).

**Open (2026-12-21).**

## Style and size

- **320×180, opaque**, side-on like `art/scene/*.png` and `art/lofi/sill_room.png`, so a scene can show nearly whole on a tablet and crop well on a phone. Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`. Use the lo-fi palette `art-src/lofi/palette.png` for a cozy, warm, cohesive look (Josh's lo-fi direction, 2026-12-20).
- **The campfire is the star**: a small ring of stones with a lively fire, **centred left to right at about x 160, y 140-160** (the bottom fifth). Phones show a tall, narrow slice around it, so everything important sits within about x 100-220.
- **Friendly, never spooky**: soft greens and warm wood, a few cozy props near the fire (log benches, a blanket, a kettle on a hook, a lantern on a post, a basket of apples). No dead trees, no grey ash, no bones, no skulls, no dark woods closing in.
- **Leave the sky clear above y 60**, a plain gradient with no big shapes, because the game's seats and cards sit over it. The game adds its own stars, sparks and firelight, so **don't paint glow, smoke or sparks**: just the fire and its stones.
- No people, no text.

## Pictures

| File | Look |
|---|---|
| `art/cards/camp_meadow.png` | **Dusk** (Josh's first pick to try): a meadow clearing at the edge of a friendly wood, warm sunset sky turning purple at the top, log benches round the fire, a lantern on a post, fireflies' bushes |
| `art/cards/camp_lake.png` | **Evening by a lake**: a pebbly shore, still water reflecting a pink and gold sky, a small wooden jetty, a canoe pulled up on the bank |
| `art/cards/camp_hill.png` | **Night on a grassy hill**: deep blue starry sky (stars painted small and sparse), a lone tree with a rope swing, distant cottage windows lit in the valley |

When delivered: tick here, change the row in `ART-REQUESTS-INDEX.md`, and list the files in `CAMPS` in `cards.js` (each needs its fire's middle as `--fx`, `--fy` in `cards.css`).
