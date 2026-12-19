# Plan B1: her storybook (a chapter about her real week, every Sunday)

**Goal:** every week the game writes a one-page chapter about the hero's real week: the quests she did at home, the days in a row she kept going, and the game moments (monsters beaten, places found, levels gained). The chapters stay in a book she can reread, and the book prints, so by the end of the year it is a keepsake.

**From:** Josh, 2026-12-19 ("Do both!", the seasons and storybook pitch). Named B1 (Book) so it doesn't clash with the seasons plan written at the same time. Checked against `main` after PR 128.

## How it works today

- `week-rules.js` (plan L1) already adds up one hero's week from the save: active days and things done from `state.days`, XP, Stars, the top profession and the biggest moment from `state.log`.
- `state.log` keeps only the last 300 rewards. That is about two to four weeks of play, so a chapter has to be **written down when its week ends**; it can't be worked out again in November.
- The log already names most moments a story needs: real-life quests (`prof` set), `Defeated <monster>`, `Discovered <place>`, `Story: <name>`, `Map quest: <name>`, `Iron Path: <name>`, cooked recipes, songs, lessons, reading.
- Level-ups are not in the log, but the level at any moment can be worked out from `state.xp` minus the XP logged after it.
- Printables (plan 24) already has a print page and `print.css` that hides everything but the sheet.

## The design

Behind a new switch, `storybook` (off).

### 1. When a chapter is written

A week runs Monday to Sunday by game day (the reset hour applies), like "Our week".

