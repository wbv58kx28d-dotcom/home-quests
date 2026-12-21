# 55. The rewards table

Switch `recap` (off), group Treasure and rewards. No new save keys, no new art.

## Why

A finished quest said everything in one long line: XP, skill, bonuses, gold, Stars, AP, the pet, the story, the monster. It was hard to read and gone in seconds.

## What shows

- **A quest box** (any quest, chore, boss, reading, map marker) ends in a popup: one row each for Stars, XP, gold, AP, skill, pet hearts and materials, with what was earned and the new total. Under the table, one line each for whatever else happened. It stays until it is closed. Undo works in it for as long as Undo always has.
- **Stars waiting for a grown-up** are a grey row of their own, so they never look like Stars in hand.
- **One tick of a routine on the board, and a lesson,** keep the small message at the bottom, with icons and numbers. The last tick of a routine opens the popup.
- **A helper paid for a quest done together** gets the popup too, unless a box, town or battle is open; then it is the small message.

## How it works

`withRecap(fn, how, undo)` in `core.js` runs `fn` and collects what `award()`, `earnAP()` and the toasts say; `withUndo(fn, how)` passes through it. The numbers are the difference in the save before and after, so a new way to pay needs no extra code. `recap-rules.js` turns it into rows, and `recap.js` draws them. Text pushed to `ctx.notes` or a toast during the pay becomes a line under the table.

Tests: `tests/plan55.test.js`.
