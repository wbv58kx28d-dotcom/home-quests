# 46. Quest boards: one place to make and organise quests (switch `questboards`)

Asked 2026-12-21: review how daily quests and chores are made and filtered, find the overlap, and give Josh an
easier tool for creating and organising quests. He picked "one board manager per hero" and "replace the old
screens". Everything sits behind the switch `questboards`; with it off nothing changes.

## What the review found

- **Six doors to put a daily or chore on a board:** Quick chore, the Chore library, the full form, the built-in
  quest ticks (Admin, Quests), the Built-in dailies table (Admin) and the Routines and good-day ticks (Admin).
- **The same chore in several lists, with no warning.** Brush teeth, make the bed and feed the pet are routine
  items and library chores; Dishes is a built-in daily, a kid built-in and a library chore; Tidy your room and
  Water the plants are kid built-ins and library chores.
- **Six separate rules for who sees a quest:** who it's for (`scope`/`cid`), hidden for everyone
  (`settings.hideStarters`), off for one hero (`chars/<id>.dailyOff`), a hero's tick lists
  (`chars/<id>.routines`), weekdays (`days`), and the kid tick that swaps the whole built-in list.
- **Stars set in five places**, a flat quest list with search only, and a form whose words (Goal, Profession,
  "Chain or epic") are not the board's (Dailies, Repeatables, Quest chains).

## What it does

A new screen, **Quest boards** (`#boards`, grown-ups only; in the More list on a phone).

1. **Pick a hero**, or the Household for what everyone shares. The admin sees every hero; another grown-up sees
   their own and the Household.
2. **Pick a day**: Everything, Today or a weekday. A day shows only what is on and due that day, and the line
   under the chips counts the quests and the Stars if each daily and repeatable is done once.
3. **The board, by quest type**, with the board's own names and pictures: Dailies, Repeatables (by skill),
   Quest chains. Every row is the same whatever made it: a switch, the name, a tag for where it comes from
   (Tick list, Built-in, Library, Yours), minutes and days, its Stars, and Edit.
4. **The switch** does the right thing for the row, so nobody has to know which of the six rules is behind it:

   | Row | Off means | Saved in |
   | --- | --- | --- |
   | Tick list | the list is empty for that hero (on again: the starter list) | `chars/<id>.routines` |
   | Built-in daily | off for that hero | `chars/<id>.dailyOff` |
   | Built-in quest | hidden for every kid, or for everyone (the row's Edit says which) | `settings.hideStarters` |
   | Library chore or a quest of yours | retired (on again: restored) | `quests/<id>.gone` |

5. **Edit** opens under the row: the ticks of a tick list; for a quest, its name, who it's for, minutes and
   which days, with Delete (two taps) and a link to the full form for skill, difficulty and steps.
6. **Doubles.** A row that is the same real-life thing as another row that is on says so ("Same thing as Morning
   routine"), and the line under the day chips counts them. The table of same things is `SAME` in
   questboards-rules.js; a quest typed by hand with a library chore's name counts as that chore. Two tick lists
   sharing an item (teeth, morning and evening) is not a double.
7. **One Add list.** A search box, then: "Make my own" (name, Daily / Any time / Once, which days, minutes,
   skill; "the full form" for steps and a boss), what is switched off for this hero, and the library's
   categories. An entry already on the board shows as on; one that is on under another name says where.
   Kid-friendly only is ticked for a kid's hero.
8. **Other quest types** (owner): what Reading, Lessons, Songbook, Recipes, Paths and the rest pay, in one
   folded card. They are still switched on under Features.

On an iPad on its side the screen has three columns (heroes and types, the board, the Add list always open);
upright it has two (the board and the Add list); on a phone the Add list takes the board's place while adding.

## What it replaces while the switch is on

Hidden for grown-ups: the Quick chore and Chore library cards and the quest list on the Quest Creator, the
Quest Creator's own nav link, and Admin's Quests, Built-in dailies and Routines and good-day dailies cards. The
full form stays, reached from "Make my own" and from a quest's Edit, with a link back. Kids see no change. The
board's hearts, weekday chores and "+ New" buttons are as they were.

One rule changed: with `questboards` on, the board honours `chars/<id>.dailyOff` without needing `dailyoff`.

## Not done here

- A built-in quest is still on or off for every kid (or everyone), not per hero. Per hero needs a new list on
  the hero's document and a `questList` filter; worth doing once a second kid plays.
- A grown-up's check is still per skill (Admin, Game settings), not per quest.
- Hearts in the Add list (they stay on the board rows), and the Stars card in Admin (it also holds shop Stars).
- Retiring the old code. It stays for the switch-off path until Josh has lived with this for a while.

## Files

`questboards-rules.js` (pure, `tests/plan46.test.js`), `questboards.js`, `questboards.css`; `app.js` (init, last),
`index.html` (stylesheet), `feature-groups.js`, `admin.js` (exports `STAR_BUILTIN`), `board.js` (the `dailyOff`
line). No save key, no `STATE_V` change, no Firestore rules change, no new art.
