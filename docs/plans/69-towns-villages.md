# Plan 69: one main town and a few villages in each region

**Goal** (Josh, 2026-12-21): "Typically the main town in the region should have all the main buildings but satellite villages should be limited. We might need to form new locations on the map to fit this design goal. Each region should have one major settlement and 1-3 small camps/villages with just the shops that are relevant to the gathering that is nearby."

Steps V1 (switch `villages`) and V2 (places on the map) are built. V3 is not. It changes the game's map, not only the 3D view, so both maps show it.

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
| Whisperwood | Mossgate | Timber Hollow, a loggers' camp | wood (moves here from Mossgate) | Sawmill | **new**, on the trails from Mossgate to Bramble Crossing and the Standing Stones |
| | | Glimmer Cove | crystal, from Moonwell Ruins one trail away | Glassworks | **new**, halfway from Mossgate to Moonwell Ruins |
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
| V2 (built) | The new camps, the trail and Frostgate as a town, as lines in `docs/MAP-PLACES.md`, put on the map by Actions > Build map with the list ticked. A trail split by a new camp costs the same in all. The Peaks' Elite moves from Frostgate to Stargazer's Rest, since an Elite stands outside the towns. The places are on the map whatever the switch says; the workshops there need `villages` |
| V3 | Village buildings on the 3D map, from the shapes in `map3d-shops.js`, region by region with plan 66's M4 and M5. Built: Emberhollow Vale, Whisperwood |

The place list has two lines for this: `town Name` turns a camp into a town, and `spot Name, wood` (or `none`) says what is gathered at a place.

Art asked for in `docs/ART-REQUESTS.md` ("Towns and villages"): a town picture and a larger map picture for Frostgate, and a map picture and a scene for each new camp. Until they land, Frostgate shows its own scene, Timber Hollow the hamlet and Glimmer Cove the signpost camp.
