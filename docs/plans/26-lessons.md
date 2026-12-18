# Plan 26: lessons

**Goal:** some of her "mind" quests become real lessons inside the game: math first, then spelling and reading comprehension. A lesson teaches one skill, lets her practise it, and ends in a test she has to pass to earn its Star.

**From:** Josh, 2026-12-17, answered one card at a time.

## What Josh decided

- **Pay:** each subject is a real-life quest. XP for every question, and 1 Star the first time she passes that subject's test in a day.
- **A test at the end** with a minimum score to earn the Star. She can retest (new questions) or start the lesson over.
- **Shape:** show one, practise, then test. A worked example, 6 practice questions with hints that never count against her, then a test of 5. 4 of 5 passes.
- **Getting harder:** a ladder per subject, not her hero level. Passing a skill's test a few times moves her up a rung. A grown-up sets her starting rung and can move it.
- **Stats:** lessons feed the stat system. They pay as Lore quests, so their XP raises her Mind stat and her Lore skill.
- **Order:** math first, with the whole lesson, test and ladder system. Spelling and reading follow on the same system.

## The design

Behind a new switch, `lessons` (off).

### 1. The lesson box

Runs in the quest box, in four steps:

1. **Watch how it's done.** One question of the skill, the steps that solve it, and the answer. "Show me another" makes a new one.
2. **Practice**, 6 questions. A wrong answer shows the steps and lets her try again; a second miss shows the answer. Nothing here counts against her.
3. **Test**, 5 new questions, no hints, no feedback until the end.
4. **Her result:** the score, each question with her answer and the right one, and what she earned. Passed: Done. Not passed: "Try the test again" or "Start the lesson over".

Numbers are typed on a big on-screen number pad, so no tablet keyboard covers the question (a real keyboard works too). "Which sign" questions are three big buttons.

### 2. What a test pays

- **XP:** 2 for each practice question right first time and each test question right, plus 10 for passing. Paid for the first 3 finished tests a day per subject, so repeating an easy skill is not a way to farm XP.
- **Star:** `lesson` in Admin's Stars list (1 to start), on the day's first pass per subject. It does **not** wait for a grown-up's check: the test is the check.
- **AP:** a passed, paid test counts as a 10-minute quest.
- **Stats:** paid as Lore, so Mind and Lore skill go up as for reading.

### 3. The math ladder

Sixteen skills, second grade into third. Every question is generated, so she never runs out.

| # | Skill | Grade |
|---|---|---|
| 1 | Adding up to 20 | 2 |
| 2 | Taking away within 20 | 2 |
| 3 | Adding tens and ones | 2 |
| 4 | Adding with a new ten | 2 |
| 5 | Taking away tens and ones | 2 |
| 6 | Taking away with a trade | 2 |
| 7 | Number patterns | 2 |
| 8 | Bigger or smaller, up to 1,000 | 2 |
| 9 | Adding up to 1,000 | 3 |
| 10 | Taking away within 1,000 | 3 |
| 11 | Times tables: 2, 5 and 10 | 3 |
| 12 | Times tables: 3 and 4 | 3 |
| 13 | Times tables: 6, 7, 8 and 9 | 3 |
| 14 | Sharing equally (dividing) | 3 |
| 15 | Rounding to the nearest 10 and 100 | 3 |
| 16 | Two-step story problems | 3 |

Three passed tests on a skill move her to the next (the number is set in Admin). A failed test moves nothing. A yearly update can append skills; each has an id, so one can also be added between two others.

### 4. Where it is

- **Kid board:** a "Math lesson" row with the skill's name and "★ 1 for passing the test", or "Passed today. Practise again any time".
- **Whole board:** a "Lore: lessons" block under the songbook.
- **Admin > Lessons:** the pass mark and the passes to move up; per hero, lessons on or off and "Move to skill". A kid's hero has lessons unless unticked; a grown-up's only when ticked.

### 5. Her save

- `state.lessons = { math: { id, pass, day, runs, set } }`: `STATE_V` 12.
- On the hero's `chars` document: `lessons: { math: { id, at, off } }`, written by Admin like `routines`. A pick newer than the one her game last applied moves her once; after that her own progress goes on.
- Settings: `lessonPass`, `lessonUp`. No Firestore rules change.

## Still to build (own PRs, same system)

- **Spelling (built):** a built-in ladder of 20 skills from 2nd to 5th grade, 14 words each, in `lessons-spelling.js` (short vowels up to challenge words). Josh's call: no pasted school lists for now, since she isn't getting steady lists yet. Each question shows a clue and reads the word aloud (the device's own voice, with a "Hear the word" button); she types it on a letter keyboard. Hints give the spelling rule, the letter count and the first letters. School word lists can be added later as an extra rung.
- **Reading comprehension (built):** Josh's call: short built-in passages, graded by the game. `lessons-reading.js` holds 8 skills from 2nd to 5th grade (stories and fact pieces in turn, about 60 words rising to about 150), 4 passages a skill, 5 three-choice questions a passage. A lesson shows one question on a passage, practises the other four on the same passage, then tests on a different passage; a retest gets another one. The device remembers the passages she has had (`hq-lessonread`) so the next is new until all four are used. Hints go by question kind (detail, order, word meaning, why, reading between the lines, main idea).
- Read-aloud for questions, and lesson pictures (`docs/ART-REQUESTS-REALLIFE.md` section 8) in place of the emoji.

## Tests

- `tests/plan26.test.js`: every rung's questions are solved again from their own words (300 each), the second-grade rungs stay inside their numbers, no repeats in a set, the result of a test, the once-a-day Star, the 3-a-day XP limit, the ladder, Admin's pick.
- Headless: a whole lesson as a kid (a hint, a failed test, a retest, the Star with no check filed, moving up a skill); the switch off shows nothing.
