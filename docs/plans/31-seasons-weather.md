# Plan 31: seasons, weather and a living map

**Goal:** the map feels alive and follows her real year. Snow falls on the Vale in December, blossoms come in spring, rain falls when it rains, the light changes with the time of day, and trees and grass move in the wind. Each season brings a short festival of real-life quests. Weather gives fights a small nudge (rain makes Water hit harder), never a wall.

**From:** Josh, 2026-12-19, approving the coordinator's "Seasons and weather" pitch, plus his own ask for "dynamic touches to the map: things moving in the wind, wind streaks in the air, rain, day/night cycle".

## How it works today

- The map is one painted picture (`art/world.webp`, 4000 x 2560, built by `art-src/build.py` from `world.js`), with an SVG layer on top for fog, labels, the hero, monsters and markers. Nothing on it moves except the hero along a road.
- The map knows no date, no time of day and no weather. Fights know seven elements (`class-rules.js`) and a 1.5x strong match-up.
- Real-life quests come from the board, dailies and the chore library. Nothing is tied to a time of year.

## The design

Two switches, both off by default, so the look can go on before the gameplay does:

- **`livemap`** (Map: weather, seasons, day and night, and things moving in the wind). Looks only.
- **`seasons`** (Seasons: festivals with real-life quests, and weather that helps an element in fights). Needs nothing from `livemap`, but reads best with it.

### 1. The calendar and the clock

- **Season** from the device's date, northern hemisphere, by month: Dec to Feb winter, Mar to May spring, Jun to Aug summer, Sep to Nov autumn. The last week of a season blends into the next (a few blossoms in late February, the first orange leaves in late August).
- **Time of day** from the device clock: dawn 6 to 8, day, dusk 17 to 19:30 (later in summer, earlier in winter, from the month), night. A grown-up can pin it to "always day" in Admin.
- All of this is a small pure module, `sky-rules.js`, so tests can set any date and hour.

### 2. Today's weather

One weather for the whole family per game day, one of: **clear, cloudy, rain, storm, snow, windy, fog**.

- **Source (open call 1):** the real weather where the family lives, or made-up weather from the date.
  - Real weather: a grown-up types the town once in Admin. The game asks the free Open-Meteo service (no key, no account) for today's weather at that town, at most once an hour, and keeps the answer on the device. Only the town's rough position leaves the device.
  - Made-up weather, used when there is no town set, when offline, or if real weather is off: a dice roll seeded by the date, weighted by the season (snow only in winter, more rain in spring, storms in summer, wind and fog in autumn). Same answer on every device that day.
- The map card shows one line: "Snowy morning in the Hearthlands".

### 3. The living map (switch `livemap`)

Everything is drawn in code over the painted map. No new painted art is needed for the first build.

**One new build output, `art/world-fx.png`:** `art-src/build.py` already knows where every tree, field, patch of water and road is. It writes a small mask beside `world.webp` (2000 x 1280, one colour channel each for trees, open ground and water). The game uses the mask to know where to draw each effect. Rebuilt with every Build map run, so the Map editor keeps working as it does.

**Map-space layers** (inside the zoomed map, so they pan and zoom with it):

| Layer | What it does |
|---|---|
| Season tint | Winter: snow over open ground and tree tops in every region but the Coast and the Ashen Wastes, pale ice on lakes. Spring: pink and white blossom specks on the trees, brighter grass. Summer: warmer, richer greens. Autumn: orange and red on the trees, golden fields. |
| Light | A colour wash by time of day: warm dawn, none by day, orange dusk, deep blue night (dark enough to read as night, light enough that she can still find everything). Cloudy and rain dim it a little. |
| Night lights | At night every town's windows glow (a soft warm light at each town's box), with a flicker. The hero's place gets a small lantern glow. |
| Water | A slow glint that drifts across rivers, lakes and the sea; ripples when it rains. |

**Screen-space layer** (one canvas over the map view, never takes taps):

| Weather or time | What moves |
|---|---|
| Wind (every day, stronger when windy or stormy) | Wind streaks: thin white curls that drift across the view. A gust of light that runs across tree areas, so the woods look like they sway. Grass shimmer on open ground. |
| Rain, storm | Slanted rain; a storm adds a flash of lightning every 10 to 20 seconds (a soft flash, no strobe). |
| Snow | Falling flakes that drift with the wind. |
| Fog | Slow drifting fog banks. |
| Cloudy, rain | Cloud shadows sliding over the land. |
| Spring and autumn | A few petals or leaves blown across. |
| Summer nights | Fireflies near the woods. |
| Clear nights | A few twinkling stars over the sea. |

**Speed and calm:**

- At most about 150 moving things at once, drawn 30 times a second, only while the Map tab shows and the app is on screen.
- **Reduce motion:** with the device's reduce-motion setting on, or with "Map motion" off (a toggle on the map card, kept on the device), nothing moves. The season, light, snow and night lights still show as a still picture.
- The plain map styles (not the painted one) get the light and weather only.

