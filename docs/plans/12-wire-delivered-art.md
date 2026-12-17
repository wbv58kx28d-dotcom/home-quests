# Plan 12: wire in the rest of the delivered art

**Goal:** every picture in `docs/ART-REQUESTS-INDEX.md` section 3 ("Delivered, but not wired") shows in the game, apart from the three rows named under "Not in this build". No new art. No new save keys, no `STATE_V` change, no Firestore rules change, no hand edits to `world.js` or `roads.js`.

**Source list:** the index as of `main` at `a1f25e8`. Plan 1 did the first pass (pet icons, Stable and hedgerow scenes, rarity frames); this is the second and third Pixel Lab passes.

Each piece keeps the switch of the feature it dresses. A piece with no switch of its own (sign-in pictures, paw prints) is a straight swap of a stand-in for the delivered picture.

## What changes, piece by piece

### 1. Kid sign-in pictures (`kid.js`)

The nine `art/kid/pin-<id>.png` names go into `KID_ART`. `picImg()` already prefers them, so the "who is playing" pad and the grown-up's picture setter change from the 48 px icons to the 64 px pictures with no other code.

### 2. Paw prints (`pets.js`, `pets.css`)

The adventure row draws an inline SVG paw (`PAW`). It becomes `art/icons/paw.png` for an earned print and `paw_empty.png` for an empty one, the same way the real-life row uses `heart_full` / `heart_empty`. The SVG and its fill rules go. The `aria-label` already carries the count.

### 3. Activity pictures at landmarks and camps (`places.js`, `travel.css`) — switch `places`

`placePic(id)` returns `art/place/<id>.png` when the place has one, else `explore.png`; a camp with no picture of its own gets `bramble.png` (the campfire). The names with a file are a list in `places.js` (`PLACE_PICS`), checked by the art test. Shown:

- on the Map tab's card, 64 px, left of the text (the small compass or flame stays in the header);
- at the top of the game screen, 64 px beside the title.

### 4. Stat icons (`core.js`, `hero.js`, `gear.js`, `style.css`) — switch `gearstats`

