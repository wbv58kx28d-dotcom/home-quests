# Art requests: the cozy windowsill (lo-fi pilot)

For the Pixel Lab session. This is a **style pilot**: the plant shelf gets its own full-screen Plants page, drawn as one front-on windowsill scene in a cozy "lo-fi" look (think a quiet study-music window: warm cream wall, a big window, plants on the sill, soft daylight). If it lands, the same palette and rules roll out to the home and then the rest of the game. Background for the plants themselves: `docs/plans/39-plant-nursery.md` and `docs/ART-REQUESTS-NURSERY.md`.

Josh's calls (2026-12-20): pilot on the plant shelf only; scene canvas **320×180**; the light follows the real time of day using **one room picture + four sky pictures**, with the room tinted by code; the scene lives on **its own full-screen Plants page** (the home page keeps a small button to it). The current isometric home and the 32×40 plants stay as they are until the pilot is judged.

**Delivered 2026-12-20 (eleventh Pixel Lab pass): the 31 of the pilot and the other 16 kinds (79 pictures, `art/lofi/`). Wired the same day:** the My plants page draws each shelf as this windowsill (`plants.js`, "the windowsill"), the thirsty and sick copies are in `art/lofi/dry/` (`python3 art-src/plants/droop.py art/lofi`, check sheet `art-src/plants/droop-check-lofi.png`). `art/lofi/pots.json` gives each pot's real soil point (`SILL_SOIL` in `plants-rules.js`). A shelf holds three pots, so a sill shows three, at x 80, 160 and 240; the pot stands with its bottom on y 135.

## Why the new rules

The current art was ordered one sprite at a time, each with its own colours, in mixed views (isometric rooms, a painted front-on cottage), so it doesn't read as one world. This pilot orders **one scene first** and makes every sprite **for that scene**, with **one locked palette**.

## Style for this doc (replaces the general style for these files only)

- **Front-on view**, eye level just above the sill, like looking at a window from a chair. No isometric angle.
- **Palette: `art-src/lofi/palette.png`**, 36 colours in six ramps (wall cream, wood, leaf, bloom, day sky, dusk). Use it as the colour/palette reference if Pixel Lab takes one; otherwise stay close, and Claude snaps every delivered picture to it afterwards. **No pure black**: the darkest colours are `#33201f` (wood) and `#2e2f52` (night).
- **Soft coloured outlines**: outlines are a darker shade of the thing they wrap (dark green round leaves, dark brown round pots), never black. Inner detail lines are lighter still or left out.
- **Light comes from the window behind the plants**: leaves and pot rims facing the window get a pale rim light (`#e3ecaa` on leaves, `#f6ead2` on pots); fronts are a step darker. Keep shading to 3-4 steps per material, flat clusters, little or no dithering.
- **Cozy, a bit soft and hazy**: low contrast in the room, saturation in the flowers and the sky.
- Transparent background for every sprite. No words or letters anywhere.
- Files go in `art/lofi/`.

## 1. The room and the sky (320×180)

The room picture is drawn once; the sky shows through the window glass, which must be **fully transparent** in the room picture. The four skies are full 320×180 pictures drawn under the room, so only the window part shows; anything outside the window can be rough.

| | File | Canvas | What |
|---|---|---|---|
| [x] | `art/lofi/sill_room.png` | 320×180 | Warm cream painted-brick wall. One big wooden window in the middle (about 200 px wide, from near the top to the sill at about y 128), split into two or three panes by thin wooden bars, **glass fully transparent**. A trailing ivy hangs from the top of the frame. A deep light-wood sill runs the full width at y 128-142 with a flat, clear top: **no pots or plants drawn on it**. Below the sill, the wall and the top of a low cupboard, a step darker. On the wall either side: one small framed botanical print on the right, a hook with a small hanging basket of ivy on the left (no pot on the sill under it). Keep the sill top clear from x 20 to x 300. |
| [x] | `art/lofi/sky_morning.png` | 320×180 | Pale peach-to-blue morning sky, low soft sun glow at the lower left, a few small pink clouds, the soft top of a green tree in the lower right of the window |
| [x] | `art/lofi/sky_day.png` | 320×180 | Clear bright blue with big fluffy white cumulus clouds, the same green tree, very lo-fi and calm |
| [x] | `art/lofi/sky_sunset.png` | 320×180 | Orange-pink to lilac sunset, long lit clouds, the tree now a darker silhouette |
| [x] | `art/lofi/sky_night.png` | 320×180 | Deep blue-purple night, a crescent moon upper right, small stars, the tree a dark shape, one or two faraway warm house lights low down |

