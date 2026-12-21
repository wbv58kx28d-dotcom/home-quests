# 52. Family boss raids (roadmap 3.1, switch `raid`)

**State: plan, 2026-12-19, Josh's calls made; re-fitted on 2026-12-21 to what was built since (see "Fit with what was built since"). Not built. First in the family lane once the home's H5 is in. This plan was numbered 34 until 2026-12-21; 34 is grown-up Treasure.** Lines marked _proposed_ are starting picks to tune after play.

## What it is

Once a week a big monster comes to Hearthstead and the whole family fights it together. Nobody fights it by tapping. It is worn down by what the family does in real life that week: every finished real-life quest by any hero takes a bite out of one shared health bar. When the bar is empty the boss is staggered and each hero gets one finishing battle of their own, and their share of the loot.

It is the shared version of something the game already does for one hero: a finished quest hits the monster she is targeting (`encHit` in `combat.js`).

## Why it is worth building

- It is the only goal in the game the family reaches **together**. The shared board says who did a chore; the raid says what the chores added up to.
- It gives a grown-up's quests a use the kid can see. Dad's workout hits the same boss as her reading.
- It turns the week into a story with an ending, which the weekly summary (`weeksum`) can tell.

## What she sees

1. **Monday:** a card on the Family tab and one line on her board: "The Bramble King has come to Hearthstead!" with a picture, one big health bar and the family's faces under it.
2. **All week:** every real-life quest she finishes adds a line to the reward toast ("You hit the Bramble King for 40!") and the bar moves for everyone. Under the bar, each hero's face with what they have done this week. At a quarter, half and three quarters the feed gets a line.
3. **When the bar is empty:** "The Bramble King is staggered! Finish him!" Each hero gets one free finishing battle (the normal mini-game battle; with `classes` on the boss has the week's element, so the right weapon matters). Winning it gives that hero their loot. A hero who did no real-life quest that week has no finishing battle.
4. **Sunday night:** if the bar is not empty the boss "slips away into the woods". No loss screen, nothing is taken away, nothing counts days in a row. Next Monday is a new boss.

## Rules

- **What hits it:** real-life quest awards only (`ctx.real` or a quest with a profession, the same test the pets use), never battles, travel, gathering or landmark games. The hit is the quest's XP **before the hero's difficulty** (`ctx.baseXp` in `afterAward`), after the daily pace cut, so a kid on Easy and a grown-up on Hard hit the same for the same chore. The extra XP a daily pays past the Star cap (`starcap`) does not hit. The grown-up check works as it does now: XP lands at once, so the hit does too.
- **Fair between a kid and a grown-up** (_proposed_): each hero's hits count up to a daily amount (`raidDay`, 120 to start), so one long grown-up session can't finish the boss alone and her 30 minutes matters as much as theirs.
- **How big the boss is** (_proposed_): `raidPer` (500 to start) for each hero who played last week, so a family of three faces 1,500. A regular day now reaches the `raidDay` cap of 120 (a regular kid was measured at about 230 XP a day before the lean), so a hero doing their usual week gives about 120 a day and the bar empties around Friday. Both numbers are checked with the playthrough harness after the `lean` lands, before R1 merges.
- **The finishing battle** costs no AP, can be retried, and is won on Easy as well as Hard. It is the in-game half of the raid. It is fought in the hero's own game (mini-games or the rune board, as Admin set for that hero); on the rune board the boss is an **Elite** (`rank` in `rune-rules.js`, two board abilities). While it waits it shows at the top of the Battle screen (`battlehub`).
- **Loot** (_proposed_, all in-game): gold, a few of the boss's region materials, a bestiary page, and a trophy for the home's plaque (plan 23, H4). A title after 5 and 20 bosses.
- **Stars to the family pot** (Josh, 2026-12-19): each hero who wins their finishing battle drops Stars into the family pot (`raidPot`, 5 a hero, once a boss for each hero; Josh, 2026-12-21, after Treasure was repriced). No hero's own Stars change. See "The family pot".
- **Never:** a requirement on a real-life quest; a penalty for a missed week; a streak that can break; a way to buy damage with gold.

## Bosses

Seven to start, one per region, in turn: the region's top monster, drawn bigger with a crown until its own picture lands. Each has an element (for `classes`) and a line of story. Names and lines live in `raid-rules.js`. The pictures are asked for in `docs/ART-REQUESTS-COMBAT.md` section 7 (2026-12-21: 7 bosses, a card banner, the pot jar); nothing waits on them.

## Where it lives

- **`raids/{week}`**, a new Firestore collection, one document a week (the Monday's date as its id): `{ boss, max, dmg: { heroId: n }, at: { heroId: time }, fin: { heroId: true } }`. Health left is `max` minus the sum of `dmg`. Each hero writes only their own key, inside a transaction, so two phones never overwrite each other.
- **Rules** (added, nothing tightened): read if `allowed()`; create if `allowed()`; update if `allowed()` and only `dmg`, `at` and `fin` change; delete by the owner.
- **`state.raid`** (new save key, `STATE_V` up by one): `{ wk, pend, got }`: the week, hits not yet sent, and whether this week's loot was taken. `pend` is what makes it work with `offline`: a hit made with no signal waits in the save and is sent when the phone is back.
- **Modules:** `raid-rules.js` (pure: boss of the week, size, daily cap, share, loot; tested), `raid.js` (the listener, a card on the Family tab, the board line, the finishing battle through `combat.js`'s existing start), `raid.css`.
- **Hooks used:** `afterAward` for the hit, `onTick` for the Monday roll-over, `feedExtra` for the milestone lines, `battleWin` for the finish. A few lines in `kid.js` for her board line and in `week.js` for the summary.
- **Settings:** `raidPer`, `raidDay`, `raidGold`, `raidMats` in `settingDefaults()`; a Test lab control to set the bar and jump to Sunday.
- **Does not need 1.13:** it reads one small document, not every hero's save.

## How it fits with the rest

| With | What happens |
|---|---|
| `pace` | The hit is the XP paid after the cut, then `raidDay` on top. One number to tune, not two that fight |
| Grown-up checks | Stars wait; XP and the hit don't |
| `houseboard` | A shared chore hits for whoever did it |
| `classes` | The boss has an element; the finishing battle pays class XP like any win |
| `bestiary` | A boss page per boss beaten |
| `weeksum` | "This week the family beat the Bramble King" and who hit hardest |
| The home (H4) | The boss trophy goes on the plaque |
| Chore monsters (3.9) | Same idea for one job and one hero. Plan it after this and reuse `raid-rules.js` |
| Family pot (2.17) | Built with the raid: a win pays into it |

## Fit with what was built since (2026-12-21)

| With | What changes |
|---|---|
| Difficulty (plan 43) | Hits count XP before difficulty. Loot gold goes through the hero's difficulty like any other gold |
| The lean (plan 35 step 5) and the slower curve | The boss is re-sized after the lean lands (`raidPer` 500 is a guess until then) |
| Stars by size and the Star cap (plans 47, 49) | The raid's Stars go to the pot only and are a special event, so they are outside the 10 a day (Josh's rule, 2026-12-21). A hero's gift to the pot is spending, not earning, so the cap doesn't touch it. The cap's extra XP does not hit the boss |
| Treasure prices (plan 42) | A pot reward is priced like a shelf item at 10 Stars a day; Josh chose 5 Stars for each hero who wins their finishing battle (2026-12-21), so a family of three adds 15 a week and a 150 Star pot fills in about two months with a few gifts |
| The rune board (plan 50) and Admin's game pick | The finishing battle uses the hero's game; the boss is the rune board's Elite rank |
| The Battle screen, Quest tabs (plans 35, 45) | The waiting finishing battle is the first row on the Battle screen; the raid line on her board sits with Today |
| The tower (plan 40) | Nothing shared. A raid boss is not a tower Guardian and drops no Guardian trophy |
| The home, H4 (built) | The boss trophy is one more `PIECES` row for the plaque; R4 no longer waits on anything |
| The card table (plan 51) | Same pattern as `tables`: one small shared document, each hero writes their own key. Reuse its rules tests as the model |
| Rules publish | Works on merge since 2026-12-21, so R1's new `raids` rule goes live with the PR. Add, don't tighten |
| Save version | `state.raid` is expected to be `STATE_V` 23; check `rules.js` on `main` before opening the PR |

## The family pot (roadmap 2.17, built with the raid)

One shared reward the whole family saves for, such as a movie night or a park day (`ROADMAP.md` 5.2).

- A grown-up picks the pot's reward, picture and price in Stars from the Treasure Shop editor. One pot at a time.
- **Two ways in:** each hero's raid win drops `raidPot` Stars in (5); any hero may give Stars of their own (a feed line says who gave).
- A shared bar on the Family tab and on the raid card. When it is full the grown-ups get it on the "To hand over" card, and a new pot can be set.
- Stars given are spent: there is no taking them back out after the Undo window. A kid's gift is capped a day (`potDay`, 3 to start) so she can't empty her own savings goal in one tap.
- The raid's Stars are **new Stars** that no quest paid. This is a new source of Stars and has Josh's OK (2026-12-19). They can only reach the pot, never a hero's own count.
- **Where it lives:** `pot/{id}`: `{ name, pic, goal, got: { heroId: n }, raid: { week: n }, done }`. Rules (added): read if `allowed()`; create, delete and changes to `name`, `pic`, `goal`, `done` by an owner; anyone allowed may change `got` and `raid`. Each hero writes their own key in a transaction, like the raid document. `pot-rules.js` (pure, tested), a few lines in `treasure.js` for the editor and the hand-over.
- Switch `pot`, so the pot can be on without the raid. With `raid` on and `pot` off, a win pays loot only.

## Decided by Josh

- **How often** (2026-12-19): a new boss every week, Monday to Sunday. A season boss at the end of a festival (plan 31) is a later idea, not part of this build.
- **What a win pays** (2026-12-19): in-game loot, plus Stars to a family pot. No Star goes to a hero for the raid.
- **How many Stars** (2026-12-21): 5 to the pot for each hero who wins their finishing battle.

- **What wears the boss down** (2026-12-19): real life, then a finishing battle, as written above. Battles never drain the bar.

## Phases

| Phase | What |
|---|---|
| R1 | The shared bar: collection, rules, hits from real-life quests, the Family card, her board line, the offline queue. Loot is gold only |
| R2 | The finishing battle, elements, full loot, bestiary page, feed lines, weekly summary line |
| R3 | The family pot (`pot`) and the raid's Stars into it |
| R4 | The home trophy (after H4), titles, boss pictures when delivered |

## Checks

- Tests for `raid-rules.js`: the week's boss, size from heroes, the daily cap, health never under 0, loot once.
- Rules tests: a hero can't change `max` or `boss`.
- Smoke: two heroes on two pages hit the same boss; one goes offline and back; the bar is right on both.
- As a kid hero with every switch on: the board line, the toast, the finishing battle on Easy.
