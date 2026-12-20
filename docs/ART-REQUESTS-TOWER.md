# Art requests: Cloudclimb Tower

For plan 40 (`docs/plans/40-tower.md`, switch `tower`). Not urgent: the tower works today with stand-ins (`art/icons/tower.png` and `art/icons/abil_loot.png`). Style as in `docs/ART-REQUESTS-INDEX.md`: Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background unless a backdrop, light from the upper left.

**Delivered 2026-12-20 (ninth Pixel Lab pass): all 10.** Made by `art-src/requests/tower.py`, picks in `picktower.py`. Wired 2026-12-20 (see `docs/ART-REQUESTS-INDEX.md` section 4); `art/kid/tower.png` sits by the tower page's title, since the kid board has no tower card. Notes: the backdrops are 256×144, opaque. Pixel Lab returned them partly see-through, so `tower_1` is an edit of the first take with a clean floor, `tower_2` is an edit of `tower_1` (same hall, cloud windows, blue banners), the walls of both were tinted to stone in `picktower.py`, and `tower_3`'s sunset sky was filled in by script. `art/kid/tower.png` is 128×128 as asked (`qt-battle.png` is 64×64, so scale it to match if the card wants that).

The tower is our own place: a tall, friendly stone tower that rises out of a meadow into the clouds, with banners and warm lit windows. Not a copy of any game's tower.

## 1. Icons

| File | What | Look | Stand-in today |
|---|---|---|---|
| `art/icons/cloudclimb.png` | The tower's sign on its card, 48×48 | A tall pale stone tower with a blue pennant, its top hidden in a small white cloud | `art/icons/tower.png` |
| `art/icons/tower_chest.png` | A floor's chest, 48×48 | A small wooden chest with brass bands, lid open, a soft gold glow | `art/icons/abil_loot.png` |
| `art/icons/tower_chest_guard.png` | A Guardian's chest, 48×48 | The same chest, bigger and gilded, with a blue gem on the lock | `art/icons/abil_loot.png` |
| `art/icons/tower_guard.png` | The Guardian badge, 24×24 | A small gold crown over a shield | A text badge |
| `art/icons/trophy.png` | The Guardian trophy, a material in the pack, 48×48 | A small gold cup with a blue gem, a laurel round its foot | `art/icons/bounty.png` |
| `art/icons/tower_stairs.png` | "The stairs open tomorrow", 48×48 | A stone spiral stair with a rope across it and a little moon sign | Text only |

## 2. Battle backdrops

Same size and view as the region battle backdrops in `art/battle/` (a side-on stage with the ground along the lower third). The game picks one by floor.

| File | Floors | Look |
|---|---|---|
| `art/battle/tower_1.png` | 1 to 30 | A round stone hall, tall arched windows showing green hills, banners, torchlight |
| `art/battle/tower_2.png` | 31 to 60 | The same hall higher up: windows full of clouds and birds, blue banners, cooler light |
| `art/battle/tower_3.png` | 61 to 100 | An open platform above the clouds at sunset, low stone rail, stars starting to show |

## 3. Kid board picture

| File | What | Look |
|---|---|---|
| `art/kid/tower.png` | A Play card picture for the tower, 128×128, like `art/kid/qt-battle.png` | The tower from below, climbing into a cloud, a tiny hero at the door |

## 4. The tower's outside, on its own page (open, asked 2026-12-20)

**Not made yet.** The tower page (`tower.js`, `tower.css`) draws the tower in CSS today: one plain stone section per floor stacked 100 high, a runner with the floor numbers to its right, and a sky behind. These pictures replace the CSS drawing piece by piece; the layout stays. Each one is used only once it exists, so they can arrive in any order.

Style: the lo-fi locked palette (`art-src/lofi/palette.png`, 36 colours, no pure black, see `docs/ART-REQUESTS-LOFI-SILL.md`). Front-on, flat view, light from the upper left. No windows anywhere on the tower: Josh wants the sections plain so the stack reads cleanly. Transparent background unless it says otherwise.

| File | Size | What | Look |
|---|---|---|---|
| `art/tower/section.png` | 104×46 | One floor of the tower. It is stacked on itself 100 times, so the top and bottom rows must meet without a seam | A round stone drum seen front-on: staggered blocks, darker towards both edges so it reads round, a slightly wider stone lip along the top 8 rows. Neutral warm grey, because the page tints it by part of the tower |
| `art/tower/section_guard.png` | 104×46 | A Guardian floor (every fifth). Same size and outline as the plain section | The same drum with a gold band on the lip and a small gold crown-and-shield plaque in the middle. Still no window |
| `art/tower/section_ten.png` | 104×46 | A part's last floor (every tenth). Same size and outline | The same drum with a thicker carved gold lip and a short blue pennant hanging at each side |
| `art/tower/roof.png` | 136×120 | The top of the tower, sits on the highest section | A dark slate cone roof with a gold rim and a blue pennant on a pole. The bottom 104 pixels in the middle meet the section's lip |
| `art/tower/base.png` | 136×72 | The foot of the tower, under floor 1 | A wider stone footing with an arched wooden door and two steps, a tuft of grass at each side |
| `art/tower/plate_guard.png` | 72×30 | The number plate for a Guardian floor. The page writes the number on it | A dark plate with a gold rim, empty in the middle, a small notch on the left where the runner meets it |
| `art/tower/banner_ten.png` | 168×40 | The banner for every tenth floor. The page writes the number and the part's name on it | A gold cloth banner with a swallow-tail on the right, a darker gold fold on the left, empty in the middle |
| `art/tower/stud.png`, `stud_lit.png`, `stud_guard.png`, `stud_guard_lit.png` | 16×16 each | The marks on the runner | A round iron stud; the same lit gold; a diamond iron stud for Guardian floors; the same lit gold |
| `art/tower/sky_1.png` to `sky_4.png` | 192×480 each, opaque | The sky behind the tower in four stretches, bottom to top. Each is stretched sideways and they are joined end to end, so the top rows of one match the bottom rows of the next | 1: meadow and soft hills at the bottom, pale blue day sky, small clouds. 2: higher day sky, bigger clouds, a few birds. 3: sunset, orange to rose, a low sun on the right. 4: deep blue night, stars, a moon on the right |

17 pictures. The first three sections, the roof and the base are the ones that change the look most.
