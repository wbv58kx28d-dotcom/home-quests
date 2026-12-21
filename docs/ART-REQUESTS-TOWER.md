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

## 4. The tower's outside, on its own page (asked 2026-12-20)

**Delivered 2026-12-20 (twelfth Pixel Lab pass): all 62, in `art/tower/`, and wired the same day:** `towerSecArt` in `tower-rules.js` picks each floor's section, `tower.css` puts the roof, foot, studs, Guardian plate, tenth-floor banner (as border-images) and the four skies (each a quarter of the tower's height, scaled evenly) in place of the CSS drawing. Made by `art-src/requests/tower12.py`, picks in `pick12t.py`, check sheets by `sheet12.py`. Notes:
- Each section was drawn by repainting an exact guide (`art-src/tower/guide_<kind>.png`) with Pixel Lab's edit tool, against the part's plain wall, so all fifty share one outline. `pick12t.py` then forces the outline pixel for pixel.
- The lo-fi palette has no neutral grey, so each part's stone is mapped onto one palette ramp by lightness (`RAMP` in `pick12t.py`) and only the theme details are snapped to the nearest colour. Windy Stairs comes out pale icy blue-grey, Bell Loft a warm taupe, Moonlit Spire a violet-pink.
- `ten`: merlons on rows 0-3, its gold-trimmed lip on rows 4-7, drum as usual. Guardian plaque centred at x 31.5, y 23, empty dark inside.
- The roof's bottom 64 pixels (x 8-71) are a short drum that sits on floor 100's lip. The banner has a notch at both ends.
- The four studs are drawn in code (`stud()` in `pick12t.py`): Pixel Lab's smallest canvas is 16.
- The skies' end rows share one flat colour (sky_1 top = sky_2 bottom, and so on), so they join with no seam.

The tower page (`tower.js`, `tower.css`) draws the tower in CSS today: one stone section per floor stacked 100 high, a runner with the floor numbers to its right, and a sky behind. These pictures replace the CSS drawing; the layout stays. Josh's calls (2026-12-20): repeated sections stacked on top of each other, **no windows**, tall grand floors, real variety between sections, and a themed set for each of the tower's ten parts.

Style: the lo-fi locked palette (`art-src/lofi/palette.png`, 36 colours, no pure black, see `docs/ART-REQUESTS-LOFI-SILL.md`). Front-on, flat view, light from the upper left. Everything is drawn at half size and shown at 2×, like the windowsill scene. Transparent background unless it says otherwise. No hero or monster on any of them.

### 4a. Sections: 50 pictures, five for each part

Every section is **64×38**. The stone drum is the middle 56 pixels; the top 8 rows are a lip that runs the full 64 wide, 4 pixels past the drum each side. The drum is darker towards both edges so it reads round. Sections sit straight on top of each other in any order, so the bottom row of every drum must meet the lip of any other section of the same part without a seam, and the drum's outline must be the same in all fifty.

Five sections per part, files `art/tower/z<part>_<kind>.png` with part 0 to 9:

| Kind | Used on | What |
|---|---|---|
| `a` | plain floors | The part's wall in big dressed blocks, two courses |
| `b` | plain floors | The same wall in smaller bricks, four courses, with a carved or coloured band across the middle |
| `c` | plain floors | The same wall with two flat pilasters (upright strips) a quarter in from each side, and one small detail of the part's theme |
| `guard` | every fifth floor | A grander wall: a gold-trimmed lip and a round crest plaque (gold ring, dark inside, about 22×22) in the middle. The page puts the Guardian's badge on the plaque, so leave it empty |
| `ten` | every tenth floor | The grandest: the `guard` section with battlements standing 4 pixels above the lip (inside the 38 rows) and the theme at its richest |

The ten parts, bottom to top. The detail should be small and sit on the wall; the stack must still read as one tower.

