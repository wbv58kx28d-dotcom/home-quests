# 54. The reward record

Switch `rewards` (off), group Family. `STATE_V` 23, key `state.led`.

## Why

The reward log keeps 300 lines and never sees a purchase, a sale or gathering, so nobody could say where their Stars came from.

## The pane

Me > Rewards: four tiles (Stars, gold, XP, materials) with the total and today's gain. The tile picked shows its sources this month, what was spent, and every entry by day. Materials also lists what is in the pack.

## The record (`rewards-rules.js`)

- Kept whether the switch is on or not, seeded once from the log the save already holds.
- Just before each save it reads the new log lines and compares the totals with the last look. Anything beyond the lines joins the newest line (battle loot) or the change that named itself with `because(text, source)` in `core.js`; with neither it is "Other changes". New ways to earn or spend show up without extra code; add `because()` to give them words.
- On loading a hero only the log is read, so a reset or an edit made elsewhere is not shown as earned or spent.
- Keeps 800 entries with Stars and 300 without, and month totals by source for good.
- Undo takes the record back too, since it lives in the save. The Stars reset group clears it.
- Stars held for a Treasure that a grown-up turns down come off the month's spending; they are not income.

## Files

`rewards.js`, `rewards-rules.js`, `rewards.css`. Tests: `tests/plan54.test.js`. No new art: it uses the icons already delivered.
