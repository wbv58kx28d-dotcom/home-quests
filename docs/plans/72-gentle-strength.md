# 72. Gentle Strength, and a pool that slows down when full

Asked 2026-12-22. Switch `builds` (off), group Quests. The two AP changes have no switch: they are Admin numbers. No new save key, no Firestore rule change, no new art.

## Why

Only strength workouts raised Strength, and not everyone is ready for those; a kid hero could barely raise it at all. Quest AP also stopped dead at 10 a day, which looked like a bug, and a full pool threw the rest away.

## AP and the pool (live without a switch)

- **No daily limit on quest AP.** It was 10 a day.
- **A full pool slows down instead of stopping,** like being overburdened. At 20 / 20, AP from any source still go in, at half, so it can read 24.5 / 20. The purse bar turns orange and the message says why. Admin > Game settings: "AP into a full pool count (%)" (0 is the old hard stop).
- On the road, and while gathering, AP go straight into that and count in full, so spending is always the better deal. AP coming back to a full pool (turning back, extra AP on arriving, leaving a gathering spot) count half as well; before, they were lost. Leaving a fight before it starts gives all of its AP back.
- **Strength does more.** Each Strength point adds 1 AP to the pool instead of 0.5. Admin: "AP pool per Strength point". Its other effects (pack room, a Knight's damage) are unchanged.

## What builds Strength (switch `builds`)

- **A library category, "Gentle strength and calm":** yoga, chair yoga, tai chi, meditating, belly breathing, lying still, balancing, animal walks, wall push-ups, dancing, the playground, swimming.
- **Heavy chores:** mowing, raking, weeding, shoveling and carrying the groceries in build Strength and Endurance. Ones already on a board count too, from when the switch goes on.
- **Any quest:** the Quest Creator has "What it builds": the profession's own stat, or another one, or two that share.
- The board and the library say "builds Strength" on such a quest.

| Builds | Which |
|---|---|
| Strength | Meditating, breathing, lying still, balancing, animal walks, wall push-ups, playground |
| Strength and Flexibility, half each | Yoga, tai chi, dancing |
| Strength and Endurance, half each | Heavy chores, swimming |
| Flexibility | Stretching |

A quest pays the same XP either way, by its minutes. Ten minutes of meditating is 45 Strength XP on Easy and 23 on Hard; a point takes 150.

## How it works

A quest document may carry `st`: `'STR'`, or `'STR,FLX'` for an even split. Without it, a library chore takes its entry's, then the profession's own. `''` means a grown-up chose the profession's own. `award()` shares the stat XP out, and a helper's pay (plan 53) carries it.

Places and monsters still never ask for Strength or Flexibility (plan 63): these quests are there only if a grown-up adds them.

## Files

`builds-rules.js` (pure), `chorelib-data.js`, `creator.js`, `board.js`, `poolAdd` and `poolCap` in `travel-rules.js`. Tests: `tests/plan72.test.js`.
