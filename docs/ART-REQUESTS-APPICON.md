# Art request: the home-screen app icon

**Requested 2026-12-20.** Josh wants a proper icon for the home screen on the family's iPhones and iPads (Safari: Share, then Add to Home Screen). For Josh's Pixel Lab Claude. Claude threads only post-process it (crop, pad, scale, export) and it is already wired: replace the files below and the next deploy picks them up.

**Stand-in today:** the wooden round shield on the game's orange (`art/app/*.png`, 2026-12-20; before that it sat on near-black and vanished on a dark home screen). It is small and doesn't say "quests" to a 7-year-old.

## What to make

One square picture, **opaque** (no transparency: iOS fills see-through parts with black), pixel art in the game's style (`art-src/style-anchor.png`, light from the upper left, the outline weight of `art/icons/`).

- **Master:** 128×128, full bleed: the background colour or scene runs to every edge. No rounded corners and no drop shadow; iPhone and Android round the corners themselves.
- **Safe area:** keep the main picture inside the middle 96×96 (Android crops some icons to a circle; iOS rounds off about 10% at the corners).
- **Reads at 60 px:** one bold subject, a dark outline, a warm bright background that stands out among other apps (not near-black like the page). Orange `#ff8a2a` or gold `#ffc94a` with the subject in cream, brown and steel would match the game's buttons.
- **No words or letters.** iOS writes the name ("Quests") under the icon.

Josh finds the shield boring (2026-12-20) and wants to try several. Rough mockups of eight ideas, built from the game's own Pixel Lab art on a plain background, are in `art-src/appicon/mockups/` (`A.png` to `H.png`, 180×180, and `home-screen-light-dark.png` with all eight on an iPhone grid). They show the idea and the colours; the real icon should be drawn for the frame, with the subject filling the safe area, not a small sprite pasted on.

| Take | File | Idea | Background | Built from |
|---|---|---|---|---|
| A | `art-src/appicon/take-a.png` | A rolled quest scroll with a red wax seal | Orange to deep orange | `art/kid/board.png` |
| B | `art-src/appicon/take-b.png` | Round red-and-gold shield with a star, two crossed swords behind | Royal blue to navy | `art/kid/qt-battle.png` |
| C | `art-src/appicon/take-c.png` | The little green dragon popping out of a gold trophy, grinning | Teal | `art/kid/boss.png` |
| D | `art-src/appicon/take-d.png` | A happy gold star with a face and a sparkle | Purple night sky | `art/kid/pin-star.png` |
| E | `art-src/appicon/take-e.png` | Cloudclimb Tower in its cloud, flag on top | Sky blue | `art/kid/tower.png` |
| F | `art-src/appicon/take-f.png` | The red storybook with a gold star and ribbon | Warm cream to amber | `art/kid/storybook.png` |
| G | `art-src/appicon/take-g.png` | A green hill with a winding path and a red flag on top | Sky blue to sunset peach | `art/kid/qt-path.png` |
| H | `art-src/appicon/take-h.png` | The orange scaled dragon egg, maybe with a crack of light | Deep purple | `art/icons/egg_dragon.png` |

## Josh's pick (2026-12-20): variations of A and B

Make **four variations of A and four of B** (eight files). Keep the shared rules above (128×128, opaque, full bleed, subject in the middle 96×96, no words). Each variation should differ in a way you can see at phone size, not just a shade:

| File | Variation |
|---|---|
| `art-src/appicon/a1.png` | A as mocked: scroll with red wax seal, tilted, on an orange gradient. Bigger, filling the safe area |
| `art-src/appicon/a2.png` | A half-unrolled scroll showing a big gold star or check mark on the paper, warm gold background |
| `art-src/appicon/a3.png` | Scroll with a quill tucked behind it and a few sparkles, deep red background |
| `art-src/appicon/a4.png` | Scroll tied with a ribbon, a small gold coin and a star tumbling out, teal background |
| `art-src/appicon/b1.png` | B as mocked: red-and-gold star shield with two crossed swords, royal blue background. Bigger |
| `art-src/appicon/b2.png` | Wooden round shield (today's stand-in) with a big gold star painted on it, orange background |
| `art-src/appicon/b3.png` | Kite shield in blue and gold with a single sword behind it, pointing up, warm sunset background |
| `art-src/appicon/b4.png` | Star shield with a green laurel wreath around it (no swords), deep purple background |

Claude then shows all eight on the light and dark home-screen mock for Josh to pick one.

**Delivered 2026-12-20 (thirteenth Pixel Lab pass): all eight**, `art-src/appicon/a1.png` to `b4.png`, 128×128, opaque. Made by `art-src/requests/pass13.py` (8 takes each, the mockup and the source art as references), picks in `pick13.py` (takes with a frame round the picture were dropped, and stray dark lines along an edge were cleaned). The home-screen check with all eight, light and dark: `art-src/appicon/home-screen-variations.png`. Josh liked B3 best (2026-12-20) and asked for variations of it: `b3a` (bigger and bolder), `b3b` (a gold star, a big low sun), `b3c` (a sparkle on the sword, a dusk sky with stars), `b3d` (standing on a green hilltop), in `art-src/appicon/`, drawn with `b3` as the reference (`pass13.py queue2`, `pick13.py b3`); check sheet `art-src/appicon/home-screen-b3.png`.

**Final (Josh, 2026-12-20): B3b with B3a's compass-star badge and a softer sun**, `art-src/appicon/final.png` (an edit of `b3b`, `pass13.py edit3`, take `b3e_s2`). The four `art/app/` files are made from it by `python3 pick13.py export`: 512 is 4× nearest, 192 and 180 are nearest scales (1.5× and 1.4×; padding with the edge colours streaked the sun's glow and made the shield small), 32 is a box-filter shrink. Check sheet: `art-src/appicon/home-screen-final.png`.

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

## Sign-in sky (delivered 2026-12-21)

**Delivered (fourteenth Pixel Lab pass)**: painted over the stand-ins at the same paths and sizes (`pass14.py` sky, `pick14.py` scenes), so the sign-in screen and "Who's playing?" use them with no code change. The code-drawn versions can be remade with `art-src/appicon/splash.py`.

Josh picked **B, "full sunset"** for the sign-in screen and "Who's playing?": the icon's sunset fills the whole screen behind the cards, and the icon's shield sits on top as the crest. The crest is cut from `art-src/appicon/final.png` (`art/app/crest.png`, done). The sky is a code-drawn stand-in for now (`art-src/appicon/splash.py`); please paint it properly.

| Path | Size | What |
|---|---|---|
| `art/app/splash-tall.png` | 200×400, opaque | Portrait phones and iPads. The icon's own sky, made tall: mauve at the top, through rose and orange, to warm gold at the bottom; the big soft sun low in the frame, its centre about 80% down; a few pink pixel clouds and tiny sparkles in the top two-thirds. No shield, no ground, no text: cards and the crest go on top. |
| `art/app/splash-wide.png` | 440×300, opaque | Landscape iPads: the same sky and sun, wider. |

Match `final.png`'s palette and pixel size (each art pixel shown at 2-4 screen pixels). Keep the middle band quiet (soft colour, no clouds behind where the cards sit, about 25-75% down). Reference: `art-src/appicon/final.png` and the stand-ins above. Claude swaps them in by file name; no code change.
