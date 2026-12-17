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

Cook mode and the shopping list (plan L2), three button icons, 32×32. **Until they land:** the buttons are words only ("Read it to me", "Start 20 min timer", "Shopping list"), so nothing waits on these.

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

## Wiring (done 2026-12-17, `docs/plans/12-wire-delivered-art.md`)

- Rewards: a picture grid in the reward editor saves `pic` beside `icon`; `treasure.js` and the kid board show `art/reward/<pic>.png` when it is set, the emoji when not. The names are `REWARD_PICS` in `rules.js`.
- Savings goal: the jar swaps by the goal's percent (`jarFor` in `rules.js`). The ticket marks a bought reward that is waiting; the hand-over picture heads the grown-ups' inbox.
- Wishes: twelve of the reward pictures to pick from (`WISH_PICS`); the wish keeps its picture on the shelf.
- Goals: the twelve `g-*` pictures lead the "My goal" form (`GOAL_PICS`: picture, words, kind); `mygoal` is "something else".
- A new picture needs its name in the matching list; `tests/art.test.js` checks every name has a file.
