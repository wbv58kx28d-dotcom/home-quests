# 64. Monster ranks in every fight, an Elite in every region, and Legendary gear

Two switches, both off by default: `ranks` (needs `classes`) and `legendary` (needs `sets` and `craft`). No `STATE_V` change, no rules change, no map change.

## Decided (Josh, 2026-12-21)

- Three ranks: Normal, Tough, Elite.
- One Elite per region on the map. Its trophy counts for the Epic step the same as a tower Guardian's.
- Legendary asks for a year-sized real-life feat that a grown-up picks per hero in Admin. No in-game trophy opens it.
- One feat opens one armour set, not everything at once and not a single piece.

## Ranks

| Rank | Which monsters | On the rune board (plan 50) | In a mini-game fight (new) |
|---|---|---|---|
| Normal | the rest | leaves the board alone | a big hit every third turn |
| Tough | a roll, 25% (`runeToughPct`) | hits 15% harder, one board ability | hits 15% harder, a big hit every second turn |
| Elite | a tower Guardian, a region's Elite | two board abilities | a big hit every second turn, and it is **on guard** |

**On guard:** an element used twice in a row lands at 60%. The tile says "On guard". A strong element used twice is then about as good as any other, so an Elite takes two mini-games and not the same one six times. That is the point: two kinds of practice in one fight.

- The roll belongs to the monster, so running away changes nothing. With `ranks` on, the badge is on the monster's row before she pays for the fight.
- Tough and Elite pay 50% more class XP for themselves in both kinds of fight (`runeToughXp`, as before).
- **The tower keeps its own numbers in mini-game fights.** Its floors are tuned as a ladder (`tower-rules.js`). With the tricks added, a level 60 Mage in Uncommon gear went from winning 79% on floor 60 to 45%, which breaks "her own level's floor suits moderate gear". Rune fights in the tower have ranks as before.

## The Elites

| Region | Elite | Based on | Stands at | Item level asked (`needs`) |
|---|---|---|---|---|
| Emberhollow Vale | Old Greymuzzle | Gray Wolf | The Old Mill | none |
| Whisperwood | Nightsilk | Forest Spider | Moonwell Ruins | 3 |
| Saltreach Coast | Saltbeard | Pirate Raider | Tidewatch Lighthouse | 5 |
| Goldmeadow | Baron Hackle | Gnoll Raider | Windmill Row | 7 |
| Ironcrag Highlands | Grumbledeep | Mountain Troll | Deepvein Mine | 10 |
| Ashen Wastes | Sparkwick | Fire Imp | The Ember Rift | 15 |
| Starfall Peaks | The Pale Lantern | Sky Wraith | Frostgate | 21 |

- Item levels are on the content scale (1 to 30); the card shows them as the game always does. They sit a little under the region's own set, so wearing the region's gear is enough. Only asked with `needs` on.
- Each place asks for nothing itself, so there is one door and not two. Raid bosses (plan 52) are made from other monsters, so the two never look alike.
- She has to be there. A fight costs the usual AP. The Elite has one and a half times the monster's health and starts every fight whole. Finished quests don't wear it down: it is not a wandering monster.
- A win pays class XP, gold (twice a hunt's for its health), two of its part and one Guardian trophy. No hero XP, like a hunt. A full pack never costs her the trophy.
- It is back seven days later. `eliteDays` and `eliteTrophies` are in Admin > Battles and balance.
- On the map it stands left of its place with the badge. The Battle screen lists every Elite she can reach, the Map panel only the one where she stands.

A simulated player who answers 7 in 10 right, at the Elite's level, wins at least 75% in Uncommon gear and 95% in Epic, in 3.5 to 8 turns. Eight levels under, at most 30%. `tests/plan64.test.js` and `tests/rune.test.js` hold these.

**Pace:** Epic still needs skill 45 in the workshop's profession, which only real life raises, so early trophies wait in the pack.

## Legendary

- Set pieces go Epic to Legendary at their workshop: skill 70, 8 of the region's material, 4 of the type's base, 3 star crystal, 500 gold. No trophy. The numbers were already in `IMPROVE`.
- An Epic weapon (a Fine tier 3 one) can go too: skill 70, 500 gold, 6 ingots and 4 obsidian for a greatsword, 6 planks and 4 star crystal for a bow or a staff. The tower's top ten floors were tuned for a Legendary weapon, and there was no way to get one.
- The step can't be bought and no boss teaches it. Only the feat does.

### The feat

| Feat | Counts | Starting number |
|---|---|---|
| Real-life days | days something real was done (`state.life.days`) | 100 |
| Real-life quests | `state.life.q` | 500 |
| Finished books | `state.books` | 25 |
| Steps | `state.life.steps` | 1,500,000 |
| Finished class paths | all three chapters of a class (plan 28), or the three Iron Path bosses | 1 |

- Admin > a hero's Edit has the feat and the number. Nobody set: 100 real-life days for a kid, 150 for a grown-up.
- It reads the real-life tally (plan 44), not `state.days`, which also counts battles. The tally is kept whether `lifestats` is on or not.
- The first feat counts everything done so far. The next counts from the day the last one was used, so it is always new work.
- The Gear pane on the Me tab has the card: the feat, a bar, and, when it is reached, the sets to pick from.
- It gates gear only. Nothing real-life ever asks for it, and a test keeps the feat out of `award()` and the board.

### What one feat opens

**One region's set per feat** (Josh, 2026-12-21), picked by her from the regions whose story she has finished. The first feat also opens her Epic weapons. A yearly map update brings a new set, and a new feat to open it.

## What is saved

- `state.map.elite`: `{region: game day of the last win}`. Inside `map`, so older code keeps it.
- `state.craft.known`: the ids `up-<region>-4` and `up-arms-4`.
- `state.craft.feats`: `[{k, n, set, day, at}]`; `at` is every count on that day.
- `feat: {k, n}` on the character, written by Admin.

A reset of "Gear" clears the feats used, and one of "Map" brings every Elite back.

## For the raids (plan 52)

A foe can carry its own `rank` and name `n`, and `startFight()` passes them through: the finishing battle's boss is `{..., rank: 'elite', n: 'The Bramble King'}`. With `ranks` on it is also an Elite in a mini-game fight.

## Left for later

- Pictures of the Elites' own (`docs/ART-REQUESTS-COMBAT.md` section 8). Today they are the region's monster with the badge.
- A page for the Elites in the Bestiary. A win counts for the monster it is based on.

## Files

`rank-rules.js`, `feats-rules.js` (pure), `feats.js`, `combat.js`, `sets.js`, `sets-rules.js`, `admin.js`, `travel.js`, `battlehub.js`, `tests/plan64.test.js`, `tests/rune.test.js`.
