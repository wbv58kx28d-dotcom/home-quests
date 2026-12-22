# 35. Quest types: named cards that fold, reward symbols, an "I need" filter, a Battle screen

Asked 2026-12-19. The Quests tab is confusing because its cards have no clear order, the words for kinds of
quest are not consistent, some things have no header at all ("A sound in the hedgerow"), and nothing says what
a kind of quest is for. Nothing is removed. Every kind of quest gets a name a player can say to another player,
its own card with a header, a fixed place in the order, and the card folds. Mockups: the "Three quest boards"
canvas, page "Round 3 · App style".

## Decided with Josh (2026-12-19)

- Named types in cards that fold, for kids and grown-ups alike. Not shelves like "Anytime" that mix kinds.
- **Repeatables** is the name for quests you can do as often as you like.
- **Routines are Dailies.** A daily can have parts; it shows how far along it is until the last part is done.
- **Rank trials sit inside Paths**, as the boss of that skill's path.
- **Reading, Lessons, Songbook, Recipes** each keep their own card.
- **Quest chains** is the name for steps that end in a boss. The kid board's "Story quests" heading goes;
  Story quest means only the region tales on the map.
- **Combat comes off the Quests tab** and gets its own Battle screen (bounty, monsters nearby, hunting grounds),
  opened from a big button on the Map and on the kid board's Play row. No new tab.
- Every type header shows **how often** it can be done and **what it pays**, with a level for each reward
  (one to three bars, like $ signs on a restaurant).
- An **"I need" filter** (Stars, XP, AP, Gold, Gear, Abilities) lists single open quests that pay it, most first,
  each tagged with its type.
- **Retune with XP and AP only**, so types differ. Stars stay as a grown-up sets them.
- On opening the tab, **types with something due today are open, the rest folded**; the device remembers what
  she opens and folds.
- Mock and build in the app's own look (style.css, kid.css, the pixel art). Earlier mockups strayed from it.

## The types, in order

Order rule: due today first, then pick-your-own, then long projects, then things that wait on someone.

| # | Type | One meaning | How often | What is in it today |
|---|---|---|---|---|
| 1 | Dailies | Once a day, resets at the reset hour | Daily | `daily` quests, Dishes, Daily walk, Road quest, Morning and Evening routine |
| 2 | Festival quests | Only while a festival is on | Once each | the season's five quests (`seasons`) |
| 3 | Repeatables | Do it as often as you like | Any time | `repeat` quests, mine and the household's, a House tag on shared ones |
| 4 | Reading | Read your book | Any time | books, the Reading quest (`readtime`, `library`) |
| 5 | Lessons | Learn, practise, take the test | Daily, per subject | math, spelling, reading (`lessons`) |
| 6 | Songbook | Practise a song, then perform it | Any time | songs (`songbook`) |
| 7 | Recipes | Cook a real dish | Any time | a row that opens the Recipe book (`recipes`) |
| 8 | Quest chains | Steps in order, then a boss | Once a step | `chain` and `once` quests, mine and the household's |
| 9 | Paths | Training for your class or a skill | Once a step | Iron Path, class and skill paths (`paths`), rank trials |
| 10 | Pet quest | Earn your pet and help it grow | Once | the starter quest (`pets`) |
| 11 | Offers | New quests you can accept | Until accepted | quest offers |

