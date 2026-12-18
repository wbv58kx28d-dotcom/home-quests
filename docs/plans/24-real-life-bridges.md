# Plan 24: more real-life bridges (routines, songbook, thank-you tokens, printables)

**Goal:** four small things that pull her from the game into real life and back: a morning and an evening routine she ticks off with pictures, a songbook for her instruments, a thank-you anyone in the family can give, and paper to put on the fridge.

**From:** `docs/ROADMAP.md` 2.18, 2.19 and 3.11, described in 5.5. The Lore library card (the third part of 2.19) is already built (plan 8d). Checked against `main` after PR 102.

Four switches, all off, each on its own: `routines`, `songbook`, `thanks`, `printables`.

## How it works today

- **Chores.** The only built-in chore is the "Dishes" daily. A grown-up can make daily quests in the Quest Creator, but each is one tick, one tile.
- **Music.** Three starter chains (ocarina, guitar, piano) with fixed steps. There is no list of the songs she is learning and no way to log practice on one.
- **Thanks.** Only a grown-up can give a bonus, through "Give or take XP" in Admin. A kid has no way to recognise anyone.
- **Paper.** Nothing prints. The page has no print stylesheet.

## 1. Routines (switch `routines`)

A routine is one daily quest whose objectives are picture tick boxes. One tile, one tap to open, tick what she did, done.

- **Two routines:** "Morning routine" (`d-morning`) and "Evening routine" (`d-evening`). They sit at the top of Today on the board and on the kid board, like any daily, and reset with the dailies.
- **What's in them.** Each is a list of up to 6 items picked from a fixed catalogue of 16 (make your bed, brush your teeth, get dressed, hair, breakfast, backpack ready, shoes on, tidy your toys, set the table, clear your plate, bath or shower, pyjamas on, clothes in the basket, feed the pet, pack tomorrow's bag, lights out on time). A fixed catalogue so every item has a picture; a grown-up who wants something else makes a daily quest as today.
- **Who has them.** A kid's hero gets both with a starter list (morning: bed, teeth, dressed, backpack; evening: toys, table, pyjamas, teeth). A grown-up's hero has none unless a grown-up ticks some. Set per hero on a new Admin card, "Routines", saved on the hero's `chars` document as `routines: {morning: [...], evening: [...]}` (the same place and the same way as the per-hero dailies switch). An empty list switches that routine off for that hero.
- **What it pays.** 10 minutes of Hearthkeeping, with the usual all-boxes-ticked bonus. She may finish with a box unticked; she just misses the bonus. Stars: two new built-in keys, `d-morning` and `d-evening` (default 1 each, set in Admin with the others). Because it is Hearthkeeping, a kid's Stars wait for a grown-up's check, exactly like any other chore.
- **Dishes stays** as it is. The per-hero dailies switch already lets a grown-up take it off her list.
- **No new save key.** The done marks live in `state.daily.done` with the other dailies.

## 2. Songbook (switch `songbook`)

A list like her books: song, instrument, and where she is with it.

