# 15. Story quests: a tale for every region (roadmap 3.2)

Behind a new switch, `story`, off by default.

## What and why

The map has seven regions, level gates, towns, camps and landmarks, but nothing ties a region together or gives its landmark a point. A story quest is one short tale per region that walks the hero through it and ends at its landmark, with the Sky Citadel as the finale of the whole map. Finishing one teaches a crafting recipe, so stories are also how a hero earns better things to make (`docs/ECONOMY.md` "Recipes are earned"; the armour set recipes join in plan 16).

The game's rule is half real life, half game, so a story is too: its steps alternate between things done on the map and real-life quests.

## The shape of a story

Five steps, the same shape in every region, with that region's own words:

| # | Step | Done when |
|---|---|---|
| 1 | **Go** to the region's town (or its first place) | She arrives, or is already there |
| 2 | **Real life:** finish 3 real-life quests | Any quest counts 1. A quest in the region's own skill counts 2 |
| 3 | **Fight:** win 2 battles in the region | A battle or a passive win there |
| 4 | **Real life:** 3 more | As step 2 |
| 5 | **The landmark:** reach it and do what there is to do there | With `places` on: a win at the landmark's activity. With it off: arriving |

- The counts grow with the map: 3 real quests and 2 fights a step in the first two regions, 4 and 3 in the middle three, 5 and 3 in the last two. A story is about a week of regular play (30 minutes a day, 5 days), which fits the year's pace (`10-map-pacing.md`): regions open at weeks 0, 1, 3, 6, 13, 25 and 40.
- **Real-life quests are never gated.** A story step waits for them; it never stops her doing one, and every quest pays exactly what it always pays. The story only counts them.
- "A quest in the region's own skill" uses the region's bonus profession that the map already has (Hearthkeeping in the Vale, Lore in Whisperwood, Cooking on the coast, and so on), so a story nudges toward one kind of real effort without requiring it.
- A step whose feature is off, or whose place isn't on the map, is skipped, so a story can always be finished.

**One story at a time.** She follows one story; real-life quests and fights count for that one. The game picks the first open story for her, and the card lets her follow another. A region's story opens when her level opens the region. Starfall's story, the Sky Citadel, opens only when the other six are finished and Starfall is open.

## The seven stories

| Region | Story | Ends at |
|---|---|---|
| Emberhollow Vale | The Mill That Stopped | The Old Mill |
| Whisperwood | The Light in the Well | Moonwell Ruins |
| Saltreach Coast | The Lamp That Went Dark | Tidewatch Lighthouse |
| Goldmeadow | The Song of the Stones | The Standing Stones |
| Ironcrag Highlands | The Tooth of the Mountain | Dragon's Tooth |
| Ashen Wastes | The Ember Below | The Ember Rift |
| Starfall Peaks | The Road to the Sky | Sky Citadel |

Each has an opening line, a line per step and an ending, written for a 7-year-old to read with a grown-up. The words are in `story-rules.js` (`STORIES`), with the place names filled in from the map, so the stories still read right after the 28 places are pasted and if a place is renamed in the Map editor.

## What finishing pays

- **A recipe:** the next recipe she doesn't know from the workshops of that region's town (with `craft` on). Plan 16 adds the region's armour set recipes here.
- **XP and gold,** small and fixed: `storyXp` 120 and `storyGold` 25 (the same ceiling as a map quest marker), XP cut by the battle XP share like other game XP. No Stars: Stars come from real-life quests only.
- A line on the family feed ("finished the story of Whisperwood") and a full-screen ending with the story's last lines.
- Event `storyDone {region}` for other features (plan 16's armour sets; pets could react later).

## Where she sees it

- **Map screen:** a Story card under the "You're in" card: the story's name, where she is in it (five dots), the current step in one line with its count ("2 of 3"), and a "Show on map" hint naming the place for a go step. Finished stories are listed below it with a small check; other open stories have a "Follow this story" button.
- **Toasts:** a step done, with the next step's line.
- **Kid mode:** the same card with bigger type; the step line is one sentence. The banner's speech bubble (`sceneBubble`) says the current step when nothing else is speaking.
- **Test lab:** finish the current step; start over.
- **Admin:** the two numbers.

## Code

| File | What |
|---|---|
| `story-rules.js` (new, pure) | `STORIES`, `STORY_DEFAULTS`, `storySteps(region, places, on)`, `storyState`, `storyOpen`, `storyPick`, `storyEvent`, `storySkip` |
| `story.js` (new) | the card, the ending, events (`arrive`, `battleWin`, `placeAct`, `afterAward`), lab and admin cards, the feed line, `emit('storyDone')` |
| `story.css` (new) | card, dots, ending |
| `travel.js` | one line: `storyCard()` after the here card (as `placeCard()` and `gatherCard()` are) |
| `app.js`, `index.html` | init and stylesheet |
| `core.js` | the event list comment gains `storyDone` |
| `tests/story.test.js` | below |

**Save:** `state.map.story = {cur, at: {region: [step, count]}, done: [regions]}`. It lives inside `map`, which `mergeState` already copies key by key, so no `STATE_V` bump (the same call as `state.map.route` and `state.map.act`). No Firestore rules change.

**Names taken:** flag `story`; settings `storyXp`, `storyGold`; event `storyDone`; `state.map.story`.

## Tests

- Every region on the map has a story whose steps resolve against the live `world.js` places, and against a world with no camp or no town in a region.
- A story walks to its end through the events in order; events for the wrong step, the wrong region or the wrong place do nothing.
- A real-life quest counts 1, the region's skill counts 2, and the count never passes the step's need.
- A game reward (`quiet`) never counts as a real-life quest.
- Starfall stays shut until the other six are done; a region stays shut below its level.
- Only the followed story moves.
- A save with no `story`, and one made by a build with different places, loads.
- With `places` or `craft` off, the steps and the reward that need them are skipped.

Smoke: with the switch on, play the Vale story end to end with the Test lab as a grown-up and as a kid hero; screenshots of the card at each step and of the ending.

## Left for later

- Story steps that name one particular real-life quest a grown-up links in the Map editor (asked as an option; not chosen for this build unless Josh picks it).
- Elite monsters as a story's fight, and the upgrade recipes (Rare and up) from harder stories.
- Art: a picture per story for the card and the ending. A request goes in `docs/ART-REQUESTS.md`; the landmark's own activity picture stands in.