| Part | Floors | Name | Stone | Theme details |
|---|---|---|---|---|
| 0 | 1 to 10 | Meadow Gate | Warm sandy stone | Ivy and moss creeping up the edges, a few small flowers on the lip |
| 1 | 11 to 20 | Lantern Halls | Honey-brown stone | Small iron brackets with glowing lanterns, warm light pooled on the wall |
| 2 | 21 to 30 | Windy Stairs | Pale weathered grey | Wind-worn edges, blue pennants and ribbons blown to the right |
| 3 | 31 to 40 | Bell Loft | Grey stone with bronze trim | Small bronze bells hanging under the lip, rope loops |
| 4 | 41 to 50 | Cloud Bridge | Cool blue-grey, damp | Wisps of cloud wrapping the edges, dew, a little white frost on the lip |
| 5 | 51 to 60 | Thunder Gallery | Dark slate blue | Copper lightning rods and strips, a faint blue spark or two |
| 6 | 61 to 70 | Sunset Terrace | Rose and peach lit stone | Terracotta tiles on the lip, trailing flowers, long warm light |
| 7 | 71 to 80 | Moonlit Spire | Violet-grey moonstone | Silver inlay lines, pale glowing crescent marks |
| 8 | 81 to 90 | Star Walk | Deep indigo stone | Tiny star-shaped inlays that glow, a thin silver band |
| 9 | 91 to 100 | The Crown | Dark royal blue with gold | Gold lips on every section, gold filigree, small blue gems |

### 4b. The rest: 12 pictures

| File | Size | What | Look |
|---|---|---|---|
| `art/tower/roof.png` | 80×72 | The top of the tower, sits on floor 100 | A dark slate cone roof with a gold rim and a blue pennant on a pole, in The Crown's colours. The bottom middle 64 pixels meet a section's lip |
| `art/tower/base.png` | 80×36 | The foot of the tower, under floor 1 | A wider footing in Meadow Gate's stone with an arched wooden door, two steps, grass tufts at each side |
| `art/tower/plate_guard.png` | 40×16 | The number plate for a Guardian floor. The page writes the number on it | A dark plate with a gold rim, empty in the middle |
| `art/tower/banner_ten.png` | 88×22 | The banner for every tenth floor. The page writes the number and the part's name on it | A gold cloth banner with a swallow-tail on the right and a darker fold on the left, empty in the middle |
| `art/tower/stud.png`, `stud_lit.png`, `stud_guard.png`, `stud_guard_lit.png` | 8×8 each | The marks on the runner | A round iron stud; the same lit gold; a diamond iron stud for Guardian floors; the same lit gold |
| `art/tower/sky_1.png` to `sky_4.png` | 160×480 each, opaque | The sky behind the tower in four stretches, bottom to top. They are joined end to end, so the top rows of one match the bottom rows of the next, and the tower covers the middle third | 1: meadow and soft hills at the bottom, pale day sky, small clouds. 2: higher day sky, bigger clouds, a few birds. 3: sunset, orange to rose, a low sun on the right. 4: deep blue night, stars, a moon on the right |

62 pictures in all. Order that helps most: part 0's five sections first as a style check, then the other nine parts, the roof and base, the skies, and the small pieces last.

## 5. Closed chests for the win screen (open, asked 2026-12-21)

**Not made yet.** A new floor's chest now waits on the win screen until she taps it. Today the closed chest is the open-lid picture with a wiggle; these two give it a real closed state. Same view, size and colours as the delivered chests so the swap on tap reads as the same chest opening.

| File | Size | What | Look |
|---|---|---|---|
| `art/icons/tower_chest_closed.png` | 48×48 | A floor's chest before she opens it | `tower_chest.png` with the lid shut and no glow, a brass latch on the front |
| `art/icons/tower_chest_guard_closed.png` | 48×48 | A Guardian's chest before she opens it | `tower_chest_guard.png` with the lid shut, the blue gem on the lock, a thin line of gold light under the lid |

