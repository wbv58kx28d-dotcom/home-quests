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
| Gear rarity | Normal (grey), Uncommon (green), Rare (blue), Epic (purple), Legendary (orange), in place of tiers. |
| Gear level | Every piece has a level it needs and stats that scale with it, so a high-level piece beats a low-level piece of the same rarity. |
| Top gear | Crafted only, and its recipes are earned from substantial quests. |
| Armour sets | Each major region has its own set in cloth, leather and metal. A set starts at Uncommon and is improved to higher rarities by further crafting. |
| Gear storage | Gear has its own inventory and a gear screen. It never takes room in the pack. |
| Armour slots | Four: head, chest, hands, feet. |
| Armour on the hero | Icons and outfit colours first; leave room for full armour art and test it with Pixel Lab. |
| Gathering skills | None. Tools and stats gate spots; real-life professions gate recipes. |

## The loop

1. See something worth making: a sword, a travel pack, a meal, a pet treat.
2. Its recipe names the materials and the workshop.
3. Travel to where each material is found. Spend AP to gather.
4. Carry it to the town with the right workshop. Refine and craft.
5. The new gear raises a stat, which opens a harder place, spot or quest.

One mid-game set piece is about three or four days of ordinary activity (see "Does it add up?").

## Materials

Today `MATS` in `battle.js` has wood, ore, fish, herb, fang, hide and crystal, and all of them drop from monsters. The change:

| Material | Tier | Found at | Notes |
|---|---|---|---|
| Herbs | 1 | Emberhollow Vale meadows | Cooking, tonics |
| Wood | 1 | Whisperwood groves | Planks at the sawmill |
| Fish | 1 | Saltreach Coast | Cooking |
| Grain | 1 | Goldmeadow fields | New. Cooking, pet treats |
| Iron ore | 2 | Ironcrag mines, and a small spot in each of the first four regions | Ingots at the smelter |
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
- **Keep gathering** makes new AP flow into gathering as it is earned, the same way AP flows down a road today (`earnAP()` in `travel.js`), until the hero leaves.
- Cost: 2 AP a unit at tier 1, 3 at tier 2, 4 at tier 3. These are starting points; any cost can be a decimal (see "AP in tenths").
- Gathering pays no XP and no Stars. It is the in-game half; the AP it spends came from real activity.
- A better tool gathers faster (see "Tools").

**The spots** (`SPOTS` in `gather-rules.js`; moved to the new places on 2026-12-19, `docs/plans/33-map-spots-fog.md`). `art-src/build.py` reads the same list and draws a small sprite beside each spot, so the map shows where each material comes from.

