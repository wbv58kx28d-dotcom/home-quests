# 23. A home of her own: buy a cottage, furnish it, make it bigger

**State: all built, H1 to H4 on 2026-12-19 and H5 on 2026-12-21.** H1 to H3: the Land office, the cottage and all six rooms with their spots, the bought and crafted furniture, the Me tab card, the Test lab and Admin cards. H4: every keepsake and earned piece in the tables below, the trophy on a plaque, armour on a stand and the reward frames. H5: the pet at home, and visiting from the Family list. Everything is behind the `home` switch, off by default. The save is `state.home` at STATE_V 17 (15 is the storybook's, 16 the seasons'); H4 adds keys inside it (`ks`, `n`, `fr`) and `state.read.all`, so no version bump. The windowsill spot is measured per room (`ROOMS[].sill`); piece prices scale with one setting, `homePricePct`.

**Prices, 2026-12-20:** Josh found the bought furniture too cheap for something that opens at level 20, so every bought piece is 2.5 times the price in the tables below, rounded to 5 (10 is now 25, 40 is 100, the pond 150). The cottage, the rooms and the crafting fees are unchanged. `homePricePct` in Admin still scales them all.

How H4 was built, where it differs from the plan below: a finished goal is worked out from the save (goal quests she has finished: `state.accepted` that are in `state.fin`), so there is no `goalDone` event and goals finished before H4 count. Reward frames come from a new `claim` event (treasure.js, when a reward is handed over); Stars that land through a grown-up's check come in through a new `starsIn` event. The routine chart counts days with a finished morning or evening routine in `state.home.n.rt`. The medal board counts a subject once she is on rung 5 or higher of its ladder (`homeMedalRungs`), wherever she started. Keepsakes earned before the cottage is bought arrive together when it is bought; the counted ones (wins, Stars, routine days) start at the cottage. What she has earned is kept in `state.home.ks` and never shrinks. Taking a plaque away gives its monster part back.

How H5 was built: a hatched companion stands on its basket (`pet_bed`), in whichever room or garden that is in; with no basket it is by the main room's door. A find that hasn't hatched isn't shown. "Visit" is a row under each hero on the Family list who has a cottage. It opens the same screen from a tidied copy of their save (`visitHome()`), with their hero, their pet, their plants and trophies, and nothing to tap but the rooms. A visit writes nothing. No save key, no `STATE_V` change.

Asked for by Josh on 2026-12-17: "the ability to buy a house and add furniture, decorations, and expand it over time. This is a classic RPG mechanic."

## Checked again on 2026-12-19

- H1 to H3 were built the same day (PR 133); `state.home` is `STATE_V` 17.
- All 79 pictures are in `art/home/`, so H1 can use the real art from the start; no stand-ins needed.
- Built after this plan: lessons, paths, the songbook, routines and reading by the minute. Josh decided on 2026-12-19 that each gives a keepsake for a big milestone; see "More keepsakes" below. H1 to H3 don't depend on it.

## Decided by Josh

| Question | Answer (2026-12-17) |
|---|---|
| How it ties to real life | **Gold builds it, real life fills it.** Gold and crafting pay for the cottage, rooms and furniture. Keepsakes come only from real life. No real-life goal is needed for an expansion. |
| Whose home | **One home per hero.** The family can visit each other's homes, read-only. |
| Arranging | **Fixed spots.** She taps a spot and picks a piece that fits. No dragging, no grid. |
| The room view | **Isometric.** Josh compared a straight-on first check with an isometric trial (`art-src/home/iso-trial/compare.png`) and picked isometric: it looks better and the furniture sits properly in the room. The art request was rewritten for it (`docs/ART-REQUESTS-HOME.md`). |
| Where a kid opens it | **A "My home" button on the Me tab**, from anywhere. Buying the cottage and adding rooms happens at the **Land office in Hearthstead**. The kid tab bar stays at five. |
| When | **Build now that the view is picked**, in phases, switch off by default, so it can be on for the playtest if Josh wants. |
| When she can buy it | **Level 20**, not right away. The first weeks are for the rest of the game, and art that is needed sooner comes first. |

