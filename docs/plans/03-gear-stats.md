# Plan 3: gear stats (G3b) and the stat totals

**Goal:** gear gives stat points, on top of the small % bonuses it has today. A stat is then "what she earned in real life, plus what her gear adds", and the gear part can never be more than half the real-life part. Gear rewards effort; it can't stand in for it.

**From:** `docs/ECONOMY.md` "Gear" (Level, Stats from gear), `docs/PARALLEL-PLAN.md` stream E item 3 and stream B item 4. Checked against `main` after PR 65.

## How it works today

- A stat (Strength, Endurance, Flexibility, Mind, Craft, Bond) is `1 + stat XP ÷ 150`, and stat XP comes only from real-life quests.
- Four things read a stat: the AP pool (Strength), Road quest AP (Endurance), the pack limit (Strength, with gathering on), battle health and the steps hit on monsters (Endurance). Each works the stat out for itself; there are five copies of the sum.
- Gear has rarity and an item level (G3a) and a % bonus (`fx`). No stat points.
- Requirements (`req-rules.js`) can ask for a stat; `heroFrom()` gives them the real-life number.

## The design

### 1. Stat points on a piece

`points = item level ÷ 5 × rarity multiplier`, rounded, at least 1. Normal gear has none (its multiplier is 0). Multipliers are already in `RARITY`: Uncommon 1, Rare 1.3, Epic 1.6, Legendary 2.

Item level here is the content level (1 to 30, `docs/plans/00-leveling.md`), so the top of the first map is a level 30 Legendary with 12 points.

**Which stats.** Each slot has a home stat, and a piece can name its own in the catalogue (`st: ['STR', 'END']` on an item in `shop.js`):

| Slot | Stat | Why |
|---|---|---|
| Weapon | Strength | |
| Shield | Endurance | |
| Head | Mind | |
| Chest | Endurance | |
| Hands | Craft | |
| Feet | Flexibility | |
| Trinket | Bond | |
| Pack | Strength | Carrying |
| Tool | Craft | |

A piece with two stats splits its points, the first stat getting the odd one. Six stats over nine slots means no stat is left out and a full set leans toward Endurance and Strength, the two the game reads most.

### 2. The total, in one place

`statTotal(k) = real + min(gear, max(1, floor(real ÷ 2)))`

- `real` is today's number. `gear` is the sum over worn pieces.
- A hero with Strength 6 can use up to +3; with Strength 2, +1 however good the armour.
- One function family in `gear-rules.js` (pure, tested): `piecePoints(piece)`, `gearPoints(worn)`, `statParts(real, gear)` returning `{real, gear, used, unused, total}`.
- `core.js` gets `statReal(k)`, `statTotal(k)` and `statInfo(k)`. The five copies of `1 + floor(statXP ÷ 150)` go, and everything reads these.

### 3. Who reads which number

| Reader | Uses | Why |
|---|---|---|
| AP pool, Road quest AP, pack limit | Total | ECONOMY.md: "everything that reads a stat today uses the total" |
| Battle health, steps hit on monsters | Total | Same |
| Pet ability offers | Real life | A pet reflects how its hero lives (ECONOMY.md) |
| Profession skill, XP, Stars | Neither | Untouched by stats |
| Requirements on places, spots and story quests | *Open question for Josh* | See below |

**The open question:** when a place says "Needs Endurance 6", does gear count? The plan recommends **real life only**: the lock card already says "walks and workouts raise it", and it keeps every gate about effort. The other way makes gear a key as well as a boost, which is more game-like but lets a bought or crafted piece open a door a workout was meant to open. (No requirement uses a stat yet, so nothing existing changes either way.)

### 4. What she sees

- **Character tab, stat bars:** "Strength 6 + 3", the gear part in the rarity-neutral blue of the AP pill, with the bar showing both segments. Kid mode: the big number is the total, with a small "+3 from gear" under it.
- **Armoury, each piece:** a stat line above the % bonus line: "+3 Endurance". In the compare panel a row per stat with the up or down arrow.
- **Armoury, "What you wear":** when points go unused, one line: "2 Strength points from gear aren't counting yet. Strength quests raise your own Strength, and gear can add up to half of it." For a kid: "Do Strength quests to use all of your sword!"
- **Compare, better or not:** unchanged order (item level, then rarity), since points follow from those. Stat rows are shown, not scored.
- **Shops and crafting:** the stat line shows wherever an item's bonus text shows today.
- The radar chart draws the total, with the real-life shape as an inner line.
- The header's stat numbers show the total.

### 5. What it does to balance

With the leveling pace (about 23,000 real-life XP a year over six stats), a regular hero ends year one with stats near 20 to 30. Gear can add up to half, but the best gear holds 12 points in one or two stats, so the real cap is the gear, not the half rule, late on; early on (stats 2 to 6) the half rule is what bites. The effects stay modest because the readers are gentle: +1 Strength is +0.5 AP of pool room and one pack slot; +1 Endurance is +0.1 AP on the Road quest and +2 battle health.

No number in Admin changes. One new Admin number (on the "Battles and balance" card): `gearStatDiv` (item levels per stat point, default 5), so the whole system can be tuned or switched off (0).

## Not in this build

- **Set bonuses** (G3c, with the regional armour sets).
- **Armour icons with colour masks**: G3c.
- **New gear pieces.** The catalogue is as it is; only stat points are added to what exists and to crafted or found pieces.

## Save, rules, flags

- **Saves:** none. Points are worked out from a piece's item level and rarity each time.
- **Firestore rules:** none.
- **Flag:** the existing `gearstats`. With it off, gear points are 0 everywhere and every stat reads as today.

## Files touched

`gear-rules.js`, `gear.js`, `gear.css`, `core.js` (stat functions, header), `hero.js` (stat bars, radar), `combat.js`, `travel.js`, `gather.js`, `req-rules.js`, `pets.js` (offers keep the real number, now by name), `town.js` / `craft.js` (stat line on items), `shop.js` (optional `st` on a few items), `kid.js` if the kid Character view shows stats, tests.

## Tests and checks

- `tests/gear.test.js`: points for the ECONOMY.md table rows (Vale boots 3 Uncommon = 1, Ironcrag chest 14 Uncommon = 3, 14 Epic = 4, Starfall 27 Rare = 7, 27 Legendary = 11); Normal gives 0; two-stat split; slot defaults; the half rule at real 1, 2, 3, 6, 7; unused points.
- Flag off: totals equal real for a save wearing Legendary gear.
- A test that no file but `core.js` and `req-rules.js` holds the `÷ 150` sum any more.
- Headless run: Character tab with and without gear, Armoury compare, the unused-points line, kid mode, phone and desktop widths.

## Review before merge

Every reader in the table uses the number the table says. AP pool, Road AP, pack limit and battle health are checked by hand for one hero before and after putting gear on. No art needed (the stat line is text).