### 4. Weather in fights (switch `seasons`)

- Today's weather helps one element by **+15%** damage, on top of the match-up. Rain: Water. Storm: Storm. Clear day: Light. Clear night: Shadow. Snow and fog: Stone. Windy: Leaf. Cloudy: none.
- The battle screen shows it in one line under the monster: "Rain: Water hits a little harder today."
- It never makes anything weaker, so no fight is harder than it is today.

### 5. Festivals (switch `seasons`)

One short festival in each season, about two weeks long, with five real-life quests and one map quest.

| Festival | Dates | Real-life quests (pick any) | On the map |
|---|---|---|---|
| **Frostfire Nights** | Dec 15 to Jan 5 | Make cocoa with a grown-up, a winter walk, make a paper snowflake, make a card for someone, help with a holiday meal | Lanterns in Hearthstead's square |
| **Blossom Fair** | Mar 20 to Apr 5 | Plant a seed, find five kinds of flower, fly a kite or blow bubbles, spring-clean your toy box, eat a picnic lunch | Blossom garlands on the towns |
| **Lantern Midsummer** | Jun 21 to Jul 5 | Watch a sunset, water the garden, read outside, play a game outdoors after dinner, make lemonade | Paper lanterns at night |
| **Harvest Moon** | Oct 10 to Oct 31 | Rake or jump in leaves, bake with apples or pumpkin, collect five coloured leaves, help pick dinner's vegetables, carve or paint a pumpkin | Pumpkins and a big orange moon at night |

- The quests show in a festival card at the top of her board while the festival runs. Each pays like a normal quest: XP, AP and **Stars**, and goes through the grown-up Approve check when that is on (plan Grown-up checks).
- Finishing **three** of the five earns the festival's keepsake ("Frostfire Friend 2026"), shown on the festival card, with 100 XP and a line in her log. The keepsake is per year, so a festival can be earned again next year.
- Festival quests pay `stars('fest')` (1 to start) and wait for a grown-up's check like any quest of that skill.
- Moving a festival's dates or turning one off is in the rules (`settings.fest`); the Admin boxes for it come later if Josh wants them.
- Later, with art: a festival badge picture, and the keepsake as a title in her collection.

### 6. Her save

- New key `state.fest = { [festId + year]: { done: [questIds], kept: true } }`. `STATE_V` 15 (check the number at build time: another plan may have taken 15).
- Settings gain `sky = { town, lat, lon, real: true, alwaysDay: false }` and `fest = { [id]: { off, from, to } }`.
- On the device, outside the save: `hq-weather` (today's fetched weather and when) and `hq-mapmotion`.

## What it needs from art (open call 4)

Nothing for the first build: every effect is code-drawn. Optional later Pixel Lab requests, in `docs/ART-REQUESTS-SEASONS.md`:

- Four festival badges (64 x 64) and four festival decorations for Hearthstead (lanterns, garlands, paper lanterns, pumpkins).
- Snowy variants of each town's sprite, if the code-drawn snow on roofs looks thin.

## As built (first PR)

- `sky-rules.js` (pure) and `tests/plan31.test.js`; `livemap.js` (the layers, the moving canvas, real weather, the Admin card, the Test lab's Map sky card); `festival.js` (the board card and `festKid()` rows); the weather bonus in `combat.js`.
- `art/world-fx.png` is written by `build.py` (run with `FXONLY=1 GROUND=0` to make just the mask, about 90 seconds) and committed by the Build map workflow.
- `STATE_V` 15 for `state.fest`; it is in the Quests reset group.

## Build order

1. `sky-rules.js` (season, time of day, made-up weather) with tests.
2. `build.py` writes `art/world-fx.png`; check it lines up with `world.webp`.
3. The living map behind `livemap`: tint, light, night lights, then the moving canvas, then reduce-motion.
4. Real weather: Admin town box, the fetch, the device cache, the fallback.
5. Weather in fights, then festivals, behind `seasons`.
6. Screenshots of each season, weather and time of day, and a smoke run with both switches on.

## Left out on purpose

- The southern hemisphere (one setting later if ever needed).
- Weather that blocks travel or makes fights harder.
- Sound (rain on the roof would be lovely, but the game has no sound yet).
- Real holiday names: festivals are the game's own, so every family can join in.

## Open calls for Josh

1. Where the weather comes from: real weather at home, or made-up weather from the date.
2. How dark night gets, and whether the map follows the clock at all.
3. Festivals: four a year at about two weeks each, or one every month.
4. Art: code-drawn only, or also ask Pixel Lab for festival badges and decorations.

## Tests

- `tests/plan31.test.js`: season by date and the blend week, time of day by month and hour, the seeded weather (same day same answer, snow only in winter), the weather bonus per element, festival dates across the new year, three of five keeps the keepsake once per year.
