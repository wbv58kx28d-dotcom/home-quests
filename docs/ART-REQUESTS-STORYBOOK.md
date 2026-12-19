# Art requests: her storybook (plan B1)

For the Pixel Lab session. The storybook (`docs/plans/B1-storybook.md`, switch `storybook`) writes a short chapter about each real week and keeps them in a book she rereads and prints. Nothing here blocks the build: each row says what shows until the art lands.

**Delivered 2026-12-19 (eighth Pixel Lab pass): all 12.** Made with `art-src/requests/pass8.py` (group `book`), picked with `pick8.py`. The vignettes were drawn in light colours for the cream page. `book-frame.png` was drawn at 256 and doubled to 512, so its corners (the stars) sit in the outer 48 px. `newchapter.png` is an empty ribbon about 52 by 17 px in its 64x24 canvas. Wired 2026-12-19 (see Wiring below).

## Style

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`.
- **64×64 canvas** unless a row says otherwise, the object filling about 52 px, centred (the same brief as the kid board pictures in `docs/KID-MODE-ART.md`).
- The vignettes sit on cream paper (`#fffaf0`) on screen and print on white, so they need to read in light colours and stay ink-light: no big dark fills, no background.
- No text, no brand names, no real characters.
- Sources, prompts and takes go in `art-src/requests/` (group `book`), like the earlier passes.

## 1. The book itself (3)

| # | File | Describe it as | Today |
|---|---|---|---|
| 1 | `art/kid/storybook.png` | A closed red storybook with a gold star on the cover and a ribbon bookmark hanging out (the kid board's Play card) | 📕 emoji |
| 2 | `art/kid/newchapter.png` (64×24) | A little curled paper banner, yellow, empty (the "New chapter!" ribbon; the words stay as text) | an orange CSS label |
| 3 | `art/print/book-frame.png` (512×512, 9-slice, 48 px corners) | An ink-light storybook page border: thin vines with small leaves and a star in each corner (the printed cover) | a double CSS border |

## 2. Chapter vignettes, one per kind of week (9)

Shown at the top of each chapter and beside it in the contents. The chapter's title names the week ("Mia the Kind and the Helping Hands"), and the vignette goes with it.

**Files:** `art/book/<id>.png`, 64×64.

| # | id | The week was mostly about | Describe it as | Today |
|---|---|---|---|---|
| 1 | `kind` | chores, helping, thank-yous | Two small hands holding a heart, with a broom leaning behind | 💛 |
| 2 | `wise` | reading and lessons | An open book with a tiny owl sitting on the pages | 📖 |
| 3 | `brave` | battles won | A small round shield with a wooden sword crossed behind it | ⚔️ |
| 4 | `strong` | walks, exercise, the Iron Path | A winding path over a hill with a walking boot in front | 💪 |
| 5 | `explorer` | new places found | A rolled map with a compass on top | 🧭 |
| 6 | `cook` | cooking | A little pan with a pancake flipping up out of it | 🍳 |
| 7 | `bard` | music | A lute with two music notes floating up | 🎵 |
| 8 | `clever` | tinkering and building | A small toolbox with a gear and a pencil | 🔧 |
| 9 | `busy` | a bit of everything | A shooting star over a small hill | ⭐ |

## Wiring (done 2026-12-19)

`book.js`: the `EMOJI` map becomes `<img class="pix" src="art/book/<id>.png">` (keep the emoji as the fallback for a missing file), the Play card's 📕 becomes `art/kid/storybook.png`, and `book.css` gives `.bknew` and the printed cover their pictures. Done: `vig()` in `book.js` draws the vignette and swaps in the emoji if the file fails; the ribbon is stretched to fit the words; the printed cover uses the frame as a 48 px `border-image`. `tests/art.test.js` checks every epithet has its file.
