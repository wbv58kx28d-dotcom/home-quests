# Plan L2: cook mode and the shopping list (recipe book)

**Goal:** the recipe book works at the counter and at the shop. Cook mode shows one step at a time in type big enough to read from across the kitchen, so she can follow along and do her own steps. The shopping list turns the dishes picked for the week into one list.

**From:** `docs/ROADMAP.md` 5.4 ("Cook mode", "Shopping list"), left out of plan 8e. Checked against `main` after PR 79.

## How it works today

- A recipe opens to its ingredients and steps on one page. "Cook this" opens the usual quest dialog, where every ingredient and step is a small tick box.
- Ingredients are plain lines ("1 cup flour"). Steps are `{t, kid}`; there is no timer field.

## The design

Two switches, both off: `cookmode` and `shoplist`. Each needs `recipes` on to be seen. Nothing new is saved to a hero or to Firestore.

### 1. Cook mode (`cookmode`)

With the switch on, an open recipe has two buttons: **Start cooking** (cook mode) and "I already cooked it" (the quest dialog, as today).

Cook mode covers the whole screen:

- **Get ready:** the ingredients as big tick rows, to lay everything out before starting.
- **One step per screen:** "Step 3 of 6", the chef's hat or the oven glove with its words ("A helper can do this" / "A grown-up does this: hot or sharp"), and the step in large type. Big **Back** and **Next** buttons; dots show where you are.
- **Read it to me:** reads the step aloud (the browser's own voice). Hidden where the browser has none.
- **Timers:** a step that names a time ("Simmer for 20 minutes") gets a "Start 20 min timer" button. No new field: the time is read from the step's words. The countdown keeps running while you move to other steps (a chip at the top shows it), and it beeps and buzzes when it ends.
- **The screen stays awake** while cook mode is open (`navigator.wakeLock`, where there is one).
- **All done:** the last screen has "Finish and collect the reward". It opens the usual quest dialog with everything ticked, so who joined, XP, the party bonus, Stars and Undo all work exactly as today.
- Closing cook mode keeps your place until the page is reloaded.

### 2. The shopping list (`shoplist`)

A "Shopping list" card under the book:

- **Pick the dishes** you are cooking (tick boxes, one per recipe).
- **One merged list** of what they need. Lines with the same thing and the same unit are added up ("1 cup flour" + "2 cups flour" = "3 cups flour"; "½" and "1 1/2" are understood). Lines that can't be added (no amount, or different units) are listed once each, and every line says which dishes it is for.
- **Tick things off** as they go in the trolley; ticked lines sink to the bottom.
- **Copy** the list (clipboard) or **Share** it (the phone's share sheet, where there is one) as plain text, and "Start again" to clear it.

The picks and ticks are kept **on the device** (`localStorage`), like the kid sign-in pictures. Sharing the list as text is how it gets to whoever is shopping. A list the whole family sees live would need a shared record (a Firestore rules add); that is a question for Josh, and the merge rules here would be reused unchanged.

### 3. Code

- `recipes-rules.js`: `stepSeconds(text)`, `parseIng(line)`, `shopList(recipes)`, `shopText(items)`. Pure, tested.
- `cookmode.js` (new): the full-screen cook mode. `shoplist.js` (new): the card.
- `recipes.js`: the two buttons, `cook(id, allTicked)`, and it exports `findRecipe`, `book` and `cook`.
- `recipes.css`, `app.js`, and one `<div id="cookOv">` in `index.html`.

### 4. Art

None is needed: the chef's hat, oven glove and dish pictures are reused. Three small icons would be nice later (timer, read-aloud, shopping basket); they are asked for in `docs/ART-REQUESTS-REALLIFE.md`.

## Left for later

- A timer field on a step set in the form (today the step's words are enough).
- Simple-words versions of the helper steps (`kidText` in the roadmap).
- Timers that survive closing the page; a family-wide live shopping list.

## Tests

- `tests/recipes.test.js`: times read from step words (minutes, hours, ranges, none); ingredient parsing (whole numbers, fractions, mixed, units and their short forms, "of"); merging (same unit adds, different units stay apart, no-amount lines merge by name, plural and singular meet); the text version.
- Headless: switches off: the recipe page as before. `cookmode` on: get ready, steps, a timer counts down and ends, the last screen opens the quest dialog ticked and pays the reward. `shoplist` on: pick two dishes, merged list, tick one off, it survives a reload, copy gives the text.
