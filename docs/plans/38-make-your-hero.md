# Plan 38: Make your hero

Asked 2026-12-19: when picking a look, the hero should stay in sight while you scroll the choices; a new player
should be asked to make their hero first, and then pick their weapon.

## What it does

- **Switch `herostart`** (Admin > Features > Setup and speed). Off until turned on.
- A brand new hero (no XP, `state.made` 0) gets a **Make your hero** card when the hero loads: the hero preview,
  name box and Surprise me stay pinned at the top, the look options scroll under them, and the button stays pinned
  at the bottom. Level locks apply as on the Me tab. Free, even with the `stylist` switch on.
- The button reads **Next: choose your weapon** when `firstweapon` and `classes` are on; tapping it saves the name
  and look and the weapon card (plan 37) comes straight up, then the intro tour (`tour`). Both wait while the
  Make your hero card is due (`heroDue()` in herostart.js).
- A tap beside the card or Escape puts it off until the hero loads again; the weapon card still comes up.
- Heroes already playing (any XP) are never asked. Admin > Reset with the level group ticked asks again.
- **Me tab Look** (any size): the preview stays in sight while scrolling the options. On a phone it pins across the
  top at a smaller size. Same for the Stylist at a town's Outfitter.

## Save

`state.made` (STATE_V 20): the time the hero was made, 0 until then. In the `level` reset group.

## Files

herostart-rules.js (pure), herostart.js (card), style.css (`.hsmake`, sticky `.lprev`), creator.js (skips the
card's look buttons), firstweapon.js and parent.js (wait for it), rules.js, feature-groups.js, app.js,
tests/plan38.test.js. Smoke: smoke-harness/s45-herostart.mjs.