A type with nothing in it for this hero does not show. "Waiting on you" (a grown-up's checks) stays above the
types and is not a type. My days, the weekly cache line and the Treasure Shop card are not quests: My days and
the cache move under Dailies' body, the Treasure card stays where it is.

Words that stop being categories on screen: chore, routine, repeatable chore, story quest (for chain steps),
trial. They stay as names of single quests.

## The type card

- Built on what exists: `details.card.cfold` (the Quest Creator's folding cards), `.badge` for the status,
  `.q` rows for grown-ups and `.krow` rows on the kid board, `.steps` for progress.
- Header: the type's picture, its name, then one line with a chip for how often and an icon with level bars for
  each reward. On the right a status: "3 of 5 left", "7 to pick from", "Chapter 1 · 2 of 4", "1 new". The status
  is gold when something in the type is due today.
- Open: the one-line meaning, then the rows. Rows are today's rows, unchanged, so every button keeps working.
- "Open all" / "Fold all" beside the Quests heading. Fold state is kept on the device (`localStorage`
  `hq-qfold`), no save change.
- Kid and grown-up boards draw the same types in the same order; only the row style differs.

## A daily with parts

A routine already is one: its tick list. Any daily can carry parts (`parts: n`, or a routine's list). The row
shows `.steps` pips and its button reads "1/2" or "3/5" until the last part, then it is done and pays once.
Partial progress is per hero per day. That is a new save key (`state.daily.part`): register it and raise STATE_V.

## Reward symbols and levels

Icons, until proper ones are drawn (see Art): Stars `star`, XP `levelup`, AP `boots`, Gold `coin`, Gear `sword`,
Abilities `abil_battle`, Pet `paw`, Keepsake `laurel`. A level is one to three bars beside the icon, worked out
from the type's typical quest against the other types, in `questtypes-rules.js` (pure, tested), not typed by hand.

Today's levels, read from the code (rough):

| Type | Stars | XP | AP | Also |
|---|---|---|---|---|
| Dailies | 1 | 1 | 1 | Road quest adds travel AP |
| Festival quests | 1 | 1 | 1 | keepsake at 3 of 5 |
| Repeatables | 1 | 2 | 2 | |
| Reading | 2 | 2 | 1 | |
| Lessons | 1 | 1 | 1 | |
| Songbook | 1 | 1 | 1 | |
| Recipes | 2 | 3 | 2 | |
| Quest chains | 2 | 3 | 2 | |
| Paths | 3 | 3 | 2 | class tier, skill cap |
| Pet quest | | | | the pet |

## The "I need" filter

A row of chips under the heading: All, Stars, XP, AP, Gold, Gear, Abilities. Picking one replaces the type cards
with one list of open quests that pay it, most first, each row tagged with its type and keeping its own button.
"Show types" goes back. Gold and Gear point at the Battle screen and the map, since no real-life quest pays them.

## Retune: XP and AP only (switch `lean`, built)

The rule, easy to say out loud: **moving your body pays AP, using your mind pays XP.** A multiplier per type on
XP and on AP. Numbers approved 2026-12-19 and 2026-12-21 after the playthrough simulation:

| Type | XP | AP | Reads as |
|---|---|---|---|
| Dailies | ×0.5 | ×2 | the lists are the travel engine: do them and you can walk a road a day |
| Reading, Songbook practice | ×1.5 | ×0.5 | levels you, does not move you |
| Lessons | ×2 | ×0.5 | short and worth it: the best XP for the minutes on her board |
| Everything else | ×1 | ×1 | as written |

- Stars are not touched. A boss is never leaned (a finished book, a performed song, a chain or path boss).
- The Road quest's own AP (`roadAP`) and the steps AP are not leaned. Quest AP was capped a day then, until plan 72 (`apDay`,
  10), so the AP side shows most on a light day: the four kid lists alone now give 8 AP.
- Why Dailies give XP up: in the simulation the four daily lists alone paid more XP a day than the first year
  plan's whole day. The level curve has since been re-sized ([41](41-slower-leveling.md),
  [43](43-difficulty.md)); with the lean a regular kid is about 10% slower than plan 41's table.
- Where it lives: `rules.js` `LEAN`, `leanCfg`, `leanOf`; `core.js` `lean(type, boss)` and `quote(min, {type})`,
  so tiles, the quest dialog and the type headers' bars all show the leaned numbers; `openQuest({type})` in
  `board.js` leans the AP; `lessons.js` leans a lesson's XP and AP. `settings.lean = {type: [xp, ap]}`, eight
  fields in Admin > Game settings. No save key, no STATE_V bump.
- The lean comes before the kid daily pace and before difficulty, so the pace cap counts leaned XP.

## The Battle screen

A view of its own (`addView('battle', 'Battle')`, not in the tab bar): today's bounty, monsters nearby, hunting
grounds, and the story step when it is a fight. The "Monsters nearby" card leaves the Quests tab. A big Battle
button on the Map and on the kid board's Play row. Story quests stay on the Map. Details to plan with the combat
notes (plan C1) when this phase is built.

## Build order, each behind a switch

1. `questtypes`: the type cards, names, order, fold memory, kid and grown-up boards. No save change. **Built.**
2. Dailies with parts: **built by plan 36** (good-day dailies), on with `goodday` or `questtypes`.
3. Header symbols and levels, the "I need" filter (inside `questtypes`). **Built.** A type whose quests are not
   single rows on the board (festival, lessons, songs, recipes, path chapters) is weighed by a typical sitting
   (`TYPICAL` in `questtypes-rules.js`) and is one "Open" row in the filter's list.
4. `battlehub`: the Battle screen and the two buttons. **Built**: bounty, monsters nearby, the hunting ground
   where she stands. The story step that is a fight stays on the Map for now.
5. `lean`: the XP and AP multipliers. **Built.**

With every switch off the board is exactly today's.

## Art needed

Listed in `docs/ART-REQUESTS-UI.md` ("Quest types"): reward symbols and a picture per type. Existing icons stand
in until they arrive.

## Open

- Whether Offers show on a kid's board (today they do not).
- Gathering is not a quest type: it spends AP. It is covered by plan 33.
