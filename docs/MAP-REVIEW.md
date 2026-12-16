# World map: critique and change list

Reviewed 2026-12-15 at `main` `bc8ebdd`: `art/world.webp` (4000×2560) viewed whole and in four close-ups, with `world.js` (14 places, 17 roads), the regions in `map.js`, and the travel rules in `travel.js`. I did not see the map inside the running game, so comments on labels, fog and markers come from the code, not from the screen.

Two parts: how it looks, and how it carries a hero from level 1 to the end. Then a change list, and who should do what.

## What already works

- One consistent pixel style. The towns, the mill, the bridges and the lighthouse are charming and read well up close.
- Whisperwood is a real forest: a dense mass with a river cut through it.
- Regions are easy to tell apart by colour.
- Shoreline foam and sand give the land a clean edge.
- Trails follow the same curves as the travel line, so the hero stays on the road.

## Part 1: how it looks

### 1. The biggest regions are the emptiest

Ironcrag and the Ashen Wastes together cover roughly a third of the land (a rough pixel count puts it near 30%) and hold four places. The whole north-east quarter of Ironcrag has only Dragon's Tooth in it. The south-east grassland between Port Brine, Crossroads Keep and the eastern river is a wide lawn with one trail across it and nothing on it.

Meanwhile the starting valley packs three places and a dozen farmhouses into a small corner. The eye goes to the crowded south-west and slides off the rest.

### 2. Mountains are stamps, not ranges

Ironcrag and Starfall are flat ground with the same peak sprite scattered at even spacing. Nothing overlaps, nothing forms a ridge, a pass or a valley, and there is no tallest point. "Highlands" reads as a gravel car park with cones on it.

The Sky Citadel suffers most. "The end of every great journey" is a 60 px castle on the top edge of the map, level with everything around it and half cut off by the coast.

### 3. Region borders are staircases

Every change of terrain is a hard, blocky step: grass to rock, rock to snow, rock to lava. Snow has a dark rock outline all the way round that looks like a wall. Nothing blends: no foothills, no scree, no dry grass near the ash, no snow patches below the snow line.

### 4. The wheat fields overpower the middle

Goldmeadow is a set of large, bright yellow rectangles with thin green lanes between them. They are the most saturated thing on the map, so they draw more attention than Crossroads Keep, which is the hub of the whole road network. Their straight edges and right angles also look machine-made next to everything else, and some run straight into the lake and river.

### 5. The coast region isn't a coast

Saltreach Coast is painted in the same grass as the Vale. Take away Port Brine and the lighthouse and nothing says "sea": no dunes, cliffs, tide pools, jetties, boats or palms. It is the only region without its own ground.

### 6. One grass for half the map

The Vale, the coast, the lanes of Goldmeadow and the eastern lawn all use the same green with the same flower speckle at the same density. A small shift per region (warmer and drier toward Goldmeadow, lusher in the Vale, paler by the sea) would give each area its own feel at no cost in art.

### 7. Rivers and lakes look dug, not grown

Rivers keep one width from source to sea and run in long 45° staircases. The eastern river is a ruler-straight channel with walled banks from the north to the south coast. The snow river starts in a square notch. Lakes are polygons. Rivers should start thin, widen, wander, and end in a mouth or delta.

### 8. The Ashen Wastes are too dark to read

Near-black ground with dark red cracks leaves almost no contrast for anything drawn on top. Cinder Keep and the Ember Rift are hard to find even zoomed in, and the small volcano props nearly vanish. Labels, the hero marker and monsters will have the same trouble there. Lava should be the light source: glowing rivers and pools, with the ground a notch lighter.

### 9. Decoration competes with destinations

Loose farmhouses, chapels and windmills are drawn at about the same size and detail as real places. Around Hearthstead and Crossroads Keep a player can't tell from the painting which buildings can be visited. Real places need to be clearly bigger, or sit on a cleared plot with a ring of road, and decoration should be smaller and quieter.

### 10. Places are small on a phone

