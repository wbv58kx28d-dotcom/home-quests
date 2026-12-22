# 71. The purse bar

Switch `purse` (off), group Setup and speed. No save key, no Firestore rule change, no new art.

## Why

AP and Stars sat in the picture at the top of the page, so they scrolled away, and towns, shops, fights, the Pets page and dialogs covered them or left them out. Gold showed only on Me and in towns. A player should see all three at all times.

## What it does

- **One thin bar along the top**, always in the same place: gold, AP as `12 / 20` (the second number is how much the pool holds, and the pair turns orange when it is full: new AP then count half and can go past it, as `24.5 / 20`), and Stars.
- It stays over everything a player does: every tab, towns and shops, fights, the card table, the full-screen map, dialogs and cook mode. Those screens start under it.
- It is hidden at sign-in and at Who's playing?. A chest opening and the level-up moment still take the whole screen.
- With it on, the same numbers are left out of the picture at the top and the town's banner. Earned Stars fly to the bar, and the tour's Star step lights it up.

## How it works

`--purse` in `purse.css` is the bar's height (0 with the switch off). A new full-screen layer goes in that file's list, so it starts under the bar; anything that sticks to the top of the page adds `var(--purse)` to its `top`.

It is drawn on every render and just before every save, for the screens that save without drawing the page behind them.

## Files

`purse-rules.js` (pure), `purse.js`, `purse.css`. Tests: `tests/plan71.test.js`.
