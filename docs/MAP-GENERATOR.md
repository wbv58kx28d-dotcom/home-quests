# A seeded map generator: design

Written 2026-12-15 after the map painting pass (PR 41). A design to decide on, not a build order yet. Nothing here is built.

## Status

- 2026-12-15: Josh chose **use 1, a better single map**, and to **roll the outline as well as the water**.
- Stage 1 is built: `SEED=<n>` in `art-src/build.py` makes the coast detail, islands, rivers and lakes by rule, and `DRAFT=1` writes a preview without touching the live files. Seed 0 is the hand-set map and is what the site builds. Region shapes and places do not move with the seed yet (stage 2 and 3).
- Second cut of the rivers: they now gather into systems (a tributary runs into its parent, and the parent widens below each join), wind round hard ground, keep off the beach and out of towns, and trails cross them square-on where they can (`BRIDGE_SQUARE`). Bridges get a shadow and stone footings; better bridge art is asked for in `ART-REQUESTS.md`.
- **Seed 2 is the live map** (chosen 2026-12-16; `SEED` defaults to 2 in `build.py`). Its rolled rivers and lakes are kept in `art-src/water-2.json` and read back on every build, so the water stays put when places are added or moved. `REROLL=1` rolls it again; `SEED=0` still builds the old hand-set map.
- Known limits: because the region shapes are fixed the outline only changes in its detail, and a bridge on a slanting river still sits askew until the diagonal bridge art lands.

## The idea

One number (a seed) plus a short rule file makes a whole world: its outline, regions, water, places, trails and art. The same seed always makes the same world. Change the seed and you get a different land that follows the same rules.

## Why it is close

`art-src/build.py` is already most of a generator. This is what it decides today from rules and fixed seeds, and what a person still sets by hand.

| Part | Today | Where |
|---|---|---|
| Coast detail, capes, inlets | Rules and seed | `build.py` |
| Terrain inside a region, border bands, grass tints | Rules and seed | `build.py` |
| Forests, wheat plots, hedges | Rules and seed | `build.py` |
| Lava flows, mountain ranges, terraces | Rules and seed | `build.py` |
| Trail routes and bridges | Rules (least-cost path) | `build.py` |
| Scattered props, outlying farms | Rules and seed | `build.py` |
| **Region shapes and order** | By hand | `map.js` (seven SVG paths) |
| **Rivers, lakes, islands** | By hand | `RIV`, `LAKES`, `ISLES` in `build.py` |
| **Places: where, what kind, which region** | By hand | `world.js` (Map editor) |
| **Which places are joined, and the AP cost** | By hand | `world.js` (Map editor) |
| **Place names, descriptions, art** | By hand | `world.js` (Map editor) |

So the painting half is done. The missing half is the four bold rows: layout, water, places and the trail network.

## What a seed would control, stage by stage

Each stage is useful on its own and leaves the current map intact as "seed 0" (its hand-set values kept as a fixed input).

### Stage 1: water and coast from rules (small)

- A height field from noise, highest in the mountain regions.
- Rivers start at high points and run downhill to the sea, joining where they meet, so they grow by the water they collect. Lakes fill the hollows. This replaces `RIV` and `LAKES`.
- Islands scatter offshore by rule (more off rocky coasts) in place of `ISLES`.
- A `SEED` setting for the build, so every random step shifts together.

Worth doing even without the rest: rivers would then follow the land, and the Map editor could offer "new water" as a button.

### Stage 2: regions from rules (medium)

