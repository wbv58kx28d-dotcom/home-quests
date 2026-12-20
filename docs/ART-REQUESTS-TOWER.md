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
