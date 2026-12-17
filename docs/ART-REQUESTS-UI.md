# Art requests from the UI review

Art the picked UI mockups (see `docs/UI-STYLE.md`) need that isn't in the repo yet. For Josh's Pixel Lab Claude.
Pixel art, transparent background, same style as the existing `art/icons/` set. Put finished files at the paths
listed.

| Path                         | Size  | What                                                                                                   |
| ---------------------------- | ----- | ------------------------------------------------------------------------------------------------------ |
| `art/icons/paw.png`          | 32x32 | A single paw print, light blue (#8fc8ff) with a darker outline. The pets screen's "adventure" symbol. |
| `art/icons/paw_empty.png`    | 32x32 | The same paw print as an empty slot: dark grey (#3b3741) fill, no shine.                              |

**Status 2026-12-17:** the two paw icons are delivered (`art/icons/paw.png`, `paw_empty.png`; takes in `art-src/requests/cand/paw/`). `pets.js` still draws its own paw shape (`PAW`) until a coding thread switches it to the images. The hearts are done: the Pets screen uses `art/icons/heart_full.png` and `heart_empty.png` (the 48×48 pet icons), so the 32 px empty heart asked for here is no longer needed.
