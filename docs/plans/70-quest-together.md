# 70. The Quest together button

Switch `questpal` (off), group Quests. Needs `together` (plan 53). No new save key, no Firestore rule change, no new art.

## Why

Plan 53 pays everyone who helped, but only if the finisher remembers to pick them in the quest box. This asks first: when another hero is in the same town, one tap sets out together.

## What it does

- **The offer:** "Mia is in Hearthstead too", with a Quest together button. It is on the town's own page for everyone there, and on the boards for heroes who have done something in the game today. Heroes stay in the town they last walked to, so without "today" the board would offer someone who hasn't played for weeks.
- **One tap** picks them for the next quest. The board says "Questing with Mia", with a Stop button, and the next quest's "Who joined you?" opens with Mia ticked. She can be unticked. More than one hero can be picked.
- **For one quest.** Once a quest with them is in the log, the offer comes back. Undo brings the companion back with it. A new day clears the pick.
- **Not filled in** where a helper isn't paid: tick lists, the road quest, Iron Path bosses and rank trials.
- **One feed line:** "Dad and Mia finished Build a snowman", for every quest that pays its helpers, picked with the button or by hand. The heroes on a line can't react to it, as with their own lines.
- The pay is plan 53's, unchanged: a kid's Stars still wait for a grown-up's check, and the daily Star cap applies.

## Choices

- **Who is in town** is read from the family's saves, as the town page already does. The card table's `tables` (the roadmap's idea) only holds heroes sitting at a table.
- **The pick stays on the device** (`hq-questpal`), so closing the app during a long quest doesn't lose it. The other hero's device shows nothing until their pay arrives.
- A feed line keeps its helpers' ids in `with`; an older open copy of the game shows the finisher's name alone.

## Files

`pal-rules.js` (pure), `pal.js`, `pal.css`; `joinPicks` in `board.js`, `townTop` in `town.js`, `feed(…, others)` in `core.js`, `feedNames` in `family.js`. Tests: `tests/plan70.test.js`.
