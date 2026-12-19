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

| List | Star key | Skill | Kid starts with | Grown-up starts with | Can add |
|---|---|---|---|---|---|
| Healthy body | `d-body` | Fellowship | water bottle, move 30 min, fruit and veggie | (none) | daylight, two bottles, lights out |
| Mind and heart | `d-mind` | Lore | read 15 min, kind act, best and hardest part of the day | (none) | make something, read or learn |
| Take care of you | `d-self` | Fellowship | (none) | two bottles of water, daylight 10 min, lights out on time | move, fruit and veggie |
| Family time | `d-family` | Fellowship | (none) | 15 min one-on-one with your kid, phone-down family meal | best and hardest part, kind act |
| Home and head | `d-home` | Hearthkeeping | (none) | 10-minute house reset, one priority task, plan tomorrow | read or learn |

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

## Open

- Streak or bonus for finishing every list (Josh asked whether a list that is harder than a single chore but pays
  the same will be skipped). Asked on 2026-12-19.
- Pictures for the five lists and 16 items.
