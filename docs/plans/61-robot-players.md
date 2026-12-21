# 61. Robot players on high-risk pull requests

No switch and nothing in the game changes. The files are in `tests/play/`.

## Why

The unit tests check the rules one at a time. None of them plays the game for weeks, and that is where the runaway Star bug was: it needed about 200 approved checks before it showed (plan 57). The earlier playthrough robots lived outside the repo and stopped working whenever a screen changed.

## When it runs

Only on high-risk changes, not on every pull request (Josh, 2026-12-21). High risk is what can quietly go wrong over weeks:

- **Payouts**: anything that pays or takes Stars, XP or gold, and the approve, buy and refund path.
- **The save**: a new `STATE_V`, new keys in the save, how an old save is read.
- **A new day or week**: what resets, counts or closes when one starts.

Looks, words, art, docs and new screens that pay nothing are low risk. `tests/play/risk.mjs` decides from the changed lines and the `play` job's log says why. It holds the list of files and patterns: when a new file takes over paying or saving, add it there. A change to the robots themselves runs them too.

To run it on anything else, put the label `simulate` on the pull request, use Actions > Checks > Run workflow on the branch, or `npm run play` on your own computer.

Because low-risk pull requests skip it, a changed screen can leave the robots behind without anyone noticing until the next high-risk one. That pull request then updates the robot. For a big change to a screen the robots use, use the label.

## What it does

`npm run play` opens the real site in a real browser and plays it as a family of two, day after day, with every switch in Admin > Features on (`installable` is left off, since it would answer in place of the stand-ins).

- **Mia**, a kid hero, and **Robo Dad**, a grown-up. Both do the first-time cards, routines and quests under every tab, a lesson (Mia), a thank-you, a recipe, a trip on the map, towns, fights, pets and Treasure. The grown-up answers the inbox every evening.
- They only press what is showing. A button that something else covers is a failure, not a press.
- Firebase is a stand-in (`firebase-stub.js`) that keeps the family's documents in the page and refuses what Firestore refuses: `undefined`, `NaN`, lists inside lists, documents over 1 MB. Nothing else on the internet is reached.
- The browser's clock is ours, so a night takes no time, and the dice are seeded, so a failure happens again on the next run.
- Odd days are played on a phone, even days on a tablet.

## What fails the run

| Check | Where |
|---|---|
| Stars differ from a second count: approved checks and Stars paid on the spot, minus treats bought | `checks.mjs` |
| XP, gold or Stars below zero or not whole numbers, AP below zero, a save over 400 KB | `checks.mjs` |
| An error in the browser's console, or a file that isn't there | `family.mjs` |
| A button that can't be pressed, first-time cards or a fight that never end | `robot.mjs` |
| A hero who gets fewer than 5 quests done in a day, or never once does one of the things in the `MUST` list | `run.mjs` |

The last one keeps the robots honest: when a screen changes so much that they can't find their way, the run goes red instead of quietly testing nothing.

## When it goes red

The day's line says who and what. The job keeps pictures of both heroes' boards for every day, and the stored documents, for a week. To see it on your own computer: `npm run play -- --shots out`, with `--days 5` for a shorter run. `--root` plays another copy of the site, to compare with an older version.

If the screens changed on purpose, change the robot in the same pull request: the buttons it looks for are in `robot.mjs`, one method per screen. A new switch is on for the robots without doing anything. A new screen or kind of quest needs a line there, and a line in `MUST`, to be played.
