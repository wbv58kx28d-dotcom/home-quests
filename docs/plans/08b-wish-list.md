# Plan 8b: the wish list (wave 3)

**Goal:** she can ask for a reward that isn't in the shop. A grown-up prices it, it lands on her shelf, and she saves for it. "I want that" becomes a target she set herself.

**From:** `docs/ROADMAP.md` 2.13 and 5.2, `docs/PARALLEL-PLAN.md` stream A item 6. Checked against `main` after PR 73.

## The design

Behind a new switch, `wishes` (off).

### 1. Making a wish

A card on the Treasure screen, "I wish for…": twelve pictures to pick from and a line of text (60 characters). Sending it files a request (`asks`, kind `wish`, no Stars). Up to three wishes can wait at once, and the same wish twice is turned away kindly. Her requests list shows it as "A grown-up will look", so she can see it was heard.

Any hero can wish, grown-ups too.

### 2. A grown-up answers

The wish shows in "Requests for you" with a Star price box and two buttons:

- **Add:** creates a shop reward for that hero only (`for` = her hero, `wish` = the request) at that price, and marks the wish answered with the new reward's id.
- **Not this one:** marks it declined.

### 3. Back on her side

When her game next sees the answer: "Your wish is in the shop: a red kite! Start saving." If she has no savings goal yet, the wish becomes her goal. A declined wish says "Not this one. Wish for something else any time." Stars never move for a wish.

### 4. Rules

`firestore.rules`: `wish` is added to the kinds a player may file, and a wish must carry 0 Stars. Nothing is tightened. Two cases added to `tests/rules/core.mjs`.

## Left out on purpose

- **A photo from the camera** (roadmap 5.2): needs storage the project doesn't use yet. Twelve pictures cover it for now.
- **A reason with "not this one":** a spoken answer is kinder than a typed one.

## Tests

- `wishCheck`: tidies text, limits to three waiting, turns away repeats, only pictures from the list.
- `wishItem`: a whole-number price from 1 to 999, for that hero only; settling a wish never moves Stars.
- Headless: wish, duplicate turned away, grown-up prices it at 25, it's on the shelf and becomes the goal; a second wish declined; switch off shows no card.

## Art

None needed. Optional later: pixel pictures instead of the twelve emoji (would go in `docs/ART-REQUESTS-UI.md`).
