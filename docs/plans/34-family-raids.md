# 34. Family boss raids (roadmap 3.1, switch `raid`)

**State: draft plan, 2026-12-19. Not built. The build waits until the home threads are done (Josh, 2026-12-19).** Lines marked _proposed_ are starting picks; the ones in "Calls for Josh" are his to make and are asked one at a time.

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

- **What hits it:** real-life quest awards only (`ctx.real` or a quest with a profession, the same test the pets use), never battles, travel, gathering or landmark games. The hit is the XP the quest actually paid, so the daily pace (`pace`) and the grown-up check work as they do now: XP lands at once, so the hit does too.
- **Fair between a kid and a grown-up** (_proposed_): each hero's hits count up to a daily amount (`raidDay`, 120 to start), so one long grown-up session can't finish the boss alone and her 30 minutes matters as much as theirs.
- **How big the boss is** (_proposed_): `raidPer` (400 to start) for each hero who played last week, so a family of three faces 1,200. At the year plan's pace (about 90 XP a day, 5 days) every hero doing their usual week empties the bar around Friday.
- **The finishing battle** costs no AP, can be retried, and is won on Easy as well as Hard. It is the in-game half of the raid.
- **Loot** (_proposed_, all in-game): gold, a few of the boss's region materials, a bestiary page, and a trophy for the home's plaque (plan 23, H4). A title after 5 and 20 bosses. **No Stars** unless Josh says so (see calls).
- **Never:** a requirement on a real-life quest; a penalty for a missed week; a streak that can break; a way to buy damage with gold.

## Bosses

Seven to start, one per region, in turn: the region's top monster, drawn bigger with a crown until its own picture lands. Each has an element (for `classes`) and a line of story. Names and lines live in `raid-rules.js`. New pictures are asked for in `docs/ART-REQUESTS-COMBAT.md` when the build starts (7 boss pictures and a banner for the card); nothing waits on them.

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
| Family pot (2.17) | See the Stars call below |

## Decided by Josh

- **What wears the boss down** (2026-12-19): real life, then a finishing battle, as written above. Battles never drain the bar.

## Calls for Josh

2. What a win pays: in-game loot only (as written), or also something real for the family?
3. Weekly, or a longer boss every month?

## Phases

| Phase | What |
|---|---|
| R1 | The shared bar: collection, rules, hits from real-life quests, the Family card, her board line, the offline queue. Loot is gold only |
| R2 | The finishing battle, elements, full loot, bestiary page, feed lines, weekly summary line |
| R3 | The home trophy (after H4), titles, boss pictures when delivered |

## Checks

- Tests for `raid-rules.js`: the week's boss, size from heroes, the daily cap, health never under 0, loot once.
- Rules tests: a hero can't change `max` or `boss`.
- Smoke: two heroes on two pages hit the same boss; one goes offline and back; the bar is right on both.
- As a kid hero with every switch on: the board line, the toast, the finishing battle on Easy.
