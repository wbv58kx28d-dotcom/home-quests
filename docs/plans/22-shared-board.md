# 22. A truly shared household board (2.2)

The last open piece of item 6. Josh parked 1.13 (2026-12-17: skip the slim-down until load or cost shows a problem), so this builds on the saves as they are.

## Today

The Household board lists the house quests (the starter repeatables and any quest made "for the household"), but each hero keeps their own progress: nobody can see that Mum already did the dishes, and a house chain advances separately for every hero.

## Build (switch `houseboard`, off)

- **A `house/{questId}` document per house quest**: `{day, today: [{cid, name, ts}], last: {cid, name, ts}, steps: {"<step>": {cid, name, ts}}, limit}`. Written in a transaction when a hero finishes a house repeatable or a house chain step; `today` restarts when the game day changes (kept to the last 20).
- **A repeatable** on the Household board shows "Last done today by Mum (2 times today)" or "Last done Tue by Dad". Anyone can do it again the same day (decided). The doer gets the XP, gold and Stars as now; a kid's chore still waits for a grown-up's check.
- **A daily limit per chore**, off by default (decided): a grown-up's hero sees "A day: [any]" on each repeatable; at the limit the button says "Done 2 of 2 today".
- **A house chain is shared**: a step done by anyone is done for everyone, with "Done by Dad" under the steps. Whoever does a step gets its reward. The chain is finished for the family when its last step is done.
- **Firestore rules, an addition**: `house/{id}` readable by the family; a family member may create or update it but only the `day`, `today`, `last` and `steps` fields; only a grown-up (owner) sets `limit` or deletes. Rules tests cover it.
- No save key, no `STATE_V` change.
- Left out: house *dailies* stay per hero (each person's own "Today" list). The Test lab never writes `house` documents (its finishes are counted in the tab only). Offline, a house record is skipped (the reward is still kept by the hero's own save).

## Pure rules (`house-rules.js`)

`houseRecord(doc, who, day, step)`, `houseToday(doc, day)`, `houseLine(doc, day, dayName)`, `houseFull(doc, day)`, `houseSteps(doc)`, `limitOk(n)`.

## Board plug-ins (board.js)

So that house.js does the work without spreading through the board: `questGuard(fn)` (a reason not to start, or ''), `questExtra(fn)` (extra text under a row), `sharedSteps(fn)` (step positions others have done) and the event `questDone {id, step, kind}` after a repeatable or chain step pays out.

## Checks

- `tests/plan22.test.js` for the rules; `tests/rules/core.mjs` for `house` documents.
- Smoke with two heroes: Mum does the dishes, the kid's board says "Last done today by Mum"; a limit of 1 locks it; a chain step done by one hero is done for the other.
- `npm test`, lint, format; `docs/PLAYTEST.md` gets the switch.
