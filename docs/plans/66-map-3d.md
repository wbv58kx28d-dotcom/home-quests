# 66. The map in 3D, one region at a time

Switch `map3d` (off), group Story and map. No new save keys, no Firestore rules, no changes to travel, AP, levels or what a place asks for. This is how the map looks and how you move around it.

Josh, 2026-12-21, after trying a 3D piece of the home valley: "an incredible step forward". His calls:

- **3D land first, then 3D places.** Every region's land goes 3D with today's place pictures standing on it, then places get models a region at a time.
- **One region on screen at a time**, reached from an **overworld map that is a still picture** of all the regions together.
- **The Map editor is on hold** while this is built.
- **No clean-up of the painted map first.** Mistakes are fixed as each region is built (see "What carries over").

**Built so far:** M1, Emberhollow Vale. M2, the whole map's regions and the signposts between them. `map3d-view.js` opens and closes it in the Map tab, `map3d.js` draws, `map3d-models.js` has the buildings, `map3d-land.js` reads a region's picture. A region opens in 3D once it is in `REGIONS3D` (`art-src/build3d.py`) and `REGIONS_3D` (`map3d-view.js`).

## What she sees

1. **Overworld.** The Map tab's far view: one still picture of the whole land, seven regions she can tap, fog over the ones she can't enter yet with the level they open at, and a marker where she is. Tapping an open region goes in.
2. **Region.** The land in 3D from a high angle. Drag to move, pinch to zoom, two buttons to turn it by an eighth. The map opens on the region the hero is in, centred on her.
3. **Crossing.** Nine of the 35 trails go from one region to another. The view follows the hero: when she passes the middle of such a trail, the map changes to the next region. A signpost where the trail leaves the region does the same by tap.

The camera never leaves the region, and a strip of about 30 map units of the neighbour is drawn past the border under a light mist, so no trail ends at a cliff edge.

## How it is drawn

The demo's renderer (`map3d.js`), which works like the chest (plan 65): plain WebGL, no library. Shapes are drawn at pixel-art size; the first pass stores a palette row and a tone, the second adds the dark outline and looks colours up in palettes taken from the map's own art. The camera has no perspective and moves by whole pixels, so nothing shimmers when the map is dragged. Seasons are other palette rows. Day and night are another light and tint. The sun's shadow is drawn again only when the sun moves.

**Everything she taps stays as it is today.** The hero, family, pets, monsters, quest markers, waystones, name tags and the travel line are an SVG layer over the 3D picture, placed with the renderer's `project()`. That keeps `mapLayer()`'s pictures, tap areas and rules in one place, and it means a house can never hide the hero, which the demo did.

`travel.js` splits: what the map shows (who stands where, which trail is lit, what is locked) stays, and where it lands on screen comes from the view in use, flat or 3D.

## The files a region needs

A new script, `art-src/build3d.py`, runs after `build.py` in the same `build-map.yml` job and uses what `build.py` already works out: land, water, trails, trees and props. It writes per region:

- `art/map3d/<region>.png`: distance to water, sand, forest and trail, plus height and mist, one value a map unit
- `art/map3d/<region>.json`: trees, props, buildings, trails and places
- `art/map3d/<region>-art.png`: pictures of the places with no model yet

The whole Vale (507 x 396 units with its strip of neighbours) is 319 KB, 59 KB and 3 KB. Only the region on screen is downloaded.

**Height is made by rule.** The painted map has no heights, only high and low ground. The rule: land rises away from water, hills stand under forests, high ground steps up in banks, and the ground is level under places and gentle along trails. Ironcrag and Starfall need real mountains, which is new work (step 4).

### What carries over

| From the painted map | In 3D |
|---|---|
| Where places, farms, fields and trees stand | Kept. All 70 places and buildings were checked: two pairs come close to touching, none collide |
| Buildings bigger in 3D than their pictures | The ground check moves a farm or field that would touch a home to the nearest free spot. In the demo it moved four, by 0.5 to 5 units |
| Stair-stepped coast and region borders, stray islets | Do carry over. `build3d.py` smooths the outline and drops land under a set size. The painted map is not touched |

## Steps

Each step is a PR of its own and leaves the switch usable.