`statIco(k, px)` in `core.js`, beside `statInfo`: the `art/icons/stat_<k>.png` image, pixelated, empty `alt` (the stat's name is always written next to it). With `gearstats` off it returns `''`, so nothing changes for a build with the switch off. Used:

- Hero screen stat bars: before each name (18 px);
- Hero screen stat web: at each corner above the number (an SVG `<image>`, 16 px), with the three-letter code dropped from the corner;
- the header stat strip (`#stats`): the icon above the number, the three-letter code dropped, the name kept;
- gear lines (`statLine` has a new `statLineHtml` twin for places that take HTML: Armoury tiles, the compare sheet rows).

Plain-text uses of `statLine` (toasts, shop lines built with `esc`) stay words.

### 5. Level badges and the level-up burst (`hero.js`, `core.js`, `style.css`) — switch `levels`

- `rankOf(level)` in `rules.js`: 1 to 9 is rank 1, each ten levels after is the next, 50 to 60 is rank 6. Tested.
- The Hero screen's level ring: with `levels` on the ring grows to 76 px and `rank_<n>.png` (64 px) sits inside it, the number written over the badge's clear middle in dark ink with a light edge. The "LEVEL" caption moves under the ring's label (it is in the `aria-label` already). With `levels` off the ring is as it is today.
- Level up: `award()` already emits `levelUp`. A new small overlay (`#lvlUp`, `core.js`) shows the new badge and number for about 2 s with `levelup.png` played once behind it (6 frames, CSS `steps(6)`). It takes no taps, so it never blocks the screen under it. `prefers-reduced-motion`: the badge shows without the burst. Quiet awards (the ones that already skip the toast) don't show it. The toast stays, so nothing is lost if the overlay is missed.

### 6. Route markers on the map (`travel.js`, `travel.css`) — switch `routes`

The three 32 px markers are copied to `art/icons/route_flag.png`, `route_stop.png`, `route_wait.png` (the game serves only `art/`; the sources stay in `art-src/sprites/`). The plan in `ART-REQUESTS.md` says `map.js`; the map's SVG layer is drawn in `travel.js`, so they go there. Over each place in `state.map.route`:

- the last place: the flag;
- every place before it: the waystone;
- when the route is waiting (she is standing at a place, not travelling, with a route left): the tent over the place she is at.

Markers sit above the place's sprite, sized like the monster markers (they keep their size on screen as the map zooms), and take no taps.

### 7. Reward pictures (`treasure.js`, `kid.js`, `rules.js`, `treasure.css`) — switches as today

- `REWARD_PICS` (the 24 names) in `rules.js`, and `rewardPic(it)` in `treasure.js`: `art/reward/<pic>.png` when `it.pic` is one of the 24, else the emoji as today. Every place that prints `it.icon || '🎁'` or `a.icon` for a reward goes through it: shop shelf, goal card, goal block on the board, "Your requests", the grown-ups' inbox, the kid board's savings card.
- **Reward editor** (Admin): a "Picture" button on each row opens a 6 × 4 grid of the 24 pictures plus "No picture"; a tap saves `pic` on the shop document. The emoji field stays as the fallback. Shop documents take any field from a grown-up (`allow write: if isOwner()`), so no rules change.
- A buy request copies `pic` beside `icon`, so the inbox and "Your requests" show the same picture. `asks` create rules don't restrict fields.
- The starter shelves (`STARTER`, `GROWN_STARTER`) get a `pic` each where one fits, for families that haven't seeded yet. Shelves already seeded are not touched.

### 8. Star jar, ticket and hand-over (`treasure.js`, `kid.js`)

- **Jar:** `jarFor(pct)` in `rules.js` (0 below 17 %, 1 to 49 %, 2 to 99 %, 3 at 100 %; tested). The Treasure goal card and the kid board's savings card show `art/reward/jar_<n>.png` (64 px) beside the reward's picture. The bar stays: the jar has four steps, the bar has the exact count.
- **Ticket:** in "Your requests", a bought reward still waiting shows `ticket.png` as a small corner mark on its picture.
- **Hand-over:** the grown-ups' inbox card ("To hand over" / requests) gets `handover.png` in its header, and the board's "Waiting on you" card the same.

### 9. Wish list pictures (`treasure.js`, `rules.js`) — switch `wishes`

- The "I wish for…" card header gets `art/kid/wish.png` (40 px).
- The twelve emoji in the wish picker become twelve of the reward pictures (`WISH_PICS`: toy, plush, book, craft, blocks, bike, swim, icecream, movie, park, zoo, mystery). `wishCheck` returns `pic` (first of the list when none is picked) and still returns `icon` (🎁) so old code and old asks read the same. `wishItem` carries `pic` onto the shop item, so the wish keeps its picture on her shelf and as her goal.
- A wish a grown-up said yes to shows `wish-yes.png` in "Your requests".
- Old wishes with an emoji and no `pic` show the emoji, as today.

### 10. Goal pictures (`treasure.js`, `rules.js`) — switch `kidgoals`

The "My goal" form becomes picture-led, as the request asked:

- A grid of the twelve `g-*.png` plus `mygoal.png` ("Something else"). `GOAL_PICS` in `rules.js` gives each a name to send and a kind: `g-bike` "Ride my bike" (Fellowship, since the Iron Path isn't offered for goals), `g-read` "Read a big book" (Lore), and so on.
- Tapping a picture picks its kind and puts its words in the box when the box is empty; she can still type her own words and change the kind. "Something else" leaves both to her, as today.
- `goalCheck` takes the picture and returns it; the ask stores `pic`. The inbox and "Your requests" show it. An ask with no `pic` shows `mygoal.png`.
- The proposed quest keeps its normal board picture by kind; the goal picture is for the ask, not a new quest field (that would be a save change).

### 11. Library and kitchen banners (`reading.js`, `recipes.js`, CSS) — switches `library`, `recipes`

`art/town/library.png` is the banner at the top of the library card, and `art/town/kitchen.png` at the top of the recipe book: the same 16:9 picture, cropped short (the `.sbanner` look), title over it. One line each; the leftovers thread is working in these two files, so the change is kept to the banner.

### 12. Bridges (`art-src/build.py`, `art-src/README.md`)

`bridge_img()` stretches one plank sprite to any length. It becomes a picker, `bridge_for(br)`:

| River at the crossing | Piece |
|---|---|
| Starfall (snow under either end) | `icebridge_h/v` |
| Ashen Wastes (ash under either end) | `ashbridge_h/v` |
| a span up to 40 px | `footbridge_h/v` |
| up to 76 px | `woodbridge_h/v` |
| wider | `stonebridge_h/v` |

The new pieces are side-on arches and humps, so they can't be cut into caps and a repeating middle like the plank. Each is drawn near its own scale (0.75 to 1.6); a span outside that keeps the old plank deck, which stretches to any length. The shadow on the water stays; the painted stone footings stay only under the plank, since the new pieces bring their own ramps.

- **Fords:** a crossing of a brook (up to 20 px of water) more than 60 map units from any place gets stepping stones (`ford_1` / `ford_2`, picked by a seeded draw, turned to lie along the crossing) and no shadow.
- **Diagonals:** the builder routes trails so they cross water straight (east-west or north-south only, never turning mid-stream), so there is no diagonal crossing to give `stonebridge_d1/d2` and `woodbridge_d1/d2` to. They stay in `art-src/sprites/` for when the router learns diagonal crossings; that is a routing change with its own risks (roads.js would move), so it is not in this build. The README and the index say so.
- **How it reaches the game:** `art/world.webp` and `roads.js` are only written by the Map editor's publish (`build-map.yml`). This build changes `build.py` only; the new bridges appear at the next publish (the 28-place paste is the next one). Checked here with a `DRAFT=1` build, which writes a picture to `/tmp` and nothing in the repo. Roads don't move: the picker changes the sprite, not the route.

### 13. Landmarks for the ten new places (`editor.js`, `editor-rules.js`, `docs/MAP-PLACES.md`)

- The ten `<place>_1` sprites join `PLACE_ART`, so the Map editor's art picker shows them.
- So the paste doesn't need fourteen taps afterwards: `NAME_ART` in `editor-rules.js` maps a pasted place's name to its sprite (the ten new ones, plus Deepvein Mine `mine_11`, Stormwatch Tower `tower_11`, Windmill Row `windmill_11`, The Sleeping Caldera `volcano_1`). `parseImport` uses it and falls back to the kind's default. Tested. `MAP-PLACES.md` drops the "pick art" step.
- `build.py` paints any place from `sprites/<art>.png`, so nothing changes there. Checked in the draft build by adding the 28 places to a scratch copy of `world.js`.

### 14. Not in this build

- **Pet idle loops, pet battle effect strips, pet battle ability icons:** the pets thread (P5) is wiring these with the pet beside the hero.
- **Armour base icons with colour masks:** wait for regional sets (gear G3c).
- **Diagonal bridges:** see 12.

## Files touched

`kid.js`, `pets.js`, `pets.css`, `places.js`, `core.js`, `hero.js`, `gear.js`, `rules.js`, `travel.js`, `treasure.js`, `reading.js`, `recipes.js`, `editor.js`, `editor-rules.js`, their CSS, `art/icons/route_*.png` (copies), `art-src/build.py`, `art-src/README.md`, tests, and the docs (index rows move from section 3 to section 4; status lines in the area docs).

Not touched: `world.js`, `roads.js`, `art/world.webp`, saves, `STATE_V`, Firestore rules, flags (no new switch).

## Tests and checks

- `npm test`, `npm run lint`, `npm run format:check`.
- `tests/art.test.js`: the art path pattern learns hyphens; every name in `KID_ART`, `PLACE_PICS`, `REWARD_PICS`, `WISH_PICS`, `GOAL_PICS`, `PLACE_ART`, `NAME_ART`, the six stat icons, six rank badges and three route markers has a file.
- Unit tests: `rankOf`, `jarFor`, `wishCheck` / `wishItem` with a picture, `goalCheck` with a picture, `parseImport` picking art by name.
- Headless smoke run (Firebase stubbed), screenshots at phone width with the switches on: sign-in pad, Pets hearts row, a landmark card and its game screen, Hero screen (ring, bars, web), a level-up, the map with a route, Treasure (shelf, goal card with jar, wish and goal forms, inbox), reward editor's picture grid, kid board savings card, library card, recipe book, Armoury tile. And one pass with every switch off to see that nothing moved except the sign-in pictures and paw prints.
- `DRAFT=1 python3 build.py` before and after, with a crop of each bridge side by side.

## Review before merge

On the diff and screenshots: no image 404s in the console, pictures crisp (pixelated, whole-number scales where the layout allows), the level number readable on all six badges, nothing shifts with the switches off, old data (emoji-only rewards, wishes and goals without `pic`) still reads right, and the draft map's `roads_draft.js` is byte-identical to today's `roads.js`.