| Place | Material | Map sprite |
|---|---|---|
| The Old Mill | Grain | Field |
| Windmill Row | Grain | Field |
| Bramble Crossing | Herbs | none (the crossing itself) |
| Timber Hollow (Mossgate until plan 69's places are on the map) | Wood | Grove |
| Gullwing Sands | Fish | Fishing pier, on the shore |
| Moonwell Ruins | Crystal | Crystal outcrop |
| Deepvein Mine | Iron ore | none (the mine itself) |
| Rustrock Quarry, Glimmer Cove, Tidewatch Lighthouse, Wayfarer's Rest | Iron ore, 1 AP dearer | Small mine mouth (stand-in); the quarry is its own picture |
| Glasswalk | Obsidian | Obsidian field |
| Stargazer's Rest | Star crystal | Crystal outcrop |

The first eight spots sat on the places that existed before the map review. Grain stays at the Old Mill as well as Windmill Row, so the starter vale keeps every tier 1 material it had; Dragon's Tooth, the Ember Rift and the Sky Citadel are no longer spots (their landmark activities stay); Tidewatch, once a fish spot, now has iron ore.

**Iron ore in the early regions** (2026-12-23). Iron is needed from the start: the Iron short sword takes 4 ore as 2 ingots, and every metal set takes ingots. Deepvein Mine alone opened at level 36. So Emberhollow Vale, Whisperwood, Saltreach Coast and Goldmeadow each have a small ore spot (`SMALL_ORE` in `gather-rules.js`). It costs 1 AP a unit more than the tier's price (4 AP with an Iron pick, against 3 at the mine), asks for no stat, and can be dug by hand for 4.5 AP, so a new hero needs no pick first. Better picks save the same everywhere, so the mine stays the cheapest. The vale had no free place, so Rustrock Quarry is new, three AP of trail from Hearthstead.

## AP in tenths

AP is already fractional inside the game: it is rounded to one decimal (`r1()` in `rules.js`, shown by `apf()` in `travel.js`), and the pool grows by 1 per Strength point. What is still whole numbers is the data: road lengths in `world.js` and the settings.

- Road costs, gathering costs and tool savings are all kept to the nearest tenth: a road can cost 4.5 AP, a unit of grain 1.5.
- This gives room to tune. A better tool can take 0.5 off a unit; a pet's travel ability can take 10% off a road and still mean something on a short one.
- The Map editor's road length field needs to accept one decimal, and anything that compares AP should compare rounded values so that 0.1 + 0.2 never leaves a hero a hair short of arriving.
- Always show at most one decimal, and drop a trailing ".0".

## The pack

- Holds **any amount** of materials and refined goods. Gear never counts: worn or stored, it lives in the armoury (see "The gear screen").
- Until 2026-12-22 it held 20 units, more with Strength and bigger packs, and left the rest behind. The limit is gone from gathering, loot, crafting, the market and the plants.
- Trail pack and Explorer's pack stay as gear in the `pack` slot, sold at the Outfitter and craftable. They now give room in the AP pool: +3 and +6.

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

Each kind of crafting belongs to a real-life profession. What a hero can make depends on that profession's skill, which only real-life quests raise. This is the 50/50 rule applied to gear: AP and travel fetch the materials, and real practice unlocks what can be made from them.

| Crafting | Makes | Workshop | Profession |
|---|---|---|---|
| Smithing | Metal armour, weapons, shields, tools | Forge (Anvilhold) | Tinkering |
| Leatherworking | Leather armour, packs | Tannery (Crossroads Keep) | Hearthkeeping |
| Tailoring | Cloth armour | Tailor (Port Brine) | Fellowship |
| Carpentry | Staves, bows, shield frames | Sawmill (Mossgate) | Hearthkeeping |
| Cooking | Meals, rations, pet treats | Kitchen (Port Brine) | Cooking |
| Alchemy | Tonics | Herbalist (Mossgate) | Lore |
| Charms | Trinkets, stat gems | Glassworks (Cinder Keep) | Bardcraft |

- Crafting costs materials and a gold fee. It costs no AP.
- Basic (Normal) versions of each craft can be made at Hearthstead. Everything better needs the speciality town.
- Meals are the consumables: a Trail ration gives +2 AP once, a Hearty stew fills the hero's HP before a battle.

### Recipes are earned

A hero can only craft what they hold the recipe for.

| Recipe for | Earned from |
|---|---|
| Normal gear, basic meals | Known from the start, or bought at the general store |
| A region's armour set at Uncommon | That region's main quest line |
| The upgrade to Rare | A substantial quest in the region: a multi-step chain ending in a boss |
| The upgrade to Epic | A Guardian trophy, from a region's Elite or a tower Guardian ([plan 64](plans/64-ranks-legendary.md)), and the step learned from a boss quest or bought |
| The upgrade to Legendary | A year-sized real-life feat a grown-up picks for the hero in Admin (plan 64) |

Recipes are kept in `state.recipes` and shown in the workshop greyed out until earned, with where each comes from.

## Gear

### Rarity

Rarity replaces the tier number on gear. (Materials and towns keep a tier of 1 to 3.)

| Rarity | Colour | Where it comes from | Stat points | Profession skill to craft |
|---|---|---|---|---|
| Normal | Grey | General stores; basic crafting | None; only the item's % bonus | 1 |
| Uncommon | Green | Shops in speciality towns; set recipes | ×1.0 | 10 |
| Rare | Blue | Crafted upgrade | ×1.3 | 25 |
| Epic | Purple | Crafted upgrade | ×1.6 | 50 |
| Legendary | Orange | Crafted upgrade | ×2.0 | 75 |

The skill marks line up with the profession caps that rank trials already lift (25, 50, 75), so passing a real-life rank trial is what opens the next rarity.

Always show the rarity's name next to the colour. Colour alone fails for colour-blind players and for a child who hasn't learned the code.

### Level

Every piece has an **item level** and needs the hero to be at least that level to wear it. Stat points on a piece are about `item level ÷ 5 × the rarity multiplier`, at least 1, spread over one or two stats.

| Piece | Item level | Rarity | Stat points |
|---|---|---|---|
| Vale leather boots | 3 | Uncommon | 1 |
| Ironcrag metal chest | 14 | Uncommon | 3 |
| Ironcrag metal chest | 14 | Epic | 4 |
| Starfall metal chest | 27 | Rare | 7 |
| Starfall metal chest | 27 | Legendary | 11 |

So a Rare piece from a late region beats an Epic piece from an early one, as in WoW, and no piece stays best for ever.

### Stats from gear

- **Total stat = real-life points + gear points.** The gear part counts only up to half the real-life part (and at least 1). A hero with Strength 6 from workouts can use up to +3 from gear; a hero with Strength 2 uses +1 however good the armour. Gear rewards effort and can't stand in for it. The gear screen shows any points going unused and why.
- The Character tab shows both: "Strength 6 + 3".
- Everything that reads a stat today (the AP pool from STR, Road quest AP from END) uses the total. Pet ability offers use the real-life part, so a pet still reflects how its hero lives.
- The existing % bonuses (`fx` in `shop.js`) stay as a second line on an item.

### Armour sets

Seven regions, three armour types, four pieces each (head, chest, hands, feet): 21 sets, 84 pieces.

| Type | Leans toward | Crafted by |
|---|---|---|
| Cloth | Mind, Craft, Bond (INT, CRE, CHA) | Tailoring |
| Leather | Flexibility, Endurance | Leatherworking |
| Metal | Strength, Endurance | Smithing |

There are no classes, so any hero can wear any type and mix them.

| Region | Item level | Set name idea | Its material |
|---|---|---|---|
| Emberhollow Vale | 1 to 4 | Hearthguard | Herbs |
| Whisperwood | 4 to 8 | Mosswarden | Wood |
| Saltreach Coast | 6 to 10 | Tidecaller | Fish |
| Goldmeadow | 8 to 12 | Harvest | Grain |
| Ironcrag Highlands | 12 to 18 | Ironbound | Iron ore |
| Ashen Wastes | 18 to 25 | Cinderforged | Obsidian |
| Starfall Peaks | 25 and up | Starfall | Star crystal |

- A set piece is first made at **Uncommon**, from the region's material plus the base for its type (cloth, leather or ingots).
- **Improving** a piece keeps the piece and raises its rarity one step: Uncommon to Rare to Epic to Legendary. Each step needs the upgrade recipe, more of the region's material, a higher profession skill and something harder to get: an elite monster's trophy for Epic, star crystal for Legendary.
- **Set bonus:** wearing 2 pieces of one set gives a small bonus tied to the region (for example cheaper travel inside it); 4 pieces give a larger one. This gives a reason to finish a set and to keep an old one for trips home.
- Weapons, shields and trinkets follow the same rarity and level rules but are single pieces, not sets.

### The gear screen

A new Armoury view, reached from the Character tab.

- **Worn:** head, chest, hands, feet, weapon, shield, trinket, pack, tool. That is four armour slots where there is one today; the current `armor` slot becomes chest.
- **Stored:** every other piece the hero owns, sortable by slot, level and rarity, with set progress ("Ironbound 3 of 4").
- **Compare:** tapping a stored piece shows it against the worn one, stat by stat, with capped points marked.
- Gear is kept in its own list (`state.inv` today holds owned item ids and `state.equip` the worn ones; they grow into a list of pieces with rarity). It never uses pack room.
- A kid's view: big pictures, "better" and "not as good" arrows in place of numbers.

### How armour looks on the hero

Decided with Josh: icons and outfit colours first, with room left for full armour art, because wearing armour she can see matters a lot to a young player.

1. **Now: icons.** Twelve base icons (four slots in three armour types) with a colour mask, recoloured per region, inside a rarity-coloured frame.
2. **Now: outfit colours.** The hero's tunic and pants are already recoloured through a mask (`heroPaint()` in `look.js`). Wearing a set chest piece recolours them to the set's colours, and rarity shows on top: plain at Uncommon, a trim colour at Rare, a soft glow at Epic, a shimmer at Legendary. A "show my own colours" switch keeps the look a player chose.
3. **Later: full armour.** Kept possible by three provisions made now:
   - every armour piece carries a `look` id (for example `metal_chest`), unused until art exists;
   - the hero painter gets an armour layer in its draw order, between body and hair, that draws nothing when the atlas has no such part;
   - the hero atlas format allows extra part columns with their own masks, the way hair and hats are added today.
4. **A Pixel Lab trial before committing:** one armour type (metal chest and helm) on one body, standing and in the 8-frame battle pose, made with the same layer method as hair and hats (`art-src/heroes/hero_layers.py`). If the pieces stay aligned across the battle frames and survive recolouring, the full job is three types × four pieces × six bodies, recoloured per region. If not, fall back to whole-outfit variants per armour type.

Existing gear carries over: each of the sixteen current items gets a rarity and an item level from its price and level, and anything a hero owns stays owned and worn.

## Requirements

Built as [plan 63](plans/63-requirements.md) (switch `needs`). The numbers in this section were written before the year-long level curve; the plan has the ones in use. The tool tier is in [plan 68](plans/68-tools-ferry-gems.md), and story quests ask for nothing yet.

A requirement is one shape used everywhere: `req: {lv, st: {END: 6}, ilvl: 20, prof: {tink: 25}, tool: 2}`. One pure function, `meets(hero, req)`, returns what is met and what is missing.

| What | Can require | Example |
|---|---|---|
| A place | Level, a stat | Giant's Stair: Endurance 6 |
| A gathering spot | A tool tier, a stat | Deepvein Mine: a tier 2 pick, Strength 4 |
| An elite monster | Average item level worn | The Caldera wyrm: average item level 20 |
| A recipe | The recipe itself, profession skill, the workshop | Ironbound chest (Rare): the upgrade recipe, Tinkering 25, at Anvilhold |
| A story quest | Any mix | The Sky Citadel gate: every stat at 8 or more |

**Never required:** anything for a real-life quest. Chores, reading, practice, workouts and family quests stay open to every hero at every level. This is a rule for the code, not only a default: `award()` never calls `meets()`.

When something is locked, the card says what is missing and how to get it in real-life terms: "Needs Endurance 6. You have 4. Walks and workouts raise it." For a kid character, one line and a picture.

## Tools

Built as [plan 68](plans/68-tools-ferry-gems.md) (switch `tools`), which has the numbers in use.

A new `tool` slot per gathering type (axe, pick, rod, sickle), three tiers each. The first comes from any general store; the better two are crafted at Anvilhold. A spot can need a tier, and each tier above the need takes 0.5 AP off the unit cost (never below 1).

## Class battles (plan C1, switch `classes`)

With class battles on (`docs/plans/C1-battle-classes.md`) the economy gains three things:

- **Hunts.** Any place outside a town is a hunting ground: a fight for the usual AP, as often as there is AP. A hunt pays class XP, half a wandering monster's gold (a twentieth of each monster's health), the usual loot, and **no hero XP and no gear**, so hero levels still come mostly from real life.
- **Monster parts.** Each monster has its own part (`p_<monster>`), dropped by a quarter of class-battle wins (`partPct`) and always by the day's bounty. Parts take pack room and sell at the market like other monster loot.
- **Fine weapons.** Six earned recipes turn parts into the tier 2 and tier 3 weapon of each class, one rarity above the shop's. Weapons need class level 1, 10 or 20 by tier, not hero level.

