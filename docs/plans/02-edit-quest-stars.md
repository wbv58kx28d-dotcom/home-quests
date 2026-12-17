# Plan 2: edit a quest you made, and set its Stars in the Quest Creator

**Goal:** a grown-up can run the game from the Quest Creator alone: fix a quest after it's made (name, steps, minutes, difficulty) and say how many Stars it pays, without a trip to Admin. Nobody loses progress when a quest is edited.

**From:** `docs/PARALLEL-PLAN.md` stream C, queue item 1 (the rest of roadmap 1.12). Checked against `main` at `41fcb09`.

## How it works today

- A quest is a document in `quests/` with `steps: [{n, min, diff, boss}]`. The maker or a grown-up may change it (Firestore rules already allow that); the app has no screen for it, only Retire in Admin and on the board.
- Each hero keeps their own progress in their save: `state.prog[questId]` is the list of **step positions** done (`[0, 2]`), `state.reps[questId]` counts repeats, `state.daily.done` holds today's dailies.
- A chain is finished when `prog.length >= steps.length`.
- Stars sit in `meta/settings.stars[questId]`, set on Admin's quest list. Only a grown-up can write settings.

The trap: progress is stored by position. Take step 2 out of a five-step chain and everyone's "step 3 done" now points at the old step 4. And an editor can't fix other heroes' saves (each hero writes only their own).

## The design

### 1. Steps keep their position for good

An edit never moves or deletes a stored step. That keeps every hero's saved progress pointing at the right step with no save change at all.

- **Removing a step** marks it `x: true` in place. It stops showing and stops counting. A hero who already did it keeps the XP, gold and Stars they earned.
- **Adding a step** appends it to the stored list.
- **Order on screen** comes from a new number `o` on each step (missing = its position), so a new step can be shown in the middle and steps can be moved up and down.
- A quest holds at most 12 live steps (as today) and 40 stored ones; past that the form says to make a new quest.

Old quests have no `x` or `o` and read exactly as before.

### 2. One place answers "what's left"

Every screen that reads `q.steps` directly switches to small pure functions in `rules.js`, with tests:

| Function | Answers |
|---|---|
| `liveSteps(q)` | The steps that still count, in screen order, each with its stored position `i` |
| `stepsLeft(q, prog)` | Live steps this hero hasn't done |
| `chainDone(q, prog)` | Every live step done (replaces `prog.length >= steps.length`) |
| `applyEdit(q, form)` | The new stored `steps` for an edit: keeps positions, marks removals, appends additions, sets `o` |

Callers to move: `board.js` (the open and finished lists, the chain card, the step dots, the boss lock, the finish check), `kid.js` / `kid-rules.js` tiles, the Admin quest list, the family offers list, and the map quest marker link (`qmLink`).

### 3. What an edit may change

| Field | Editable | Why |
|---|---|---|
| Name, profession, party | Yes | No stored progress depends on them |
| A step's name, minutes, difficulty, boss tick | Yes | They only set what the step pays next time |
| Add, remove, move steps | Yes | As above |
| Who it's for (me, offered, household) | Yes | Heroes who accepted it keep it; a quest moved to "just me" drops off other boards and their progress simply stops showing |
| Type (chain, one-off, repeat, daily) | No | Each type stores progress in a different place. The form shows the type greyed with "make a new quest to change this" |

### 4. Edge cases, decided

- **A removed step someone already did:** they keep what it paid. It no longer shows.
- **Removing steps finishes the chain for someone** (they'd done all the others): the chain shows as finished for them the next time their board draws. No finish bonus is paid by the edit; a chain's bonus is its boss step, and that pays when they do it.
- **The boss step is removed:** allowed. The chain then finishes on its last normal step.
- **Every step removed:** not allowed; the form keeps at least one live step.
- **A step is added to a chain someone already finished:** it stays finished for them (Josh, 2026-12-17). Each hero's save remembers the chains it has finished (`state.fin`), so the new step only shows for heroes still working on the chain. "Run it again" and "Drop" clear that memory.
- **A repeat or daily quest is edited mid-day:** counts and today's tick stay; the new minutes and difficulty apply from the next time it's done.
- **Two grown-ups edit the same quest at once:** last save wins (same as Admin today). The form reloads the quest when it opens.

### 5. Where editing starts

- **Board:** a chain card made by you (or any made quest, for a grown-up) gets an **Edit** button in its header. Single rows (repeats, dailies) are edited from the Creator's list.
- **Quest Creator:** the "Quests you made" list that is already under the form gets an **Edit** button next to Retire. Grown-ups see everyone's quests there, with who made each and its Stars.
- Edit opens the same Creator form, filled in, titled "Edit: <name>", with **Save changes** and **Cancel**. The live preview already there shows the result. Steps get up and down buttons. A one-off, repeat or daily quest has one step, which keeps its place when edited.
- "Plan with Claude" stays create-only.
- In test mode the form is paused, as create is today.
- Kid mode: no Edit (kids don't use the full Creator today; kid-proposed quests come in item 8).

### 6. Stars in the Creator

- A **Stars** number (0 to 50, the Admin limit) in the "Sharing" section, shown to grown-ups only (signed in as an owner and not playing a kid hero).
- It reads and writes the same `meta/settings.stars[questId]` Admin uses, so there is one source and Admin's list keeps working.
- On create, the quest is saved first, then its Stars. If the Stars write fails the quest still exists and a toast says to set Stars in Admin.
- The preview card shows `★ n`.
- Stars are per quest, not per step, as today (each step done pays the quest's Stars; a note under the field says so).

## Save changes

- **Quest documents:** two optional step fields, `x` and `o`. No rules change needed (`quests/{id}` already lets the maker or a grown-up update).
- **Hero saves:** one new key, `state.fin` (ids of chains and one-offs this hero has finished), registered in `rules.js`; `STATE_V` goes from 4 to 5. A chain finished before this key existed is added to it the next time the board draws.
- **Firestore rules:** unchanged.
- **Flags:** editing is behind a new `questedit` flag (off). Stars in the Creator rides the same flag.

## Files touched

`rules.js`, `creator.js`, `board.js`, `kid.js`, `kid-rules.js`, `admin.js`, `family.js`, `index.html` (form fields), `style.css`, tests.

## Tests and checks

- `tests/rules.test.js`: `liveSteps` order and tombstones; `chainDone` before and after removing a done step, an undone step, the boss; `applyEdit` keeps every stored position, appends additions, caps at 12 live and 40 stored, never empties a quest; old quests (no `x`, no `o`) read the same.
- A progress-survives test: a hero with `[0, 2]` done on five steps, each kind of edit, and what's left after.
- Headless run with Firebase stubbed: make a chain, do two steps, edit (rename, remove a done step, add one in the middle, move one), check the board; set Stars in the Creator and see them on the board, in Admin and on the kid board.
- `npm test`, lint, format; a second headless pass with the flag off to see nothing changed.

## Review before merge

Every direct read of `q.steps` in the repo is either moved to the new functions or shown to be safe (grep in the PR). Finished chains stay on the Completed shelf after each kind of edit. No art needed.
