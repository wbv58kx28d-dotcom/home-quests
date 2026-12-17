# 21. Playtest readiness

Item 7, the last of the remaining roadmap. No new switch.

## Build

- **`docs/PLAYTEST.md`**: every switch in Admin > Features, grouped in a suggested order to turn on, with what each does, what to try and what it needs first; a real-device checklist (her tablet and each grown-up's phone); how to run the all-switches smoke test.
- **`tests/plan21.test.js`**: fails when a switch is added without a line in `PLAYTEST.md`, or a line names a switch that is gone, so the checklist can't fall behind.
- **All-switches smoke** (`smoke-harness/s27-allflags.mjs` in the project files): turns every switch on, opens every screen and every Me tab pane as a grown-up, finishes a quest, then signs in as a kid hero and opens her screens. Passes when the "Something broke" banner never shows and the console is clean.
- **The pet heart from a landmark** (found in item 3): `isRealLife` in `pets-rules.js` counted any award with a skill as real life, and a landmark activity (and a story ending) pays with a skill, quietly. A quiet award is game play, so it no longer gives a real-life pet heart. Story quests already used the same rule (`isRealQuest`).