More wandering monsters arrive too (up to 5 on the map, 2 or 3 new a day), which raises battle hero XP a little; `battleXpPct` is the lever if game XP drifts above its 30% share.

## Does it add up?

A steady player earns about 10 to 18 AP a day (1 per 1,000 steps, plus up to 10 from quests). All seventeen roads today total 138 AP, which is why AP runs out of uses.

With gathering, one mid-game set piece costs roughly: 8 units at 3 AP (24) plus about 25 AP of travel between the spot and the town, so about 50 AP, or three to four days. A four-piece set at Uncommon is about two weeks; taking it to Epic, with more material per step, another month or more. AP stays short for the whole game. That makes the "dearer late roads" change in the map review (M6) optional.

## Roadmap

Each phase is one or two PRs behind a flag (`gather`, `craft`, `gearstats`).

| Phase | What ships | Needs | Effort | Stream |
|---|---|---|---|---|
| G0. Groundwork | `req-rules.js` with `meets()` and tests; a level and a `gather` field per place in the Map editor; road lengths to one decimal; `has` per town | Map review M1 | M | B, D, G |
| G1. Gathering | Spots at the eight existing places, the Gather card, "keep gathering", the packs, lab controls | G0 | M | D (`gather.js`) |
| G2. Workshops and crafting | Town specialities, workshop sheets, recipes with workshop and profession, earned recipes, refining, meals, the market; monsters' drops changed | G1 | M to L | E (`craft.js`), D (`town.js`) |
| G3a. Gear model and screen | Rarity and item level on every piece, the nine slots, the Armoury view with compare, existing items carried over | G0 | M | E (`gear.js`) |
| G3b. Gear stats | Stat points on gear, total and capped stats, the Character tab | G3a | M | E |
| G3c. Armour sets | The first two regions' sets at Uncommon, the upgrade steps, set bonuses; then one region per PR | G2, G3b, story quests for the recipes | L | E, C |
| G4. Requirements | `req` on places, spots, monsters and recipes; the "what you need" card; kid wording | G0, G3 | M | D, E |
| G5. Tools and extras (**built**, [plan 68](plans/68-tools-ferry-gems.md)) | Tool slot and tiers, the ferry, stat gems at Cinder Keep | G2 to G4 | M | E |