- **Sunday draft (Josh's pick, 2026-12-19):** from Sunday the book shows "This week's chapter (still being written)", worked out live, so it can be read at bedtime. At the first load on or after Monday's reset, the chapter is **sealed**: its words are worked out one last time and stored in the save. A sealed chapter never changes.
- A week with nothing done gets no chapter (no empty pages, no "you missed a week").
- Missed Mondays are caught up: any finished week since the last sealed one, still inside the log, is sealed on the next load. A hero who comes back after a long gap only loses weeks the log no longer covers, and those had nothing to tell anyway if they were empty.
- The first week sealed is the first week the switch was on and she played; nothing is written backwards past that week (the log is too thin to trust).

### 2. What a chapter says

Short sentences a 7-year-old can read, or have read to her. No pronouns: the hero is named, or "our hero", so it fits any hero (the grown-ups get books too).

- **Title:** "Chapter 4: Mia the Kind and the Gray Wolf". The chapter number counts sealed chapters. The title joins the week's **epithet** with its **star moment**.
- **Epithet** from what the week was mostly about: Kind (chores, helping, thank-yous), Wise (reading, lessons, lore), Brave (fights won), Strong (Iron Path, walks), Bold explorer (new places), Cook (cooking), Bard (music), Clever (tinkering). A week with no clear lead is "the Busy".
- **Opening line:** how many days she showed up. "Mia went on quests on 5 days this week."
- **Real life first** (Josh's 50/50 rule, real life leads): up to three lines about the quests done most, by name, with counts. "Mia fed the dog 7 times." A daily quest done every day of the week becomes "every single day. Seven days in a row!"
- **Days in a row:** the longest run this week, and the overall run if Sunday was played and it carries on from last week ("That makes 12 days in a row!"). Only ever counted up, never "broken" or "lost", so it stays inside guardrail 5.6 (no streak that can break): a week without a run just doesn't mention one.
- **The adventure:** monsters beaten (the biggest one named, the rest counted), new places found, stories finished.
- **Growing:** level-ups ("Mia grew to level 6!"), Stars earned.
- **Closing line**, picked from a small set: "What will Mia do next week?"
- Each kind of sentence has three or four wordings; the pick is seeded by hero and week, so the same week always reads the same, and two weeks don't read alike.
- Nothing is made up and nothing outside the save is sent anywhere (no AI service). Quest names are the grown-up's own words, so they read as written.

### 3. Where she reads it

- **Kid board:** a "My storybook" card in the Play row, beside Adventure and Treasure. A small "New chapter!" ribbon shows on the card until the new chapter has been opened.
- **The book screen** (`#book`, a view, in More for grown-ups): the cover with the hero's figure and name, the list of chapters, and one chapter at a time with Back / Next. A **Read to me** button uses the device's voice where it has one (as cook mode does).
- Every hero has their own book. A grown-up can pick any hero's book to read or print.

### 3b. A grown-up's note (Josh's pick, 2026-12-19)

- On Sunday's draft, the owner sees a note box under the chapter: the note ("So proud of you this week!") and who it is from ("Dad", remembered on the device). It shows at the end of the draft straight away.
- The note is kept on the hero's document (`chars/<id>.bookNotes`, keyed by week, the last four weeks only), not in the save, so it can be written from any device without clashing with her game. The owner may already write that document, so no Firestore rules change.
- When her game seals the week on Monday, the note is copied into the chapter (`note: {t, by}`) and never changes after. Read to me reads it too, and it prints with the chapter.

### 4. Printing

- On the book screen, **Print this chapter** and **Print the whole book** (cover, then one chapter per page). It uses the browser's print box, like Printables.
- Pages are plain and ink-light: the title, the chapter's words, a small picture per moment, and the week's dates.

### 5. Saved data

- `state.book = { ch: [ { ws, n, title, lines: [...], ep, pic } ], seen: <n>, from: <ws> }`.
  - `ws`: the week's Monday. `n`: chapter number. `lines`: the words as written (stored so a sealed chapter never changes, even if the templates do). `ep`: epithet id. `pic`: the moment picture id for the header.
  - `seen`: the last chapter she opened (for the "New chapter!" ribbon). `from`: the first week the book counts.
- About 600 bytes a chapter, so about 30 KB a year. Kept whole (a keepsake shouldn't drop pages).
- New save key: `STATE_V` 15. Hero reset (PR 126) gets the book as its own group, off by default, so a reset to re-run the first weeks doesn't throw the book away.
- No Firestore rules change: the book lives in the hero's own save.

### 6. Code

- `book-rules.js` (new, pure): `weekFacts(save, ws, today, dayOf)` builds the facts (uses `heroWeek`), `writeChapter(facts, name, n, seed)` returns `{title, lines, ep, pic}`, `toSeal(book, today, ...)` lists the weeks to seal.
- `book.js` (new): the view, the kid card, sealing on load and on a new game day (an `onTick` hook), read aloud, print.
- `book.css` (new). `index.html`: the stylesheet. `app.js`: one import. `kid.js`: one call for the Play card. `rules.js`: `STATE_V` and its note. `admin.js` (reset): the book group.

## Art (requests, not drawn here)

Requested in `docs/ART-REQUESTS-STORYBOOK.md` for Josh's Pixel Lab pass (12 pictures). Emoji stand in until they land:

- The book cover (closed book, 64x64) for the kid card.
- A cover frame for the printed cover page.
- Eight chapter vignettes, one per epithet (Kind, Wise, Brave, Strong, Explorer, Cook, Bard, Clever) plus "Busy".
- A "New chapter!" ribbon.

## Left for later

- Family moments: quests done together named with who joined.
- Pet moments (hatched, grew up) once pets emit an event for them.
- Season lines ("The first snow fell on the Vale") once the seasons plan is built.
- A year-end "The Book of 2027" title page with the year's totals.

## Tests

`tests/book.test.js`: facts from a week's days and log; the reset hour; a daily done 7 days reads "every single day"; streaks inside a week and carried over; level-ups worked out from XP; epithet pick and ties; the same seed writes the same words; an empty week gets no chapter; sealing catches up missed weeks and never seals the week still running; never re-seals a week; a broken save.

Headless: switch off hides the card and the view; on: Sunday shows the draft, Monday's load seals it, the ribbon shows then clears, Back / Next, print pages render.
