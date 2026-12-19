# Plan 36: Good-day dailies

Switch: `goodday` (off). Also builds plan 35 step 2, **a daily with parts**.

## Why

The built-in dailies were only Dishes, Daily walk, the Road quest and the two routines. Josh wanted more, for kids
and grown-ups: the things a baseline good day needs. To keep Stars from doubling, similar dailies are grouped:
one daily with tick boxes, and its Star lands only when every box is ticked.

## The lists

Each is a tick list built like the morning and evening routines (`routines-rules.js` `ROUTINES`, with
`flag: 'goodday'`). A grown-up changes what is in each, per hero, on Admin > **Routines and good-day dailies**,
from that list's own items (`GOOD_ITEMS`). A list with nothing ticked is off for that hero.

Only things done once a day go in a list (Josh, 2026-12-19). Reading, moving, making things and kindness stay
repeatable quests (Reading, Play outside, Draw or build, thank-you tokens), so doing more always pays more. No list
item repeats a kid starter quest (a test checks), so nothing earns twice.

| List | Star key | Kid starts with | Grown-up starts with | Can add |
|---|---|---|---|---|
| Healthy body | `d-body` | water bottle, fruit and veggie, wash hands before meals | (none) | daylight, two bottles, lights out |
| Share your day | `d-mind` | best and hardest part of the day, one thankful thing | (none) | |
| Take care of you | `d-self` | (none) | two bottles of water, daylight 10 min, lights out on time | fruit and veggie, wash hands |
| Family time | `d-family` | (none) | 15 min one-on-one with your kid, phone-down family meal, best and hardest part | one thankful thing |
| Home and head | `d-home` | (none) | 10-minute house reset, one priority task, plan tomorrow | |

Stats: each item has its own skill (`GOOD_ITEMS[i][3]`, a stat override in `[4]`), and a tick pays its share of
XP to that skill, so stats still follow what was done: water, hands, sleep, reset are Hearthkeeping (END);
fruit is Cooking (CRE); sharing, thankful, one-on-one, family meal are Fellowship (CHA); plan tomorrow is Lore
(INT); the priority task is Tinkering (INT and CRE); daylight is Hearthkeeping with END.

Each list pays 1 Star (a grown-up can change it in Admin's Star prices). Items have no pictures yet: they show
their emoji, and the board row shows the skill's sprite. Art requests to follow.

## A daily with parts

On with `goodday` or `questtypes`, for every tick list (the routines too). The dialog shows boxes ticked earlier
today as ticked and locked; the button reads **Save ticks** until the last box, then **Complete quest**. Each new
tick pays its share of the whole list's XP (`partXP`, rounded so the shares add up to the whole) and AP. The Star
and the "done" mark come with the last tick. The board row shows "1 of 3 ticked", pips and a "1/3" button; the
kid tile says "1 of 3 done · keep going!". A part-done daily still counts as left on the Dailies card.

Save: `state.daily.part = { [daily id]: [item ids] }`. It lives inside `state.daily`, which is replaced at the
reset hour, so it needs no new top-level key; like a key inside `map`, `mergeState` keeps it for older code, so
there is no STATE_V bump.

## The Good Day streak

Every good-day list a hero has, done today = a Good Day. `state.good = { last, run }` (STATE_V 18, in the Reset
"Quests" group). A Good Day the day after the last adds to the run; a gap starts it again at 1. On the day the run
reaches 3 a bonus Star; at 7, 3 Stars and the Good Week chest (150 XP); then round again (10 like 3, 14 like 7).
The board shows "Good Day streak: n in a row · m more for a bonus ★" under the dailies, the kid board a line
above her list. Streak Stars do not count toward a kid's daily pace.

## Open

- Pictures for the five lists and 13 items.
