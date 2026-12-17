# 21. Playtest readiness

Item 7, the last of the remaining roadmap. No new switch.

## Build

- **`docs/PLAYTEST.md`**: every switch in Admin > Features, grouped in a suggested order to turn on, with what each does, what to try and what it needs first; a real-device checklist (her tablet and each grown-up's phone); how to run the all-switches smoke test.
- **`tests/plan21.test.js`**: fails when a switch is added without a line in `PLAYTEST.md`, or a line names a switch that is gone, so the checklist can't fall behind.
- **All-switches smoke** (`smoke-harness/s27-allflags.mjs` in the project files): turns every switch on, opens every screen and every Me tab pane as a grown-up, finishes a quest, then signs in as a kid hero and opens her screens. Passes when the "Something broke" banner never shows and the console is clean.
- **The pet heart from a landmark** (found in item 3): `isRealLife` in `pets-rules.js` counted any award with a skill as real life, and a landmark activity (and a story ending) pays with a skill, quietly. A quiet award is game play, so it no longer gives a real-life pet heart. Story quests already used the same rule (`isRealQuest`).

## Polish batch (after the conflict review of 2026-12-17)

Five rough edges the review of PRs 88 to 98 noted and left for a judgement call. Cleared before the playtest:

- **Bestiary and elements.** With `classes` on, a beaten monster's line reads "Stone · weak to Leaf" (its element and the one that beats it), since that is what a fight asks for. With `classes` off it keeps "weak to steps".
- **The bounty on the kid board.** With `classes` on, today's bounty is a row in the kid board's Play part ("Today's bounty: Boar"), linking to the map. It goes away once claimed. It sits under her quests, not among them: it is a game thing.
- **A chore at its daily limit.** On the kid board a shared chore that has hit its limit shows as done for today with "Done 2 of 2 today", and is no longer a button.
- **Finished house chains.** A house chain with no step left moves to a "Finished together" shelf under the Household board with who did the steps, in place of an empty card. No "Run it again" there (the steps are shared); a grown-up can "Make one like it".
- **Fine weapons at Epic.** Kept (Josh, 2026-12-17), and written into plan C1: the tier 3 Fine weapons are the only Epic gear until elites exist.
