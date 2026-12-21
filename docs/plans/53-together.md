# 53. Quests together

Switch `together` (off), group Quests. No new save key (`state.helped`, version 7) and no Firestore rule change.

## Why

"Who joined you?" took one name and only gave the finisher the party XP bonus. The hero named got nothing and no log line. On the shared household board a one-off also closes for everyone, so a helper could not do it for themselves either.

## What it does

- Everyone who helped can be picked. The party XP bonus stays the same however many joined.
- Each family hero picked earns the quest's full reward: XP, gold, Stars and AP, with a line in their own log that says who with.
- The finisher's own bonuses (party, rested, gear, difficulty) are taken out of the note; the helper's own apply when it is paid. The daily Star cap, the kid pace and a grown-up's check apply as on any quest.
- A note goes into `helps` (marked `k: 'quest'`) after the Undo window, and the helper's game pays it once when that hero is next played (within 30 days). The kitchen helper's notes have no `k` and are left to `kitchenhelp.js`.
- A daily or a chain step that is also on the helper's list is ticked there, and pays nothing if they had already counted it.
- Paid per hero, as before: tick lists and the road quest. With `kitchenhelp` on, a recipe pays its helpers the kitchen helper reward instead.
- The reward counts on the day the helper's game pays it, not the day of the quest.

## Files

`together-rules.js` (pure), `together.js`, `joinHtml` in `board.js`, `solo` and `src` in `award()`. Tests: `tests/plan53.test.js`.
