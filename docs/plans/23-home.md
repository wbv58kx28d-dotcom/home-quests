# 23. A home of her own: buy a house, furnish it, make it bigger

**State: on the roadmap, not started.** This is a sketch so the idea has a place, a name and its ties to the other systems. It is not a build plan yet: before a build, a planning pass turns it into one (numbers, screens, the art request), and Josh answers the open questions at the end.

Asked for by Josh on 2026-12-17: "the ability to buy a house and add furniture, decorations, and expand it over time. This is a classic RPG mechanic."

## A name first: `home`, not `house`

`house` is taken. `house.js`, `house.css`, `house-rules.js`, the `house/{questId}` collection and the `houseboard` switch are the shared Household board (plan 22). Player housing uses **`home`** everywhere: switch `home`, `home.js`, `home.css`, `home-rules.js`, `state.home`, `art/home/`. On screen it is "My home".

## What she sees

1. In Hearthstead (the Vale's town, whose speciality is already "Home") there is a new building, the **Land office**, with a small cottage for sale. She saves gold and buys it.
2. Her cottage is one room. The room is a picture with **spots** in it (a wall, a floor corner, a table, a window). She taps a spot and picks what goes there from what she owns. Nothing is dragged and nothing can be put in a wrong place, so it works on a phone and for a seven-year-old.
3. She gets furniture three ways: buys the plain things for gold, **crafts** the nicer things at the workshops from gathered materials, and **earns keepsakes** from real life (see "The real-life half").
4. Over the year she makes the home bigger: more rooms, then a garden. Each step costs gold and opens at a level, so the home keeps growing for as long as the map does.
5. Her companion pet is at home too, on a pet bed if she has one. The family can visit each other's homes.

## How it ties to what exists

| System | Tie |
|---|---|
| **Gold** | The home is the long-term thing to spend gold on. Today gold buys shop gear and crafting fees, and a hero who has her gear has little left to want. A real-life quest pays 1 gold per 5 XP, so a year of regular play is about 6,600 gold from quests, plus battle and market gold. The cottage, rooms and plain furniture are priced against that in the planning pass, all in `settingDefaults()` (trap 6). |
| **Crafting** (`ECONOMY.md` G2) | Furniture is a new kind of recipe output. Carpentry at the Sawmill (tables, shelves, beds), Tailoring (rugs, curtains, cushions), Smithing (lamps, a stove, a weapon rack), the Glassworks (windows, lanterns), Cooking (a dish for the table). Recipes need the craft's real-life skill, as gear does, so real practice opens better furniture. Tier 1 at Hearthstead, better at the speciality town. This gives gathered materials a use after the gear is made. |
| **Gathering** (G1) | No change. Furniture recipes use the same materials (wood, ore, herbs, obsidian, star crystal), so a trip has a new reason. |
| **Leveling pace** (plan 00, plan 10) | Expansions open at shown levels spread over the year (for example: cottage about level 8, second room 20, third 32, garden 44, a tower room 56), the same way map content is paced. A yearly update can add a wing. Exact levels in the planning pass, against `CONTENT_AT`. |
| **Stories and armour sets** (plans 15, 16) | Finishing a region's story gives that region's **decoration** (a Tidecaller lantern, a Mosswarden rug), through the `storyDone` event. A spare armour set can stand on an armour stand. |
| **Bestiary and class battles** (plans 17, C1) | Trophies for the wall: a monster's part (`p_<monster>`) becomes a trophy recipe. |
| **Pets** (`PETS.md`) | The companion shows in the room; a pet bed and toys are furniture. The Stable stays where pets are kept and swapped. No pet rule changes. |
| **Treasure and Stars** | **No Stars either way.** Furniture is never bought with Stars and the home never pays Stars. Stars stay for real rewards from real-life quests. The home screen is one tap from Treasure on the kid tab bar only if Josh wants it there (open question). |
| **Family** (stream F, pets P6) | Visiting: a hero's home can be opened from the Family party list (`memberExtra`). Read-only. It reads the other hero's save the way P6 does until platform 1.13 gives a public summary. |
| **Kid mode** | A kid can reach all of it. The home uses the kid-mode classes and is tested as a kid hero with every switch on (trap 9). |

## The real-life half

**Decided by Josh, 2026-12-17: gold builds it, real life fills it.**

- Gold already comes mostly from real-life quests, so the home grows at the pace she does real things.
- **Keepsakes** are decorations that can't be bought or crafted. They appear because of something real: a finished book puts a book on her shelf (library card, plan 8d), a recipe cooked for the family puts the dish on her table (recipe book, plan 8e, the `cook` event), a goal she proposed and finished (plan 8c) gives a framed ribbon, a reward she saved up for and claimed in the Treasure Shop can leave a picture of it on the wall, active days (plan 8f) grow a plant on the windowsill.
- Nothing about the home ever gates a real-life quest, and no real-life quest needs the home.

So her room ends up as a picture of what she has done in real life, which is the point of the game.

## Phases

Each phase is its own PR behind the `home` switch, off by default.

| Phase | What | Needs |
|---|---|---|
| **H0** | Planning pass: this sketch into a build plan, the prices and levels, the room layouts and spots, from the catalogue in `docs/ART-REQUESTS-HOME.md` (written 2026-12-17). Josh's answers to the open questions. | Nothing |
| **H1** | Buy the cottage; one room with spots; a starter set of plain furniture for gold; the "My home" screen; a Test lab control. Stand-in pictures until the art lands. | B wires the module and the view; a `SHOPS` entry for the Land office (a few lines in E's `shop.js`, as the Stable did) |
| **H2** | Crafted furniture: recipes added to `CRAFT` at start from `home-rules.js` (the way `sets-rules.js` adds the armour sets), shown on the workshop sheets. | `craft` on; H1 |
| **H3** | Expansions: more rooms and the garden, by gold and level. | H1; the pacing table |
| **H4** | Keepsakes from real life, the region decorations from stories, trophies. | H1; the events from library, recipes, goals, stories (a "book finished" event may need adding) |
| **H5** | The pet at home; visiting the family's homes. | `pets`; H1 |
| Later | Seasonal decorations; a yearly new wing with the level cap; a small comfort perk (see "Left out"). | |

## Data

- `state.home` (one new save key, registered with `stateDefaults()`, `STATE_V` up by one): roughly `{tier, rooms: [...], own: {itemId: count}, put: {spotId: itemId}}`. It is bounded (a fixed number of rooms and spots, a fixed catalogue), so it belongs in the hero's save. Keep it small: the save slim-down (1.13) is parked.
- The furniture catalogue, the rooms and their spots are data in `home-rules.js`, with tests. Furniture is **not** added to `ITEMS` or `state.inv`: it is never worn, sold as gear or dropped by monsters.
- No new Firestore collection and no rules change for H1 to H4. Visiting (H5) reads what P6 reads.

## Art needed

The home is art-heavy, more than any item since pets. **The request is written: `docs/ART-REQUESTS-HOME.md`** (79 images, listed in `docs/ART-REQUESTS-INDEX.md`), ahead of the build at Josh's ask on 2026-12-17, so Pixel Lab can work while other things are built. A coding thread only post-processes and wires it.

The request fixes a few things the build plan now has to keep:

- **Rooms are seen straight on** (a doll's house with the front off): a flat back wall, a 48 px floor band, the floor line at y = 168 of a 384×216 backdrop. Backdrops are empty.
- **Pieces are floor, wall or top pieces** on 32, 48 or 64 px canvases at the hero sprite's scale. A top piece sits on a table or shelf, so a table or shelf is itself a spot holder.
- **The catalogue:** 12 plain, 24 crafted (by craft), 7 region decorations, a trophy plaque and an armour stand the game draws icons onto, 11 keepsakes (books in three amounts, the family dish, a goal ribbon, a frame for a claimed reward, a windowsill plant in four stages for active days, a Star shelf), 8 garden pieces, 3 pet things.
- **Five rooms and a garden; four sizes of home** seen from outside.

H1 can be built and smoke-tested with stand-ins (existing icons on a plain room), so the art does not block the code.

## Left out of the first builds

- **No bonuses from furniture.** The home is for looks and pride first. A small "well rested" perk (for example a little AP after a night at home) would touch balance, so it waits for the playtest and Josh's OK.
- **No free placing or dragging.** Spots only.
- **No selling furniture back, no trading it between heroes.**
- **No second home in another town.** One home, in Hearthstead.

## Open questions for Josh

Asked one at a time, in H0. (How the home ties to real life is decided: see "The real-life half".)

1. One home per hero, or one home for the whole family that everyone furnishes together? (Sketch assumes one per hero, with visits.)
2. Spots in a room picture (sketch), or a free grid she can arrange?
3. Where "My home" sits for a kid: inside the Me tab (sketch), or reached only by walking to Hearthstead.
4. When it is built: after the playtest (sketch), or before.
