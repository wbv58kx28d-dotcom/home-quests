# Gathering, workshops, gear stats and requirements

A plan to make travel and Action Points matter for the whole game. Written 2026-12-15 against `main` at `bc8ebdd`. Nothing here is built. It replaces the crafting item in the roadmap (2.1, "a Forge section in the Blacksmith") and adds to `docs/MAP-REVIEW.md`.

The model is WalkScape: resources exist only in certain places, workshops only in certain towns, so making something means a trip. In Home Quests the "steps" are Action Points, which already come from real steps and real-life quests.

All numbers are starting values and belong in `settingDefaults()`.

## Decided with Josh

| Question | Answer |
|---|---|
| Where resources come from | Only from gathering spots in certain places. |
| How gathering works | Spend AP at the spot. |
| Carrying | A pack with a limit. No town storage. |
| Towns | Every town keeps a general store; workshops and special shops are spread across towns. |
| Gear and stats | Gear adds stat points. Real-life activity stays the main source; the gear part is capped. |
| Requirements | Stats and gear can be required for in-game content only. Real-life quests never need them. |
| AP amounts | Need not be whole numbers. Costs are kept to the nearest tenth. |

## The loop

1. See something worth making: a sword, a bigger pack, a meal, a pet treat.
2. Its recipe names the materials and the workshop.
3. Travel to where each material is found. Spend AP to gather until the pack is full.
4. Carry it to the town with the right workshop. Refine and craft.
5. The new gear raises a stat, which opens a harder place, spot or quest.

A tier 2 item is about three or four days of ordinary activity (see "Does it add up?").

## Materials

Today `MATS` in `battle.js` has wood, ore, fish, herb, fang, hide and crystal, and all of them drop from monsters. The change:

| Material | Tier | Found at | Notes |
|---|---|---|---|
| Herbs | 1 | Emberhollow Vale meadows | Cooking, tonics |
| Wood | 1 | Whisperwood groves | Planks at the sawmill |
| Fish | 1 | Saltreach Coast | Cooking |
| Grain | 1 | Goldmeadow fields | New. Cooking, pet treats |
| Iron ore | 2 | Ironcrag mines | Ingots at the smelter |
| Crystal | 2 | Moonwell Ruins, Ironcrag | Charms, spells |
| Obsidian | 3 | Ashen Wastes | New. Top weapons, glasswork |
| Star crystal | 3 | Starfall Peaks | New. Top trinkets, enchanting |
| Fang, hide | – | Monsters only | Battles keep their own reward |

Monsters stop dropping the gathered materials. They keep fang and hide, and each region's monsters keep a small chance of that region's own material, so a battle is a top-up and never a way round the trip.

Refined goods are made at workshops: planks (wood), ingots (ore), leather (hide), meals (fish, grain, herbs).

## Gathering

A gathering spot is a property of a place: `gather: {mat, ap, req}` on the place in `world.js`, set in the Map editor. A place can be a spot and a landmark at once.

- Standing at a spot, the place card shows **Gather**: the material, the AP per unit, the room left in the pack.
- **Gather now** spends AP from the pool, as many units as the player asks for.
- **Keep gathering** makes new AP flow into gathering as it is earned, the same way AP flows down a road today (`earnAP()` in `travel.js`), until the pack is full or the hero leaves.
- Cost: 2 AP a unit at tier 1, 3 at tier 2, 4 at tier 3. These are starting points; any cost can be a decimal (see "AP in tenths").
- Gathering pays no XP and no Stars. It is the in-game half; the AP it spends came from real activity.
- A better tool gathers faster (see "Tools").

**First spots use places that already exist**, so gathering can ship before the new places in the map review:

| Place | Material |
|---|---|
| The Old Mill | Grain |
| Bramble Crossing | Herbs |
| Mossgate (the groves outside) | Wood |
| Tidewatch Lighthouse | Fish |
| Moonwell Ruins | Crystal |
| Dragon's Tooth | Iron ore |
| The Ember Rift | Obsidian |
| Sky Citadel approach | Star crystal |

When the new places go in, the spots move to where they belong: Deepvein Mine (ore), Gullwing Sands (fish), Windmill Row (grain), Glasswalk (obsidian), Stargazer's Rest (star crystal). This also gives the dead-end landmarks a reason to be visited again.

## AP in tenths

AP is already fractional inside the game: it is rounded to one decimal (`r1()` in `rules.js`, shown by `apf()` in `travel.js`), and the pool grows by 0.5 per Strength point. What is still whole numbers is the data: road lengths in `world.js` and the settings.

- Road costs, gathering costs and tool savings are all kept to the nearest tenth: a road can cost 4.5 AP, a unit of grain 1.5.
- This gives room to tune. A better tool can take 0.5 off a unit; a pet's travel ability can take 10% off a road and still mean something on a short one.
- The Map editor's road length field needs to accept one decimal, and anything that compares AP should compare rounded values so that 0.1 + 0.2 never leaves a hero a hair short of arriving.
- Always show at most one decimal, and drop a trailing ".0".

