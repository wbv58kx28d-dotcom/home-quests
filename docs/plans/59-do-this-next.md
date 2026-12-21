# 59. Do this next

Switch `dofirst` (off), group Setup and speed, next to the other kid board switches. No new save keys, no new art.

## Why

On a phone her first quest started near the bottom of the first screen, under the savings card, the streak and the tabs, and nothing on the board could be read aloud. She is 7. Three mockups were drawn; the pick was the flexible one: a big card on top, with the whole board still there below it.

## What it does

- **One big card** under the banner: picture, name, Stars, and for a tick list what is done so far.
- **Start** on a tick list opens its picture tiles inside the card (with `boardticks`; without it, the list's own box). She ticks them in any order. A one-tap quest says "I did it!". A chain step says Start.
- **Read to me** says the quest, what is still to tick, and the Stars it pays. A second tap stops it. It uses the device's own voice, like cook mode and the storybook; a device without one shows no button.
- **Something else** goes to the next open quest and round again, so every quest can be on the card and be read aloud.
- **Slim lines** for the savings goal and the good-day streak, under the card on a phone and beside it from 760px. The family raid (plan 52) adds its line there: one more `.knline` in `aside`, in `topHtml()`.
- Everything below is the board as it was.

## Which quest comes first

1. A tick list she has started.
2. The routine for the hour: morning before noon, evening from 4 PM.
3. Today's other dailies, in the board's order.
4. The routine that is out of its hours.
5. Everything else, in the board's order (chores, chain steps, other repeatables). The heading then says "Dailies done! One more?"

A started routine out of its hours stays in group 4. What she picked with Something else stays on the card until it is done or she leaves the page.

## Code

- `kidnext-rules.js`: order, pick, what is read aloud (pure, `tests/plan59.test.js`).
- `kidnext.js`: the card and its buttons. The big button carries the board's own `data-daily`, `data-rep`, `data-step` or `data-rttick`, so a quest pays exactly as it does from its row.
- `kid.js`: `topHtml()` puts it in all three kid boards; `pipsHtml()` and `tickTiles()` are shared with the folding rows.
