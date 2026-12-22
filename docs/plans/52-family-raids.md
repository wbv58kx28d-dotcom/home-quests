# 52. Family boss raids (roadmap 3.1, switch `raid`)

**State: R1 (the shared bar, 2026-12-21) and R2 (the finishing battle, 2026-12-22) are built behind `raid`; and R3 (the family pot, 2026-12-22) behind `pot`; see "R1 as built" to "R4 as built" for what the builds changed. R4 (the trophy and titles, 2026-12-22) is built too; only the bosses' own pictures are still to come. This plan was numbered 34 until 2026-12-21; 34 is grown-up Treasure.** Lines marked _proposed_ are starting picks to tune after play.

## What it is

Once a week a big monster comes to Hearthstead and the whole family fights it together. Nobody fights it by tapping. It is worn down by what the family does in real life that week: every finished real-life quest by any hero takes a bite out of one shared health bar. When the bar is empty the boss is staggered and each hero gets one finishing battle of their own, and their share of the loot.

It is the shared version of something the game already does for one hero: a finished quest hits the monster she is targeting (`encHit` in `combat.js`).

## R1 as built (2026-12-21)

`raid-rules.js` (pure), `raid.js`, `raid.css`, the `raids` rule, `STATE_V` 26. The checks below that belong to R1 are in `tests/plan52.test.js` and `tests/rules/raids.mjs`. Where this section and the older text differ, this section is what the code does.

- **A running total, not a queue.** `state.raid` is `{ wk, n, day, dn, in, got }`: this week's damage in all, today's, whether the hero took part, and the weeks whose gold was taken. Each game sends its hero's total and the shared record keeps the higher number, so a hit sent twice, or late from a phone with no signal, can't count twice. A queue of hits (`pend`) could.
- **`ctx.solo` was the wrong mark for a helper.** Tick lists set it too, since each hero has their own, so every routine would have stopped hitting. A helper's pay now says `joined`, the game day the quest was finished (`together.js`, `kitchenhelp.js`), and only that marks without hitting.
- **What counts as real life** is a quest with a skill (`raidHits`). The Good Day bonus, steps and map quests don't hit. The ticks of a list that pay a second skill quietly do.
- **A boss that arrives late is smaller**: health is `raidPer` for each hero who played last week, times the share of the week that is left. It covers the day the switch is turned on, and a week that nobody opened until Thursday.
- **After the bar is empty**, a real-life quest later that week still counts as taking part.
- **Gold only** (`raidGold` 100, before difficulty), to each hero who took part, once, the next time they are played. It is still paid for a boss beaten up to five weeks ago. R2 moves it to the finishing battle.
- **Where it shows:** a card on the Family tab, a slim line under "Do this next" on her board, and the same line on top of a grown-up's Quests tab. The Test lab has its own boss and never touches the family's.
- **Numbers:** `raidPer` 500, `raidDay` 120 and `raidGold` 100, all in Admin > Family raid. The robots reach `raidDay` every day, with `lean` on and off, so the daily limit sets the pace: a full-size boss falls on the fifth day (Friday) when every hero does that. They are busier than a real family, so watch the first real weeks and lower `raidPer` if bosses keep getting away.

## R2 as built (2026-12-22)

- **The battle** is one more fight in `combat.js` (`openRaid()`), free and at full health every time, in the hero's own game. It also works with `classes` off. `raid.js` says who has one, builds the boss and pays the win.
- **The boss is at the hero's own level**, so whoever helped can win it: `raidFoe()` puts it a tenth above a plain monster of that level, as an Elite. In the tests a hero in plain gear who gets 7 in 10 right wins at least 70% of tries at every level, in every class, against every boss; and a lost try costs nothing.
- **Loot:** `raidGold` 100 (before difficulty), `raidMats` 3 of the region's own material, and two of the monster's part with `classes` on. A full pack never costs a hero their share. With `chest3d` on it comes in a gilded chest. It pays class XP like any win, no hero XP and no Stars, and it doesn't claim the day's bounty.
- **R1's automatic gold is gone.** A boss beaten before this build and already paid stays paid (`got`); one that wasn't gives a battle. A battle waits while its week is among the last five.
- **Where it shows:** a gold line with a Fight button on both boards and on top of the Battle screen, and a button on the Family card. An empty bar is celebrated once for each hero (`state.raid.hail`), a win gets the biggest celebration.
- **Feed lines** at three quarters, half, a quarter and empty come from inside the transaction that lands the hit, so there is only ever one of each. A won battle writes `fin.{hero}` and one line, also when it was won with no signal.
- **Our week** says that the family beat the boss, and each hero's row says what they hit it for. It doesn't name who hit hardest: that screen never ranks heroes. A boss that got away is not mentioned.
- **Bestiary:** seven boss pages under "Family raid bosses", kept in `state.bestiary` as `raid_vale` and so on. They don't count towards the Monster Scholar title.
- No new save key (`STATE_V` stays 26) and no change to the rules: `fin` was already allowed.

