# 67. Chore monsters (roadmap 3.9, switch `chmon`)

**State: built (2026-12-22), behind `chmon`. Only its own pictures are still to come.** Needs `questboards`, where they are made.

## What it is

A grown-up ties a named monster to a real job for one hero: "The Messy Room Monster" is hurt by Tidy your room and nothing else. Each time the job is done the monster takes a hit. When it has taken enough, it is beaten and pays the Stars the grown-up set. It is never fought in a battle, so `combat.js` is not involved.

## Decided by Josh

- **What it pays** (2026-12-21): Stars, outside the daily cap. One live monster for each hero; the grown-up who makes it sets its Stars.
- **The weekly limit** (2026-12-22): a weekly Star budget for each hero, 15 to start, set for each hero in Admin. One big job or a few small ones share it.

## How it works

- **Hits, not health points.** The raid's bar counts XP, but for one job "3 more hits" is what a 7-year-old can follow, and it means "do the job 3 more times". 1 to 20 hits, 5 to start.
- **What hurts it:** jobs picked from the hero's own board (up to 12), or any real-life quest of one skill. What counts as real life is the raid's rule (`raidHits`). A tick list hits when its last tick is done.
- **The same job hits once a day**, so five hits of one job is five days and nobody taps a chore five times in a row. Two different jobs can both hit on one day.
- **The win** is an award of its own with 0 XP: the monster's Stars, not counted by the daily cap. A kid's Stars wait for a grown-up's check like any other. It is written to the feed as a boss defeated, so it can be printed as a certificate. With `cheer` on it gets the biggest celebration.
- **The jobs keep paying** their own Stars, XP and gold as usual, under the cap.
- **The budget counts in the week a monster is made**, not the week it falls. What a hero was promised is always paid in full. One sent away unbeaten in its own week gives its Stars back.
- **No time limit and no penalty.** It waits until it is beaten or a grown-up sends it away.
- **Undo** on the quest that beat it takes back the win and its Stars too.

## Where it shows

- **Quest boards:** a Chore monster card on each hero's board: make one, see its hits, send it away. Only for a grown-up on the owners list.
- **Her board:** one slim line by "Do this next", under the raid's: picture, what hits it, a segment for each hit, its Stars. The same line is on top of a grown-up's Quests tab.
- **Admin > Chore monsters:** Stars a week for each hero.

## Where it lives

- **`chmons/{hero}`**, one document for each hero, so there can only be one live monster: `{ no, name, pic, hits, stars, jobs, prof, by, at, gone, wk, spent }`. `no` goes up with each new monster; `spent` is the Stars given out in week `wk`. Rules (added): the family reads, only an owner writes.
- **`state.chmon`** (`STATE_V` 28): `{ m, n, day, ids, won, wins }`. `m` is a copy of the monster, so a hit counts with no signal. `won` is the number of the last one beaten: a monster at or below it is never adopted again, so it can't pay twice. It is in no reset group.
- **`chmon-rules.js`** (pure, tested in `tests/chmon.test.js`), `chmon.js`, `chmon.css`, `.cm*`.
- **`afterPay(fn)`** in `core.js`: from inside an `afterAward` hook, runs `fn` once the award is paid, inside the same Undo and rewards table.
- **`src`** is now also set on a tick list's last award, the Road quest and the reading quest (`kind: 'read'`, which `together` leaves alone).

## Checks

- `tests/chmon.test.js`, `tests/rules/chmons.mjs`.
- The robots (plan 61) make a monster for both heroes and fail if a week goes over its budget or Mia never beats one.