**Opens at level 10 (Josh, 2026-12-22).** Levels are slower now (plans 41 and 43), so the cottage moved from level 20 to **level 10**, about two weeks in for a regular kid instead of about six, and the "for sale" card from level 18 to level 8. The plant shelf comes with it. The later rooms are re-spaced to follow it: **18, 28, 36, 44 and 54** (they were 28, 36, 42, 48 and 54), so the kitchen is about three weeks after the cottage and not nine. Every price is unchanged. By level 10 a hero has earned roughly 800 gold from quests, so the 150 is in reach. The Admin level numbers were renamed `roomLv1` to `roomLv6` and `cottageTeaseLv`: Admin saves every setting at once, so the old names hold the old levels in a family's saved settings.

## A name first: `home`, not `house`

`house` is taken: `house.js`, `house.css`, `house-rules.js`, the `house/{questId}` collection and the `houseboard` switch are the shared Household board (plan 22). Player housing is **`home`** everywhere: switch `home`, `home.js`, `home.css`, `home-rules.js`, `state.home`, `art/home/`, view id `home`. On screen it is "My home".

## What she sees

1. Nothing about the home shows at first. At level 8 the Me tab gains a small card: a picture of a cottage and "A cottage is for sale in Hearthstead. Level 10, 150 gold." It gives her something to save for.
2. At level 10 (about two weeks of regular play) she walks to Hearthstead, opens the **Land office** and buys the cottage. It comes with a plain bed and a candle, so the room is never empty.
3. "My home" on the Me tab now opens her home: the picture of the house from outside, a row of rooms, and the room itself with its **spots**. An empty spot is a soft dashed outline. She taps a spot and a picker shows the pieces she owns that fit it, plus "take it away".
4. She gets pieces three ways: **buys** the plain ones at the Land office, **crafts** the nicer ones at the workshops, and **earns keepsakes** from real life.
5. Over the year the Land office offers the next room when she reaches its level. The picture of the house from outside grows with it.
6. Her companion pet is at home. The family can look at each other's homes from the Family list.

## The catalogue

Every piece is one of the files in `docs/ART-REQUESTS-HOME.md`; the piece id is the file name without `.png`. Each has a **kind** that says which spots take it:

| Kind | Goes on | Pieces |
|---|---|---|
| `floor` | A floor spot big enough for it (see sizes below) | Beds, tables, chairs, shelves, chests, stove, racks, cushions, floor decorations, her bookshelf, pet things |
| `rug` | The room's rug spot | `rug_plain`, `rug_woven` |
| `wall` | A wall spot | Pictures, wall shelves, tapestry, banner, mirror, frames, plaque, herbs |
| `top` | A top spot (on a table, desk, shelf or wall shelf, or the windowsill) | Candle, plant, lamps, bowls, pie, dish, cup, small decorations |
| `garden` | A garden spot | The `g_*` pieces except the pond; pet things too |
| `pond` | The garden's pond spot | `g_pond` |

A floor piece also has a **size**, from its footprint in the art request: `small` (1 × 1 tile), `side` (2 × 1, stands against a wall), `mid` (2 × 2, the tables) or `bed` (2 × 4). A floor spot says the biggest size it takes.

Pieces that hold others (`table_plain`, `table_oak`, `desk`, `shelf_plain`, `wall_shelf`) each carry one top spot. Taking a holder away puts what was on it back in her things.

She can own up to 4 of any bought or crafted piece. There is no selling back.

### Bought at the Land office (gold)

| Piece | Gold | | Piece | Gold |
|---|---|---|---|---|
| `bed_plain` | 40 (one free with the cottage) | | `rug_plain` | 20 |
| `table_plain` | 30 | | `candle` | 10 (one free with the cottage) |
| `chair_plain` | 20 | | `plant_pot` | 10 |
| `stool` | 10 | | `wall_picture` | 25 |
| `shelf_plain` | 35 | | `wall_shelf` | 25 |
| `chest_plain` | 30 | | | |

