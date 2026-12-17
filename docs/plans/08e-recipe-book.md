# Plan 8e: the family recipe book (wave 3)

**Goal:** Cooking gets real content: the family's own dishes, cooked as quests, with steps a child helper can do.

**From:** `docs/ROADMAP.md` 2.14 and 5.4, `docs/PARALLEL-PLAN.md` stream H. Checked against `main` after PR 77. This is the first slice; what's left for later is listed below.

## The design

Behind a new switch, `recipes` (off). The art is already delivered (`art/kid/recipebook.png`, `helper.png`, `grownup.png`, `r-*.png`).

### 1. The book

A new screen, "Recipe book" (in More). Each recipe is a card: the dish picture, its fantasy name large with the real name under it, the skill-up dot against the cook's Cooking skill, minutes, a chef's hat when it has helper steps, and "new", "cooked 3×" or "Signature dish" (five cooks).

Tapping a card opens it: the story line, prep and cook times, ingredients, and the steps, each marked with the chef's hat (a helper can do it) or the oven glove (a grown-up does it).

### 2. Cooking is a quest

"Cook this" opens the usual quest dialog with two sections, Gather (the ingredients) and Cook (the steps). Minutes are prep plus cook. Finishing pays through `award()` as Cooking at the recipe's difficulty, so skill-up colour, the Saltreach Coast bonus, the party bonus for cooking together and AP all work with no new maths. On top:

- The first time a hero cooks a recipe: +40 XP, like discovering a place.
- Stars: a new built-in key, `recipe` (default 2), set in Admin with the other Star prices.

Game materials are never needed to cook real food.

### 3. Adding a recipe

A grown-up's form: the real name, an optional fantasy name and story line, one of eight dish pictures, prep and cook minutes, difficulty, ingredients one per line, steps one per line (start a line with `*` for a helper step). Its author or the owner can remove it (soft delete).

### 4. Examples

Three built-in recipes (pancakes, tomato soup, sandwiches) so the book isn't empty. They step aside once the family has three of its own.

### 5. Data

- Firestore collection `recipes` (the name reserved for this in `docs/PARALLEL-PLAN.md`). **Rules:** a new `match /recipes/{id}` block shaped like `quests`: the family reads, a player adds their own, the author or the owner changes or removes. An addition; nothing else changes.
- `state.cooked`: `{recipeId: times}` per hero. A new save key, registered with `stateDefaults` in `recipes.js`, so **`STATE_V` goes from 5 to 6**.

## Left for later (each is its own PR)

- **The helper's own award** (roadmap 5.4 "Kid helper role"): needs a grant written for another hero; today the cook gets the party bonus and the helper logs it on her own hero if she likes.
- **Cook mode** (one step per screen, timers, read-aloud) and the **shopping list**.
- **Paste a recipe and let Claude name it:** the copy-prompt flow from the Quest Creator.
- **A photo of the dish**, **feast (boss) recipes**, the **rank trial links**, and the **packed meal** a cook brings back to the game.
- Editing a saved recipe (remove and add again for now).

## Tests

- `tests/recipes.test.js`: step and ingredient parsing, the form's clamps, the examples are whole, the examples step aside at three, cook counts and the signature mark, `state.cooked` survives a merge, the art files exist.
- Rules tests: a kid adds a recipe, can't add one as someone else, the owner removes one.
- Headless: the book, a recipe open, cook it (XP with the first-time bonus, Stars, skill-up, count), add a recipe, images load; switch off hides the nav link.
