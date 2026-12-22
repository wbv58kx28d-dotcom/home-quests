# 39. The plant shelf: pots, seeds and plants that grow with the days

**State: N1 and N2 built (2026-12-20), with the delivered art; N3 is not.** Built: the shelf (one for each indoor room, three pots), four pots (clay and painted for gold, carved at the sawmill, glazed at the glassworks), all the kinds but the heartwood tree (seven common and nine uncommon seeds at the Land office, the three big house plants at the Crossroads Keep market, wild seeds while gathering), planting, growing through the four sizes, the watering daily (and the real-plant tick in Admin), thirsty, sick and shrinking, days nobody plays not counting, making up missed days, plant food and tonic made at a workshop ("For your plants"), picking from a plant at its best, the plant book with where each seed comes from, Admin numbers and the Test lab card. The pictures are the delivered ones; `art-src/plants/droop.py` makes the thirsty and sick copies and the tinted fallen leaves into `art/plants/dry/` (run it again when a plant picture changes; check sheet `art-src/plants/droop-check.png`). Where the build differs from the plan below: dry days are counted in the save (`d` on each plant, counted up to `pl.day` when the game draws) rather than worked out fresh; the game-only daily waters with one tap from the board instead of opening the shelf; growth is whole days and plant food adds one more day, once a day for each plant; the drooped copies are single files, not an atlas; the two made pots have no recipe to learn, they are rows in the workshop like plant food. **My plants** (2026-12-20, Josh: the plants are "a true full feature of its own", the shelf in the home is the flavour): a screen of its own, `#plants`, opened from a card on the Me tab and from My home. It shows every shelf straight on, nothing but the plants on a board, a row for each shelf; tap a plant to see how far along it is and to feed, cure, pick or clear it, tap an empty place to plant. The watering button, missed days, plant food, tonic, seeds and pots in hand and the plant book are all there; the My home card keeps only a strip of the plants and the way in. The wall and board are drawn by the page for now. **The intro** (2026-12-20, Josh): a hero with a cottage sees My plants on the Me tab straight away. Its first visit is three small cards (plants grow a day for each watered day; forget and they droop but never die; pick your first seed) ending in a choice of succulent, snake plant or sunflower. Her pick comes with a free first shelf, put by a wall of her home, and a clay pot, and is planted for her. This replaces the clay pot and daisy seed that used to come with the first bought shelf; a hero who already had those skips the intro. **Prices** (2026-12-20, Josh: "a bit low especially since homes don't unlock until level 20"): everything bought for the plants is 2.5 times the numbers in the tables below. Seeds 25 (common), 100 (uncommon), 300 (the three at the market); clay pot 25, painted pot 50; a further shelf 100 (the first is free with the intro). The workshop fees for plant food, tonic and the made pots, and the gold to make up a missed day, are unchanged. A regular kid earns about 46 quest gold a day. Left for N3: plant book rewards, moving a bloomed plant into the home, the garden planter and the heartwood tree, and the four small home pieces waiting in `art-src/plants/home/`. An add-on to the home (`docs/plans/23-home.md`), behind its own switch `nursery`, off by default, which needs `home`.

Asked for by Josh on 2026-12-19: a plant shelf or nursery, because his wife likes plants. Buy pots and seeds, watch the plants grow over time, water and feed them through daily quests or by spending AP or gold, and give herb gathering more to do: special seeds, fertilizer, and something to care for a sick plant. "The balance of resources would need some analysis": see "Does it add up?".

## Decided by Josh (2026-12-19)

