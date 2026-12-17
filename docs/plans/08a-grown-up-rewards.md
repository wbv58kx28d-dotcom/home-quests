# Plan 8a: grown-up rewards (wave 3)

**Goal:** parents earn real rewards from their own Stars too: extra spending money, a massage, quiet time, a night off cooking.

**From:** `docs/PARALLEL-PLAN.md` stream A item 5 and the decision "Grown-ups earn real rewards too" (2026-12-16). Checked against `main` after PR 71.

## How it works today

- Every hero earns Stars from real-life quests and the Treasure Shop can already offer an item to one hero (`for`).
- Buying files a request (`asks`, kind `buy`): the Stars are held until the owner marks it given or "not now". That fits a child. A grown-up would be waiting on the other grown-up, or on themselves.

## The design

Behind a new switch, `grownrewards` (off).

### 1. A starter shelf for each grown-up

Each hero that isn't a kid gets four rewards of their own, once, added by the owner's device and recorded in `meta/settings.grownSeeded`: an hour of quiet time (20 ★, once a week), a night off cooking (30 ★, once a week), a massage (40 ★), extra spending money (50 ★). They are ordinary shop items with `for` set to that hero, so Admin > Treasure Shop edits, prices, pauses or deletes them like any other. A grown-up added later gets theirs on the next visit.

### 2. Who hands it over

**They claim it themselves** *(asked of Josh on a card; this is the recommended answer and what's built)*. A grown-up's button reads "Get it": the Stars are spent, the reward shows under their requests as "Yours ✓", and the family feed says "cashed in 💆 A massage (40 ★)". Nothing lands in the inbox.

How: the request is filed as today with `self: true`, and `askStatus()` in `rules.js` reads such a request as given. Once-a-day and once-a-week limits still count it. The Firestore rules are unchanged (a request is still created as `asked`; nobody needs to update it).

A kid's hero is untouched: her rewards still wait for a grown-up.

### 3. Not changed

- **How grown-ups earn Stars.** Star prices for quests are the same for everyone. The plan says to ask Josh before changing that, so it's left alone; a grown-up's shelf prices are the lever for now.
- Items marked "Everyone" still show on a grown-up's shelf. Set "For" in Admin to tidy that.

## Tests

- `grownToSeed`: kids are skipped, a seeded hero isn't seeded twice.
- `askStatus`: a self-claimed request is given, is never refunded by `settleAsks`, and still counts toward a weekly limit.
- Headless: switch on: four rewards added once for the grown-up, "Get it" spends the Stars, "Yours ✓", empty inbox, feed line. Switch off: the old "Ask" flow with the request in the inbox.