- **A song** is `{id, t, inst, lvl, st, min, n}`: title, instrument (free text with suggestions: ocarina, guitar, piano, voice, recorder, drums), how hard it is for her (easy, just right, a stretch; the same three words as a book's reading level), status (`learn`, `can`, `perf`), minutes practised and sessions so far.
- **Practice.** "Practise" opens the usual quest box with a minutes field (5 to 120, starts at 15). It pays Bardcraft XP for the minutes, skill at the song's difficulty, AP like any quest, and "Who joined you?" works as always. Stars: a new key `song` (default 1), paid on the **first practice of the day only**, so a second and third session still earn XP but can't farm Stars.
- **"I can play it!"** moves the song from learning to can-play. No reward of its own; it unlocks the boss.
- **The boss: "Perform it for the family".** A boss quest with two objectives (play it start to finish; someone listened). It pays boss XP and a new Star key `song-done` (default 3), marks the song performed, and writes the usual "Boss defeated" line in the family feed, where the audience can react (plan 17).
- **Where.** A "Bardcraft: songbook" block under the reading block in "Your quests", and on the kid board one row per song she is learning (two at most) that opens Practise.
- **Data.** `state.songs` (the list) and `state.songDay` (the day the practice Star was last paid). Two new save keys in one step: **`STATE_V` 9 to 10**.
- **Not in this build:** the three starter chains stay as they are. Turning them into templates that start from a songbook entry is left for later.

## 3. Thank-you tokens (switch `thanks`)

Each hero has **one thank-you a day** to give to someone else in the family, with a few words.

- **Giving.** A "Say thank you" button under each other hero on the Family tab, and a "Say thank you" row on the kid board. It opens a small box: who (hero pictures), what for (five picture-and-word choices: for helping me, for being kind, for playing with me, for a yummy meal, for working hard) and an optional line of her own (80 letters). Sending writes a note to a new `thanks` collection and a line in the family feed ("thanked Mum for being kind").
- **Receiving.** The next time the thanked hero is played, on any device, its own game finds the note and pays it once (the kitchen helper's pattern, so no device ever writes another hero's save). It pays 15 XP to Bond (Fellowship, no skill-up) and shows a toast with the words.
- **Stars (Josh, 2026-12-18):** a thank-you from a **grown-up's** hero also pays Stars (new key `thanks`, default 1). A thank-you from a **kid's** hero pays the XP and the feed line only: nobody vouched for it, the same rule as two kids cooking together.
- **Guards.** The receiving game trusts little in a note: never one from the hero itself, only the first note from each giver each day, nothing older than 30 days, the words clamped. Whether the giver is a kid is read from the family list, not from the note. The giver gets nothing, so there is nothing to farm. It is not a real-life quest: no pet heart, no story step.
- **Data.** `thanks` collection: `{uid, from, by, to, why, note, day, ts}`. **Rules:** a new `match /thanks/{id}` block: the family reads, a player adds their own (`uid` is theirs), nobody edits, a grown-up removes. An addition only. `state.thanked`: the ids this hero has been paid for (the last 100); it rides the same `STATE_V` step as the songbook.

## 4. Printables (switch `printables`)

A "Printables" tab for grown-ups, a print stylesheet, and four sheets built from what the game already knows. Each shows on screen as it will print, with one "Print" button (the browser's own print box, so AirPrint and "Save as PDF" both work).

- **Quest card.** Pick a hero and one of the family's quests: the hero's picture, the quest's name, a box to tick by hand for every step (the boss marked), and the prize line (Stars for the quest).
- **Routine chart.** The roadmap's chore chart for the fridge: the hero's morning and evening routine as rows, Monday to Sunday as columns of empty boxes. Uses the routines above (the starter lists when the `routines` switch is off).
- **Certificate.** Pick a line from the family feed's recent bosses, rank trials and level-ups, or type your own: "This certifies that (hero) (did the thing)", the date, a line to sign.
- **Reward coupons.** Tick rewards from the Treasure Shop; each prints as a cut-out coupon with its picture, name, Star price and a "for" line. Eight to a page.

Printing changes nothing in any save.

## Code

- `routines-rules.js` (new, pure): the catalogue, the starter lists, `routinesFor(char)`, `routineSave`. `routines.js` (new): `routineDailies()` for the board's daily list, the Admin card. `board.js`: the routines join `dailyList()`, and the daily button opens a routine as a tick list. `kid-rules.js`: a daily may name its own picture.
- `songbook-rules.js` (new, pure): `songNew`, `songDiff`, `songLog`, `songStar`, `songbook`. `songbook.js` (new): the block, the kid rows, the three actions. `board.js`: `openQuest` learns `askMin` (a minutes field).
- `thanks-rules.js` (new, pure): `thankNote`, `thanksDue`, `thankReward`, `thanksLeft`. `thanks.js` (new): the box, the listener, paying notes on load. `core.js`: `award()` learns `nofeed` (the giver's line already told the family).
- `print-rules.js` (new, pure): what goes on each sheet. `print.js`, `print.css` (new): the tab and the sheets.
- `rules.js`: five Star keys in `STAR_DEFAULTS`, `STATE_V` 10. `admin.js`: their rows. `firestore.rules` and `tests/rules/thanks.mjs`. `docs/PLAYTEST.md`: four lines.

## Art

Everything works without new art: the routine items, song statuses and thank-you choices use emoji, and the sheets use CSS borders. The pictures that would replace them are requested in `docs/ART-REQUESTS-REALLIFE.md` ("Plan 24").

## Left for later

- Starter music chains that start from a songbook entry.
- A routine item of the family's own (needs a picture source).
- A certificate offered by itself when a boss falls.
- The other 5.5 ideas: chore monsters (3.9), Squire's Path (3.10), a fairer party list, the tinkering gallery.

## Tests

- `tests/plan24.test.js`: routines for a kid, a grown-up, a custom list, an emptied one, bad ids dropped, six at most. Songs: a new song's shape and clamps, difficulty by level, a log moving minutes and sessions, the Star once a day, the status steps in order. Thanks: the note's shape, what is due (not mine, already paid, too old, from myself, one per giver per day), Stars only from a grown-up, how many are left today. Print: the steps on a quest card, the certificate lines picked from a feed, coupons clamped to what the shop has.
- Rules tests: a player adds a thank-you as themselves, not as someone else; nobody edits one; only a grown-up removes one.
- Headless: each switch off changes nothing. On: tick a routine on the kid board and see the check waiting; add a song, practise twice (one Star), mark it, perform it; send a thank-you as a grown-up and as a kid, switch hero and see it paid once; open each sheet and print to PDF.
