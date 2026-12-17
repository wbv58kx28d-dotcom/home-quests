# 17. Bestiary, family word lists, feed reactions

Three small pieces from the roadmap ("Bestiary and collection", "More mini-game content, cheaply", 2.7 "Feed reactions"). Each has its own switch, all off.

## 1. Bestiary (switch `bestiary`)

**Today:** `state.wins` is one number. Nothing remembers which monsters a hero has met.

**Build:**

- `state.bestiary = { wolf: 3, ... }`: wins per monster id, counted from the `battleWin` event (a fight or a passive win, both count). A new save key, so `STATE_V` goes to 8 and `bestiary.js` registers it with `stateDefaults`.
- A Bestiary card in the Titles pane of the Character tab: the 16 monsters grouped by region. One she has beaten shows its picture, name, wins and what it is weak to. One she hasn't shows as a black shape and "???", so there is something to hunt for. A line on top: "7 of 16 found".
- A title, **Monster Scholar**, for beating every monster at least once. It sits with the other titles.
- `bestiary-rules.js` (pure): `countWin`, `bestiaryRows`, `bestiaryDone`.
- Wins before the switch came on are not known per monster, so the book starts empty. That is fine for a game nobody has played live yet.

## 2. Family word lists (switch `wordlists`)

**Today:** Word forge and Lore riddle draw from fixed arrays in `battle.js`.

**Build:**

- An Admin card, "Family words and riddles", with two text boxes.
  - Words: one a line, `word, clue` (the clue is optional: "A word from your list" stands in). Letters only, 3 to 10 long. A school spelling list can be pasted as it is.
  - Riddles: one a line, `question | right answer | wrong | wrong | wrong` (one to three wrong answers).
- Saved in `meta/settings` as `famWords` and `famRiddles`, at most 80 words and 40 riddles, so the settings document stays small. No rules change: settings are already the owner's to write.
- Word forge: a word's level comes from its length (3 or 4 letters easy, 5 or 6 medium, 7 and up hard). When the family has words at the level being played, half the rounds use one. The "which is spelled right" round keeps its built-in sets.
- Lore riddle: when the family has riddles, half the rounds use one, at every level.
- `battle.js` asks two small global hooks (`mgFamWords(lv)`, `mgFamRiddles()`), which `wordlists.js` fills in; with the switch off they return nothing and the games are byte for byte as before.
- `words-rules.js` (pure): `parseWords`, `parseRiddles`, `wordLevel`, and the reverse (`wordsText`, `riddlesText`) to fill the boxes.
- Bad lines are skipped and counted: "Saved 18 words. 2 lines skipped (letters only, 3 to 10 long)."

## 3. Feed reactions (switch `reactions`)

**Today:** the family feed is read-only lines.

**Build:**

- Three fixed reactions under each line: cheer 🎉, strong 💪, heart ❤️. No free text, so nothing to moderate.
- One reaction per hero per line, stored on the feed document as `re: { <hero id>: 'cheer' }`. Tapping the same one again takes it back; tapping another swaps it. A hero can't react to their own line.
- Each button shows its count, and who, in its label ("Cheer: Mum, Dad").
- **Firestore rules (an addition):** `feed` allows create and owner delete today. Add an update that may change the `re` field and nothing else, by anyone on the allow list. A test in `tests/rules/core.mjs` covers: a member can set `re`, can't touch the text or XP, a stranger can't.
- The feed listener keeps each line's id so the buttons know which document to write.
- Not built: the roadmap's "+1 Bond stat XP for the person reacted to". It would mean one hero's game writing another hero's save, which this project avoids (the pets family features set the pattern). It can ride on the public character summary (1.13) later.
- The Test lab's copy never writes to the feed, so reactions are switched off inside test mode.

## Checks

- `tests/bestiary.test.js`, `tests/words.test.js`, a reactions block in `tests/rules/core.mjs` (CI's emulator job), reaction maths in `tests/rules.test.js`-style unit tests (`feed-rules.js`).
- `tests/minigames.test.js` still passes, and again with family words and riddles loaded.
- Smoke: beat a monster and see it in the book; save a word list and get a family word in Word forge; react to another hero's line, swap, take back.
- `npm test`, lint, format.
