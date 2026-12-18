# 27. Easier quest and chore making, phone first (switch `questkit`)

Asked 2026-12-18: make creating and changing quests and chores easier, above all on a phone. Josh picked all six
of the review's fixes. Everything sits behind the switch `questkit`; with it off the Quest Creator and Admin are as
they were (the one exception: the editing bar's Cancel button no longer gets squeezed by a long quest name).

## What it does

1. **Who it's for: one hero.** "Who it's for" lists Just me, then Just <each other hero> (kids first), Offer to the
   family, Household board. A one-hero quest is `scope: 'me'` with `cid` set to that hero, which `myQuests()` in
   core.js already honours, so no save or rules change. Editing writes `scope`/`cid` only when the choice changed
   (an old quest may have no `cid`).
2. **One quest list.** Admin's Quests card and the Quest Creator draw the same rows (questkit.js `questRow`):
   name, skill, type, who it's for; for a grown-up the who picker and Stars right on the row; Edit, Copy, Retire
   (Restore and Delete on Admin). "+ New quest" on Admin's Quests card, "+ New" on the board's Your quests and
   Household board cards.
3. **Steps, labelled.** Each step is its own small card: the name, then Minutes (10/20/30/60 chips and the box),
   then Difficulty (Easy/Medium/Hard chips and the box), then Boss and the move buttons. Easy/Medium/Hard are set
   from the skill of the hero it's for, so they match the board's green/yellow/orange (`diffPresets`, `diffBand`).
   A one-off, repeatable or daily quest shows one step with no Boss, moving or adding.
4. **Quick chore.** Name, For, Stars, Add: a repeatable Hearthkeeping chore, 15 minutes, easy for that hero. On the
   Quest Creator (top) and Admin's Quests card. "Use the full form" carries the name over.
5. **Built-in quests.** Folded (grown-up and kid lists), with a search box over all quests, and Copy on each: the
   copy opens in the form (kid built-ins go to a kid's hero) and the built-in is hidden once the copy is made.
6. **Copy any quest**, and **Admin folded on a phone** (≤700px): each card shows only its header until tapped, so
   the headers read as a menu (Admin went from about 16,000px to 1,500px tall on a phone).

## Files

`questkit-rules.js` (pure, tested in `tests/plan27.test.js`), `questkit.js`, `questkit.css`; small hooks in
creator.js (picker, step layout, copies, `startNew`), admin.js and hero.js (draw the shared list when on).
