# Plan 33: gathering spots on the new places, and fog by place (map review M7)

**Goal:** the last two map items from `docs/PARALLEL-PLAN.md` "What's left" that waited on the 28 places. No new save keys; `STATE_V` stays where it is. Fog sits behind one new switch, `placefog`; the spot move uses the switch gathering already has (`gather`).

## Gathering spots

`SPOTS` in `gather-rules.js` now points at the new places, one material each, spread so every region has something to fetch:

| Material | Place(s) |
|---|---|
| Grain | The Old Mill, Windmill Row |
| Herbs | Bramble Crossing |
| Wood | Mossgate |
| Fish | Gullwing Sands |
| Crystal | Moonwell Ruins |
| Ore | Deepvein Mine |
| Obsidian | Glasswalk |
| Star crystal | Stargazer's Rest |

- **Grain stays at the Old Mill too.** The economy doc said "move"; keeping the first-region spot means meals don't wait until content level 9. Windmill Row is the second source.
- `art-src/build.py` reads `SPOTS` (and any `gather` field in `world.js`) and draws a small sprite beside each spot place: grove, pier, grain field, obsidian, crystal, star crystal. The pier is keyed off its baked sea and sits on the shoreline (foot in the water, head dry); the water audit skips it.
- `.github/workflows/build-map.yml` repaints the map when `gather-rules.js` changes, so the sprites reach the live map on the next merge to main. `world.js` and `roads.js` are not touched.

## Fog by place (M7, switch `placefog`)

- Open regions get a light mist (the region's fog picture at 55%) with clear holes cut by an SVG mask: a soft circle at every place she has visited, a narrower trail of circles along each road between two visited places, and one at the hero.
- Closed regions keep their full fog as before; `placefog` only changes regions she can already enter.
- `fogHoles()` in `travel-rules.js` is pure (sizes in `FOG_R`); `tests/gather.test.js` covers it. `travel.js` draws the `<mask>` with a radial gradient so the edges are soft.
- Nothing is saved: the holes come from `state.map.visited`, which the map already keeps.

## Checking it

- Smoke: `s41-fog.mjs` in the project smoke harness (`VISITED=hearth,mill`, `OFF=1` for the before picture).
- Draft map with the spot sprites: `cd art-src && DRAFT=1 python3 build.py` (about 80 s, writes `/tmp/world_draft_2.png`).
