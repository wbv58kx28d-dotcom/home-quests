# Art requests: the real-life half (wave 3)

For the Pixel Lab session. Wave 3 is the half of the game that happens away from the screen: rewards a grown-up hands over, the wish list, goals she sets herself, the library card, the family recipe book and her active days (`docs/ROADMAP.md` 5.1 to 5.5, `docs/plans/README.md` item 8). A 7-year-old reads pictures before words, so these screens lean on art more than any other part of the game.

None of this blocks a build: each row says what the game shows until the art lands.

**Delivered 2026-12-17 (third Pixel Lab pass, `art-src/requests/pick3.py`; every take in `art-src/requests/cand/`).** Every file in sections 1 to 6 is at its path. The star jars are edits of one jar (`anim3.py`), and `jar_2` is cut from a full edit at two thirds. `art/town/kitchen.png` also covers the great kitchen workshop scene. All wired as of 2026-12-17: see "Wiring" at the end.

## Style

- Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`.
- **64×64 canvas** unless a row says otherwise, the object filling about 52 px, centred. This is the same brief as the kid board pictures in `docs/KID-MODE-ART.md`, so the two sets sit side by side.
- One clear object or a small scene a 7-year-old knows at a glance. No text, no brand names, no real characters. A tablet is a plain tablet, blocks are plain blocks.
- Warm, cheerful colours. It sits on a dark panel (`#25232a`), so no very dark outlines on dark objects.
- Sources, prompts and takes go in `art-src/requests/` (`gen.py` groups `reward`, `goal`, `book`, `cook`, `days`), like the earlier passes.

## 1. Reward pictures for the Treasure Shop (24)

**Today:** every reward shows an emoji a grown-up types (`treasure.js`, the `icon` field; 🎁 when empty). Emoji look different on every tablet and don't match the game.

**Files:** `art/reward/<name>.png`. A grown-up will pick one from a grid when they add a reward; the emoji stays as the fallback.

| # | Name | Describe it as |
|---|---|---|
| 1 | `screen` | A plain tablet with a play triangle on the screen and a little sparkle (screen time) |
| 2 | `movie` | A striped popcorn tub with a film clapper behind it (movie night) |
| 3 | `icecream` | A two-scoop ice cream cone, pink and cream |
| 4 | `sweets` | A small paper bag of wrapped sweets, one lollipop poking out |
| 5 | `pizza` | A slice of pizza with a string of cheese (pick dinner, eating out) |
| 6 | `toy` | A teddy bear sitting next to a red toy car (a toy) |
| 7 | `blocks` | A little tower of plain building bricks in three colours |
| 8 | `plush` | A round, soft plush bunny with a bow |
| 9 | `book` | A new storybook with a ribbon bow round it |
| 10 | `craft` | A craft box with scissors, a glue stick and a pom-pom (craft kit) |
| 11 | `stickers` | A sheet of star and heart stickers, one peeling up |
| 12 | `park` | A slide and a swing on a patch of grass (park trip) |
| 13 | `bike` | A child's bike with a small flag on the back (bike park) |
| 14 | `swim` | Swimming goggles on a striped towel with a splash (swimming) |
| 15 | `zoo` | A giraffe peeking over a ticket booth (zoo, a day out) |
| 16 | `sleepover` | Two sleeping bags and a torch under a blanket tent |
| 17 | `uplate` | A crescent moon wearing a nightcap beside a small clock (stay up late) |
| 18 | `playdate` | Two paper-chain children holding hands (a friend comes over) |
| 19 | `gamenight` | A game board with dice and two cards (family game night) |
| 20 | `bake` | A tray of cookies with an oven glove (baking together) |
| 21 | `music` | A small speaker with three music notes (she picks the music) |
| 22 | `choice` | A golden crown on a cushion (she chooses: dinner, the film, the game) |
| 23 | `coins` | A glass jar of coins with a paper label (pocket money) |
| 24 | `mystery` | A wrapped gift box with a big question-mark tag, drawn as a shape not a letter (surprise) |

## 2. Saving up and handing over (6)