## The pack

- Holds **20 units** of materials and refined goods. Gear being worn doesn't count.
- +1 unit for each Strength point above 1.
- Bigger packs are gear in a new `pack` slot, sold at the Outfitter and craftable: Satchel (20), Trail pack (30), Explorer's pack (45).
- When the pack is full, gathering stops and a monster's drop is left behind with a clear message. Nothing already in the pack is ever lost.
- Heroes who hold more than the limit on the day this ships keep it all; the limit applies only to adding more.

## Towns

Every town keeps a **general store** (basic gear, the starter pack, the starter tools) and the **Stable**. The rest is spread out:

| Town | Region | Speciality | Workshops and shops |
|---|---|---|---|
| Hearthstead | Vale | Home | Home kitchen and a small forge (tier 1 recipes of every kind, so a new player can make the basics), Trainer's Hall |
| Mossgate | Whisperwood | Wood and herbs | Sawmill and carpenter (planks, shields, staves, pack frames), herbalist (tonics), a small Mage Tower |
| Port Brine | Coast | Food and cloth | Great kitchen (all meals), docks and fishmonger, tailor (packs, boots, clothes), the ferry |
| Crossroads Keep | Goldmeadow | Trade | Market (buys every material; sells tier 1 and 2 materials at a high price), full Trainer's Hall |
| Anvilhold | Ironcrag | Metal | Smelter and great forge (ingots, weapons, armour, tools), tinker's workshop |
| Cinder Keep | Ashen Wastes | Glass and magic | Glassworks and enchanter (obsidian and crystal work, stat gems), high Mage Tower |

Rules:

- A recipe names a workshop type. Tier 1 recipes can be made at Hearthstead or at the speciality town; **tier 2 and above only at the speciality town**.
- The market means nobody is ever stuck: a missing material can be bought, at a price that makes the trip the better deal.
- In code, each town in `TOWNS` (`shop.js`) gets a `has: [...]` list of shop and workshop ids in place of today's "every town has all four".

## Crafting and the real-life link

Each kind of crafting belongs to a real-life profession. A recipe's tier needs that profession's skill, which only real-life quests raise. This is the 50/50 rule applied to gear: AP and travel fetch the materials, and real practice unlocks what can be made from them.

| Crafting | Workshop | Profession | Skill for tier 1 / 2 / 3 |
|---|---|---|---|
| Smithing | Forge | Tinkering | 1 / 25 / 50 |
| Carpentry | Sawmill | Hearthkeeping | 1 / 25 / 50 |
| Cooking | Kitchen | Cooking | 1 / 25 / 50 |
| Tailoring | Tailor | Fellowship | 1 / 25 / 50 |
| Alchemy | Herbalist | Lore | 1 / 25 / 50 |
| Charms | Glassworks | Bardcraft | 1 / 25 / 50 |

- Crafting costs materials and a gold fee. It costs no AP.
- **Tier 1 gear** stays in shops for gold, as now. **Tier 2** can be bought dear or crafted cheap. **Tier 3 is crafted only.**
- Crafted gear has a quality: Common, Fine or Masterwork, from how far the crafter's skill is above the recipe's. Fine adds +1 to the item's stat; Masterwork +2.
- Meals are the consumables: a Trail ration gives +2 AP once, a Hearty stew fills the hero's HP before a battle.

Example, a Steel longsword (tier 2): 6 iron ore from Dragon's Tooth, 2 wood from Mossgate, smelted and forged at Anvilhold with Tinkering 25.

## Gear gives stats

Items in `ITEMS` (`shop.js`) gain a `st` field next to `fx`:

| Item | Today | Adds |
|---|---|---|
| Iron short sword | +5% Iron Path XP | +1 STR |
| Steel longsword | +10% | +2 STR |
| Traveler's boots | +5% AP | +1 END |
| Winged boots | +10% AP | +2 END, +1 FLX |
| Padded jerkin | +5% Hearthkeeping XP | +1 END |
| Tinker's goggles | +10% Tinkering XP | +2 INT |
| Golden lute charm | +10% Bardcraft XP | +2 CRE |
| Blue-stone ring | +8% Fellowship XP | +1 CHA |

- **Total stat = real-life points + gear points.** The gear part counts only up to half the real-life part (and at least 1). A hero with Strength 6 from workouts can get up to +3 from gear; a hero with Strength 2 gets +1 however good the sword. Gear rewards effort and can't stand in for it.
- The Character tab shows both: "Strength 6 + 3".
- Everything that reads a stat today (the AP pool from STR, Road quest AP from END) uses the total. Pet ability offers use the real-life part, so a pet still reflects how its hero lives.
- **Gear score** is the sum of the tiers of the five worn items, plus 1 for each Fine and 2 for each Masterwork. It is the "gear quality" that a requirement can ask for.

## Requirements

