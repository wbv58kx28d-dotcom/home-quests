# Plan 5: things to do at landmarks and camps (2.6)

**Goal:** a landmark or camp is worth coming back to. Each has one small themed thing to do, once a day, that reuses a mini-game she already knows.

**From:** `docs/ROADMAP.md` 2.6 and `docs/PARALLEL-PLAN.md` stream D item 6. Checked against `main` after PR 67.

## How it works today

- Towns have an inside (shops). Landmarks (`k: 'mark'`) and camps (`k: 'camp'`) pay discovery XP once and then offer nothing but gathering, where there's a spot.
- Eight mini-games exist (`MINIGAMES` in `battle.js`), used by battles, the pet's play time and the Test lab arcade.

## Decided by Josh (2026-12-17)

**Once a day per place, 1 AP.** Each place offers its activity once a day and starting it costs 1 AP, like a fight. Real-life AP stays the fuel and the reward stays small.

## The design

Behind a new switch, `places` (off).

### 1. One activity per place

A table in `places-rules.js`, pure and tested. Each landmark's activity matches its region's bonus profession:

| Place | Activity | Mini-game | Pays into |
|---|---|---|---|
| The Old Mill | Mend the waterwheel | Path puzzle | Hearthkeeping |
| Moonwell Ruins | Read the moonwell runes | Lore riddle | Lore |
| Tidewatch Lighthouse | Sort the catch at low tide | Memory pairs | Cooking |
| The Standing Stones | Drum with the stones | Rhythm strike | Fellowship |
| Dragon's Tooth | Crack the dragon's lock | Rune lock | Tinkering |
| The Ember Rift | Count the embers | Number duel | Iron Path |
| Sky Citadel | Finish the sky verse | Word forge | Bardcraft |
| Bramble Crossing (camp) | Rest by the fire | Calm focus | a rest (below) |

A place added later in the Map editor needs no code: a landmark with no row gets "Explore <name>" with the mini-game of its region's profession, and a camp gets the rest. Towns have none.

### 2. Once a day, 1 AP, try until you win

- "Start · 1 AP" spends the AP and opens today's go at that place. Losing costs nothing more: she can try again today until she wins. AP is never spent twice at one place in one day.
- A win pays and closes the place until tomorrow (the game day, so the family's reset hour applies).
- Not enough AP: the button says how much she needs.

### 3. What a win pays

- **Landmark:** XP of `placeXp + 3 × the region's level` (defaults: 20, so 23 in the Vale and 95 at the Citadel), cut by `battleXpPct` on the year curve like battle XP, so it counts in the game's 30% share. It goes through `award()` with the place's profession, so the region bonus, gold and the feed line work as for any XP. No skill-up (skill comes from real practice) and no Stars.
- **A landmark with a gathering spot** also gives 1 of its material when gathering is on and the pack has room.
- **Camp rest:** no XP. The next trip she starts from that camp today costs `campRest` AP less (default 2, so a rest that cost 1 AP to start comes out 1 AP ahead; a trip never costs less than 1 AP). The rest is used up by that trip or by the day ending.

### 4. Where she sees it

- **Map tab, under "You're in":** a card "Things to do here" with the activity, what it pays and the button. After a win: "Done for today. Come back tomorrow."
- **A place she's looking at:** one line on its card, "Here: Mend the waterwheel, once a day."
- **The game** opens full screen, as the pet's play time does.

### 5. Her save

`state.map.act = { day, open: [place ids paid for], done: [place ids won], rest: '<camp id>' }`. A key inside `map`, like `route`, `keep` and `gprog`, so no `STATE_V` bump. It is reset when the day changes.

### 6. Admin numbers

`placeAP` (1), `placeXp` (20), `campRest` (2), on a small "Landmarks and camps" card in Admin.

## Left out on purpose

- **Opening hours** for the lighthouse ("only at low tide"): a seven-year-old who arrives at the wrong hour just sees a closed door. The name keeps the flavour.
- **Fixed elite monsters** at Dragon's Tooth and the Rift: that's a battle feature and belongs with pet battle abilities (item 7) or story quests (3.2).
- **A one-day Fellowship boost** from the Standing Stones: boosts are the Second Wind spell's job; XP into Fellowship is simpler to read.
- **The Sky Citadel finale:** story quests (3.2).

## Art

None needed. Later, optional: one small picture per activity for the card (to go in `docs/ART-REQUESTS.md` if wanted).

## Files

`places-rules.js` (new), `places.js` (new), `travel.js` (the card, the line, the rest on `setOut`), `rules.js` (fresh map, merge), `app.js`, `travel.css`, tests in `tests/places.test.js`.

## Tests

- Every landmark and camp on the live map has an activity, and its mini-game exists in `battle.js`. Towns have none.
- A new landmark with no row falls back by region; a new camp rests.
- Day handling: a new day clears open, done and rest; paying twice in a day is impossible; a win closes the place.
- Reward maths: by region level, cut by `battleXpPct` on the year curve only.
- The rest takes AP off the next trip from that camp only, never below 1 AP.
- Headless: start with 1 AP, lose, try again free, win, see XP and the closed card; camp rest then a cheaper trip; switch off shows nothing.