Hearthstead is about 120 px across on a 4000 px map. With the whole map fitted to a phone screen that is roughly 12 px. The map is carried by the overlay markers at that size, not by the painting. Towns could be about one and a half times their current footprint, and landmarks should have a silhouette that reads at thumbnail size (the lighthouse and the standing stones already do; the Moonwell and the Rift don't).

### 11. Trails have one weight and fade on some ground

Every route is the same thin dotted line: the main road to Crossroads Keep and the track to the Moonwell look alike. The dots are clear on grass, weak on wheat, and weak on snow. A main road and a footpath should look different, and each needs an outline that holds on every terrain.

### 12. The land's outline is a blob

The coast is mostly gentle bumps, with long flat runs on the north and east sides and one small inlet in the west. There are no islands, capes, bays or sea stacks apart from the lighthouse. About 40% of the canvas is water, most of it the ocean margin, which costs detail on a phone. A more ragged coast, two or three islands, and less empty margin would help.

### 13. No sense of height or light

Nothing casts a shadow and nothing sits higher than anything else. `build.py` already supports high ground with cliffs (the `hi` layer of `paint`), but `world.js` has no `paint` data, so it isn't used. Cliffs under Ironcrag and a raised plateau for Starfall would fix much of item 2.

## Part 2: how it carries a hero

Assumptions: level L needs `50·L·(L−1)` XP in total, and a steady player earns about 150 XP a day. AP comes at 1 per 1,000 steps plus up to 10 a day from quests, and the pool holds 20.

### 1. Almost everything opens in the first three weeks

| Region | Opens at | Roughly day | Places |
|---|---|---|---|
| Emberhollow Vale | 1 | 1 | 3 |
| Whisperwood | 4 | 4 | 2 |
| Saltreach Coast | 6 | 10 | 2 |
| Goldmeadow | 8 | 19 | 2 |
| Ironcrag Highlands | 12 | 44 | 2 |
| Ashen Wastes | 18 | 102 | 2 |
| Starfall Peaks | 25 | 200 | 1 |

Nine of fourteen places are open by day 19. The other five are spread over the next six months. Between level 12 and level 18 there are about eight weeks with nothing new on the map, then fourteen more before the finale.

### 2. Action points stop mattering

All seventeen roads add up to 138 AP. At 10 to 18 AP a day the whole network can be walked in under two weeks. After the early game the level gates are the only thing holding a hero back, the pool sits full, and steps stop buying anything.

### 3. Four of six landmarks are dead ends

The Moonwell, Tidewatch, Dragon's Tooth and the Ember Rift each hang off one road. A visit costs the road twice, and after the discovery XP there is no reason to return.

### 4. The finale is next door to the mid-game

The Sky Citadel is a 14 AP walk from the Standing Stones, a level 8 area, and the road is drawn straight up from a green meadow. The hardest region, the Ashen Wastes, is in the opposite corner and leads nowhere. The journey has no last leg: the map doesn't make a hero cross the dangerous lands to reach the end.

### 5. One gate per region is too coarse

Seven gates means seven "new land" moments in 200 days. The fog also lifts a whole region at a time, so there are only seven reveals.

### 6. Long roads have nothing along them

Crossroads Keep to Cinder Keep is 12 AP across the empty lawn and over the river with no stop. Anvilhold to the Sky Citadel is 15. A camp halfway would break the trip and give something to discover.

### 7. Road costs don't follow the terrain

Distance per AP runs from about 14 (the roads to the Sky Citadel) to 36 (Hearthstead to Bramble Crossing). That is fine as a design choice, since hard country should cost more, but the map doesn't show why. A road that costs double should visibly climb or cross lava.

## Change list

Effort: S = under half a day, M = 1 to 3 days, L = a week or more. "Who" is explained in the next section.

### Progression (data and rules)

| # | Change | Why | Effort | Who |
|---|---|---|---|---|
| M1 | A level per place, not only per region: an optional `lv` on a place in `world.js`, a field for it in the Map editor, and `canEnter()` using the higher of place and region | Finer gates; something new every 2 levels (Part 2, item 5) | S | Opus |
| M2 | Roughly double the places, from 14 to about 28, weighted to the empty regions: Ironcrag +4, Ashen +4, Starfall +2, Coast +2, Goldmeadow +1, the eastern lawn +1 | Fills the dead months and the empty land (Part 1, item 1; Part 2, item 1) | M for data and text, plus art | Josh places them in the Map editor; Opus writes names and descriptions; landmark art from Pixel Lab |
| M3 | Suggested places. Ironcrag: Gearlock Pass (camp, 12), Deepvein Mine (mark, 13), Stormwatch Tower (mark, 15), Giant's Stair (camp, 16). Ashen: Cinderford (camp at the river bridge, 18), Glasswalk (mark, 19), Ashfall Camp (camp, 21), The Sleeping Caldera (mark, 23). Starfall: Frostgate (camp, 25), Stargazer's Rest (mark, 27). Coast: Gullwing Sands (camp, 6), Smuggler's Cove (mark, 7). Goldmeadow: Windmill Row (camp, 9). Lawn: Wayfarer's Rest (camp, 10) | Concrete starting list; Josh to edit | – | – |
| M4 | Close the dead ends with loops: Moonwell to Standing Stones along the north shore; Tidewatch to the Ember Rift by ferry (opens at 18, a late shortcut home); Dragon's Tooth to Stormwatch Tower | Round trips become circuits (Part 2, item 3) | S | Josh in the editor, to a list |
| M5 | Move the finale behind the hard lands: remove the Standing Stones to Sky Citadel road; reach the Citadel by Giant's Stair, Frostgate and Stargazer's Rest from Ironcrag, with a second way up from the Caldera | The map gets a last leg (Part 2, item 4) | S | Josh in the editor |
| M6 | Later roads cost more: about 15 to 25 AP in Ironcrag and beyond, so a trip there takes two or three days of real activity | AP keeps mattering (Part 2, item 2) | S | Opus proposes, Josh sets |
| M7 | Fog lifts around each discovered place, not per region | Twenty-eight reveals in place of seven (Part 2, item 5) | M | Opus (`build.py` fog step and `travel.js`) |
| M8 | Reasons to come back: region materials for crafting, pet finds and palettes by region, things to do at landmarks (roadmap 2.6) | Already planned elsewhere; listed so the map work leaves room for them | – | Streams D, E, I |

### Looks: rules for the painter (`art-src/build.py`)

| # | Change | Fixes | Effort | Who |
|---|---|---|---|---|
| V1 | Blend bands at every terrain border: foothills and scree between grass and rock, snow patches below the snow line, scorched grass before the ash. Drop the dark outline round the snow | Part 1, item 3 | M | Fable |
| V2 | Mountains as ranges: overlapping peaks along ridge lines with passes where roads cross, bigger sprites at the centre of a range, and cliffs from the `hi` layer | Items 2, 13 | M | Fable |
| V3 | A summit for the Sky Citadel: a raised plateau or single great peak with the castle on top, at least three times its current size, moved off the map edge | Item 2 | M, plus one sprite | Fable, Pixel Lab |
| V4 | Rivers that grow: thin at the source, wider downstream, meanders in place of 45° runs, a mouth at the sea; softer lake shapes; the eastern river loses its walls | Item 7 | M | Fable |
| V5 | Wheat fields: smaller, irregular plots with hedges and lanes, colour pulled back a step, kept clear of water and of Crossroads Keep | Item 4 | S to M | Fable |
| V6 | A grass tint per region, and a real coast ground for Saltreach (dunes, pale grass, rock pools) | Items 5, 6 | S | Fable |
| V7 | Ashen Wastes: ground one step lighter, lava rivers and pools as the bright element, a glow round Cinder Keep and the Rift | Item 8 | S to M | Fable |
| V8 | Two trail weights (road and path) with an outline that holds on wheat, snow and ash | Item 11 | S | Opus |
| V9 | Quieter decoration: smaller farm props, none within a set distance of a real place, a cleared plot under each real place | Item 9 | S | Opus |
| V10 | Towns about one and a half times larger; new sprites for the Moonwell and the Rift that read at thumbnail size | Item 10 | S, plus sprites | Opus, Pixel Lab |
| V11 | Coastline: more ragged outline, two or three islands, trim the ocean margin so land fills more of the canvas | Item 12 | M | Fable; Josh paints the outline in the editor |

Suggested order: M1, then M2 to M6 together (they are one editing session in the Map editor once the list is agreed), then V1, V2, V4 and V7 as the first art pass, since those change the most for the least new art. V3 and the new landmark sprites follow when Pixel Lab art is made. M7 last, because it depends on the final list of places.

## Who should do the work

The split is by the kind of work, not by difficulty.

**Opus, working from this document:** everything in the progression table that is code, and V8 to V10. These have a clear right answer that tests or a quick look can confirm: a new field, a rule, a list of roads, a line style, a spacing rule.

**Fable:** V1 to V7 and V11, the changes to how `build.py` paints terrain. These have no spec to satisfy. Each one is a loop of change the rule, rebuild the map, look at the picture, judge it, and adjust, across a 4000×2560 image where a fix in one region can spoil the border with the next. The judging is the work, and this document can't do it in advance: "ranges, not stamps" is a direction, not a recipe. That open-ended visual iteration is where a stronger model earns its cost.

Whoever does the art pass, two rules matter more than the choice of model:

1. **Rebuild and look after every change**, at full size and at phone size, and put before-and-after crops in the pull request so Josh can judge by eye.
2. **One change per pull request.** `build.py` draws each step from its own random seed, so a change should only move its own area; a PR that changes rivers and mountains together can't be reviewed.

**Josh:** the Map editor is the only safe way to change `world.js`, so placing the new places and roads, and painting high ground and the coastline, is his. A list to work from (M3 to M5) makes that one sitting.