A requirement is one shape used everywhere: `req: {lv, st: {END: 6}, gear: 8, prof: {tink: 25}, tool: 2}`. One pure function, `meets(hero, req)`, returns what is met and what is missing.

| What | Can require | Example |
|---|---|---|
| A place | Level, a stat | Giant's Stair: Endurance 6 |
| A gathering spot | A tool tier, a stat | Deepvein Mine: a tier 2 pick, Strength 4 |
| An elite monster | Gear score | The Caldera wyrm: gear score 10 |
| A recipe | Profession skill, the workshop | Steel longsword: Tinkering 25 at Anvilhold |
| A story quest | Any mix | The Sky Citadel gate: every stat at 8 or more |

**Never required:** anything for a real-life quest. Chores, reading, practice, workouts and family quests stay open to every hero at every level. This is a rule for the code, not only a default: `award()` never calls `meets()`.

When something is locked, the card says what is missing and how to get it in real-life terms: "Needs Endurance 6. You have 4. Walks and workouts raise it." For a kid character, one line and a picture.

## Tools

A new `tool` slot per gathering type (axe, pick, rod, sickle), three tiers each. Tier 1 comes from any general store; tiers 2 and 3 are crafted at Anvilhold. A spot can need a tier, and each tier above the need takes 0.5 AP off the unit cost (never below 1).

## Does it add up?

A steady player earns about 10 to 18 AP a day (1 per 1,000 steps, plus up to 10 from quests). All seventeen roads today total 138 AP, which is why AP runs out of uses.

With gathering, a tier 2 item costs roughly: 8 units at 3 AP (24) plus about 25 AP of travel between the spot and the town, so about 50 AP, or three to four days. A full set of five tier 2 items is three weeks; tier 3, with dearer materials and longer roads, two months or more. AP stays short for the whole game. That makes the "dearer late roads" change in the map review (M6) optional.

## Roadmap

Each phase is one or two PRs behind a flag (`gather`, `craft`, `gearstats`).

| Phase | What ships | Needs | Effort | Stream |
|---|---|---|---|---|
| G0. Groundwork | `req-rules.js` with `meets()` and tests; a level and a `gather` field per place in the Map editor; road lengths to one decimal; `has` per town | Map review M1 | M | B, D, G |
| G1. Gathering | Spots at the eight existing places, the Gather card, "keep gathering", the pack limit, the three packs, lab controls | G0 | M | D (`gather.js`) |
| G2. Workshops and crafting | Town specialities, workshop sheets, recipes with tier, workshop and profession, refining, meals, the market; monsters' drops changed | G1 | M to L | E (`craft.js`), D (`town.js`) |
| G3. Gear stats | `st` on items, total and capped stats, the Character tab, quality on crafted gear, gear score | G2 | M | E |
| G4. Requirements | `req` on places, spots, monsters and recipes; the "what you need" card; kid wording | G0, G3 | M | D, E |
| G5. Tools and extras | Tool slot and tiers, the ferry, stat gems at Cinder Keep, tier 3 recipes | G2 to G4 | M | E |

Order: G0 and G1 first, since gathering alone already gives AP a use. G2 is the big one. G3 and G4 can follow in either order.

## Effects on the other plans

- **Roadmap 2.1 (crafting)** and stream E's first item in `PARALLEL-PLAN.md` are replaced by G2. The data name `FORGE` becomes a general recipe list with a workshop type.
- **Map review:** M1 (a level per place) is needed first. The new places in M3 take over as gathering spots. M6 becomes optional.
- **Pets (`PETS.md`):** the six profession abilities can no longer hand out materials from anywhere, since that would skip the trip. They become "+10% XP in that profession, and a 25% chance of one extra unit when gathering its material". Pack carrier becomes +5 pack room. Heavy lifter and Forge breath stay as they are.
- **Recipe book (stream H):** cooking a real recipe at home and a meal made in a game kitchen are two things. A real cook can give a free meal of the same name, which ties them together.
- **Balance (2.4):** much of it is settled by this plan, because gear now comes from trips, not from gold alone.

## Art needed

| What | Count | Size | When |
|---|---|---|---|
| Material icons: grain, plank, ingot, leather, obsidian, star crystal, meal, ration | 8 | 48×48 | G1, G2 |
| Tool icons: axe, pick, rod, sickle (tiers by recolour) | 4 | 48×48 | G5 |
| Pack icons: satchel, trail pack, explorer's pack | 3 | 48×48 | G1 |
| Workshop scenes: sawmill, great kitchen, docks and market, glassworks, herbalist, tailor (the forge reuses `smithy.png`) | 6 | 256×144 | G2 |
| Gathering-spot map sprites: grove, fishing pier, field, obsidian field, crystal outcrop (the mine entrance prop exists) | 5 | as landmarks | G1 |

## Assumed, to confirm

1. Tier 3 gear is crafted only.
2. The market sells tier 1 and 2 materials but not tier 3.
3. Crafting costs gold and materials, not AP.
4. No new gathering skills: tools and stats gate spots, and the six real-life professions gate recipes.
