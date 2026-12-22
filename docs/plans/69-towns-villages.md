# Plan 69: one main town and a few villages in each region

**Goal** (Josh, 2026-12-21): "Typically the main town in the region should have all the main buildings but satellite villages should be limited. We might need to form new locations on the map to fit this design goal. Each region should have one major settlement and 1-3 small camps/villages with just the shops that are relevant to the gathering that is nearby."

Step V1 is built, behind the switch `villages`. V2 and V3 are not. It changes the game's map, not only the 3D view, so both maps show it.

## The rule

- **Main town**, one a region: the five main shops (Blacksmith, Outfitter, Mage Tower, Trainer's Hall, Stable) and all seven workshops.
- **Village**, one to three a region: only the workshop that uses what is gathered there or one trail away. No main shops. A camp that is a village keeps its rest by the fire.
- A village's workshop makes tier 1 recipes, like Hearthstead's. Tiers 2 and 3 stay with the speciality town (`WORKSHOP_AT`), so those towns keep their point.
- What it is good for: two wood become one plank, so stopping at the sawmill beside the forest makes room in the pack before the walk home.

## Region by region

"Now" is a place already on the map. "New" has to be added.

| Region | Main town | Village | Gathered nearby | Workshop | Place |
|---|---|---|---|---|---|
| Emberhollow Vale | Hearthstead | The Old Mill | grain | Kitchen | now |
| | | Bramble Crossing | herb | Herbalist | now |
| Whisperwood | Mossgate | a loggers' camp | wood (moves here from Mossgate) | Sawmill | **new** |
| | | a camp by Moonwell Ruins | crystal | Glassworks | **new** |
| Saltreach Coast | Port Brine | Gullwing Sands | fish | Kitchen | now |
| Goldmeadow | Crossroads Keep | Windmill Row | grain | Kitchen | now |
| | | Wayfarer's Rest | hide, from the beasts on the road | Tannery | now |
| Ironcrag Highlands | Anvilhold | Giant's Stair | ore, from Deepvein Mine one trail away | Forge | now |
| Ashen Wastes | Cinder Keep | Cinderford | obsidian, from Glasswalk | Forge | now, with a **new trail** to Glasswalk |
| Starfall Peaks | **none today** | Stargazer's Rest | star shards | Glassworks | now |

So the map needs two new camps, one new trail, and a main town for Starfall Peaks. For that town, Frostgate can grow from a camp into one: it is the first place she reaches there (level 25), so it is where shops help most.

Gearlock Pass and Ashfall Camp have nothing to gather near them and stay rest stops.

## Which workshops a main town has

**All seven, and the best ones still special** (Josh, 2026-12-21, by card). Every main town makes tier 1 of everything. Tiers 2 and 3 stay with the speciality town of each craft, as before. Nobody has to walk to a village for a craft; a village saves the trip back and room in the pack.

## Steps

| Step | What |
|---|---|
| V1 (built) | `VILLAGES` and `WORKSHOP_AT` in `shop.js`, `benches()` in `villages.js`. A village has a page like a town's, with its workshop and nothing else. In 3D, the Old Mill and Bramble Crossing have their building. The villages are the eight places above that are on the map today |
| V2 | The new camps, the trail and Frostgate as a town, as lines in `docs/MAP-PLACES.md`, put on the map by Actions > Build map. This changes the live map, so Josh says when |
| V3 | Village buildings on the 3D map, from the shapes in `map3d-shops.js`, region by region with plan 66's M4 and M5 |

To settle in V2: `art-src/apply-list.mjs` must be able to turn a camp into a town.

Art to request: a town picture for Frostgate, and map pictures for the two new camps. Until then Frostgate borrows Hearthstead's, as any new town does.