| Question | Answer |
|---|---|
| Where it lives, when it opens | **In the home, after the cottage.** The plant shelf is a home piece from the Land office (the cottage is level 10; it was 20 until 2026-12-22). More shelves come with later rooms, and planters with the garden. |
| A plant nobody waters | **It droops and stops growing, and never dies.** After several dry days it is sick and wants a herbal remedy. **Ignored for too long, it shrinks back a size.** The seed is never lost. |
| What waters them | **A watering quest of its own**: a daily "Water your plants" tick, which can go with watering the real plants at home. A missed day can be made up with AP or gold. |
| What a grown plant gives | **Looks, a plant book and a small harvest.** No Stars, no XP. |
| How long growing takes | **A week to a season**, in watered days: about 7 for a common plant, 21 uncommon, 42 rare, 90 for a showpiece. Plant food speeds it up. |
| Can watering pay a Star | **Game-only, with a real-plant option.** The tick pays nothing but growth. A tick in Admin, per hero, turns it into "Water the real plants, then yours", which pays a Star and can wait for a grown-up's check. |
| Holidays | **Plants pause by themselves when nobody plays.** A day on which no one in the family opened the game is not a dry day. No button. |

Everything below these five answers is a starting pick. Every number belongs in `settingDefaults()` (trap 6).

## A name first