Order: G0 and G1 first, since gathering alone already gives AP a use. G3a can run alongside them, because the gear screen stands on its own. G2 is the big one. Sets (G3c) come last and depend on the story quests that hand out their recipes (roadmap 3.2), so the two need planning together.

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
| Workshop scenes: sawmill, great kitchen, docks and market, glassworks, herbalist, tailor, tannery (the forge reuses `smithy.png`) | 7 | 256×144 | G2 |
| Armour icons: head, chest, hands, feet in cloth, leather and metal, drawn once with a mask and recoloured per region the way heroes are | 12 | 48×48 | G3a |
| Rarity frames for item icons: five coloured borders | 5 | 48×48 | G3a |
| Armour-on-hero trial: metal chest and helm on one body, standing and the 8 battle frames | 1 trial | hero atlas cells | before G3c |
| Gathering-spot map sprites: grove, fishing pier, field, obsidian field, crystal outcrop (the mine entrance prop exists) | 5 | as landmarks | G1 |

## Assumed, to confirm

1. The market sells tier 1 and 2 materials but not tier 3.
2. Crafting costs gold and materials, not AP.
3. Outfit colours come from the set (its region), with rarity shown as trim, glow and shimmer on top. Josh said "colouring the outfit based on the rarity"; if he meant the rarity colour itself (a green, blue, purple or orange outfit), that is a one-line change.
