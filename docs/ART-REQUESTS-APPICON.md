# Art request: the home-screen app icon

**Requested 2026-12-20.** Josh wants a proper icon for the home screen on the family's iPhones and iPads (Safari: Share, then Add to Home Screen). For Josh's Pixel Lab Claude. Claude threads only post-process it (crop, pad, scale, export) and it is already wired: replace the files below and the next deploy picks them up.

**Stand-in today:** the wooden round shield on the game's orange (`art/app/*.png`, 2026-12-20; before that it sat on near-black and vanished on a dark home screen). It is small and doesn't say "quests" to a 7-year-old.

## What to make

One square picture, **opaque** (no transparency: iOS fills see-through parts with black), pixel art in the game's style (`art-src/style-anchor.png`, light from the upper left, the outline weight of `art/icons/`).

- **Master:** 128×128, full bleed: the background colour or scene runs to every edge. No rounded corners and no drop shadow; iPhone and Android round the corners themselves.
- **Safe area:** keep the main picture inside the middle 96×96 (Android crops some icons to a circle; iOS rounds off about 10% at the corners).
- **Reads at 60 px:** one bold subject, a dark outline, a warm bright background that stands out among other apps (not near-black like the page). Orange `#ff8a2a` or gold `#ffc94a` with the subject in cream, brown and steel would match the game's buttons.
- **No words or letters.** iOS writes the name ("Quests") under the icon.

Make three takes so Josh (and his daughter) can pick:

| Take | File | Idea |
|---|---|---|
| A | `art-src/appicon/take-a.png` | A rolled quest scroll, half open, with a big gold star on it |
| B | `art-src/appicon/take-b.png` | The round wooden shield (today's stand-in) with a gold star in the middle and a short sword behind it |
| C | `art-src/appicon/take-c.png` | The hero's head and shoulders (default look, from `art/heroes_*.png`) with a gold star badge in the corner |

## Files the game uses (Claude makes these from the picked take)

| Path | Size | Used by |
|---|---|---|
| `art/app/apple-touch-icon.png` | 180×180 | iPhone and iPad home screen (`<link rel="apple-touch-icon">` in `index.html`) |
| `art/app/icon-192.png` | 192×192 | Android / Chrome install (`manifest.json`, `purpose: any maskable`) |
| `art/app/icon-512.png` | 512×512 | Android splash and install (`manifest.json`) |
| `art/app/favicon-32.png` | 32×32 | Browser tab |

Scale with nearest neighbour, never smoothing: 512 is 4×; 192 is the master at 1× padded with its own background to 192; 180 is the master at 1× padded to 180 (or 1.4× nearest if it still looks crisp); 32 is the subject alone at 1/4.

## After it lands

The home screen keeps the old icon until the icon is added again: on each device, delete the Home Quests icon and Add to Home Screen once more.
