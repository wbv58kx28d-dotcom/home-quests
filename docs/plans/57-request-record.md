# 57. A lasting record of requests

No switch: this is a fix. `STATE_V` 24, keys `state.asked` and `state.bought`.

## Why

A kid's approved checks, bought treasures, wishes and goals are documents in `asks`. The game listens to the family's newest 300 and the save remembered the last 200 it had settled. Once a kid had more than 200 answered requests in sight, the forgotten ones paid their Stars again on every load. At 12 approvals a day that starts on day 17. Two more things read the same 300: a level gift is once per hero, and a repeat price counts earlier buys. Both forgot a buy once it was out of sight, after about three weeks.

## The record (`asks-rules.js`)

- `asked.done` holds the ids settled, with when each was made. Past 400 the oldest go, down to 320, and `asked.floor` keeps the time of the newest one dropped. A request made before the floor never pays, unless it is in `asked.open`.
- `asked.open` holds the ids seen waiting for an answer, so one approved months later still pays.
- `bought.list` holds each buy (reward and time), the last 12 per reward. A "not now" takes it out. `withBuys()` puts those no longer in sight back into the list that `canBuy()` and `priceNow()` read.
- A Stars reset empties `bought` and sets `bought.from`, so requests still being deleted are not recorded again. `asked` stays.

## Saves from before

`asksDone` is still read and no longer written. A list with fewer than 200 ids is complete. A full one has forgotten some, so any request answered no later than the last answer it does remember counts as settled (`asked.cut`): the game settles every answer in sight at once. Stars the bug already paid out are not taken back.

## Checks

`tests/plan57.test.js` plays 120 days with two kids, late answers, "not now" and a reload after every step, and compares the Stars with a separate count.