## R3 as built (2026-12-22)

`pot-rules.js` (pure), `pot.js`, `pot.css`, the `pot` rule, `STATE_V` 27. Tests: `tests/pot.test.js`, `tests/rules/pot.mjs`. Where this section and "The family pot" differ, this section is what the code does.

- **One pot at a time**, `pot/p1`, `pot/p2` and so on: `{ no, name, pic, goal, start, got: { hero: n }, raid: { '{Monday}_{hero}': n }, done }`. A grown-up picks the reward, picture and goal in Admin > Family pot, and can change them while it fills. There is no delete, so nobody's Stars can vanish with a pot.
- **A won finishing battle** puts `raidPot` 5 in, under a key of its own, so it can never count twice. With no pot open the Stars wait in the hero's save (`state.pot.owe`) and go into the next one. With `pot` off a win adds none.
- **Gifts:** 1, 3, 5 or 10 Stars, never more than what is missing. A kid can give `potDay` 3 a day. Undo takes a gift back; after that it stays. As in the raid, the save keeps a running total and the pot keeps the higher number.
- **Stars past the goal** go into the next pot (`start`). A gift that arrives after the pot was handed over (a phone with no signal) goes back to the hero.
- **Full:** celebrated once for each hero. It waits on the grown-ups' "Waiting on you" card and in the Treasure inbox until one of them taps Handed over, twice.
- **Where it shows:** a card on the Family tab and in the Treasure Shop, for everyone. The jar pictures of the savings goal stand in for `starpot.png`.
- The Star record names each gift, and a gift is spending, so the daily cap doesn't touch it.

## R4 as built (2026-12-22)

- **The trophy is its own keepsake**, `boss_plaque` (`PIECES`, `ks: 'raid'`), not one more choice on the crafted plaque: beating the boss is what earns it, so it needs no crafting and uses up no monster part. One for each different boss beaten, seven in all. A new one shows a boss that isn't on a wall yet; tapping it lets the hero pick another they have beaten.
- **Titles**, on the Me tab with the others: 5 bosses is "Boss Buster", 20 is "Shield of Hearthstead". The win's celebration names a new one.
- **`state.raid.won`** (`{ vale: 2 }`) counts each hero's wins for good, since `got` only keeps the last 12 weeks. No `STATE_V` change: older versions keep the key as it is. Wins from R2, before the count, are read from the bestiary (`bossWins()`).

## Why it is worth building

- It is the only goal in the game the family reaches **together**. The shared board says who did a chore; the raid says what the chores added up to.
- It gives a grown-up's quests a use the kid can see. Dad's workout hits the same boss as her reading.
- It turns the week into a story with an ending, which the weekly summary (`weeksum`) can tell.

## What she sees