Once she has the garden: `g_flowers` 25, `g_veg` 30, `g_lamp` 30, `g_scarecrow` 35, `g_bench` 40, `g_birdbath` 40, `g_tree` 50, `g_pond` 60.

While `pets` is on: `pet_bowl` 10, `pet_toy` 15, `pet_bed` 30.

### Crafted at the workshops (materials and a gold fee)

Recipes in `CRAFT`'s shape, added when the game starts (see "Where it lives"). Tier 1 is known from the start and can be made in Hearthstead. Tiers 2 and 3 follow the rules gear recipes already have: taught by a real-life boss step in the workshop's skill (or bought), need skill 20 and 45, and are made in the workshop's speciality town. So real practice opens the nicer furniture.

| Workshop | Piece | Tier | Materials | Gold |
|---|---|---|---|---|
| Sawmill | `plaque` | 1 | 1 plank | 10 |
| | `armour_stand` | 1 | 2 planks | 20 |
| | `toy_chest` | 1 | 2 planks | 20 |
| | `desk` | 1 | 3 planks | 25 |
| | `table_oak` | 1 | 4 planks | 25 |
| | `rocking_chair` | 2 | 3 planks, 1 leather | 50 |
| | `bookcase` | 2 | 5 planks | 60 |
| | `wardrobe` | 2 | 6 planks | 70 |
| | `bed_carved` | 3 | 6 planks, 2 leather | 120 |
| Tailor | `cushions` | 1 | 1 leather, 1 herb | 15 |
| | `banner` | 1 | 1 leather, 1 herb | 20 |
| | `rug_woven` | 1 | 2 hide, 2 herbs | 25 |
| | `armchair` | 2 | 2 leather, 2 planks | 60 |
| | `tapestry` | 2 | 2 leather, 1 crystal | 70 |
| Forge | `lantern_iron` | 1 | 1 ingot | 15 |
| | `candelabra` | 1 | 2 ingots | 25 |
| | `weapon_rack` | 2 | 3 planks, 2 ingots | 60 |
| | `stove` | 2 | 5 ingots | 80 |
| Glassworks | `fishbowl` | 1 | 1 crystal, 1 fish | 20 |
| | `lamp_glass` | 1 | 2 crystal | 25 |
| | `mirror` | 2 | 2 crystal, 1 ingot | 60 |
| | `window_stained` | 3 | 3 crystal, 1 star crystal | 120 |
| Kitchen | `fruit_bowl` | 1 | 1 grain, 1 plank | 10 |
| | `pie` | 1 | 2 grain, 1 herb | 10 |
| Herbalist | `herb_bundle` | 1 | 3 herbs | 10 |
| | `potion_shelf` | 2 | 3 herbs, 1 plank, 1 crystal | 50 |

The art request files the last two under "Alchemy"; the game's workshop is the Herbalist.

### Earned in the game (never bought)

| Piece | How |
|---|---|
| `deco_<region>` (7) | Finishing that region's story (`storyDone`). Worked out from the story save, so stories finished before the home was bought count. |
| A trophy on a `plaque` | She places a plaque, then picks a monster part from her pack (`p_<monster>`). It uses up one part and the plaque shows that monster's icon. |
| Armour on an `armour_stand` | She places a stand, then picks a region's set she owns a chest piece of. Nothing is used up; the stand shows that chest icon. |
| `trophy_cup` | Her 25th battle win, counted from when the home is bought. |

### Keepsakes from real life (never bought, never crafted)

These are the point of the home. Each appears with a toast ("A keepsake for your home!") and waits in her things until she places it.

