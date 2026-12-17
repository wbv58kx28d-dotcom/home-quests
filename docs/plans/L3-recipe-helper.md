# Plan L3: the kitchen helper's own reward (recipe book)

**Goal:** when she helps cook dinner, her own hero is rewarded for it, without anyone logging it twice. The cook picks her in "Who joined you?" and her game does the rest.

**From:** `docs/ROADMAP.md` 5.4 ("Kid helper role"), left out of plan 8e. Checked against `main` after PR 81.

## How it works today

- The cook finishes the recipe's quest and can pick who joined. The cook gets the party bonus. The helper gets nothing unless she logs something on her own hero.
- One device must not write another hero's save (parallel plan B1), and the Firestore rules only let the owner add `grants` to a hero. So a kid cooking with a grown-up helper, or the second grown-up, could not hand out a reward that way.

## The design

Behind a new switch, `kitchenhelp` (off). It needs `recipes` on.

### 1. Picking the helper

Nothing new to learn: in the cooking quest's "Who joined you?" the cook picks a family member. When that is one of the family's heroes (not "Someone else"), a helper note is written for that hero once the Undo window has passed. Undo sends nothing.

### 2. What the helper earns

The next time the helper's hero is played, on any device, her game finds the note and pays it through `award()`, so XP, the Cooking skill-up, the region bonus, gold and AP all follow the usual rules:

- **XP for her part of the minutes.** Her part is the steps that are hers: the chef's-hat steps for a kid's hero; the oven-glove steps for a grown-up helping a kid who is leading; the hat steps when one grown-up helps another. Her minutes are the recipe's minutes times her share of the steps (at least 5, and at least one step's worth, since she did join).
- **Cooking skill** at a third of the recipe's difficulty, as the roadmap sets it.
- **Stars:** a new built-in key, `recipe-help` (default 1, set in Admin with the other Star prices). Stars are paid when a grown-up's hero was in the kitchen (as the cook or the helper); two kids cooking together earn XP and skill only, because nobody vouched for it.
- **AP** for her minutes, counted against the day's quest AP like any quest.
- Her log and the family feed read "Kitchen helper: Pancakes", and a toast tells her who she helped.

The cook's reward is unchanged.

### 3. Data

- A new Firestore collection, `helps`: `{uid, from, by, to, rid, n, min, diff, ts}`. **Rules:** a new `match /helps/{id}` block: the family reads, a player adds their own (`uid` is theirs), only a grown-up removes. An addition; nothing else changes. Notes are never edited.
- `state.helped`: the ids of the notes this hero has been paid for (the last 100). A new save key, registered with `stateDefaults` in `kitchenhelp.js`, so **`STATE_V` goes up by one** (6 to 7 as of this plan).
- A note is good for 30 days. The helper's game reads the 50 newest and trusts nothing in a note beyond clamped numbers: minutes 5 to 240, difficulty 1 to 100, never a note from the hero itself.
- Two devices playing the helper's hero at once can't both pay it: the save's `rev` check makes the second one reload the first one's save, which already lists the note.

### 4. Code

- `recipes-rules.js`: `helperShare`, `helpNote`, `helpReward`, `helpStars`, `helpsDue`. Pure, tested.
- `kitchenhelp.js` (new): `sendHelp(recipe, who)` for `recipes.js`, the listener, and paying notes when a hero loads.
- `recipes.js`: one call in the cook's `onDone`, one line on the recipe page saying how it works.
- `rules.js`: `recipe-help` in `STAR_DEFAULTS`, `STATE_V`. `admin.js`: the Star price row. `firestore.rules` and `tests/rules/helps.mjs`.

## Left for later

- "She can lead this one" as a tick on the recipe (today a kid's hero cooking it is what makes her the lead).
- Simple-words versions of her steps in cook mode, and showing only her steps on her own device.
- More than one helper per cook.

## Tests

- `tests/recipes.test.js`: the helper's share for each pairing; at least one step's worth; the note's shape; the reward's clamps; Stars only with a grown-up in the kitchen; which notes are due (not mine, already paid, too old, from myself, newest capped); `state.helped` survives a merge.
- Rules tests: a player adds a note as themselves, not as someone else; nobody but a grown-up removes one; nobody edits one.
- Headless: switch off: cooking with a helper writes nothing. On: the cook picks the helper, Undo writes nothing, otherwise a note appears after the Undo window; switching to the helper's hero pays XP, skill, Stars and AP once, and not again after a reload.
