# Plan L1: the family week (the weekly family summary)

**Goal:** once a week the family can look back together: who showed up, what got done, and whether it was the family's best week yet. It is something to be proud of at the table on Monday, never a scoreboard.

**From:** `docs/ROADMAP.md` 2.5 (the half that plan 8f left) and guardrail 5.6, `docs/PARALLEL-PLAN.md` stream A item 3. Checked against `main` after PR 79.

## How it works today

- Every hero's save already holds what a summary needs: `state.days` (things done per game day, never trimmed) and `state.log` (the last 300 rewards, each with its time, XP, profession, Stars and who joined).
- Everyone in the family already reads every hero's save (the Party list uses it), so one device can add the family up with nothing new stored.
- The roadmap's first idea was one feed line per hero on Mondays. A feed line scrolls away within a day, needs every hero to open the game on Monday to post its own, and needs a new save key to post only once. A card that is worked out when you look at it has none of those problems, so that is what this builds.

## The design

Behind a new switch, `weeksum` (off). No new art: it uses the day stamps and the best-week ribbon from active days.

### 1. "Our week" on the Family tab

A third tab beside "Family feed" and "My log". Two buttons at the top: **This week** and **Last week**. It opens on this week; while nobody has done anything yet this week (Monday morning) it opens on last week.

### 2. The family first

The top block is the family as one team:

- "Together: 9 day stamps · 23 things done · 1,240 XP · 14 ★" and, when there were any, "3 quests done together".
- **The family's best week:** the most day stamps the family has ever had in one week, worked out from every hero's `state.days`. When the week on screen beats every week before it, the line reads "This is the family's best week yet!". A tie does not count.

A day stamp is one hero's active day, the same sun stamp as on "My days".

### 3. Each hero, side by side but not ranked

One row per hero, always in the same order (the order the heroes were made, the same as their colours), never sorted by score:

- Their week as seven small stamps, Monday to Sunday.
- "4 days · 11 things done · 520 XP · 9 ★".
- What they did most ("Mostly Reading") and their biggest moment of the week (the single reward with the most XP, real-life ones first).
- A hero with nothing that week reads "Resting this week" beside a moon. No zeroes, no red.

There is no first place, no "most XP" badge and no comparison line. That is a choice Josh can change (see the question in the thread); the build follows the kid-safe reading of guardrail 5.6.

### 4. What is counted

- **Days and things done** come from `state.days`, so they are exact however long ago the week was.
- **XP, Stars, quests together, "mostly" and the biggest moment** come from `state.log`, read by game day (the reset hour applies). The log keeps 300 rewards, far more than two weeks of play.
- An admin's XP correction (a negative line) is left out of the week's XP so a fix never shows as a bad week.
- The hero being played is read from the live save, the others from their last save.

### 5. Code

- `week-rules.js` (new, pure): `heroWeek(save, ws, dayOf)`, `familyWeek(heroes, ws, dayOf)`, `familyBest(daysList, today)`.
- `week.js` (new): the tab and the pane, drawn only while the Family screen shows.
- `index.html`: the tab button and the pane. `family.css`: its styles. `app.js`: one import.
- Nothing is saved, no `STATE_V` change, no Firestore rules change.

## Left for later

- A Monday nudge ("Last week is ready to look at") on the Quest board or as a feed line.
- A kid-board version of the card.
- Level-ups, books finished and dishes cooked as their own highlight lines (today they show only if they were the biggest moment).

## Tests

`tests/week.test.js`: a hero's week from days and log; the reset hour moves a late-night reward to the day before; a negative correction is left out; real-life moments win over game ones; an empty or broken save; family totals; the family's best week, a tie is not a new best, future days are ignored.

Headless: the tab hidden with the switch off; on: this week and last week, the family block, a resting hero, pictures load; doing a quest moves this week's numbers.