| Keepsake | Earned by | Rule |
|---|---|---|
| Her bookshelf (`books_1`, `_2`, `_3`) | Finishing real books (library card, plan 8d) | One small bookshelf of her own that fills up, worked out from her finished books: hers at 1 book (`books_1`), half full at 4 (`books_2`), full at 10 (`books_3`). |
| `family_dish` | Cooking a real recipe for the family (recipe book, plan 8e) | She has it once she has cooked anything. Worked out from `state.cooked`. |
| `ribbon_frame` | Finishing a goal she proposed (plan 8c) | One per finished goal, up to 4. |
| `reward_frame` | Claiming a real reward she saved Stars for | One per claim, up to 6; each shows that reward's picture inside the frame. |
| The windowsill plant (`sill_plant_1` to `_4`) | Active days (plan 8f) | One plant that grows with the days she has played in all: 1, 10, 30, 60. It never shrinks and it is not a streak. |
| `star_shelf` | Stars earned | Hers after 25 Stars earned from real-life quests, counted from when the home is bought. |

### More keepsakes, added 2026-12-19 (Josh: "one for each big milestone")

Lessons, paths, the songbook, routines and reading by the minute were built after this plan. Each gives one keepsake line, for a big milestone only, so the rooms don't flood. The numbers are starting picks and belong in `settingDefaults()`.

| Keepsake | Earned by | Rule |
|---|---|---|
| The medal board (`lesson_medals_1` to `_3`) | Lessons (plan 26) | One board that fills: a medal for each subject (math, spelling, reading) once she has moved up 5 skills on its ladder. Worked out from `state.lessons`. |
| A path banner (`path_banner_knight`, `_ranger`, `_mage`) | Paths (plan 28) | The banner of a class once she finishes its first chapter (the level 10 key). Worked out from `state.paths`. Up to three, one per class. |
| `music_stand` | The songbook (plan 24) | Hers once she has performed a song. Worked out from `state.songs`. |
| `routine_chart` | Routines (plan 24) | After 20 days with a finished morning or evening routine. Needs a count: add `state.home.rt` and count from when H4 is built, unless the log already gives it. |
| `reading_lamp` | Reading by the minute (plan 25) | After 600 reading minutes in all (about 10 hours). `state.read` holds only the minutes banked toward the next Star, so H4 adds a running total (`state.read.all`, a key inside `read`, no version bump). |

- Nine new pictures, asked for in `docs/ART-REQUESTS-HOME.md` section 4b. Until they land the game shows the nearest delivered piece (`trophy_cup`, `ribbon_frame`).
- These are part of H4. Like every keepsake, each needs its own switch on (`lessons`, `paths`, `songbook`, `routines`, `readtime`), pays nothing and gates nothing.

- Books, the dish, the plant and the region decorations are **worked out from what the save already holds**, so nothing can be lost and everything she did before buying the home counts.
- Goals and claims live in Firestore, not in her save, so the home counts them itself as they happen, through two new events (see "Where it lives"). Those start counting when this is built.
- The home never pays Stars and nothing in it costs Stars. Nothing in the home gates a real-life quest.

## Rooms, levels and prices

Six steps over the year, bought in order at the Land office. The levels are **hero levels as she sees them**, checked against her level on the live curve (not content levels, so the first one can be exactly 10).

| Step | What she gets | Level | Gold | Picture from outside | About when |
|---|---|---|---|---|---|
| 1 | The cottage: `room_main` | 10 | 150 | `home_1` | Week 2 |
| 2 | The kitchen: `room_kitchen` | 18 | 200 | `home_2` | Week 5 |
| 3 | The bedroom upstairs: `room_bed` | 28 | 300 | `home_3` | Week 11 |
| 4 | The garden: `garden` | 36 | 200 | `home_3` | Week 18 |
| 5 | The study: `room_study` | 44 | 400 | `home_3` | Week 26 |
| 6 | The tower room: `room_tower` | 54 | 600 | `home_4` | Week 41 |

- The card on the Me tab appears two levels before step 1 (`cottageTeaseLv`, 8).
- `home_3` already shows a fenced plot. Step 3 builds the fence; step 4 makes the garden hers to plant. No new picture is needed.
- Step 6 opens with Starfall Peaks, so the last region and the last room arrive together.
- A yearly update can add a wing the same way: one more row here, one more backdrop.