- Region centres are dropped by rule, then grown outward (a Voronoi split with bent edges) to make seven lands of about the right size.
- Rules fix the order, so progression always works: the start region is on a mild coast, each next level band touches the one before, the hardest regions are far from the start, and the finale sits behind them (the review's M5).
- Output: the region shapes that `map.js` holds today, written as data.

This is the step that changes the game's code: `map.js` regions become generated data, and the fog, the level gates and the region bonuses read them.

### Stage 3: places and trails from rules (medium to large)

- Each region gets a quota by kind (for example one town, two landmarks, two camps), placed by rule: towns on rivers or coasts, landmarks on summits, headlands and lake shores, camps at passes and river crossings, nothing closer than a set distance.
- Trails: join each place to its nearest neighbours, add a few loops so there are no dead ends (M4), and set the AP cost from the painted trail's length and the ground it crosses (M6, and the review's point that cost should follow terrain).
- Level per place rises with distance from the start along the trails (M1).
- Names and descriptions: drawn from a word list per region kind, or written once by Claude for a seed and saved.

### Stage 4: the game follows the map (large)

Today game data is tied to named places and regions:

- `shop.js` `TOWNS`: shop tiers and the six town scenes, by place id.
- `gather-rules.js` `SPOTS`: gathering materials, by place id.
- Monsters, pets and armour sets: by region id.
- Every hero starts at `hearth`, and saves store place ids (`map.at`, `visited`).

For a generated world these have to hang off **roles**, not names: "the start town", "the tier 2 town of a forest region", "a landmark in a rock region gives ore". That is a refactor across the economy, pets and combat streams, which are being built right now against the fixed ids.

## What it would be for

Worth being clear on, because it decides how far to go:

1. **A better single map.** Stages 1 and 2 used as a design tool: roll seeds, pick the best land, then hand-tune it in the Map editor. The game keeps one world. Cheap, and no save or data changes.
2. **New lands later.** A second continent or an island chain as end-game content, generated then hand-finished. Needs stages 1 to 3, and the game needs to hold more than one map.
3. **A world per family or per season.** Fully generated, no hand-finishing. Needs all four stages, and saves must survive a world change.

My recommendation is use 1 now, with 2 kept in mind. It gets the visible gain (a land shaped by rules, rivers that follow it) without touching saves or the streams in flight. Use 3 is a different product decision: a hand-named world with a Hearthstead your daughter knows is worth more to a 7-year-old than variety.

## Rules as a file

Whatever the scope, the knobs should move out of `build.py` into one rule file the Map editor can show and change, for example `art-src/worldgen.json`:

```json
{
  "seed": 42,
  "coast": { "grow": 3.5, "ragged": 15, "islands": 5 },
  "water": { "rivers": 5, "lakes": 3, "meander": 1.0 },
  "regions": [
    { "id": "vale", "kind": "meadow", "lv": 1, "share": 0.12, "start": true },
    { "id": "peaks", "kind": "snow", "lv": 25, "share": 0.08, "finale": true }
  ],
  "places": { "town": 1, "mark": 2, "camp": 2, "spacing": 60 }
}
```

A region's `kind` (meadow, forest, coast, farmland, rock, ash, snow) picks its ground, props and trees, so a new kind is a new row plus its textures (`docs/ART-REQUESTS.md`), not new code.

## Traps

- **Saves hold place ids.** A regenerated world must keep ids stable for places that still exist, or heroes are stranded. Under use 1 this never comes up, because ids are set by hand at the finish.
- **Landmark art is per place.** A generated landmark needs a sprite. Either a pool of generic landmark sprites per region kind, or Pixel Lab on demand, which is slow and costs credits.
- **The grounding ring** round each place is a Pixel Lab call per place per change. A seed roll that moves every place makes one call per place.
- **Build time.** About 80 seconds a map. Rolling seeds to compare wants a fast low-detail mode (`S=1`, no props) that draws in a few seconds.
- **`world.js` belongs to the Map editor.** A generator must write through the same publish path, never beside it.
- **Nothing is balanced yet.** Generated trail costs and level gates are starting values, like every number in the other plans.

## Open questions for Josh

1. Which use: a better single map (1), new lands later (2), or a world per family (3)?
2. If 1: should the current land be kept and only its water regenerated, or is a fresh outline welcome while the place names and the order of regions stay?
3. Should the Map editor get a "roll a new land" preview, or is this a tool Claude runs and shows you pictures from?
