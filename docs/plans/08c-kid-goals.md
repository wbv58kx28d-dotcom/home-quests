# Plan 8c: goals she proposes (wave 3)

**Goal:** she sets a goal of her own and a grown-up turns it into a quest with her. This is the stated point of the game.

**From:** `docs/ROADMAP.md` 2.16 and 5.2, `docs/PARALLEL-PLAN.md` stream A item 7. Checked against `main` after PR 74.

## The design

Behind a new switch, `kidgoals` (off).

### 1. "My goal"

A card on the Treasure screen, under the wish card: what it is (80 characters), which kind (the six professions as picture buttons; the Iron Path isn't offered because the Quest Creator makes no Iron quests), and small ("one go") or big ("lots of steps"). Sending it files a request (`asks`, kind `goal`, no Stars). Two goals can wait at once. Her requests list shows "A grown-up will look".

### 2. A grown-up answers

The goal shows in "Requests for you": "Mia has a goal: Ride my bike · Fellowship · big", with **Make the quest** and **Not now**.

**Make the quest** opens the Quest Creator filled in from the goal: the name, the profession, a chain for a big goal or a one-off for a small one, offered to the family. A bar over the form says whose goal it is. The grown-up adds steps, minutes, difficulty and Stars as for any quest (and can use the planning prompt), then creates it. Creating it answers the goal with the new quest's id.

### 3. Back on her side

When her game next sees the answer, the quest is put on her board and she's told: "Your goal is on your board: Ride my bike!" A declined goal says "Not right now. Talk it over with a grown-up."

### 4. What it pays

**Stars, like any quest** *(asked of Josh on a card; this is the recommended answer and what's built)*. A named prize is what the wish list is for: she wishes for the bike park, a grown-up prices it, and the goal's Stars pay for it.

### 5. Rules

`firestore.rules`: `goal` is added to the request kinds a player may file, with 0 Stars. Nothing is tightened. Two cases added to `tests/rules/core.mjs`.

## Left out on purpose

- **A "My goal" tile on the kid board:** the card is on Treasure, which is already a kid tab. A board tile can follow once the playtest shows where she looks for it.
- **Dictation** and the planner's age hint (roadmap 5.2): the planner prompt is owned by the Creator's stream; noted for later.

## Tests

- `goalCheck`, `goalDraft`, `goalAccept` (once only, only for an answered goal with a quest).
- Headless: send a goal, see it in the inbox, Make the quest opens the Creator filled in, create it with 3 Stars, the goal is answered with the quest id, the quest is on her board and not auto-taken by the grown-up twice; switch off shows no card.