### Does the gold add up?

A year of regular play is 33,000 XP, and every 5 XP pays 1 gold: about **6,600 gold** from quests, with battle and market gold on top.

| | Gold |
|---|---|
| All six steps | 1,850 |
| One of every bought piece | about 620 |
| Every crafting fee, once | about 1,075 |
| **Everything in the home, once** | **about 3,550** |

So a complete home is about half of a year's quest gold, which leaves room for gear, perks and crafting. By level 10 she has earned about 800 gold in all, so the cottage is affordable the day it opens if she has saved a little, and each later step is a real saving-up but never out of reach. None of this has been played. **Every price and level is a starting value in `settingDefaults()`** (trap 6) and the playtest will move them.

## Rooms and spots (isometric)

Every backdrop is 384×216 and built on one **room box** (set in the art request): a floor diamond 8 tiles along the right-hand wall and 6 along the left-hand wall, a tile being a 32×16 diamond; walls 88 px tall; the door at the near end of the left wall; the window in the right wall over tiles 5 to 7. Because the box is the same in every room, **one spot layout serves all five rooms**, and the garden uses the same diamond.

Positions are in tiles: `x` runs along the right-hand wall from the back corner (0 to 8), `y` along the left-hand wall (0 to 6). On screen a point is at `(192 + (x − y) × 16, 96 + (x + y) × 8)` less its height, with the floor's back corner at (192, 96); check that corner against the delivered `room_main.png` and set it once in `ROOMS`.

| Spot | Tiles | Takes | Notes |
|---|---|---|---|
| `f1` | x 0 to 4, y 0 to 2 | up to `bed` | The back corner, against the left wall. Where the bed goes |
| `f2` | x 0 to 1, y 2.5 to 4.5 | up to `side` | Against the left wall, before the door |
| `f3` | x 4.5 to 6.5, y 0 to 1 | up to `side`, **mirrored** | Against the right wall. A tall piece here stands in front of the window; that is allowed |
| `f4` | x 5 to 7, y 2.5 to 4.5 | up to `mid` | Out in the room. Where a table goes |
| `f5` | x 3.7 to 4.7, y 3 to 4 | `small` | Beside `f4`: a chair for the table |
| `f6` | x 6.8 to 7.8, y 4.8 to 5.8 | `small`, mirrored | The front corner |
| `rug` | x 2 to 5, y 2 to 5 | `rug` | Drawn first, under everything |
| `w1` | Left wall, y 0.5 to 2, centre 56 px up | `wall` | Over the bed |
| `w2` | Left wall, y 2.7 to 4.2, centre 56 px up | `wall` | |
| `w3` | Right wall, x 1.5 to 3, centre 56 px up | `wall`, mirrored | |
| `sill` | The window's sill | `top` | |

| Room | Floor spots | Rug | Wall | Sill |
|---|---|---|---|---|
| `room_main`, `room_kitchen`, `room_study` | all six | 1 | 3 | 1 |
| `room_bed`, `room_tower` | all six | 1 | `w1`, `w2` only (the beam slopes; the tower wall is rough stone) | 1 |
| `garden` | `f1` to `f6` as garden spots (`f1` takes one piece, centred) | the pond spot, in the rug's place | 0 | 0 |

