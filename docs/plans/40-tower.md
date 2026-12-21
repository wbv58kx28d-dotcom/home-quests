# Plan 40: Cloudclimb Tower, a free practice arena

Switch `tower` (needs `classes`; its card is on the Battle screen with `battlehub`, and under the Map's hunting ground without it). Rules in `tower-rules.js`, the fight and the card in `combat.js`, tests in `tests/tower.test.js`.

## Why

Josh, 2026-12-19: a player who just wants to keep battling had no way to do it without AP, and while the family travels there is less she can do on the real-life side. He asked for a tower arena that gets harder each floor with in-game rewards the higher she climbs, as many RPGs have, so there is a reason to get better gear and abilities. The name, floors and art are our own.

The 50/50 goal stays: the tower costs nothing from real life, so it also pays little. It never pays Stars or hero XP, and only the first few wins of a day pay anything.

## Josh's calls

1. **Keep your highest floor.** Progress is never taken away. Each new floor pays a chest once; a cleared floor can be fought again for a small reward.
2. **5 rewarded fights a day.** The first 5 wins of a day pay, new-floor chests included. After that the stairs up close until tomorrow and cleared floors are free practice.
3. **100 floors, and the balance (2026-12-20).** "You should be able to clear a floor of your same level with moderate gear and moderate play. A level 60 with Epic gear should clear floor 60 easily. It will take the best gear, best abilities and near perfect play to beat floors 90 to 100." More floors come with expansions and higher level caps.
4. **Gear has to matter.** He approved all three fixes: gear gets real weight in class battles, floors past the level cap get harder by health and attack and not by level, and the tower's Guardians hold the trophy the Epic step needs.

## What controls difficulty

| Lever | What it does |
|---|---|
| Class level (1 to 30) | Each hit is 8 + 2 per level + 4 per weapon tier + the class stat. A class under the monsters' level hits 10% softer per level, down to a fifth |
| Weapon rarity (new) | Scales every hit: Uncommon +10%, Rare +20%, Epic +32%, Legendary +45% |
| Armour rarity (new) | Head, chest, hands, feet and shield each add health: 3%, 6%, 9% or 12% a piece, so a full Epic set is +45% and Legendary +60%. A piece far under her level protects less, down to a quarter |
| Hero level and END | Health is 60 + 3 per content level + 2 per END |
| Element | 1.5x against the element it beats (a Mage 1.75x), half against its own |
| Play | The mini-game's grade: 0.35x glancing, 1x solid, 1.5x critical (a Ranger 2x). A critical block takes no damage |
| Abilities | Tier 2 hits one monster twice as hard for 2 Focus, tier 3 hits every monster for 3 |

Before this, gear only added stat points, capped at half the real-life stat, so a full Epic outfit was worth about 7%, less than one floor. Plain (Normal) gear adds nothing, so a hero in plain gear fights the map's monsters exactly as before; better gear makes those fights easier.

## The climb (built)

**100 floors.** Floors 1 to 60 are hero levels: floor n is for a hero of level n, and its monsters are that level's on the map's own scale (the 30 content levels, the way `CONTENT_AT` opens the map: floor 34 is Ironcrag's level 12, floor 60 is level 30). They are also a little tougher than the map's, rising to 45% more health and 25% more attack at floor 60, because a hero there is expected to wear gear of her level. Floors 61 to 100 stay at level 30 and add 6.5% health and 3.2% attack a floor, so only gear and play count.

- Every fifth floor is a **Guardian**: one monster with 40% more health and 10% more attack.
- Pairs stand on floors ending in 3 and 8 from floor 23, trios on floors ending in 4 and 9 from floor 44, about when a class's harder hits and its hit-everyone abilities open. Above floor 60 the floors ending in 2 and 7 are pairs too, and a monster standing alone is an elite with 30% more health.
- The monsters climb from the valley's to the peaks', and each floor's line-up is always the same, so she can plan for it.
- A fight costs no AP and no travel. She starts every fight at full health. Losing costs nothing and "Try again" is free.

**What the simulation shows** (`tests/tower.test.js`; moderate play is 70% right answers with a quarter of them fast, near perfect is 95% with 60% fast; no pet, meal or Mend, so a real player has a little more in hand):

| Floor | Plain gear | Uncommon | Rare | Epic | Legendary | Epic, near perfect | Legendary, near perfect |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 15 | 78 to 95% | 97 to 99% | 99 to 100% | 100% | 100% | 100% | 100% |
| 30 | 55 to 89% | 89 to 97% | 99 to 100% | 100% | 100% | 100% | 100% |
| 45 | 59 to 76% | 89 to 97% | 91 to 99% | 97 to 100% | 99 to 100% | 100% | 100% |
| 60 | 39 to 72% | 71 to 94% | 91 to 98% | 97 to 100% | 98 to 100% | 100% | 100% |
| 65 | 19 to 24% | 56 to 72% | 69 to 89% | 84 to 96% | 97 to 99% | 100% | 100% |
| 70 | 5 to 13% | 22 to 46% | 46 to 60% | 61 to 86% | 81 to 95% | 100% | 100% |
| 75 | 0 to 1% | 8 to 14% | 18 to 42% | 37 to 72% | 53 to 82% | 98 to 100% | 100% |
| 80 | 0% | 1 to 8% | 8 to 13% | 25 to 37% | 37 to 69% | 95 to 99% | 98 to 100% |
| 85 | 0% | 0 to 1% | 4 to 8% | 5 to 14% | 25 to 36% | 70 to 88% | 95 to 99% |
| 90 | 0% | 0% | 1 to 2% | 4 to 8% | 5 to 30% | 56 to 84% | 73 to 99% |
| 95 | 0% | 0% | 0% | 1 to 2% | 4 to 8% | 23 to 71% | 56 to 84% |
| 100 | 0% | 0% | 0% | 0 to 1% | 2 to 4% | 10 to 44% | 52 to 71% |

The range is across the three classes; the Knight is the sturdiest. The floors shown are Guardian floors; the trio floors just below them (94, 99) are harder still.

**Rewards.**

| | Pays |
|---|---|
| A new floor's chest | Gold 3 + half the floor (double on a Guardian floor: 4 on floor 1, 66 on floor 60, 106 on floor 100; about 1,300 up to floor 60 and 2,100 more above it), 2 of the monster's loot (3 on a Guardian), the full class XP of a hunt at that level |
| Opening it | The chest waits on the win screen and she taps it open (Josh, 2026-12-21: she won a chest and could not tell it had opened). The loot is saved the moment the floor is won, so nothing is lost if she leaves without tapping. The open chest lists what was inside and links to her pack (Me, Gear, Materials) |
| A Guardian's chest, also | 2 of the Guardian's own monster part (the Fine weapon recipes need them) |
| A Guardian's chest from floor 30, also | A **Guardian trophy** (2 above floor 60). The Epic step of improving a set piece needs one, so the tower is where Epic armour comes from |
| Floors 20, 40, 60, 80 and 100, also | A crafting recipe she doesn't know (Uncommon at 20, up to Rare from 40), with `craft` on. If none is left the chest's gold is doubled |
| A cleared floor, fought again | Half a hunt's gold and class XP, 1 loot, the usual chance of a monster part, a 10% chance of a trophy on a Guardian floor from 30, and from floor 20 a 3% chance of a crafting recipe |
| Any win after the day's 5 | Nothing: it is practice |

No hero XP, no Stars, no gear drops, and the day's bounty can't be claimed in the tower (it still sends her out on the map).

**Epic gear.** `IMPROVE_MAX` in `sets-rules.js` is now 3: a Rare set piece can be improved to Epic at its workshop for the step's materials, 200 gold, skill 45 and one Guardian trophy. The Epic step is learned like the Rare one (a real-life boss step in the region's skill, or bought). Fine tier 3 weapons were already Epic. Legendary still waits for a long real-life achievement, so today's best is Epic: with near perfect play it can reach the last ten floors, at long odds, and Legendary will make them fair.

**The tower's own page** (`tower.js`, `tower.css`). The card on the Battle screen opens it ("See the whole tower"). The whole tower is drawn from the meadow to the stars, one row a floor, in ten named parts of ten floors (Meadow Gate, Lantern Halls, Windy Stairs, Bell Loft, Cloud Bridge, Thunder Gallery, Sunset Terrace, Moonlit Spire, Star Walk, The Crown). The tower itself is one straight stack of tall stone sections, a floor each, with no windows (Josh's calls, 2026-12-20: repeated sections, no windows, grand floor height, variety between sections, the numbers beside it, no hero drawn by the tower). Three kinds of wall take turns on plain floors, a Guardian floor has a gold lip and a crest, and every tenth adds battlements. The floor numbers run up a runner to the right of the tower: a small number for a plain floor, a gold plate with the Guardian badge on every fifth floor, and a big gold banner with the part's name on every tenth. The runner is lit gold up to the floor she has cleared, cleared floors carry a tick, the floor she climbs next glows and carries a "You" tag, and floors more than five above it are dimmed in mist, so who waits there is a surprise. The sky behind sells the height: meadow and hills at the foot, clouds, a sunset sun at the gear floors, then night with a moon and stars at the top. The drawing is all CSS today; section 4 of `docs/ART-REQUESTS-TOWER.md` asks for pictures that drop into the same layout, with a themed set of sections for each of the ten parts. Tapping a floor opens its card: who waits there with element, health and attack, what the chest holds, and the button to climb or fight again. A side card shows her class level, what her gear adds, and the next Guardian, trophy and recipe floors. The page opens on her floor and follows her up after a win.

**The save.** `state.tower = { best, day, paid }` (STATE_V 21): the highest floor cleared, and the game day with how many wins have paid on it.

**Admin > Battles and balance.** Wins a day that pay (5), class XP from a cleared floor (50% of a hunt's), gold (100%), recipe chance on a cleared floor (3%).

**Test lab.** Back to the ground floor, today's rewards again, 5 floors cleared.

## Later phases (not built)

1. **Legendary gear**, so floors 90 to 100 can be beaten: the long real-life achievement the economy plan names.
2. **More floors with each expansion.** Raise `TOWER_TOP` and `LEVEL_FLOORS` with the level cap; the floors already built don't change.
3. **Floors with a twist** (only two elements allowed, no Mend, a timer) and a weekly tower challenge with a keepsake for the home.
4. **Family ladder.** Each hero's highest floor on the Family tab.
5. **A real-life key.** An Admin option where a real-life quest done today adds a tower reward (Josh passed on it for now, since travel days have few real-life quests).
6. **Its own art.** `docs/ART-REQUESTS-TOWER.md`. Until then the card borrows the Stormwatch tower icon and the loot bag.