| File | Size | What | Today the game shows |
|---|---|---|---|
| `art/reward/jar_0.png`, `jar_1.png`, `jar_2.png`, `jar_3.png` | 64×64 | A glass star jar in four fills: empty, a third, two thirds, full and glowing with the lid popping. Same jar, same place on the canvas, so the game can swap them as she saves | A plain progress bar under "Saving for" |
| `art/reward/ticket.png` | 64×64 | A golden paper ticket with a star punched in it and a torn stub edge (a reward she has bought and can use) | The reward's emoji with the word "Waiting" |
| `art/reward/handover.png` | 64×64 | A big hand passing a small gift to a small hand (the grown-up's "To hand over" card) | A text row |

## 3. The wish list and her own goals (15)

**Today:** not built. The "my own goal" picture that `docs/KID-MODE-ART.md` section C said would come later is the first row here.

| File | What |
|---|---|
| `art/kid/mygoal.png` | A little flag planted on top of a hill with a star above it: a quest she proposed herself, when she didn't pick one of the goal pictures below |
| `art/kid/wish.png` | A shooting star over a small closed gift: the "I wish for…" tile |
| `art/kid/wish-yes.png` | The same gift open with a star rising out of it: a grown-up put the wish in the shop |

Goal pictures for the picture-led "My goal" form. She taps one instead of typing. `art/kid/g-<name>.png`:

| # | Name | Describe it as |
|---|---|---|
| 1 | `g-bike` | A child's bike with the training wheels lying beside it |
| 2 | `g-swim` | A small swimmer's arm band and a float on blue water |
| 3 | `g-read` | A tall stack of storybooks with a pair of small glasses on top |
| 4 | `g-write` | A pencil writing a wavy line on lined paper |
| 5 | `g-shoes` | A sneaker with a neat bow in its laces |
| 6 | `g-music` | A small keyboard with a music book open on it |
| 7 | `g-draw` | An easel with a bright painting of a sun |
| 8 | `g-ball` | A football and a small goal net (sport) |
| 9 | `g-build` | A little wooden birdhouse with a hammer |
| 10 | `g-plant` | A seedling in a pot with a small watering can |
| 11 | `g-kind` | Two hands holding a heart (being kind, helping someone) |
| 12 | `g-brave` | A small shield with a smiling sun on it (trying something scary) |

## 4. The library card (5)

**Today:** reading is a text form (`reading.js`): book name, pages, done.

**Wired (plan 8d, behind `library`):** `libcard.png`, `stamp-book.png`, `stamp-empty.png` and `shelf.png`. `art/town/library.png` is the card's banner.

| File | Size | What |
|---|---|---|
| `art/kid/libcard.png` | 64×64 | A cream library card with a small owl crest and three empty stamp boxes, no writing |
| `art/kid/stamp-book.png` | 32×32 | A round ink stamp of an open book, one colour (deep red), a little uneven like a real stamp: a book finished |
| `art/kid/stamp-empty.png` | 32×32 | The same circle as a faint dotted outline: a stamp still to earn |
| `art/town/library.png` | 256×144 | A cosy library corner in the style of `art/town/hearth.png`: tall shelves, a reading chair, a lamp, an owl on a shelf. The banner of the library card screen |
| `art/kid/shelf.png` | 256×64 | One empty wooden bookshelf plank, front on, that tiles left to right. The game stands her finished books on it as coloured spines it draws itself |

## 5. The family recipe book (12)

**Today:** built behind `recipes` (plan 8e). **Wired:** `recipebook.png`, `helper.png`, `grownup.png` and the eight `r-*.png`. `art/town/kitchen.png` is the book's banner. Recipes will show a photo the family takes when there is one; these are for when there isn't.

| File | Size | What |
|---|---|---|
| `art/kid/recipebook.png` | 64×64 | A fat, well-used recipe book with a wooden spoon as a bookmark |
| `art/kid/helper.png` | 32×32 | A small chef's hat: marks a step she can do herself |
| `art/kid/grownup.png` | 32×32 | An oven glove: marks a step a grown-up does (hot or sharp) |
| `art/town/kitchen.png` | 256×144 | A warm family kitchen in the style of `art/town/hearth.png`: a table with a mixing bowl, a stove, hanging pans. This can double as the "great kitchen" workshop scene asked for in `docs/ART-REQUESTS-CRAFT.md` section 2, so make it once |

Dish pictures by kind, `art/kid/r-<name>.png`, 64×64:

| # | Name | Describe it as |
|---|---|---|
| 1 | `r-breakfast` | A stack of pancakes with a pat of butter and berries |
| 2 | `r-soup` | A bowl of orange soup with a swirl of cream and a bread roll |
| 3 | `r-pasta` | A bowl of spaghetti with red sauce and a basil leaf |
| 4 | `r-dinner` | A dinner plate with a roast drumstick, peas and potatoes |
| 5 | `r-sandwich` | A tall sandwich cut in two with a cocktail stick flag |
| 6 | `r-salad` | A wooden bowl of bright salad with tomato halves |
| 7 | `r-bake` | A loaf of bread and two cookies on a cooling rack |
| 8 | `r-dessert` | A slice of layer cake with a strawberry on top |

Cook mode and the shopping list (plan L2), three button icons, 32×32. **Delivered 2026-12-18 (seventh Pixel Lab pass, `later7.py`): all three are in `art/kid/`, not wired.** **Until they land:** the buttons are words only ("Read it to me", "Start 20 min timer", "Shopping list"), so nothing waits on these.

| File | Size | What |
|---|---|---|
| `art/kid/timer.png` | 32×32 | A round wind-up kitchen timer, the kind shaped like an egg or a tomato, with a tick mark on top |
| `art/kid/readaloud.png` | 32×32 | An open mouth-and-sound-waves speaker, or a small parrot mid-squawk: "read this to me" |
| `art/kid/basket.png` | 32×32 | A wicker shopping basket with a carrot and a loaf poking out |

## 6. Active days (5)

The roadmap's rule (2.5): for a kid, show days she was active and her best week, never a streak that can break. So there is no flame-that-goes-out here.

| File | Size | What |
|---|---|---|
| `art/kid/day-on.png` | 32×32 | A bright smiling sun stamp: a day she did a real-life quest |
| `art/kid/day-off.png` | 32×32 | A soft sleeping moon in grey-blue, friendly, not sad: a day off |
| `art/kid/day-today.png` | 32×32 | The sun just peeking over a hill: today, not done yet |
| `art/kid/bestweek.png` | 64×64 | A blue rosette ribbon with a sun in the middle: her best week |
| `art/kid/days-100.png` | 64×64 | A golden sun medal on a striped ribbon: a big count of active days (the game writes the number beside it) |

**Wired (plan 8f, behind `activedays`):** all five.

## 7. Plan 24: routines, songbook, thank-yous, printables (36)

**Delivered 2026-12-18 (sixth Pixel Lab pass, `art-src/requests/reallife7.py`; every take in `art-src/requests/cand/rl7/`).** All 36 are at their paths, not wired yet. The kid pictures are drawn to fill the 64×64 cell; `cert-corner` is drawn for the top-left and fills its 96×96 to the edges so the code's flips meet the border lines. For `docs/plans/24-real-life-bridges.md` (switches `routines`, `songbook`, `thanks`, `printables`). Nothing waits on these: every one has an emoji or a plain border standing in today. Same 64×64 brief as the rest of this doc unless a row says otherwise.

### 7a. Routine pictures (18)

**Today:** each tick box shows an emoji (`routines-rules.js`, `ROUTINE_ITEMS`), and the two routines show 🌅 and 🌙 on the kid board.

**Files:** `art/kid/rt-<id>.png` for the tick boxes, `art/kid/d-morning.png` and `art/kid/d-evening.png` for the two tiles.

| # | Name | Describe it as |
|---|---|---|
| 1 | `d-morning` | A smiling sun rising over a small hill, a rooster weathervane in front (the morning routine) |
| 2 | `d-evening` | A crescent moon and two stars over a cosy window with a candle in it (the evening routine) |
| 3 | `rt-bed` | A neatly made bed with a plump pillow and a patchwork quilt |
| 4 | `rt-teeth` | A toothbrush with a stripe of toothpaste and a sparkle |
| 5 | `rt-dress` | A folded shirt and trousers with a pair of socks on top |
| 6 | `rt-hair` | A wooden hairbrush and a small comb |
| 7 | `rt-breakfast` | A bowl of porridge with a spoon and a few berries |
| 8 | `rt-bag` | A child's backpack, zipped, with a strap buckle |
| 9 | `rt-shoes` | A pair of small boots side by side, laces tied |
| 10 | `rt-toys` | A toy chest with a teddy and blocks tucked neatly inside |
| 11 | `rt-table` | A plate with a fork, a knife and a cup laid out |
| 12 | `rt-plate` | A clean plate and cup stacked by a washing-up bowl |
| 13 | `rt-bath` | A wooden bathtub with bubbles and a yellow duck |
| 14 | `rt-pj` | Folded pyjamas with a moon pattern |
| 15 | `rt-basket` | A wicker laundry basket with a sleeve hanging over the edge |
| 16 | `rt-pet` | A pet's food bowl, full, with a paw print on it |
| 17 | `rt-tomorrow` | A backpack with a book and a lunch box next to it, ready for tomorrow |
| 18 | `rt-lights` | A bedside candle just snuffed, a thin curl of smoke, a sleepy moon behind |

### 7b. Songbook (5)

**Today:** 🎵, 🎶 and 🏅 for the three statuses; no picture on the block.

**Files:** `art/kid/song-<name>.png`.

| # | Name | Describe it as |
|---|---|---|
| 19 | `song-book` | An open songbook with a ribbon marker and notes drifting up from the page (the block's picture) |
| 20 | `song-learn` | A single music note with a small sprout leaf (learning) |
| 21 | `song-can` | Two joined music notes with a sparkle (can play it) |
| 22 | `song-perf` | A gold medal with a music note on it and a red ribbon (performed) |
| 23 | `song-practise` | A little wooden metronome mid-swing (the kid board's practise row) |

### 7c. Thank-you tokens (7)

**Today:** 💌 for the token and five emoji for "what for".

**Files:** `art/kid/thank-<name>.png`.

| # | Name | Describe it as |
|---|---|---|
| 24 | `thank` | A sealed letter with a red heart wax seal (the token) |
| 25 | `thank-given` | The same letter open, a small heart floating out (given today) |
| 26 | `thank-help` | Two hands, one big and one small, shaking (for helping me) |
| 27 | `thank-kind` | A glowing golden heart held in two cupped hands (for being kind) |
| 28 | `thank-play` | A die and two game pieces (for playing with me) |
| 29 | `thank-meal` | A steaming bowl of stew with a spoon (for a yummy meal) |
| 30 | `thank-work` | A flexed arm with a rolled-up sleeve and a sparkle (for working hard) |

### 7d. Printables (6)

**Today:** the sheets use plain double and dashed borders. These print on white paper, so draw them for a **white** background: dark outlines are fine here, and keep large areas light to save ink.

**Files:** `art/print/<name>.png`.

| # | Name | Size | Describe it as |
|---|---|---|---|
| 31 | `cert-corner` | 96×96 | One ornate corner of a certificate border: a gold scroll curl with a small laurel leaf, for the top-left corner (the code flips it for the other three) |
| 32 | `cert-seal` | 96×96 | A round gold seal with a star in the middle and two red ribbon tails |
| 33 | `cert-banner` | 256×64 | A wide parchment ribbon banner, empty, to sit behind the title |
| 34 | `coupon-star` | 48×48 | A bold five-pointed gold star with a dark outline (the coupon's price mark) |
| 35 | `quest-scroll` | 96×96 | A rolled-out quest scroll with a quill beside it (the quest card's corner picture) |
| 36 | `chart-sun-moon` | 96×48 | A sun on the left and a moon on the right joined by a dotted arc (the routine chart's header) |

## 8. Plan 26: lessons (5)

**Delivered 2026-12-18 (`art-src/requests/reallife7.py`; takes in `cand/rl7/`): all five are in `art/kid/`, not wired.** For the `lessons` switch (`docs/plans/26-lessons.md`). An emoji stands in for each until these arrive. Same style as the routine pictures in section 7: 64×64, transparent background, one clear object, readable at 48 px on the kid board.

| File | What it shows |
|---|---|
| `art/kid/lesson-math.png` | A wooden abacus with a few bright beads pushed across, a small chalk "+" beside it |
| `art/kid/lesson-spell.png` | Three wooden letter blocks in a row (A, B, C), slightly tumbled |
| `art/kid/lesson-read.png` | An open storybook with a magnifying glass resting on the page |
| `art/kid/lesson-pass.png` | A round gold medal with a tick on it, on a short blue ribbon |
| `art/kid/lesson-retry.png` | A friendly owl in a scholar's cap holding up one wing, as if to say "once more" |

Wiring when delivered: add the three subject names to `KID_ART` in `kid.js` and use them for `SUBJECTS[k].icon` rows in `lessons.js`; the medal and the owl go on the result step of the lesson box.

## 9. Plan 36: good-day dailies (18)

**Requested 2026-12-19.** For `docs/plans/36-good-day-dailies.md` (switch `goodday`). Nothing waits on these: each tick box shows its emoji (`routines-rules.js`, `GOOD_ITEMS`) and each list its emoji tile. Same 64×64 brief as section 7.

**Files:** `art/kid/d-<list>.png` for the five list tiles, `art/kid/rt-<id>.png` for the tick boxes. **Wiring:** take the delivered ids out of the "no picture yet" test in `routinePic` (`routines-rules.js`) and add the list ids to `KID_ART` in `kid.js`.

| # | Name | Describe it as |
|---|---|---|
| 1 | `d-body` | A red apple, a water bottle and a small green leaf together (Healthy body) |
| 2 | `d-mind` | Two speech bubbles, one with a heart and one with a star in it (Share your day) |
| 3 | `d-self` | A steaming mug on a windowsill in morning sun (Take care of you) |
| 4 | `d-family` | A grown-up's hand and a child's hand holding, a small heart above (Family time) |
| 5 | `d-home` | A tidy cottage door with a broom leaning by it and a checklist pinned up (Home and head) |
| 6 | `rt-water` | A child's water bottle, full, with a drop beside it |
| 7 | `rt-fruit` | An apple and a carrot side by side |
| 8 | `rt-hands` | Two small hands under a tap with soap bubbles |
| 9 | `rt-highlow` | A sun and a little rain cloud side by side (best and hardest part of the day) |
| 10 | `rt-grateful` | A small gift box with a heart tag |
| 11 | `rt-water2` | Two tall water bottles side by side |
| 12 | `rt-daylight` | A sun over a garden path |
| 13 | `rt-sleep` | A pillow with a sleeping cap and a crescent moon |
| 14 | `rt-oneone` | A grown-up and a child sitting together reading or playing a game, seen from behind |
| 15 | `rt-meal` | A dinner table with plates, a phone turned face down at the edge |
| 16 | `rt-reset` | A broom, a dustpan and a neat stack of folded cloths |
| 17 | `rt-priority` | A target with an arrow in the bullseye |
| 18 | `rt-plan` | A notebook open to a checklist with a pencil |

## 10. Active play timer (2026-12-23)

For `docs/plans/75-active-play.md` (switch `playtime`). Built; stand-ins cover both, so nothing waits on them. 64×64, transparent, the same style as `art/kid/g-bike.png` and `art/kid/g-ball.png`, which sit beside them.

| # | Name | Describe it as |
|---|---|---|
| 1 | `play-park` | A small playground: a red slide and a swing on green grass |
| 2 | `play-dance` | A child's dancing shoes mid-step with two music notes and a sparkle |

**Files:** `art/kid/play-park.png`, `art/kid/play-dance.png`. **Wiring:** change the two paths in `PLAYS` (`playtime-rules.js`).

## Wiring (done 2026-12-17, `docs/plans/12-wire-delivered-art.md`)

- Rewards: a picture grid in the reward editor saves `pic` beside `icon`; `treasure.js` and the kid board show `art/reward/<pic>.png` when it is set, the emoji when not. The names are `REWARD_PICS` in `rules.js`.
- Savings goal: the jar swaps by the goal's percent (`jarFor` in `rules.js`). The ticket marks a bought reward that is waiting; the hand-over picture heads the grown-ups' inbox.
- Wishes: twelve of the reward pictures to pick from (`WISH_PICS`); the wish keeps its picture on the shelf.
- Goals: the twelve `g-*` pictures lead the "My goal" form (`GOAL_PICS`: picture, words, kind); `mygoal` is "something else".
- A new picture needs its name in the matching list; `tests/art.test.js` checks every name has a file.
