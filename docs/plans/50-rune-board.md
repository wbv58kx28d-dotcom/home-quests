# Plan 50: the rune board, a puzzle fight

Switch `runes` (needs `classes`). Rules in `rune-rules.js`, the board and a turn in `runes.js` and `runes.css`, the fight itself in `combat.js`, tests in `tests/rune.test.js`. Art asks in `docs/ART-REQUESTS-RUNES.md`.

## Why

Josh, 2026-12-21: instead of many mini-games, grown-ups could have one fleshed-out game for fights. Less about learning, more a small puzzle: quick, mildly challenging, with critical hits for a good solve. He played four prototypes and picked the look from mockups before this was built.

The game is our own. It borrows one idea that many puzzle games share, drawing a chain through matching tiles, and nothing else: its name, runes, look and rules are Home Quests'.

## Josh's calls

1. **One board lasts the whole fight.** A turn is one chain. Used runes are replaced from the top, so a turn can set up the next.
2. **Long chains and a turn par, no clock.** Six or more runes is a critical. A win in par turns or fewer pays a bonus. Quick means few turns, never fast hands.
3. **Admin picks each hero's games.** The rune board, the mini-games, or both. A kid can have the board as well as her mini-games.
4. **A hero with both picks at the start of each fight.** Two buttons, the last pick first.
5. **Each class gets its own board power**, paid for with Focus.
6. **The look**: square dark stones with a glowing rim in the element's colour, on a dark tray, with space between the runes. The tray's colour follows the hero's class (Josh, after seeing it in the app): warm charcoal for the Knight, purple for the Mage, green for the Ranger. The chain's line runs under the stones so the symbols stay clear. Good contrast between runes and background.
7. **From playing it**: runes a little dimmer; the runes the aimed monster is weak to get a mild highlight; damage dealt and taken must be obvious, with screen shake; small feedback on each link and a bigger one on a critical.
8. **Three ranks of monster.** Normal monsters leave the board alone. About a quarter are Tough, with one board ability and better loot. Elites and bosses always have two.
9. **Vibration**: sound and shake now. iPhones give web pages no vibration (the one workaround was closed in iOS 26.5), so real haptics would need the app wrapped as a native app. Decided later.

## How a fight goes

A rune fight is a class battle (plan C1) with the board in place of the element tiles and mini-games. Everything around it is unchanged: the class is the weapon in hand, AP, rewards, class XP, hunts, the tower, pets, stew.

- **The board** is 6 by 6. It holds 5 rune kinds on Medium, 4 on Easy and 6 on Hard (the challenge tabs at the top of the fight; fewer kinds make longer chains). The element that is strong against each monster is always on the board, so a Shadow monster brings Light runes.
- **A chain** links touching runes of one element, corners included. 2 runes is a glancing hit, 3 to 5 solid, 6 or more a critical. Each rune past 3 (or past 6) adds 12%.
- **The chain's element is the attack.** The damage is a class battle's tier 1 hit with the same strong and weak elements, class bonuses, level gap, weapon rarity and weather. Each tier of that element the class has opened past the first adds 10%, so class levels 10 and 20 still matter.
- **Only her own elements.** The board holds only elements the class has opened (Fire, Leaf and Water from the start, Stone at 2, Storm at 3, Light at 5, Shadow at 7), so a new class plays three kinds of rune and the board grows as she levels. The first build put unopened elements on the board as grey runes with a lock; in a level 1 tower fight that greyed most of the board and read as nothing to play, so they are gone (Josh, 2026-12-21).
- **A critical leaves a Spark** at the top of the column the chain ended in. A Spark links any runes.
- **Focus**: a solid chain earns 1, a critical 2, up to 5. Powers: Knight **Whirl** (3, the next chain hits every monster), Ranger **Quick Swap** (2, swap any two runes), Mage **Transmute** (3, the four runes beside a rune turn into it). Swap and Transmute don't use the turn.
- **Their turn**: every monster standing hits. On each third turn the lead winds up a big hit, and the chain she just made is her block: solid halves it, a critical stops it.
- **The weak-to cue**: runes strong against the monster she aims at have a gold gem (`art/runes/m_weak.png`) and a soft pulse.
- **Par**: total monster health / (2.1 solid hits) rounded up, plus a turn for each extra monster. A win in par or fewer is a Quick win: +25% class XP (Admin number).

Left out of rune fights for now: Mend (it plays a mini-game), and a pet's Distract and Sharp eyes (they need a timer or a hint). Ember and Guard work.

## Tougher monsters

| Rank | Who | What changes |
|---|---|---|
| Normal | About three in four | Nothing |
| Tough | A roll, 25% (Admin number). The roll sticks to the monster: a map encounter by its id, a hunt by the day, a tower floor by its number | Hits 15% harder, uses its element's board ability after her turns 1, 3, 5... |
| Elite | A tower Guardian today; bosses when they come | Two abilities, one after every turn |

A Tough or Elite monster pays 50% more class XP for itself (Admin number). Ranks apply in rune fights only for now: the same monster fought with mini-games is a normal one.

| Monster's element | Ability | What it does |
|---|---|---|
| Fire | Scorch | Burns 2 runes to ash. Ash can't be chained; a chain that passes beside it sweeps it away |
| Water | Freeze | Freezes 3 runes for 2 turns: they can't be chained |
| Leaf | Overgrow | Turns 3 runes into its own element, which it shrugs off |
| Stone | Rumble | Shakes one row into a new order |
| Storm | Static | Charges 3 runes for 3 turns: chaining one stings (30% of its attack) |
| Light | Glare | Hides the symbols of 4 runes for 2 turns |
| Shadow | Hex | Hexes a rune with a 3 turn countdown: chain it, or it bursts (60% of its attack) |

An Elite's second ability: Fire and Light add Hex, Water adds Static, Leaf adds Freeze, Stone adds Scorch, Storm adds Rumble, Shadow adds Glare. A board with no chain left is dealt again.

## Who plays what

`games` on the character: `runes`, `mini` or `both`, set in Admin > a hero's Edit (shown while the switch is on). Unset, a grown-up fights on the rune board and a kid with the mini-games. The last pick of a hero with both is kept in `state.prefs.fight`. No STATE_V bump: `prefs` is an existing key and `games` sits on the character beside `dif`.

## Feel

- Each link ticks a little higher; the sixth rings. A spark flies from the chain to the monster, then the element's hit plays, a big number pops (bigger for a critical) and the screen shakes: a nudge for solid, a jolt for a critical.
- When they hit back the screen dips, the edges flash red and the number pops on the hero.
- Sound uses the mini-games' sound setting. `navigator.vibrate` runs where the phone has it (Android). Everything but the numbers is skipped with reduced motion.

## Balance (held by `tests/rune.test.js`)

A careful player at the monster's level wins every monster and class in 2 to 6.5 turns with at least 30% health left, the same window as a mini-game fight. That player beats par 30% to 80% of the time. Tough keeps at least 75% wins and Elite 60%. A pack of three at class level 20 and up takes 4 to 10 turns.

## Later

- Real art for the stones, the tray, the Spark and the bad runes (the request doc).
- Mend as a heart rune. A second and third power per class at class levels 10 and 20.
- Ranks in mini-game fights, and elites on the map.
- Real haptics, if the app is ever wrapped as a native app.