- The switch, the module and the save are **`nursery`** / `plants.js` / `state.home.pl`. On screen it is "My plants" and "the plant shelf".
- The home already has three plant things, and none of them is this: `plant_pot` (a bought decoration, 10 gold), `herb_bundle` (crafted), and the **windowsill plant** (`sill_plant_1` to `_4`, a keepsake that grows with her active days and can't shrink). They stay exactly as they are. The windowsill plant is a record of her real days; the shelf is a hobby she tends.

## What she sees

1. With the cottage bought, the Land office sells a **plant shelf** (40 gold). It comes with one clay pot and one daisy seed, so the first plant costs nothing more.
2. She places the shelf like any piece. A shelf holds **three pots**. Tapping a pot opens the plant card: pick a pot, pick a seed, **Plant**.
3. Every day she has something growing, her board shows **Water your plants**. It opens the shelf; one tap on the watering can waters everything she owns. Each watered day a plant grows a day's worth.
4. A plant goes through four sizes: **sprout, young, grown, in bloom**. A common plant changes size every two or three days, so there is usually something new to see.
5. In bloom, a plant now and then has something to **pick** (a herb, sometimes a seed).
6. The first time a kind of plant blooms it is written into her **plant book**, with its picture at each size and the date.
7. A plant in bloom can be **moved into the home**: it becomes a decoration for any table, shelf or windowsill, and from then on it needs no water and can't droop. That frees its place on the shelf for the next seed.

## Plants

Twenty-three kinds to start. Thirteen of them are Josh's wife's favourites (2026-12-19: succulents, sunflowers, snake plants, aloe, monstera, string of pearls, scindapsus, red prayer plant, bird of paradise, rubber plant, fiddle leaf fig, philodendron, peace lily), and four of those are common seeds she can plant on the first day.

Days are watered days to reach its best size; the three size changes come at about 30%, 60% and 100% of them. Many of these are leafy house plants that are grown for their leaves, so the fourth size is called **in bloom** for the flowering kinds and **at its best** for the rest; the rules are the same.

| Kind | Rarity | Days | The seed comes from | Now and then gives |
|---|---|---|---|---|
| Succulent, Snake plant, Aloe, Philodendron, Fern, Daisy, Mint | Common | 7 | The Land office, 10 gold | 1 herb |
| Lavender, Peace lily, Scindapsus | Uncommon | 21 | Found gathering herbs (Bramble Crossing); or 40 gold | 1 herb |
| Sunflower | Uncommon | 21 | Found gathering grain; or 40 gold | 1 grain |
| Little pine, Rubber plant, Red prayer plant | Uncommon | 21 | Found gathering wood (Mossgate); or 40 gold | 1 wood |
| Sea thrift, String of pearls | Uncommon | 21 | Found gathering fish at Gullwing Sands; or 40 gold | 1 herb |
| Monstera, Fiddle leaf fig, Bird of paradise | Rare | 42 | The market at Crossroads Keep, 120 gold. Never found | 1 herb |
| Moonflower | Rare | 42 | Found gathering crystal at Moonwell Ruins only | 1 crystal |
| Ember bloom | Rare | 42 | Found gathering obsidian at Glasswalk only | 1 obsidian |
| Star lily | Showpiece | 90 | Found gathering star crystal at Stargazer's Rest only | 1 star crystal |
| Heartwood tree | Showpiece | 90 | Given once the plant book holds every common and uncommon kind. Garden planter only | 2 wood |

- Where a spot has more than one kind, a found seed is one of them at random, leaning toward kinds she doesn't have in her book yet.
- The three big house plants (monstera, fiddle leaf fig, bird of paradise) are real favourites, so they are bought and not left to luck or to the far regions: a walk to Crossroads Keep and a saving-up, about three days of gold each.
- **Wild seeds are the reason to gather.** Each unit gathered has a small chance of turning up that spot's seed: 6% at the herb spot, 4% everywhere else (`seedPctHerb`, `seedPct`). It shows in the gather toast ("You found a lavender seed!"). Seeds don't take pack room.
- Uncommon seeds are also sold (at the Land office), at a price that makes finding one feel lucky and never leaves her stuck. The two rare kinds from the far regions and the showpieces are never sold.
- A plant in bloom is ready to pick every 7 watered days (10 for rare, 21 for a showpiece), and each picking has a 10% chance of one more seed of its own kind. A full pack leaves it waiting, nothing is lost.
- A yearly update, or a festival (plan 31), can add kinds: one row here, three pictures.

## Pots, shelves and planters

| Thing | Where | Price | Notes |
|---|---|---|---|
| Plant shelf (`plant_shelf`) | Land office | 40 gold | A `side` floor piece holding 3 pots. **One for each indoor room she owns**, so 1 at level 10 and 5 by level 54. |
| Garden planter (`g_planter`) | Land office, with the garden | 50 gold | A garden piece holding 2 plants. Up to 2. The only place the Heartwood tree grows. |
| Clay pot | Land office | 10 gold | One free with the first shelf. |
| Painted pot | Land office | 20 gold | Looks only. |
| Carved pot | Sawmill, tier 1 | 1 plank, 5 gold | Looks only. |
| Glazed pot | Glassworks, tier 1 | 1 crystal, 10 gold | Looks only. |

So she can tend 3 plants in week 4, 6 by week 9, 9 by week 15, 13 with the garden, and 19 at the most. A pot is kept when its plant moves into the home or is cleared; a plant that moves into the home takes its pot along as part of the decoration.

## Watering

- **The daily.** "Water your plants" (`d-plants`) is on the board of any hero with at least one plant growing, and is done by tapping the watering can on the shelf. It waters every plant she has, indoors and in the garden, in one go.
- It pays **nothing but growth**: no XP, no gold, no AP, no Star, and it is not counted by the daily pace (plan 30) or the Good day streak (plan 36). The plants growing is the reward.
- **The real-plant option (Josh, 2026-12-19).** Admin has a tick per hero, "Waters real plants too", off by default. With it on, her daily reads "Water the real plants, then yours", is a real-life quest like any other daily (1 Star, `STAR_DEFAULTS` `d-plants-real`, Hearthkeeping, counted by the daily pace, open to a grown-up's check under plan 30's rules), and finishing it waters the shelf. The game plants are still watered the day it is ticked, whether or not the check has been answered yet.
- A day is the game's day, as the dailies already use it.
- **Making up a missed day.** If yesterday (or up to 3 days back, `plantCatchDays`) went dry, the shelf offers "Water for the days you missed" for **0.5 AP or 3 gold a plant a day** (`plantCatchAP`, `plantCatchGold`). She picks which to pay with. Made-up days count as watered: the plant grows and its dry count goes back.

## Feeding and remedies: what herbs are for

Two new things are made at the **Herbalist** (tier 1, so Hearthstead's own workshop will do; Lore is its skill):

| Made | Materials | Gold | Does |
|---|---|---|---|
| Plant food, 3 at a time | 1 herb, 1 grain | 1 | Fed to one plant on a day it is watered: that day counts double. One feed a plant a day. |
| Plant tonic, 1 | 2 herbs | 2 | Cures one sick plant at once. |

- Both are kept with her seeds and pots, not in the pack, and can't be sold.
- These are the only running costs, and both are herbs, so both are AP and a walk.

## A plant nobody waters

Each plant counts its dry days in a row (days somebody in the family played and it wasn't watered). A watered day sets the count to zero.

| Dry days in a row | What happens |
|---|---|
| 1 | Nothing shows yet. It just didn't grow. |
| 2 or 3 | **Thirsty.** It droops and a water drop shows over it. Watering puts it right. |
| 4 or more (`plantSickDays`) | **Sick.** It turns pale and won't grow, even when watered, until it has a plant tonic or 5 watered days in a row (`plantMendDays`). So herbs are the quick way and patience is the free way; she is never stuck. |
| 10 (`plantShrinkDays`), and every 7 more | **It shrinks back one size**, and its growing starts again from the beginning of that size. Never below a sprout. It is never lost, and neither is the pot. |

- A plant in bloom that shrinks goes back to "grown" and stops giving until it blooms again. Its page in the plant book stays.
- Plants moved into the home as decorations are safe.
- **Days nobody plays don't count (Josh, 2026-12-19).** A day is only a dry day if somebody in the family did something in the game that day and she still didn't water. A week at the grandparents with the tablet left at home costs nothing; the plants are exactly as she left them. There is no button for it. It is worked out from `state.days`, which `award()` already keeps for every hero: her own, and the other heroes' as the Family list already reads them. If the family's saves can't be read (offline), only her own days count, which can only be kinder.
- **Drooping without new art (Josh, 2026-12-19: colour shifts are fine, but show the droop, as an overlay or the like).** A script, `art-src/plants/droop.py`, makes a drooped copy of every delivered plant picture and writes them into one atlas, the way the hero and pet atlases are built. For each picture it: bends the plant sideways, more the higher up (each pixel row is slid across by an amount that grows with its height, so the base stays in the pot and the top hangs over); presses it down to about 85% of its height; and shifts the greens toward yellow. The sick copy bends and sinks further (about 70%) and goes pale. Whole pixels only, no smoothing, so it stays pixel art.
- Over the drooped plant the game lays two shared pictures: **fallen leaves** on the soil and round the pot (one small picture, tinted by the script to each kind's leaf colour) and the **bubble** (a water drop when thirsty, a sticking plaster when sick).
- So a thirsty or sick plant costs no generations beyond the one fallen-leaves picture, and a new kind added later gets its drooped copies by running the script. The check sheet the script writes (every kind, every size, well / thirsty / sick side by side) is looked at by eye; a kind that bends badly (the snake plant's stiff leaves, the little pine's trunk) gets its own bend amount in the script's table, or as a last resort one drawn picture.

## The plant book

- "My plants" has a **Plant book** tab: a page for each kind, greyed out with a hint of where its seed comes from until she first brings one to bloom ("Found where herbs are gathered").
- A page shows the plant at each size, the day it first bloomed and how many she has grown.
- Three small rewards, all home pieces, none bought: a **watering can** decoration at 7 kinds, a **gardener's hat** for the wall at 16 (the Heartwood seed comes separately, once every common and uncommon kind is in the book), and a **golden watering can** at all 23.
- Family visiting (home H5) shows the shelf like the rest of the home, read-only.

## Does it add up?

Numbers for a regular kid from the 2026-12-19 playthrough runs (`playthrough-sim/lean-2026-12-19/`): about 230 XP a day, so about **46 gold a day** from quests (1 gold for 5 XP), and **7 to 8 AP a day** from quests (capped at 10) with steps on top. Plan 23 budgets a year at 6,600 quest gold, of which the whole home is about 3,550.

**Gold, over the year**

| | Gold |
|---|---|
| 5 shelves and 2 planters | 300 |
| 18 more clay pots (or fewer, fancier ones) | about 180 |
| Seeds: about 25 common, 6 bought uncommon, the 3 market kinds | about 850 |
| Plant food and tonic fees | under 50 |
| **The whole hobby, played keenly** | **about 1,400** |

That is about a fifth of a year's quest gold. Home plus plants is about 4,950 of 6,600, which leaves about a quarter for gear and crafting, with battle and market gold on top. That is tighter than the home alone, and it is the keen case: nobody has to buy the three market plants or fill all 19 places. The first plant costs 40 gold in all, less than a day's play. If gear turns out squeezed in the playtest, one setting (`plantPricePct`, like `homePricePct`) scales every nursery price.

**AP: the real cost is herbs**

| | AP |
|---|---|
| Hearthstead to Bramble Crossing and back (the Old Mill and its grain are on the way) | 16 |
| One unit of herbs or grain | 2 |
| A full food run: 10 herbs, 10 grain, the walk | 56, which makes 30 plant food |
| So one extra day of growth for one plant | about 1.9 |
| Curing one sick plant | 4 (2 herbs), plus a share of the walk |
| Making up one missed day for 6 plants | 3, or 18 gold |
| Finding a lavender seed, on average | about 17 herbs, 34 AP |
| Finding a rare seed, on average | 25 units at a tier 2 or 3 spot, 75 to 100 AP |

A regular week is 50 to 100 AP. So:

- **Watering every day is free.** A player who ticks the daily never has to spend anything to keep plants healthy.
- **Feeding everything is out of reach on purpose.** Feeding all of 6 plants every day would take about 80 AP a week, the whole week's AP. Feeding one favourite takes about 13. Food is for the showpiece she can't wait for, not a chore to keep up with. Fed every day, a 90-day plant takes 45.
- **A missed day is cheap, a missed week is a trip.** One missed day costs a few AP or about a third of a day's gold. A dry week (4 days or more) means tonic: 12 herbs for 6 plants is 24 AP and a walk, or five patient days. That is the "special items for sick plants" job Josh asked for, sized so it stings a little and never blocks.
- **Wild seeds ride on trips she makes anyway.** Herb gathering now pays three ways (food, tonic, lavender seeds), and each region's spot has a seed of its own, so the rare plants arrive as her map opens.

**What comes back out**

A plant in bloom gives one unit every 7 watered days. With all 19 places full and blooming that is under 3 units a week, worth about 6 AP of gathering: less than a tenth of a week's AP. It makes a little of the food for the next plant and never replaces the walk to Bramble Crossing.

**How long the book takes**

The 23 kinds need about 630 pot-days in all (7 × 7, 9 × 21, 5 × 42, 2 × 90). With 3 pots from week 2, 6 from week 5, 9 from week 11 and more after, she has about 2,500 pot-days in the first year, so pots are never the limit: seeds and regions are. The seven common kinds can be done by about week 8, the nine uncommon by about week 20, the market plants whenever she saves for them, the two far rare ones (their spots open with their regions) across the middle of the year, and the two showpieces in its second half. The plant book is finished at about the year, with the rest of the game.

The cottage opens at level 10, about two weeks in, so planting starts in week 2 or 3.

None of this has been played. The playtest will move the numbers.

## Where it lives

- **`plants-rules.js`** (pure, tested): `PLANTS`, `POTS`, `PLANT_DEFAULTS`; `grow(plant, day, fed)`, `stageOf(plant)`, `dryDays(plant, today, playedDays)`, `health(plant, today)` (ok, thirsty, sick), `shrink(plant, today)`, `waterAll(pl, today)`, `catchUpCost(pl, today)`, `pick(plant)`, `seedRoll(mat, rnd)`, `bookOf(pl)`, `slotsOf(home)` (three for each placed shelf, two for each planter).
- **`plants.js`**: `feature('nursery', …)`, needs `home`; settings; the shelf sheet, the plant card, the plant book; the Land office rows; the daily; the Test lab card (give seeds, jump days, make a plant dry for N days); the Admin tick for real plants. **`plants.css`**.
- **`home-rules.js` / `home.js`** (a few lines): `plant_shelf` and `g_planter` as pieces that hold plants; tapping a placed one opens the shelf sheet; a bloomed plant moved into the home becomes a `top` piece `plant:<kind>:<pot>`, the way a plaque carries its monster.
- **`data.js` / `board.js` / `kid.js`** (a few lines): the `d-plants` daily, shown only while she has a plant growing, opening the shelf in place of the quest dialog. Must work with `questtypes`, `goodday` and `kidsplit` on or off. `rules.js` `STAR_DEFAULTS`: `d-plants` 0.
- **`gather.js`** (a line): after gathering, `emit('gathered', {mat, n})`; `plants.js` rolls for seeds. If an event like it exists, use that.
- **`shop.js` / `craft.js`**: three recipes (plant food, plant tonic, the two crafted pots) marked `kind: 'home'` so their output goes to `plants.js` through the `craft` event and not into the pack, hidden while `nursery` is off.
- **`feature-groups.js`**: `nursery` in "Gear, crafting and home". **`sw.js`**: `art/plants/` and the new modules.

## The save

Inside `state.home`, as H4 did with `ks`, `n` and `fr`, so **no new top-level key and no `STATE_V` bump** (check again at build time; it is 20 today):

```js
home.pl = {
  at: {},    // {slotId: {k: kind, p: pot, g: growth in watered days (tenths), w: last watered day, d: dry days in a row, s: 1 if sick, m: mend days, h: days toward the next picking, f: last fed day}}
  seeds: {}, // {kind: count}
  pots: {},  // {pot: count} not in use
  sup: {},   // {food: n, tonic: n}
  book: {},  // {kind: {d: day first bloomed, n: times grown}}
}
```

- Slot ids follow the home's: `m.f2.p1` to `p3` for a shelf standing on `m.f2`, `g.f3.p1` for a planter. Taking a shelf away with plants on it is refused ("Move the plants first").
- Bounded: 19 slots, 23 kinds.
- Dry days and shrinking are worked out when the home or the board is opened, from `w`, today and the days played, so nothing has to run while she is away.

## Phases

| Phase | What | Needs |
|---|---|---|
| **N1** | The shelf, pots, the seven common seeds, planting, the daily, growing through the four sizes, thirsty and sick and shrinking, making up a missed day, days nobody plays not counting, the real-plant tick in Admin, the Test lab card. | `home` built to H3 (it is). Stand-in pictures until the art lands |
| **N2** | Plant food and tonic at the Herbalist, wild seeds from gathering, the uncommon, rare and showpiece kinds, picking. | N1; `craft`, `gather` |
| **N3** | The plant book and its three rewards, moving a bloomed plant into the home, the crafted pots, garden planters and the Heartwood tree. | N1 |

Later, not planned here: rain at home (plan 31 knows the real weather) watering the garden planters for free; a festival seed each season; plants on show when the family visits.

## Left out

- **No Stars in or out, no XP from plants, nothing gated by them.** Same rule as the rest of the home.
- **Plants never die and seeds are never lost.**
- No cross-breeding, no selling plants, no gifting between heroes.
- No watering each plant by hand: one tap waters all, so 19 plants are no more work than 3.
- No bonuses from plants (a "fresh air" perk would touch balance).

## Art

Asked for in `docs/ART-REQUESTS-NURSERY.md` (87 pictures, none urgent: the shelf can't be bought before level 10). Until it lands the build uses `plant_pot`, `sill_plant_1` to `_4` and `herb.png` as stand-ins.

## Checks

- `tests/plants.test.js`: each kind's days and size changes; a fed day counts double and only once a day; dry days 1, 2, 4, 10, 17 give nothing, thirsty, sick, one size back, two sizes back and never below a sprout; tonic and 5 watered days both mend; making up 1 to 3 days and its price in AP and in gold; a shelf's three slots appear and go with the shelf; picking waits on a full pack; seed chances from a fixed random; the book's three rewards; a home save without `pl` loads with the defaults.
- Smoke (a new `smoke-harness` script), as a kid hero with every switch on: buy the shelf, place it, plant the daisy, see the daily on the board, water, jump days in the Test lab to each size, leave it dry to thirsty, sick and shrunk, cure it, bring it to bloom, see the book page, move it into the home; reload and see it all still there.
- Screens checked on a phone, the kid tablet and a PC with the `ui-pass` tool.
- `npm test`, lint, format.

## Still to ask Josh

Nothing is open.
