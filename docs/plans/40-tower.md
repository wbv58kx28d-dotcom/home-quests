# Plan 40: Cloudclimb Tower, a free practice arena

Switch `tower` (needs `classes`; its card is on the Battle screen with `battlehub`, and under the Map's hunting ground without it). Rules in `tower-rules.js`, the fight and the card in `combat.js`, tests in `tests/tower.test.js`.

## Why

Josh, 2026-12-19: a player who just wants to keep battling had no way to do it without AP, and while the family travels there is less she can do on the real-life side. He asked for a tower arena that gets harder each floor with in-game rewards the higher she climbs, as many RPGs have, so there is a reason to get better gear and abilities. The name, floors and art are our own.

The 50/50 goal stays: the tower costs nothing from real life, so it also pays little. It never pays Stars or hero XP, and only the first few wins of a day pay anything.

## Josh's calls

1. **Keep your highest floor.** Progress is never taken away. Each new floor pays a chest once; a cleared floor can be fought again for a small reward.
2. **5 rewarded fights a day.** The first 5 wins of a day pay, new-floor chests included. After that the stairs up close until tomorrow and cleared floors are free practice.

## Phase 1 (built)

**The climb.** 30 floors, one for each class level. Floor n's monsters are level n, on the same health and attack line as the map's monsters, so the class-level rule does the work: a class under the floor hits 10% softer per level. A class at the floor's level clears it most of the time, two levels under is a fair fight, four under is a long shot and six under is a wall (the simulation in `tests/tower.test.js` holds this). That is the reason to level the class, buy or craft the next weapon and pick the strong element.

- Every fifth floor is a **Guardian**: one monster with 40% more health and 10% more attack.
- Floors 13, 18, 23 and 28 are a pack of two; 24 and 29 a pack of three.
- The monsters climb from the valley's to the peaks', and each floor's line-up is always the same, so she can plan for it.
- A fight costs no AP and no travel. She starts every fight at full health. Losing costs nothing and "Try again" is free.

**Rewards.**

| | Pays |
|---|---|
| A new floor's chest | Gold 3 + 2 per floor (double on a Guardian floor: 5 on floor 1, 126 on floor 30, about 1,250 for the whole tower), 2 of the monster's loot (3 on a Guardian), the full class XP of a hunt at that level |
| A Guardian's chest, also | 2 of the Guardian's own monster part (the Fine weapon recipes need them) |
| Floors 10, 20 and 30, also | A crafting recipe she doesn't know (Uncommon at 10, up to Rare at 20 and 30), with `craft` on. If none is left the chest's gold is doubled |
| A cleared floor, fought again | Half a hunt's gold and class XP, 1 loot, the usual chance of a monster part, and from floor 10 a 3% chance of a crafting recipe |
| Any win after the day's 5 | Nothing: it is practice |

No hero XP, no Stars, no gear drops, and the day's bounty can't be claimed in the tower (it still sends her out on the map).

**The save.** `state.tower = { best, day, paid }` (STATE_V 21): the highest floor cleared, and the game day with how many wins have paid on it.

**Admin > Battles and balance.** Wins a day that pay (5), class XP from a cleared floor (50% of a hunt's), gold (100%), recipe chance on a cleared floor (3%).

**Test lab.** Back to the ground floor, today's rewards again, 5 floors cleared.

## Later phases (not built)

1. **Above floor 30.** Endless floors with a twist each (only two elements allowed, no Mend, a timer) for a class at the cap, and a new band of floors with each yearly expansion.
2. **A weekly tower challenge.** One floor a week with a rule of its own and a keepsake for the home.
3. **Family ladder.** Each hero's highest floor on the Family tab.
4. **A real-life key.** An Admin option where a real-life quest done today adds a tower reward (Josh passed on it for now, since travel days have few real-life quests).
5. **Its own art.** `docs/ART-REQUESTS-TOWER.md`. Until then the card borrows the Stormwatch tower icon and the loot bag.