| Step | What | Done when |
|---|---|---|
| **M1. The valley, for real** | Emberhollow Vale whole (444 x 340 units, against the demo's 310 x 210) in the Map tab behind `map3d`. Live hero, travel, monsters, markers, fog, places' cards. The demo's three modelled places. Every other region still opens the painted map | Josh plays a day on it. **At least 30 frames a second on her iPad and on Josh's phone** |
| **M2. Overworld** | The still picture, region taps, crossing between regions. Until every region is built the picture is today's painted map made smaller | Walking Bramble Crossing to Mossgate and back changes the view both ways |
| **M3. Sky** | Season, real weather, night by the clock, town lights and festival pieces from `livemap.js`, redone for 3D. Rain and snow fall over the view as they do now | The Test lab's "Map sky" card works on both maps |
| **M4. The other six regions' land** | In the order she reaches them: Whisperwood, Saltreach, Goldmeadow, Ironcrag, Ashen Wastes, Starfall. Today's place pictures stand on the land | All seven open in 3D. The overworld picture is then taken from the 3D regions, by the build, so the two always match |
| **M5. Places in 3D** | Models region by region in the same order, 25 after the valley's three | Each region goes live when its places are done |
| **M6. Flat map retired** | It stays as the fallback only | One release with `map3d` on and no complaints |

**Whisperwood is built** (2026-12-22), land and places together: Mossgate (three great trees with homes in them, rope bridges, all twelve shops round them), Moonwell Ruins, Timber Hollow and Glimmer Cove (`map3d-places.js`). Trees more than 7 units inside a forest are drawn with a third of the sides (`deepTree`), so the whole region is about 250,000 triangles, close to what the valley had when it ran at 60 on Josh's phone. Its own speed on a phone or iPad is not read yet. Forest trees stand back from a settlement. A signpost that would cover a place moves on along its trail.

To add a region: its id in `REGIONS3D` and its places in `MODELS` (`art-src/build3d.py`), its id in `REGIONS_3D` (`map3d-view.js`), its places in `KEEP` and `make` (`map3d-places.js`), and its town and villages in `TOWN_SHOPS` (`map3d-shops.js`).

**Towns show their shops** (Josh, 2026-12-21: "we'll want some more variety in the buildings. Perhaps we make so that it is clear what shops are available in each location"). Each kind of shop gets one building shape, used in every town, with a hanging sign carrying the shop's own icon (`SHOPS` in `shop.js`). A town's roofs and walls follow its region, and its size follows its tier (1 to 3). A shop hidden by `shopGate()` keeps its building but has no sign.

Built so far: Hearthstead, all 13 shapes but the market (`map3d-shops.js`). The buildings stand in rings round the well, doors to the middle, each on the nearest free dry ground. Signs show from the usual zoom up. Buildings and signs are only to look at: the whole town is one button, as before (Josh, 2026-12-21: tapping small buildings "would be cumbersome").

| Building | Told by | Towns |
|---|---|---|
| Blacksmith | open front, glowing hearth, anvil, wide chimney | all six |
| Outfitter | striped awning, clothes on a line | all six |
| Mage Tower | tall round tower, pointed roof, lit top window | all six |
| Trainer's Hall | long hall, banners, practice dummies | all six |
| Stable | big open doors, hay, a paddock | all six |
| Land office | small house with a notice board | Hearthstead |
| Forge / Sawmill / Tannery / Glassworks | furnace / log pile and saw / hides on frames / kiln with a tall round chimney | Hearthstead, and Anvilhold / Mossgate / Crossroads Keep / Cinder Keep |
| Kitchen / Tailor / Herbalist | outdoor oven / dyed cloth on poles / glass-roofed herb beds | Hearthstead, and Port Brine / Port Brine / Mossgate |
| Market | stalls round a square | Crossroads Keep |

**How towns look: "Cozy + Crisp"** (Josh, 2026-12-21, from mockups: "the buildings lack a bit of contrast", then "mix cozy and crisp"). Cream walls against dark timber, a big step between sun and shade, an ink line round every building, windows lit at all hours, a cobbled square, and roofs in six muted colours (`brick`, `teal`, `plum`, `navy`, `gold`, `sage` in `map3d-shapes.js`), one kind of shop to a colour where there are enough. In winter the snow slides off the foot of a roof, so its colour still tells the shop.

The five main shops are the same everywhere, so a town's workshops are what tell it apart: they stand nearest the square.

Places to model: Whisperwood 2, Saltreach 4, Goldmeadow 4, Ironcrag 6, Ashen Wastes 6, Starfall 3.

M4's hard ones, to try early as pictures before building them in:

- **Whisperwood** has about 4,100 trees, against 600 in the demo's piece. The inside of the forest becomes a few shared clumps, and single trees stay at the edges.
- **Ironcrag and Starfall** need ridges and peaks made from the land itself. Today they are 90 separate mountain pictures.
- **Ashen Wastes** needs glowing lava that lights the ground, by day too.

## Speed

Measured so far: only emulated phones on a computer with no graphics chip, which says nothing about a real one. Josh read 60 on the demo on a phone, after a few seconds at 30. The iPad draws more pixels and can only be checked in the game: Test lab, "Map in 3D", shows frames a second in the map's corner. If it is under 30:

1. leave out the water's reflection (the demo already does this by itself when it is slow)
2. draw the land in tiles and skip the ones off screen (built in M1, trees too)
3. draw still parts once and redraw only when the view moves

The map stops drawing when its tab isn't showing. It gives its WebGL context back when she leaves the tab, as the chest does, since iPhones allow only a few at once.

## When 3D can't run

No WebGL 2, a lost context that won't come back, or a region file that fails to load: the painted map opens instead, with a line saying so. "Reduce motion" keeps the still picture and stops wind, smoke, water and wheels. The "Roads from" list stays the way to travel without the map picture.

## The Map editor

On hold means no new editor work, and nobody moves places or repaints land while regions are being built. Nothing is removed. A place edited anyway still reaches both maps, since `build3d.py` runs in the same job, but its ground may need another look. Afterwards the editor needs a height brush and a 3D preview, planned then.

## My picks, easy to change

- **Turning by eighths**, with buttons. Free turning makes the pixels crawl.
- **Place pictures always face the viewer** until M5. They look right from the front and show the same face when the map is turned.
- **The hero stays a Pixel Lab picture.** People, pets and monsters are not going 3D.
- **Region order is the order she reaches them**, so she sees new land before she needs it.

## Tests

- `tests/plan66.test.js`: every region has its files; every place and trail of `world.js` is in its region's file; every trail between regions has a crossing in both; no two buildings share ground; no building stands in water or on a trail.
- A screenshot run of all seven regions by day and by night, on phone and tablet sizes.
- The robots (plan 61) play with every switch on and have no graphics chip, so they get `map3d` pinned off, plus one short run of their own that walks a trail in 3D.
