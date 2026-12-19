# Plan 33: Treasure for grown-ups

**Goal:** on a grown-up's hero the Treasure screen speaks to a grown-up. Today the wish and goal cards say "Tell a grown-up here", show toys and "Tie my shoes", and file requests the grown-up then answers themselves.

Behind a new switch, `growntreasure` (off). It changes only a hero that isn't a kid, played by a grown-up (owner) and not in kid mode. Her hero and kid mode keep the cards from plans 8b and 8c.

## What changes

- **"Treat myself to…"** (in place of "I wish for…", needs `wishes`): twelve grown-up reward pictures, a name and a Star price. "Add to my shelf" writes the shop item straight away (`for` = that hero), with no request and nobody to wait on. With no savings goal yet, it becomes the goal. Admin > Treasure Shop edits or removes it like any reward.
- **"My goal"** (needs `kidgoals`): grown-up goal pictures (same art and ids: read, get fit, swim, instrument, make something, write, garden, fix up the house, help someone, try something new) and "Make it a quest". It files no request: the Quest Creator opens filled in, for "Just me" (`goalDraft` with `self`), with the bar "Your goal: set the steps, then create it".
- **Words:** the shop's note drops "Buying asks a grown-up", and "Waiting on a grown-up" reads "My rewards".

## Not changed

- No rules change: grown-ups are owners, who may already write `shop` and `quests`.
- No new save keys, no STATE_V bump.
- "Everyone" rewards still show on a grown-up's shelf (set "For" in Admin).

## Art

None needed: reuses `art/reward/` and `art/kid/g-*` pictures.

## Tests

- `grownWishItem`: tidies the name, whole-number price 1 to 999, only grown-up pictures, for that hero.
- `goalDraft` with `self` is a quest for "me"; every grown-up goal picture is a known goal picture.
- Headless: treat added to the shelf and set as the goal, no request filed; a goal opens the Creator as a chain for "me"; all switches on, kid and grown-up screens clean.

Also fixes `festival.js` using `checkFor` without importing it (seasons, PR 133), which broke the kid board with every switch on.