- **Mirroring.** Every piece is drawn once, for the left wall. A mirrored spot flips the picture left to right (CSS `scaleX(-1)`), which is exactly what the same piece looks like against the right wall. A holder's top spot flips with it.
- **Draw order** is fixed in the data, back to front: backdrop, rug, wall pieces, then `f1`, `f3`, `f2`, `f4`, `f5`, `f6`, each followed by what sits on it, then the pet and the hero. Nothing has to be sorted while drawing because the spots never move.
- **Icons on the plaque and in the reward frame** are slanted to the wall with a vertical shear (`skewY` of 26.57°, the other way when mirrored) and `image-rendering: pixelated`, which is how pixel art puts a flat picture on an isometric wall.
- **Her hero** stands near the front of the floor (about x 5, y 5), the same sprite the rest of the game draws. The isometric trial showed it sits well.
- A soft shadow (a flat dark diamond) is drawn under each floor piece.
- The numbers above are starting positions. When the art lands they are checked by eye in the Test lab against each backdrop, and each holder's top spot is measured from its delivered picture. Data edits only.
- The room scales to the screen's width as one picture, in whole multiples where the screen allows so the pixels stay crisp.
- Under the picture the room is also a list of real buttons, one per spot, each with a spoken label ("By the left wall: plain shelf"), so it works with a keyboard and a screen reader, not only by touch. On the picture, an empty spot is a soft dashed diamond (or a dashed slanted square on a wall).

## Screens

