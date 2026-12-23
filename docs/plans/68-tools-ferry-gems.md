# 68. Gathering tools, the ferry and stat gems (economy G5)

Three switches, all off by default: `tools` (needs `gather`), `ferry`, and `gems` (needs `craft` and `gearstats`). No new save keys, no `STATE_V` change, no rules change, no map change.

This is the last step of `docs/ECONOMY.md`. The numbers here are the ones in use.

## Tools

Four kinds, three tiers. Each tier is an ordinary owned item (`axe1`, `axe2`, `axe3`).

| Tool | Gathers |
|---|---|
| Sickle | Herbs, grain |
| Axe | Wood |
| Fishing rod | Fish |
| Pick | Crystal, iron ore, obsidian, star crystal |

| Tier | Rarity | Where from |
|---|---|---|
| 1 Iron (rod: Simple) | Normal | Any Outfitter, 30 gold |
| 2 Steel (rod: Sturdy) | Uncommon | The Forge in Anvilhold (Tinkering 20, 3 ingots, 2 planks, 80 gold), or an Outfitter in a bigger town for 360 gold |
| 3 Runed | Rare | Only the Forge in Anvilhold (Tinkering 45, 4 ingots, 2 planks, 2 obsidian, 220 gold) |

- **Nothing to put on.** Gathering uses the best tool she owns by itself. The Armoury shows the four as a tool belt in place of the empty Tool slot. Tools have no stat points, take no pack room and never drop from monsters.
- **The need is by material tier:** herbs, grain, wood and fish need no tool, crystal and iron ore a first pick, obsidian and star crystal a second. The Map editor's data can say otherwise for one spot: `gather: {req: {tool: 2}}`.

AP a unit:

| Spot | By hand | Tier 1 | Tier 2 | Tier 3 |
|---|---|---|---|---|
| Tier 1 (2 AP) | 2.5 | 2 | 1.5 | 1 |
| Tier 2 (3 AP) | shut | 3 | 2.5 | 2 |
| Tier 3 (4 AP) | shut | shut | 4 | 3.5 |

`toolStep` (0.5) is the setting behind the steps.

**Changed from `ECONOMY.md`:**

- The starter lands work by hand at half an AP more. As written, a new hero would have walked to the Old Mill and been sent back for a sickle.
- Iron ore needs a first pick and not a second, because the second pick is made of iron.
- A second-tier tool can also be bought, dear. Otherwise a hero who does no Tinkering in real life could never gather obsidian, and Ashen Wastes armour in cloth would be shut to her too.
- Tool recipes are known from the start. The skill and the town gate them; paying 250 gold a recipe on top would never earn itself back.
- Only the next tool of each kind is listed at the Forge.

Someone who is keep-gathering when the switch goes on may carry on until she leaves.

## The ferry

One boat, three stops: Port Brine, Tidewatch Lighthouse, the Ember Rift.

| Trip | Ferry | By road |
|---|---|---|
| Port Brine to Tidewatch | 1 AP, 10 gold | 2.5 AP |
| Tidewatch to the Ember Rift | 4 AP, 40 gold | 22 AP |
| Port Brine to the Ember Rift | 5 AP, 50 gold | 19.5 AP |

- **Only to a stop she has already reached by road.** So it never opens a new place early or skips part of the map: it is the shortcut home that `docs/MAP-REVIEW.md` (M4) asked for.
- She pays the whole fare from her pool and lands at once. There is no half-finished crossing to save, so an older copy of the game can read the save.
- It counts as an arrival (15 XP, like any place she has been to) and ends a waiting route.
- It is not a road: `world.js` doesn't hold it, route planning doesn't use it, and `ferry-rules.js` has the way over the water, drawn as a dotted line on the painted map once both ends are found.
- Where: a card on the Map tab at each stop, a section in Port Brine's town screen, and a line on the card of a stop she taps.
- `ferryPct` (100) scales the gold fare.

## Stat gems

| Gem | Adds | Made from | Asks for |
|---|---|---|---|
| Strength gem, Mind gem and so on, one a stat | +2 | 3 crystal, 1 obsidian, 80 gold | Bardcraft 20 |
| Bright gem | +4 | the plain gem, 2 crystal, 2 star crystal, 240 gold | Bardcraft 45 |

- Made only at the Glassworks in Cinder Keep. The twelve recipes stay off every list until she has been there.
- **Rare or better gear holds one gem each:** head, chest, hands, feet, weapon, shield, trinket. It gives the step from Uncommon to Rare something to show for itself.
- Set, swap and take out in the Armoury, anywhere: tap a worn slot. A gem always comes back to the pack, even a full one, and stays in a piece that is improved.
- Gems count as gear points, so the half-of-real-life limit holds. They let her pick which stat, and never replace a real-life one.
- A gem is kept on the piece (`{uid, id, r, ilvl, gem: 'gem_str1'}`). A shop-bought Rare piece becomes a piece of its own when its first gem goes in. The market doesn't buy gems, so one can't be sold by a slip for 5 gold.

## Also fixed

In a fight the hero held the plain sword whenever the weapon worn was a piece of its own (a Fine or Legendary one). With gems that would have been most late weapons. The battle picture now reads the weapon itself.

## Art

The delivered tool icons are used as tier 1. `art-src/gear/tools_gems.py` recolours them for tiers 2 and 3 and makes the gems from the crystal. The ferry has a stand-in; the request is in `docs/ART-REQUESTS-CRAFT.md` section 4.

## Left for later

- The ferry's way on the 3D map (plan 66), when that reaches the coast.
- Better tools shown in the hero's hand while gathering.

## Files

`tools-rules.js`, `ferry-rules.js`, `gems-rules.js` (pure), `tools.js`, `ferry.js`, `gems.js`, `gear-rules.js`, `gear.js`, `gather.js`, `craft.js`, `town.js`, `travel.js`, `sets-rules.js`, `combat-rules.js`, `combat.js`, `tests/plan68.test.js`.
