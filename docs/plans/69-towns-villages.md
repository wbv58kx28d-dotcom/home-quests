# Plan 69: one main town and a few villages in each region

**Goal** (Josh, 2026-12-21): "Typically the main town in the region should have all the main buildings but satellite villages should be limited. We might need to form new locations on the map to fit this design goal. Each region should have one major settlement and 1-3 small camps/villages with just the shops that are relevant to the gathering that is nearby."

Draft. Nothing here is built. It changes the game's map, not only the 3D view, so both maps show it.

## The rule

- **Main town**, one a region: the five main shops (Blacksmith, Outfitter, Mage Tower, Trainer's Hall, Stable) and its workshops. Which workshops is the open question below.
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

## Open question

Which workshops does a main town have? Today Hearthstead has all seven, and the other five towns have one or two each.

1. **All seven in every main town**, tier 1, with the speciality ones better, as today. Closest to Josh's words. Nobody has to walk to a village, and villages save pack space.
2. **Only its speciality**, as today. Villages become the only place for the rest, so they matter more, and a craft can mean a longer walk.

## Steps

| Step | What |
|---|---|
| V1 | `WORKSHOP_AT` by place, villages included, and a village's card on the Map opens its workshop. Behind a switch, `villages` |
| V2 | The new camps, the trail and Frostgate as a town, as lines in `docs/MAP-PLACES.md`, put on the map by Actions > Build map. This changes the live map, so Josh says when |
| V3 | Village buildings on the 3D map, from the shapes in `map3d-shops.js`, region by region with plan 66's M4 and M5 |

To settle while building: `art-src/apply-list.mjs` must be able to turn a camp into a town. The "speciality town" is found from `WORKSHOP_AT`, so villages have to be kept out of that lookup.

Art to request: a town picture for Frostgate, and map pictures for the two new camps. Until then Frostgate borrows Hearthstead's, as any new town does.