- **Me tab card (kid) and Character tab button (grown-up):** nothing before level 8; then the "for sale" teaser until she buys. After, "My home" with the outside picture.
- **My home** (`addView('home', 'My home')`, no nav link of its own, like the Armoury): the outside picture, room buttons (rooms she doesn't have yet show a lock and their level), the room, and under it "New for your home": keepsakes and pieces not yet placed. Uses the kid-mode classes; tested as a kid hero with every switch on (trap 9).
- **The picker** (a sheet): pieces she owns that fit the tapped spot, as half-size icons with a count, and "Take it away". A plaque or armour stand asks one more question (which monster, which set).
- **Land office** (Hearthstead only; `SHOPS.landoffice`, `kind: 'home'`, `flag: 'home'`, sheet drawn by `home.js` through `shopExtra`, the way the Stable is): the next step with its price and level, and the furniture for sale. Banner `art/town/landoffice.png`, sign `art/icons/home.png`.
- **Workshops:** home recipes show on the workshop sheets like any recipe, under a "For your home" heading, only while `home` is on and she owns the cottage.
- **Family list (H5):** "Visit" under each hero who has a home (`memberExtra`). Opens the same screen read-only, with their name on it.
- **Test lab card:** give the cottage, jump a step, give every piece, give each keepsake, clear the home.
- **"How it works" page:** a short "My home" section for parents: what costs gold, what comes from real life, that no Stars are involved.

## Where it lives

- **`home-rules.js`** (pure, tested): `PIECES`, `ROOMS`, `STEPS`, `HOME_DEFAULTS`; `homeRecipes(workshops)`; `fits(piece, spot)`; `spotsOf(home)` (room spots plus the spots of placed holders); `place()`, `takeAway()` (returns a holder's contents to her things); `canBuyStep()`, `buyStep()`, `canBuyPiece()`, `buyPiece()`; `keepsakes(state)` (the worked-out ones); `freeCount(home, id)` (owned minus placed).
- **`home.js`**: `feature('home', …)`, `stateDefaults`, `settingDefaults`, the view, the picker, the Land office sheet, the Me tab card, listeners, the Test lab card. **`home.css`**.
- **`shop.js`** (stream E's file, a few lines): the `SHOPS.landoffice` entry and its keeper's name in Hearthstead only.
- **`craft.js` / `craft-rules.js`** (a few lines): a recipe marked `kind: 'home'` is made like any other but its output is not put in the pack or the gear list; `home.js` listens for `craft` and adds the piece. Such recipes are hidden while `home` is off. The recipes are merged into `CRAFT` at start, the way `sets.js` does it.
- **`treasure.js`** (a few lines): two new events, listed in `core.js`'s event comment: `claim {item, pic}` when a hero's own reward is handed over or claimed, and `goalDone {id}` when a goal she proposed is finished. If the build finds either already has a usable hook, use that instead.
- **`kid.js`, `hero.js`** (a line each): the Me tab card and the Character tab button come from `home.js` through whatever hook those tabs offer; if there is none, add one rather than importing across.
- **`app.js`**: import and `init()` (stream B's line). **`sw.js`**: add `art/home/` and the new modules to what the installable app keeps.
- Use other modules' exports only inside functions and `init()` (trap 4).

## The save

One new key, registered with `stateDefaults()`; raise `STATE_V` by one in the H1 PR (it is 10 today; check again at build time):

```js
home: {
  t: 0,            // steps bought, 0 to 6
  own: {},         // {pieceId: count}: bought, crafted, trophy cup, pet things
  put: {},         // {spotId: pieceId}; 'plaque:<monster>' and 'armour_stand:<region>' carry their pick
  fr: [],          // reward frames: the picture of each claimed reward, at most 6
  n: {},           // small tallies: {win, star, goal}
}
```

- Spot ids are short and stable: room letter and spot (`m.f2`, `k.w1`, `g.rug`), and `m.f2.t` for a holder's top spot.
- It is bounded: 60 room spots, a fixed catalogue. Books, the dish, the plant and region decorations are not stored at all.
- Furniture is **not** in `ITEMS` or `state.inv`.
- No new Firestore collection and no rules change in any phase. Visiting reads the other hero's save the way pets P6 reads their pet.

## Phases

Each is its own PR behind `home`, with stand-in pictures where art hasn't landed (an existing icon on a plain diamond), so art never blocks code.

| Phase | What | Needs |
|---|---|---|
| **H1** | The save key, the Land office, buying the cottage, `room_main` with its spots (mirroring, draw order) and the picker, the bought furniture, the Me tab card, the Test lab card. | `shop.js` and `app.js` lines. The five trial pictures are enough art to start |
| **H2** | Crafted furniture: the 26 recipes, the `kind: 'home'` output, holders with their top spots. | `craft` on; H1 |
| **H3** | Steps 2 to 6: the other rooms, the garden and its pieces, the outside picture growing, locked rooms shown with their level. | H1 |
| **H4** | Keepsakes, region decorations, trophies, the armour stand, the cup; the two new events; the "New for your home" shelf. | H1. Each keepsake needs its own switch on (`library`, `recipes`, `kidgoals`, `story`) and simply doesn't appear otherwise |
| **H5** | The pet at home (on its bed if she has one, by the door if not); visiting from the Family list. | `pets`; H1 |

H2 and H3 don't depend on each other and can be built in either order. After each build: a review pass, then the art wiring (check that each piece's lowest corner touches the bottom edge, half-size icon check, setting the holder top spots and the sill from the delivered pictures).

## Left out

- **No bonuses from furniture.** A "well rested" perk would touch balance; it waits for the playtest and Josh's OK.
- **No dragging, no free grid, no turning a piece by hand** (a spot decides which way it faces).
- **No selling back, no trading between heroes, no gifts of furniture.**
- **No second home.** One home, in Hearthstead.
- **No colour variants yet** (a blue bed by mask, as armour does): later, no new art needed.
- Seasonal decorations and a yearly new wing: later.

## Checks

- `tests/home.test.js`: every piece has a kind and a file name from the art request; every recipe's workshop and materials exist; `fits()` for each kind and size; a mirrored spot; the tile-to-screen sum; holders add and remove their spots and return their contents; buying a step checks level, gold and order; the six steps' prices add up to the table; `keepsakes()` at each threshold (0, 1, 4, 10 books; 0, 1, 10, 30, 60 days; cooked or not; each region's story); owned minus placed never goes below zero; a save without `home` loads with the defaults.
- Smoke (`smoke-harness`, a new script): as a kid hero with every switch on, see no card at level 7, the teaser at 8, jump to level 10, buy the cottage in Hearthstead, place the bed, buy and place a table, put the candle on it, take the table away and see the candle return; craft a piece and place it; buy step 2 and switch rooms; finish a book in the Test lab and see the book row arrive; reload and see it all still there.
- Buying a step is refused below its level and the Land office sign is hidden below the teaser level.
- Screens checked on a phone, the kid tablet and a PC with the `ui-pass` tool.
- `npm test`, lint, format.