The tree must sit in the same place and keep the same shape in all four skies.

## 2. Pots for the sill (40×28)

Front-on, slightly from above so a thin line of dark soil shows. **Middle of the soil at x 20, y 5**: the game stands the plant's bottom centre there. Bottom of the pot on the last row (it stands on the sill). Same four as the isometric set so a saved pot keeps its look.

| | File | What |
|---|---|---|
| [x] | `art/lofi/pot_clay.png` | Plain terracotta with a rolled rim |
| [x] | `art/lofi/pot_painted.png` | Terracotta painted with a simple blue and white band |
| [x] | `art/lofi/pot_carved.png` | A small carved wooden tub with two dark bands |
| [x] | `art/lofi/pot_glazed.png` | Shiny glazed pottery, sea green, one soft highlight |

## 3. Plants (48×64 each, no pot, no soil)

Same rules as `docs/ART-REQUESTS-NURSERY.md` section 3, at the bigger size: the stem leaves the canvas at the **bottom centre** (x 23-24, last row); 4 px clear at the left and right (the droop script bends them); trailing kinds may hang down past the pot's sides to the bottom corners. Sizes: `_2` young (about 20 px tall), `_3` grown (about 40 px), `_4` at its best (up to 64 px). The same kind must read as the same plant at each size. Use the existing `art/plants/<kind>_4.png` for what each kind looks like, redrawn in this style and palette, not upscaled.

**For the pilot (first pass): the sprout and the seven common kinds, 22 pictures.** The rest only after Josh has seen the pilot on the page.

| | File | What |
|---|---|---|
| [x] | `art/lofi/sprout.png` | Two small seed leaves on a short stem (about 12 px tall) |
| [x] | `art/lofi/succulent_2`, `_3`, `_4` | Blue-green echeveria rosette, pink tips, coral flower stalk at its best ♥ |
| [x] | `art/lofi/snake_2`, `_3`, `_4` | Stiff sword leaves, banded dark/light green, yellow edges ♥ |
| [x] | `art/lofi/aloe_2`, `_3`, `_4` | Thick grey-green toothed rosette, one orange flower stalk at its best ♥ |
| [x] | `art/lofi/philodendron_2`, `_3`, `_4` | Glossy heart leaves on stems trailing down both sides ♥ |
| [x] | `art/lofi/fern_2`, `_3`, `_4` | Full arching fern with curled new fronds |
| [x] | `art/lofi/daisy_2`, `_3`, `_4` | A clump of white daisies with yellow middles |
| [x] | `art/lofi/mint_2`, `_3`, `_4` | Bushy bright mint with pale purple flower spikes |

Also delivered: the other 16 kinds at the three sizes, in the order of `docs/ART-REQUESTS-NURSERY.md`, favourites first.

## 4. What Claude does after delivery (no art needed)

- Snap every picture to `art-src/lofi/palette.png` and check outlines contain no black.
- Time of day: pick the sky by the device clock (morning 6-10, day 10-17, sunset 17-20, night 20-6), and lay a code tint over the room and plants (warm at morning and sunset, cool blue and darker at night), plus a soft light shaft from the window and a few slow dust motes in the day.
- Make the thirsty and sick copies of the new plants with `art-src/plants/droop.py`, retuned for 48×64.
- Build the Plants page: one window per shelf, its three pots on the sill (done, see the note at the top). Showing them this way changes no plant rules.

Until this lands the game shows the current plant cards; nothing is blocked on the art.