1. **Monday:** a card on the Family tab and one line on her board: "The Bramble King has come to Hearthstead!" with a picture, one big health bar and the family's faces under it.
2. **All week:** every real-life quest she finishes adds a line to the reward toast ("You hit the Bramble King for 40!") and the bar moves for everyone. Under the bar, each hero's face with what they have done this week. At a quarter, half and three quarters the feed gets a line.
3. **When the bar is empty:** "The Bramble King is staggered! Finish him!" Each hero gets one free finishing battle (the normal mini-game battle; with `classes` on the boss has the week's element, so the right weapon matters). Winning it gives that hero their loot. A hero who neither finished nor joined a real-life quest that week has no finishing battle.
4. **Sunday night:** if the bar is not empty the boss "slips away into the woods". No loss screen, nothing is taken away, nothing counts days in a row. Next Monday is a new boss.

## Rules

- **What hits it:** real-life quest awards only (`ctx.real` or a quest with a profession, the same test the pets use), never battles, travel, gathering or landmark games, and never a thank-you (`nohit`).
- **How hard a quest hits** (corrected 2026-12-21): the quest's own worth, `ctx.plain`, which `award()` has carried since PR 192. It is the XP before anything of the hero's own: difficulty, potions, gear, region bonus, Second Wind, rested and party bonuses. So a kid on Easy and a grown-up on Hard hit the same for the same chore, and gold can't buy damage. **Not `ctx.baseXp`**, as this plan first said: `award()` adds the Star cap's extra XP and the hero's bonuses before setting it. `ctx.plain` is also from before the daily pace cut; `raidDay` below is the limit on a long day instead.
- **A quest done together hits once** (corrected 2026-12-21, _proposed_): with `together` on, each helper's own game pays them later through `award()`. Only the finisher's award hits, up to the finisher's `raidDay`. A helper's payout (`ctx.joined`) does not hit, but it marks the helper as having joined in, so their face shows under the bar and they get their finishing battle. The kitchen helper's payout works the same way.
- **A hit belongs to the week the quest was finished** (corrected 2026-12-21): every hit carries its week. A hit or a helper's mark that arrives after its week has ended (an offline phone, a helper who opens the game on Monday) is dropped, never moved to the new boss. For a helper that means the note's own day (`gday`), so `together.js` passes it on to `award()`.
- **Undo:** a hit is sent once the Undo window has passed, the way `together` sends its notes, so an undone quest never hits.
- **The grown-up check** works as it does now: XP lands at once, so the hit does too.
- **Fair between a kid and a grown-up** (_proposed_): each hero's hits count up to a daily amount (`raidDay`, 120 to start), so one long grown-up session can't finish the boss alone and her 30 minutes matters as much as theirs.
- **How big the boss is** (_proposed_): `raidPer` (500 to start) for each hero who played last week, so a family of three faces 1,500. A regular day now reaches the `raidDay` cap of 120 (a regular kid was measured at about 230 XP a day before the lean), so a hero doing their usual week gives about 120 a day and the bar empties around Friday. The lean is merged but off by default, so both numbers are checked by the robots (plan 61) with `lean` on and off before R1 merges.
- **The finishing battle** costs no AP, can be retried, and is won on Easy as well as Hard. It is the in-game half of the raid. It is fought in the hero's own game (mini-games or the rune board, as Admin set for that hero); on the rune board the boss is an **Elite** (`rank` in `rune-rules.js`, two board abilities). While it waits it shows at the top of the Battle screen (`battlehub`).
- **Loot** (_proposed_, all in-game): gold, a few of the boss's region materials, a bestiary page, and a trophy for the home's plaque (plan 23, H4). A title after 5 and 20 bosses.
- **Stars to the family pot** (Josh, 2026-12-19): each hero who wins their finishing battle drops Stars into the family pot (`raidPot`, 5 a hero, once a boss for each hero; Josh, 2026-12-21, after Treasure was repriced). No hero's own Stars change. See "The family pot".
- **Never:** a requirement on a real-life quest; a penalty for a missed week; a streak that can break; a way to buy damage with gold.

## Bosses

Seven to start, one per region, in turn: the region's top monster, drawn bigger with a crown until its own picture lands. Each has an element (for `classes`) and a line of story. Names and lines live in `raid-rules.js`. The pictures are asked for in `docs/ART-REQUESTS-COMBAT.md` section 7 (2026-12-21: 7 bosses, a card banner, the pot jar); nothing waits on them.

## Where it lives

- **`raids/{week}`**, a new Firestore collection, one document a week (the Monday's date as its id): `{ boss, max, dmg: { heroId: n }, at: { heroId: time }, fin: { heroId: true } }`. Health left is `max` minus the sum of `dmg`. A key in `at` means the hero took part, with or without damage of their own. Each hero writes only their own key, inside a transaction, so two phones never overwrite each other.
- **Rules** (added, nothing tightened): read if `allowed()`; create if `allowed()`; update if `allowed()` and only `dmg`, `at` and `fin` change; delete by the owner.
- **`state.raid`** (save key, `STATE_V` 26): the hero's own totals for the week; see "R1 as built". A hit made with no signal waits in the save and is sent when the phone is back, if its week is still running.
- **Modules:** `raid-rules.js` (pure: boss of the week, size, daily cap, share, loot; tested), `raid.js` (the listener, a card on the Family tab, the board line, the finishing battle through `combat.js`'s existing start), `raid.css`.
- **Hooks used:** `afterAward` for the hit, `onTick` for the Monday roll-over, `feedExtra` for the milestone lines, `battleWin` for the finish. A few lines in `kid.js` for her board line and in `week.js` for the summary.
- **Settings:** `raidPer`, `raidDay`, `raidGold`, `raidMats` in `settingDefaults()`; a Test lab control to set the bar and jump to Sunday.
- **Does not need 1.13:** it reads one small document, not every hero's save.

## How it fits with the rest

| With | What happens |
|---|---|
| `pace` | The hit is the quest's worth before the pace cut; `raidDay` is the only limit on a day's damage. One number to tune, not two that fight |
| Grown-up checks | Stars wait; XP and the hit don't |
| `houseboard` | A shared chore hits for whoever did it |
| `together` (plan 53) | One hit for the quest, from the finisher; helpers are marked as having joined |
| `classes` | The boss has an element; the finishing battle pays class XP like any win |
| `bestiary` | A boss page per boss beaten |
| `weeksum` | "This week the family beat the Bramble King" and who hit hardest |
| The home (H4) | The boss trophy goes on the plaque |
| Chore monsters (3.9) | Same idea for one job and one hero, counted in hits: [plan 67](67-chore-monsters.md) |
| Family pot (2.17) | Built with the raid: a win pays into it |

## Fit with what was built since (2026-12-21)

| With | What changes |
|---|---|
| Difficulty (plan 43) | Hits use the quest's worth before difficulty (`ctx.plain`). Loot gold goes through the hero's difficulty like any other gold |
| The lean (plan 35 step 5, merged in PR 186, off by default) and the slower curve | The lean is part of a quest's worth, so Dailies hit half as hard with it on. `raidPer` 500 is a guess until the robots have run both ways |
| Stars by size and the Star cap (plans 47, 49) | The raid's Stars go to the pot only and are a special event, so they are outside the 10 a day (Josh's rule, 2026-12-21). A hero's gift to the pot is spending, not earning, so the cap doesn't touch it. The cap's extra XP does not hit the boss |
| Treasure prices (plan 42) | A pot reward is priced like a shelf item at 10 Stars a day; Josh chose 5 Stars for each hero who wins their finishing battle (2026-12-21), so a family of three adds 15 a week and a 150 Star pot fills in about two months with a few gifts |
| The rune board (plan 50) and Admin's game pick | The finishing battle uses the hero's game; the boss is the rune board's Elite rank |
| The Battle screen, Quest tabs (plans 35, 45) | The waiting finishing battle is the first row on the Battle screen; the raid line on her board sits with Today |
| The tower (plan 40) | Nothing shared. A raid boss is not a tower Guardian and drops no Guardian trophy |
| The home, H4 (built) | The boss trophy is one more `PIECES` row for the plaque; R4 no longer waits on anything |
| The card table (plan 51) | Same pattern as `tables`: one small shared document, each hero writes their own key. Reuse its rules tests as the model |
| Rules publish | Works on merge since 2026-12-21, so R1's new `raids` rule goes live with the PR. Add, don't tighten |
| Save version | `main` is at 25 (card table gold), so `state.raid` is expected to be `STATE_V` 26; check `rules.js` on `main` before merging |
| The shared celebration (plan 62) | Built between R1 and R2. The empty bar and a won finishing battle use its biggest size; the raid makes no effects of its own |
| Her first screen (plan 59, built, `dofirst`) | The raid gets one slim line beside or under the "do this next" card, never above it: one more `.knline` in `aside`, in `topHtml()` (`kid.js`). The card may offer the finishing battle once her quests are done |
| The reward record (plan 54) | Loot names its source with `because()`, so it shows as the raid's and not as "Other changes" |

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
| R1 (built) | The shared bar: collection, rules, hits from real-life quests with the rules above, the Family card, her board line, the offline queue. Loot is gold only |
| R2 (built) | The finishing battle, elements, full loot, bestiary page, feed lines, weekly summary line |
| R3 (built) | The family pot (`pot`) and the raid's Stars into it |
| R4 (built) | The home trophy and titles. Boss pictures go in when delivered: a `pic` for each row of `BOSSES` |

## Checks

- Tests for `raid-rules.js`: the week's boss, size from heroes, the daily cap, health never under 0, loot once.
- Damage: the same chore hits the same on Easy, Normal and Hard, with a potion on, with Second Wind on, and past the Star cap; a quest with two helpers hits once; a helper paid the next week hits nothing and marks nothing; an offline hit from last week is dropped; an undone quest never hits.
- Rules tests: a hero can't change `max` or `boss`.
- Smoke: two heroes on two pages hit the same boss; one goes offline and back; the bar is right on both.
- As a kid hero with every switch on: the board line, the toast, the finishing battle on Easy.
