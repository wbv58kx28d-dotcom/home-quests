# Plan 25: reading by the minute

**Goal:** reading is the one quest where the time itself matters. She logs it with a timer, as minutes, or as pages, and a Star comes from reading time added up over sessions, not from one sitting.

**From:** Josh, 2026-12-17. Plan 8d left "minutes read instead of pages" out on purpose; this is it.

## How it works today

- No quest checks a clock. A quest's minutes are an estimate that sets its XP (2 a minute), and she taps done.
- A book session takes pages only, pays 3 XP a page, and pays a whole Star per session however short.
- There is no timer, and a graphic novel's pages count the same as a chapter book's.

## The design

Behind a new switch, `readtime` (off).

### 1. One reading session, three ways to log it

The session box has a timer (start, stop), a minutes box and a pages box.

- Minutes, typed or from the timer, count as they are. Pages given with them only move the book's bookmark.
- With no minutes, pages are turned into reading minutes by the kind of book.
- The timer's start time is kept on the device, so closing the box or the app leaves it running. One session logs 180 minutes at most.

### 2. Reading minutes pay XP and Stars

- XP: 2 a minute, like every quest (rested and party bonuses apply). AP: by the minute, like every quest.
- Stars: one for every **15 reading minutes**, banked across sessions and days (`state.read.bank`). Fifteen, not thirty, so reading pays like her chores (Josh).
- Finishing a book is still its boss: the boss XP and the "Finishing a book" Stars.
- The per-session reading Star ("Reading session" in Admin) is not paid while the switch is on.

### 3. The kind of book

Each book is a chapter book or a graphic novel, picked when it is added (a chapter book if not said). Starting values, all three set in Admin > Settings > Reading:

| | For one Star |
|---|---|
| Reading minutes | 15 |
| Chapter book pages | 8 |
| Graphic novel pages | 22 |

### 4. Where she finds it

- Kid board: the kid list's reading quest becomes a "Reading" tile that says "4 of 15 minutes to your next ★" and opens the session. She picks one of her books, or "Another book" and its kind.
- Whole board: each book's Read button opens the same box, with a line showing the bank and a "Read another book" button.
- With the switch off, the kid list's quest is a plain "Read for 15 minutes" and books work as before.

### 5. Her save

New key `state.read = { bank }`: `STATE_V` 11. A book gains `kind` (a field inside an existing list). Settings gain `readStarMin` and `readPages`.

## Left out on purpose

- A check that she really read. The timer is trust, like every other quest; a grown-up can see sessions in her log.
- Picture books as a third kind: "Another book" with minutes covers them.
- Adding a book from the kid board.

## Tests

- `tests/plan25.test.js`: the numbers, pages to minutes by kind, minutes over pages, the bank, the timer.
- Headless: a timed session, a pages session on a graphic novel and on a chapter book, Stars at 15 minutes, the bank carried over, the tile's line, the switch off.
