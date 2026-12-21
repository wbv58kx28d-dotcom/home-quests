# Art requests: the card table's campfire

For the card table (`cards.js`, plan 51, switch `cards`). Thirty-One is played over a full-screen campfire scene, with the cards floating on dark glass. Josh, 2026-12-21: keep the fire, but Ashfall Camp's grey tents and dead trees read as a bit spooky. Until this lands, the table uses Ashfall Camp's fire ring cut out and set into other scenes (`art-src/cards/campfire.py` makes `art/cards/camp_*.png`); Josh picked **Stargazer's Rest at dusk** as the stand-in (`camp_stargazers.png`, first in `CAMPS`). Those cut-outs look pasted on bright ground, which is why a scene drawn around its own fire is wanted.

**Delivered 2026-12-21 (fourteenth Pixel Lab pass)** and wired: `camp_meadow`, `camp_lake`, `camp_hill` are first in `CAMPS` in `cards.js` (meadow is the default), each with its fire's middle in `cards.css` (`.cp-meadow` etc: `--fx` 0.5, `--fy` about 0.77). Made by `art-src/requests/pass14.py` and picked in `pick14.py`. The first try (320×180 with the lo-fi palette locked) didn't match the RPG art, as Josh noted: the locked palette flattened the skies into bands and the fire ring was seen from above. The pictures in use are the second try (`camp2`): 256×144 like `art/scene/*`, side-on with layered depth and a full palette, drawn with the scene set as references. The lake's fire sits left of centre (`--fx` 0.34). The older cut-out stand-ins stay in the list after them.

## Style and size

- **320×180, opaque** (delivered at 256×144, the scene set's own pixel scale), side-on like `art/scene/*.png` and `art/lofi/sill_room.png`, so a scene can show nearly whole on a tablet and crop well on a phone. Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`. Use the lo-fi palette `art-src/lofi/palette.png` for a cozy, warm, cohesive look (Josh's lo-fi direction, 2026-12-20).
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

**Generating tips**: draw the fire as part of the scene, not a sticker: the stones sit in the ground, warm light on the nearest grass and logs only (the game adds the bigger glow). Make the ground right round the fire darker (packed earth or trampled grass) so the game's firelight reads. Two takes each is plenty; the meadow is the one to get right first.

When delivered: tick here, change the row in `ART-REQUESTS-INDEX.md`, and list the files in `CAMPS` in `cards.js` (each needs its fire's middle as `--fx`, `--fy` in `cards.css`).
