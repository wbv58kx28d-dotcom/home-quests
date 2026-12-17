# Plan 8d: the library card (wave 3)

**Goal:** reading, the family's own example of a real-life quest, gets something to show for it and fits a young reader.

**From:** `docs/ROADMAP.md` 2.19 and 5.5 ("Lore library card"), `docs/PARALLEL-PLAN.md` stream H item 3. Checked against `main` after PR 75.

## How it works today

- Books live on the Quest board under "Lore: reading": add a title and pages, log pages per session, finishing a book is a boss. Finished books fold into a plain list.
- A book needs at least 10 pages and defaults to 300, and its difficulty is pages divided by 5, so a picture book is grey (no skill-up) for anyone past Lore 10, however hard it is for her.

## The design

Behind a new switch, `library` (off). The art is already delivered (`art/kid/libcard.png`, `stamp-book.png`, `stamp-empty.png`, `shelf.png`).

### 1. The card

Replaces the folded list under the reading section: the library card picture, "2 books finished · 166 pages read", a row of stamps (one inked per finished book, always showing the next ones to earn, in rows of five), and a shelf with one coloured spine per finished book. The spine's colour and height come from the title and page count, so a book always looks the same.

### 2. Her review

A finished book asks "How was it?": tap one to five stars, add one line if she likes, save. Reviews show under "My books and reviews". This is the roadmap's "review as the boss", kept optional: the boss XP is paid on finishing as today, never held back for a review.

### 3. A reading level per book

Adding a book asks "For you it's": Easy read, Just right (the default) or A stretch. Just right sits a little above her Lore skill and a stretch well above, so a 28-page picture book that is real effort for her still teaches. Easy read keeps the old rule. The page minimum drops to 4 and the default to 32.

### 4. Her save

New fields on a book in `state.books`: `lvl`, `fin` (when it was finished), `rate`, `note`. Fields inside an existing list, so no `STATE_V` bump.

## Left out on purpose

- **Minutes read instead of pages**, and **"read together" as its own choice** (roadmap 5.5): the session dialog belongs to the board's stream; reading with someone already works through the party picker.
- **The library banner** (`art/town/library.png`): wants a screen of its own; the card sits on the board for now.

## Tests

- `bookDiff` (levels against skill, old rule unchanged), `libraryCard` (order, pages, stamp rows), `bookSpine` (steady), `bookReview`.
- Headless: card with stamps and spines, review saved, a picture book added as a stretch, images load; switch off shows the old list and the old form.
