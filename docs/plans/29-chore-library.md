# 29. Chore library, favourites and weekday chores (switch `chorelib`)

Asked 2026-12-18: add real, common chores and habits (flossing, a full 24 to 36 oz water bottle, garbage and
recycling out on Wednesdays, garbage out when full...), sorted into categories so the number isn't overwhelming,
and favourites so each player has the ones that matter to them close at hand. Josh picked "Library you pick from":
nothing lands on a board until a grown-up adds it, so boards stay short.

## What it does

1. **Chore library** (Quest Creator, grown-ups). About 120 chores in 15 folded categories (Health and self-care,
   Trash and recycling, Kitchen, Laundry, Bathroom, Bedroom, Tidying, Pets, Yard, Cooking, School, Errands, Car,
   Home upkeep, Family and kindness). A search box, "For" (Just me / Just <hero> / Offer / Household board),
   Stars, and "Kid-friendly only" (ticked by itself when "For" is a kid). Add makes an ordinary quest in one tap;
   each entry shows who it is already on.
2. **Favourites.** A heart on every library row and on every repeatable on the board. Hearts are per hero
   (`state.favs`, STATE_V 14). Favourites sit at the top of the library and first in the board's lists (her big
   picture board too). A heart set in the library follows the chores added from that entry.
3. **Chores on set weekdays.** A daily or repeatable can carry `days` (0 Sunday to 6 Saturday): it shows on the
   board only on those days (game day, after the reset hour). Library entries come with sensible days (garbage
   out Wednesday, bins in Thursday; change them in the form). The Quest Creator form gets S M T W T F S chips
   for a daily or repeatable.

## How it fits

- An added chore is a quest document like any other, plus `lib` (the entry id) and maybe `days`. No Firestore
  rules change. Edit, Copy, Retire, Stars and grown-up checks work on it as on any quest.
- Library difficulty is Easy/Medium/Hard relative to the target hero's skill (questkit's `diffPresets`).
- Off-day hiding and favourites-first go through a new core hook, `questList(fn)`, which narrows/orders
  `myQuests()` and `houseQuests()`. With the switch off the hook returns the list unchanged.
- The library is a fixed list in `chorelib-data.js`; add entries there (id, name, skill, daily/repeat, minutes,
  e/m/h, options `days` and `kid`). `tests/plan29.test.js` checks every entry makes a valid quest.

## Files

`chorelib-data.js`, `chorelib-rules.js` (pure, tested), `chorelib.js`, `chorelib.css`; hooks in core.js
(`questList`), creator.js (days chips), index.html (the card), rules.js (STATE_V 14).

## Left for later

- A heart on the daily rows (dailies don't take row tools yet); for now heart a daily in the library.
- Custom categories, or adding a whole category at once.
- Every-other-week chores (recycling on alternate weeks) and monthly ones (they are "when it comes up" for now).
