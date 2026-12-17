# Plan 6: platform 1.7, draw only the screen showing

**Goal:** the app stops redrawing every screen on every change, and the once-a-day work stops living inside drawing.

**From:** `docs/ROADMAP.md` 1.7 and `docs/PARALLEL-PLAN.md` stream B item 2. Checked against `main` after PR 69.

## How it works today

- `render()` runs every renderer that modules registered with `onRender()`: all 13 screens, whichever one is showing. It runs on every save, every family member's save, and every settings change.
- Two things that change the save ran from inside drawing: `spawnEncounters()` (a new day's monsters) as a "before" renderer, and the dailies reset inside `dailyList()` when the board is drawn.

## The design

Behind a new switch, `fastdraw` (off). With it off nothing changes.

### 1. A renderer can name its screen

`onRender(fn, { view: 'map' })` (or a list). With `fastdraw` on, `renderAll()` skips a renderer whose screen isn't showing. A renderer with no screen named draws every time, as before, so anything not tagged is safe by default. The pure check is `drawDue()` in `rules.js`.

Tagged: the board, the monsters card, the pet line on the board, the map, family, both logs, professions, the character screen and its looks, "Quests you made", the Armoury, Admin and its cards. Left untagged on purpose because they draw into more than one screen or the header: kid mode, the Test lab bar, Treasure (it also draws the nav badge, the board's waiting card and the family list), Pets (it shows and hides its nav link), the tab bar.

### 2. Opening a screen draws it

`route()` in `nav.js` calls `render()` when the screen changes, so a screen is always fresh when she sees it.

### 3. Once-a-day work on a tick

`onTick(fn)` in `core.js`. The hooks run when a hero is loaded and when the game day changes; a hook returns true when it changed the save and the tick saves once. A one-minute timer, and coming back to the tab, notice a new day and draw. With `fastdraw` off the hooks run on every render as they always have (each keeps its own once-a-day guard).

Moved to the tick: `spawnEncounters()` and the dailies reset. `noteFinished()` (finished chains) leaves `renderBoard` and becomes a "before" renderer, because the Map's quest markers read `state.fin` too.

## Checks

- Unit tests: `drawDue`, `tickKey`, and every screen named by a renderer exists.
- Headless, same seed and random numbers, `fastdraw` on and off: all 12 screens visited in turn have identical HTML (apart from the switch's own checkbox), and a trip started on the map shows on the character screen and the log.
- Timing in the headless browser: one render went from about 10.8 ms to 2.2 ms on the log screen.

## Not in this item

1.10 (offline) and 1.13 (slim character document) stay open.
