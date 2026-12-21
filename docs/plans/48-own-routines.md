# 48. Your own ticks and your own routines (in Quest boards)

Asked 2026-12-21, after trying Quest boards: a new daily could not be added to an existing routine as a tick, and
there was no way to make a new routine. Both were fixed lists in routines-rules.js (plan 24 left "custom routine
items" for later). No new switch: it is part of Quest boards (`questboards`) and needs `routines` on.

## What it does

- **Add your own tick.** In Quest boards, Edit on any tick list (the routines and the good-day lists) has a small
  form: a picture (an emoji) and the words. The new tick is ticked for the hero on screen when the list has room
  (six at most), and from then on it can be picked in every tick list, for every hero. Delete (two taps) takes
  it out of every list.
- **New routine.** "+ New routine" at the foot of the Dailies card: a picture and a name ("After school"). It is
  a tick list like the others: a daily on the board, ticked a few at a time, paying its Stars when every box is
  ticked. It starts empty for everyone, so it shows as off until a grown-up ticks what belongs in it for a hero.
  Its Edit also renames or deletes it.
- A family's own ticks and routines have no pixel art, so their emoji is shown (as the good-day lists do).

## How it is kept

`meta/settings` (owner writes, as for every other setting): `rtItems = [{id: 'c-…', n, e}]` and
`rtLists = [{k: 'c-…', n, e}]`, cleaned on read (`customClean`: 40 of each, 60 and 40 letters). Which ticks a hero
has in which list is still `chars/<id>.routines[k]`. `setCustom()` (called at the top of every draw) folds both
into `ROUTINES` and the item table, so the board, the kid board, the tick dialog, the print chart, Quest boards
and the Stars lookup all see them with no change of their own. A routine's daily id is `d-<k>`; its Stars are 1
(or by its ticks with `starsize`), set like any other row.

No save key, no `STATE_V` change, no Firestore rules change.

## Not done here

- A tick's own skill: a family tick pays to its list's skill (Hearthkeeping for a routine of your own).
- Turning an existing daily quest into a tick in one tap (delete the quest, add the tick).
- Picture art for own ticks.

## Files

`routines-rules.js` (`setCustom`, `customClean`, `customPut`, `customId`, `allItems`, `isCustom`;
`tests/plan48.test.js`), `core.js` (the call in `renderAll`), `routines.js`, `print-rules.js`, `print.js`,
`questboards.js`, `questboards-rules.js`, `questboards.css`.
