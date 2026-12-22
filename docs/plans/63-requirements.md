# 63. What places, spots and monsters ask for (economy G4)

Switch `needs`, off by default. No new save keys, no new art, no rules change.

## Why

The map opens by level only, so every hero walks the same road at the same time. `docs/ECONOMY.md` ("Requirements") planned a second key: a real-life stat. A place then gives a reason for a real walk, a book or an evening with the family, and the card says which.

## The rules

- One shape and one check, already in the code: `req: {st: {END: 30}}` and `meets()` in `req-rules.js`.
- **Real life only.** The stat is what real-life quests earned. Points from gear never count (Josh, 2026-12-17).
- **Never on a real-life quest.** `award()` and the boards don't import the check, and a test keeps it so.
- **Nothing shuts behind her.** A place she has been to stays open, whatever it asks for. A hero already gathering when a spot starts to ask may carry on until she leaves.
- **A monster can always be beaten.** A requirement only holds back the Fight and Hunt buttons. Finished quests and steps still wear the monster down. The day's bounty is never a monster she may not fight. The tower asks for nothing.

## What asks for what

| What | Asks for | Opens with its region at content level |
|---|---|---|
| Angry Sapling (Whisperwood) | Mind 3 | 4 |
| Giant Crab (Saltreach) | Craft 6 | 6 |
| Gnoll Raider (Goldmeadow) | Bond 4 | 8 |
| Mountain Troll (Ironcrag) | Endurance 20 | 12 |
| Lava Salamander (Ashen Wastes) | Craft 30 | 18 |
| Frost Wyvern (Starfall) | Mind 45 | 25 |
| Smuggler's Cove | Mind 8 | 7 |
| The Standing Stones | Bond 4 | 8 |
| Dragon's Tooth | Craft 18 | 12 |
| Stormwatch Tower | Endurance 28 | 15 |
| Giant's Stair | Endurance 30 | 16 |
| The Sleeping Caldera | Mind 40 | 23 |
| Sky Citadel | Bond 22 | 29 |
| Gathering at Deepvein Mine | Endurance 22 | 13 |
| Gathering at Glasswalk | Craft 32 | 19 |
| Gathering at Stargazer's Rest | Mind 48 | 27 |

The monsters are `MONSTER_REQ` in `req-rules.js`: the toughest of each region after the first. Places and spots are map data, so they are lines in the place list (`docs/MAP-PLACES.md`, the `after` block) and go live when someone presses Actions > Build map > Run workflow with the list ticked, or are typed in the Map editor.

**Where the numbers come from.** The examples in `ECONOMY.md` (Endurance 6 at the Giant's Stair) were written before the year-long level curve and would mean nothing now. The measure used here is an even share: the stat she would have at that level if her XP were spread over all six stats. The robot players (plan 61) had this share of it after 12 to 15 days:

| Stat | Kid | Grown-up |
|---|---|---|
| Endurance | 3.1 | 2.2 |
| Mind | 1.2 | 1.1 |
| Craft | 1.0 | 1.4 |
| Bond | 0.3 | 0.5 |
| Strength, Flexibility | about 0 | about 0 |

Everything asks for at most 0.65 of an even share, and Bond at most 0.25, so a hero who does a bit of everything is never held up and one who skips a whole side of real life is. `tests/plan63.test.js` holds these limits.

**Strength and Flexibility are left out.** Only workouts (the Iron Path) and the Knight's story raise Strength, and only workouts raise Flexibility. A kid hero has neither on her board, so a place asking for them, or for every stat, would be a door she can't open. The Map editor says "workouts only" beside both. Quests that move a kid (dance, yoga, playground) came later ([72-gentle-strength.md](72-gentle-strength.md)), but only a grown-up puts them on a board, so nothing asks for these two still.

**Difficulty makes no difference.** Stat XP and hero XP are scaled together, so a grown-up on Hard meets a place at the same level a kid on Easy does.

## Recipes

A recipe already asked for its profession's skill (20 for Uncommon, 45 for Rare), which only real life raises. It now goes through `meets()` too, and with the switch on a recipe she hasn't learned yet says which skill making it will need, so nobody pays gold for one they can't make. No recipe asks for anything new.

## What she sees

- The need's picture, "Endurance 15 of 22", a bar and "Walks and chores raise it." A grown-up sees every need; a kid sees the one she is furthest from.
- On the place card, a road's row, the town screen, the Gather card, the monster's row and the hunting ground.
- A place beyond a shut one says what is in the way: "The way goes through Giant's Stair: Needs Endurance 30."

## Tuning

Admin > Battles and balance: "how much of a stat they ask for (%)", 100 to start. 50 asks for half, 0 for nothing. The Test lab sets all six stats to 1 or 200.

## Left for later

- **An Elite per region** (next in the game lane) can ask for an average item level: `req: {ilvl: 20}` works on a monster spot today and `needs.js` reads the gear worn.
- **Tool tiers** on spots come with G5.
- **Story quests** can take the same `req` when one wants it.

## Files

`needs.js` (the switch, the words and the "what you need" list), `req-rules.js`, `travel.js`, `travel-rules.js`, `gather.js`, `gather-rules.js`, `combat.js`, `craft.js`, `craft-rules.js`, `town.js`, `editor.js`, `editor-rules.js`, `tests/plan63.test.js`.
