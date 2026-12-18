# Parallel workstreams plan

How work on Home Quests is split so several Claude sessions can work at once with few merge conflicts. Read this before starting a feature. Update your own row in the Status table when your stream starts, opens a PR or finishes.

Last updated: 2026-12-16 (evening), whole-project review against `main` at `5f3c359` (PR 51). Wave 1 is merged; "Order" below sets the next waves. Reconciled with the feature plans:

| Doc | What it holds | Streams |
|---|---|---|
| `docs/ROADMAP.md` | The original review and phased roadmap. Item numbers (1.7, 2.1...) come from here. Its `file:line` references predate the module split. | All |
| `docs/PETS.md` | The pet module, phases P0 to P6, the Pixel Lab art list | I, B (P0) |
| `docs/ECONOMY.md` | Gathering, town workshops, crafting tied to real-life professions, gear rarity and level, requirements. Phases G0 to G5. **Replaces roadmap 2.1.** | D, E, B (G0) |
| `docs/MAP-REVIEW.md` | World map critique; changes M1 to M8 (places, roads, gates) and V1 to V11 (how `build.py` paints) | D, G |
| `docs/MAP-PLACES.md` | The 28-place list and trails, paste-ready for the Map editor's list import, seated for seed 2 | D, G, Josh |
| `docs/MAP-GENERATOR.md` | The seeded map generator. Stage 1 (coast, islands, rivers, lakes) is built; seed 2 is the live map | G |
| `docs/UI-STYLE.md` | The look of every screen, from Josh's screen-by-screen picks. **The style source for any new or changed screen** | All |
| `docs/ART-REQUESTS*.md`, `docs/KID-MODE-ART.md`, `art-src/pets/README.md` | Art asked of Pixel Lab, with a tick when delivered | G, whoever needs art |

Where this file and a feature plan disagree on *who* or *when*, this file wins. Where they disagree on *what*, the feature plan wins; fix this file.

## Where things stand

| Area | State |
|---|---|
| Phase 0 quick fixes; 1.1 to 1.6, 1.8, 1.9, 1.11, 1.14 | Done |
| 1.12 quest and book management | First part done; editing your own quests is open (C) |
| 1.7 | Built behind `fastdraw` (plan `docs/plans/06-render-per-view.md`) |
| 1.10, 1.13, 2.11 | Open (B). The Firebase SDK is still 10.12.2 |
| Kid rewards steps 1 to 4 (Stars, Treasure Shop, savings goal, chore checks) | Done |
| Stage 0 (S1, S2, S3) | Done (PRs 29, 30, 36) |
| Kid mode (A step 5) | Merged (PR 37), flag `kid`, **off** |
| Gathering G0 (D's part, M1) and G1 | Merged (PR 40), flag `gather`, **off** |
| Gear model and Armoury G3a | Merged (PR 38), flag `gearstats`, **off** |
| Pets P0, P1, P2 | Merged (PRs 39, 43, 52), flag `pets`, **off** |
| Map art V1 to V7, V11; seeded generator stage 1; seed 2 live | Done (PRs 41, 44, 47, 48, 49) |
| Map places M2 to M6 | List written (`MAP-PLACES.md`); the live map still has the first 14 places. Waiting on Josh's paste in the Map editor |
| UI style | Reviewed (`UI-STYLE.md`, PR 45) and applied to every screen (PR 51); the picture sign-in and the kids' Treasure tab built by A |
| Pixel Lab art | Everything asked for is delivered (PR 43) except the bridges (`ART-REQUESTS.md` "Bridges") |
| Decided but not built | A fight costs 1 AP; the balance pass (see Decisions). Until these land, battles are free and pay as before |
| Streams C, F, H | Not started |
| Firestore rules publish (`rules.yml`) | Has never run: no rules change has reached `main` since it was added, so the `FIREBASE_SERVICE_ACCOUNT` secret is untested |

Flags are listed as shipped (off by default). Josh may have switched some on in Admin; the repo can't see that.

### What the review found (2026-12-16)

1. **Nothing built this week has been played.** Four features sit behind four flags. Every number in them is a guess (trap 6). Josh has chosen to finish the game's depth and the real-life half before live play, so this stays true for a while; see "Order" for how to work without it.
2. **The work so far leans in-game.** Wave 1 was pets, gear, gathering and the map. The real-life half of the 50/50 goal (goals she sets herself, the wish list, recipes, reading, streaks; streams A, H, F, C) has not started. It is wave 3.
3. **The guards on screen play are decided but missing.** The 1 AP fight cost and the balance pass are not built. Map quest markers pay XP and gold (up to 2,000 each, set in the Map editor) for standing at a place and tapping, with no real task behind them. None are on the live map yet; see Decisions, Open.
4. **The kid's path has gaps.** No login of her own; no Treasure tab on her tab bar; her pet is on the banner but has no line on her board.
5. **Josh is the bottleneck, as predicted.** See "Waiting on Josh".
6. **Platform debt is unchanged.** 1.7 (render per view), 1.10 (offline) and 1.13 (slim character document) are open, and 1.13 gates the shared board (2.2), raids (3.1) and pets P6.

## Read this first: traps

1. **New save keys.** S1 made `mergeState()` keep keys it doesn't know and made a client stop saving when the save's `state.v` is newer than its own. That protects only clients that have S1. Every new key still needs `stateDefaults()` and a bump of `state.v` (see ground rules).
2. **`world.js` and `roads.js` are written by a machine.** The Map editor's publish (`build-map.yml`) copies `world.js` from the `map-publish` branch over `main` and regenerates `roads.js` and the map art. A hand edit to either file in a PR is lost at the next publish. Place ids can also disappear when Josh edits the map. New places, roads, place levels and gathering spots are entered by Josh in the editor, from a list you give him. If the editor lacks a field you need, add the field to `editor.js` (stream G's file; a few lines, say so in the PR).
3. **Rules and site go live a minute or two apart**, and phones keep old code open. A `firestore.rules` change must work with both the old and the new site: add, don't tighten.
4. **`core.js` and the feature modules import each other in a circle.** It works because nothing uses another module's exports while the files are first loading. Use other modules' exports only inside functions and `init()`.
5. **Saves use `runTransaction`**, which fails without a network. Turning on the offline cache (1.10) will not make saves queue on its own.
6. **None of the plans has been played.** Every number in `PETS.md` and `ECONOMY.md` is a starting value and belongs in `settingDefaults()`.
7. **Pixel Lab can't be reached from a cloud thread** (the proxy refuses it). Art is never drawn by a coding thread: write the request into an art request doc (see ground rules) and use a stand-in until it lands.
8. **The deploy can flake** ("no artifact github-pages"). The workflow retries once (PR 50). If it still fails, start a fresh run from Actions; "re-run failed jobs" fails with "multiple artifacts".
9. **The four flags interact.** `pets` moves Family off the tab bar; `kid` hides More. Test a new screen with every flag on and as a kid hero, since that is how it will be played.

### Names already taken

Two plans reaching for the same name is the commonest quiet conflict. Check here before adding a state key, a collection, a module or a flag, and add your row.

| Name | Kind | Owner | What |
|---|---|---|---|
| `recipes` | Firestore collection, `recipes.js` | H | The real family cook book |
| `state.craft` | State key | E | Crafting: `known` (earned crafting recipes; `ECONOMY.md` calls this `state.recipes`, use `state.craft.known` instead), anything else crafting saves |
| `CRAFT` | Data in `shop.js` | E | Crafting recipe list with workshop type (`ECONOMY.md`'s generalised `FORGE`) |
| `state.mats` | State key (exists) | D | The pack: gathered materials, monster drops and (G2) refined goods. G1 kept this key rather than add `state.pack`; the limit comes from the worn bag (`equip.pack`) and Strength |
| `q` (on a quest marker), `qmXp`, `qmGold` | `world.js` field, settings | D | The real quest a marker points at (a quest id), and the caps on a marker's arrival bonus |
| `state.map.keep`, `state.map.gprog` | Keys in `state.map` | D | Keep gathering: the place id ('' when off) and AP put toward the next unit |
| `gather` (on a place), `lv` (on a place) | `world.js` fields | D | A gathering spot `{mat, ap}` (`{mat: ''}` turns a default spot off) and the level a place needs. Set in the Map editor; defaults in `gather-rules.js` |
| `GATHER_SLOTS`, `SHOPS.*.gather` | Data in `shop.js` | D | The pack slot, shown in shops only while `flag('gather')` is on |
| `state.inv`, `state.equip` | State keys (exist) | E | Gear (G3a, `gear-rules.js`): `inv` holds catalogue ids and pieces of their own `{uid, id, r, ilvl}`; `equip` has nine slots (`armor` became `chest`, moved by `mergeState()`, `STATE_V` 2) and holds an id or a uid |
| `armoury` | View | E | Reached from the Character tab, no nav link |
| `state.pets` | State key | I | See `PETS.md` "Data" |
| `state.bestiary`, flag `bestiary` | State key (`STATE_V` 8), switch | E (plan 17) | Wins per monster: `{monsterId: wins}` (`bestiary.js`) |
| flags `wordlists`, `reactions`; settings `famWords`, `famRiddles`; feed field `re`; `MG_FAM` in `battle.js`; `feedExtra(fn)` in `family.js` | Switches, settings, document field, hooks | E, F (plan 17) | Family word lists for the mini-games; feed reactions `re: {heroId: kind}` (rules: update of `re` only) |
| `craft`, `gather`, `gearstats`, `pets`, `kid` | Flags | E, D, E, I, A | |
| `asks` `kind: 'release'` | Inbox entry type | I (rules change by A) | A kid letting a pet go |
| `kid.js`, `kid.css`, `kid-rules.js` | Module, stylesheet, rules file | A | Kid mode: the kid board, the parent PIN |
| `kidPin`, `kidUnlockMin` | Keys in `meta/settings` | A | Hash of the parent PIN; minutes the grown-up screens stay open |
| `kidPics` | Key in `meta/settings` | A | Map of a kid hero's id to the hash of their 3 secret pictures |
| `hq-who` (sessionStorage), `hq-kiddev` (localStorage) | Device keys | A | "Who's playing?" was answered in this tab; this device is shared (`'1'`), so each visit asks |
| `.kidwho`, `.whotile`, `.whogrid`, `.whopic`, `.krow.kpet` | CSS classes | A | The "Who's playing?" screen and its picture grid; the pet's line on the kid board |
| `petBoardLine()` | Export of `pets.js` | I | `{sprite, text}` or null: the pet's line on the kid board (kid.js reads it through a namespace import) |
| `body.kid`, `body.kidlock`, `.kidtile`, `.kidtiles`, `.kidpic`, `.kidcard`, `.kidbig`, `.kidbar`, `.kidh` | CSS classes | A | Kid mode's look; other streams' kid views reuse them (list in `kid.css`) |
| `art/kid/` | Art folder | A | Kid board pictures (`docs/KID-MODE-ART.md`) |
| `.scene`, `.pill`, `.xpstrip`, `.bubble`, `button.big`, `.segbar`, `.pghead`, `.krow`, `.qb`, `.segtabs`, `.ptag` | CSS classes | UI pass | The `docs/UI-STYLE.md` look: region scene, dark pills, XP strip, the pet's speech bubble, the orange action button, segmented bar, page title, kid quest row, small rectangle row button, segmented tabs, outlined profession tag. Reuse them; `style.css` lists them |
| `body[data-view]` | Attribute | UI pass | The view being shown (`board`, `pets`, ...), set by `nav.js` on every route change |
| `state.fin` | State key (v5) | C | Ids of chains and one-offs this hero has finished, so a step added by a later edit doesn't reopen them (`docs/plans/02-edit-quest-stars.md`) |
| `x`, `o` (on a quest step), `edited` (on a quest) | `quests/` fields | C | A removed step (kept in place, hidden), a step's order on screen, when the quest was last edited. Read steps through `liveSteps()` / `firstStep()` / `chainDone()` in `rules.js`, never `q.steps` directly |
| `questedit` | Flag | C | Edit a quest you made and set its Stars in the Quest Creator |
| `levels` | Flag | this list (plan 0) | The one-year level curve to level 60 (`docs/plans/00-leveling.md`) |
| `lvlFrom(xp).c`, `showLv()`, `showLvTop()`, `contentLv()` | `rules.js` | plan 0 | Content level (the 1 to 30 scale all level data is written in) and how a content level is shown. Gate on `.c`, show the hero's own level with `.l`, show a data level with `showLv()`. Never print a data level raw |
| `battleXpPct` | Key in `meta/settings` | plan 0 | Battle XP share on the one-year curve |
| `statReal(k)`, `statTotal(k)`, `statInfo(k)`, `statSource(fn)` | Exports of `core.js` | B (plan 3) | A stat's real-life part, its total with the gear part (capped at half of real), both with what's unused, and how a feature adds gear points. Never work a stat out from `statXP` yourself |
| `SLOT_STAT`, `piecePoints()`, `gearPoints()`, `st` (on an item) | `gear-rules.js`, `shop.js` field | E (plan 3) | Stat points on gear (G3b): each slot's home stat, or the item's own `st: ['STR', 'END']` |
| `gearStatDiv` | Key in `meta/settings` | E (plan 3) | Item levels per gear stat point (default 5; 0 switches stat points off) |
| `state.map.route` | State key (inside `map`, no version bump) | B (plan 4) | Places still ahead on a planned route, after `map.to` (`docs/plans/04-route-planning.md`) |
| `routes` | Flag | B (plan 4) | Plan a route to a far-off place on the Map |
| `planRoute`, `routeNext` | Functions in `travel-rules.js` | B (plan 4) | Cheapest way by AP between two places; what a route does on arriving at a stop |
| `state.map.act` | State key (inside `map`, no version bump) | D (plan 5) | Today's landmark and camp activities: `{day, open, done, rest}` (`docs/plans/05-landmark-activities.md`) |
| `state.map.story`, flag `story`, settings `storyXp`, `storyGold`, event `storyDone` | State key (inside `map`, no version bump), switch, settings, event | D (plan 15) | Story quests: `{cur, at: {region: [step, count]}, done: [regions]}` (`docs/plans/15-story-quests.md`) |
| flag `sets`, recipe kind `how: 'story'`, recipe field `at`, ids `set_<region>_<type>_<slot>`, `c-set_…`, `up-<region>-<rarity>` | Switch, data | E (plan 16) | Armour sets: 84 items and recipes generated by `sets-rules.js`, added to `ITEMS` and `CRAFT` at start; learned ids sit in `state.craft.known` (`docs/plans/16-armour-sets.md`) |
| `places` | Flag | D (plan 5) | Things to do at landmarks and camps |
| `placeAP`, `placeXp`, `campRest` | Keys in `meta/settings` | D (plan 5) | AP to start an activity, base XP for a landmark win, AP a camp rest takes off the next trip |
| `placeAct` | Event | D (plan 5) | `{place, rest}` after an activity is won |
| `fastdraw` | Flag | B (plan 6) | Draw only the screen showing; once-a-day work on a tick (1.7) |
| `mgBoost` | Global in `battle.js` | I (plan 7) | Help from outside a mini-game: `mul` (timer length), `add` (ms for the running timer), `timed`, `hint`. Only battles set it |
| `hq-mgseen` | localStorage key | E (mini-game variety) | What she has seen lately in each mini-game list, so questions don't repeat across visits. `mgPick(list, key)` / `mgFresh(key, make)` in `battle.js`; the question bank is `mgbank.js` (loaded right after `battle.js`) |
| `grownrewards` | Flag | A (plan 8a) | A starter reward shelf for each grown-up hero, claimed by themselves |
| `grownSeeded` | Key in `meta/settings` | A (plan 8a) | `{cid: true}` for grown-up heroes whose starter shelf was added |
| `self` on an `asks` document | Field | A (plan 8a) | A grown-up's own claim: read as given through `askStatus()` in `rules.js` |
| `wishes` | Flag | A (plan 8b) | The wish list on the Treasure screen |
| `asks` kind `wish` | Request kind (in `firestore.rules`) | A (plan 8b) | A wish for a reward not in the shop, 0 Stars; answered with `shopId` when priced. Shop items made from one carry `wish` |
| `kidgoals` | Flag | A (plan 8c) | "My goal": a hero proposes a goal for a grown-up to turn into a quest |
| `asks` kind `goal` | Request kind (in `firestore.rules`) | A (plan 8c) | A proposed goal (`name`, `prof`, `size`), 0 Stars; answered with `questId`. The Creator fires `hq-goalmade` when the quest is made |
| `library` | Flag | H (plan 8d) | The library card: stamps, shelf, reviews, a reading level per book |
| `lvl`, `fin`, `rate`, `note` on a book | Fields in `state.books` | H (plan 8d) | Reading level (`right`, `stretch`), finished time, her 1 to 5 rating and one line |
| `recipes` | Flag | H (plan 8e) | The family recipe book screen |
| `state.cooked` | State key (v6) | H (plan 8e) | `{recipeId: times}` this hero has cooked each recipe |
| `state.cls`, `state.hunt` | State keys (v8) | E (plan C1) | Class battles: `cls` = XP per class `{knight, ranger, mage}`; `hunt` = the day's bounty `{day, m, done}` |
| `classes` | Switch | E (plan C1) | Class battles: the weapon is the class, elements, abilities, hunting grounds, the bounty, monster parts (`class-rules.js`, `combat.js`). Items and recipes marked `sw: 'classes'` exist only while it is on |
| `p_<monster>` | Material keys | E (plan C1) | Each monster's own part in `MATS`; `MAT_ICON` / `matIc()` in `battle.js` give a material's icon |
| `wearLock(id, need)` | Function (`combat.js`) | E (plan C1) | Why a piece can't be worn yet, or `''`: a weapon needs its class's level with `classes` on, everything else the hero's. Use it instead of comparing `lv` with the hero's level |
| `recipe` | Built-in Stars key | H (plan 8e) | Stars for cooking a recipe from the book (default 2) |
| `activedays` | Flag | A (plan 8f) | "My days": this week's stamps, total active days, best week; a grown-up's hero also sees days in a row and a twelve-week grid |
| `home` (switch), `home.js`, `home.css`, `home-rules.js`, `state.home`, `art/home/` | Reserved: switch, module, stylesheet, rules file, state key, art folder | J (plan 23) | Player housing: a home to buy, furnish and make bigger (`docs/plans/23-home.md`). Not built. **Not `house`:** `house.js`, `house/*` and `houseboard` are the shared Household board |
| `onRender(fn, {view})`, `onTick(fn)` | Plug-in points in `core.js` | B (plan 6) | A renderer names its screen; once-a-day work runs on hero load and day change (`docs/plans/06-render-per-view.md`) |

## Ground rules

- **One stream = one session = one branch.** Branch from the latest `main`, keep one open PR at a time, and keep PRs small (a day's work or less). Merge `main` into your branch; don't rebase a branch others may have seen.
- **Open a draft PR as soon as you start.** That is the claim on the work. Update only your own row in the Status table.
- **Stay in your files.** If you must change a file another stream owns, keep it to a few lines and say so in the PR.
- **Plug in; don't edit shared lists.** See "Plug-in points". If the plug-in you need is missing, ask stream B for it rather than editing `core.js` yourself. A new module and stylesheet must be wired into `app.js` and `index.html` by stream B (see B's queue), so ask early.
- **New saved fields:** one top-level key per feature in `state`, registered with `stateDefaults()`, and `state.v` bumped. Never rename or repurpose an existing key. Anything shared by the family, or that can grow without limit, goes in its own collection, not in the hero's save. Add the key to "Names already taken".
- **Pure logic goes in `<feature>-rules.js`** at the repo root (no DOM, no Firebase imports), with `tests/<feature>.test.js`. Modules that import Firebase from a URL can't be loaded by the tests, so anything worth testing has to live in a rules file. `rules.js` itself is for core maths only.
- **Never hand-edit `world.js` or `roads.js`.** Content keyed by place goes in your own file, keyed by place id, and must cope with an id that no longer exists.
- **New art is a request, not a drawing.** Add a row to the right art request doc (`docs/ART-REQUESTS*.md`, `docs/KID-MODE-ART.md`, `art-src/pets/README.md`): file name, size, what it is, a prompt. Josh's Pixel Lab session makes it. A coding thread's art work is post-processing only (masks, palettes, atlases).
- **New and changed screens follow `docs/UI-STYLE.md`** and reuse its classes (see "Names already taken").
- **Merging:** a thread may merge its own PR once the checks are green, then confirm the deploy (Josh's standing OK, 2026-12-16). Goal, balance and reward choices still go to Josh first.
- **Ship behind a flag.** Register it with `feature(name, label)`; a feature that isn't finished merges switched off so `main` stays deployable and Josh turns it on in Admin when he's ready to try it. The Test lab can switch flags per tab.
- **Every feature gets a Test lab control** (`labAct`, `labCard`) that puts the hero in the state needed to see it.
- **Real-life quests are never gated.** `award()` never calls `meets()`; no stat, gear, level or pet requirement ever applies to a chore, reading, practice, workout or family quest.
- **Stars come only from real-life quests.** Any in-game feature that touches Stars (pets' bonus Star) needs Josh's OK and a daily cap.
- **`firestore.rules`:** one `match` block per collection, and a test in `tests/rules/<collection>.mjs`. Merging to `main` publishes the rules automatically (`rules.yml`). Add, don't tighten. Say "rules change" in the PR title.
- **Before pushing:** `npm run format`, `npm run lint`, `npm test`, and `npm run test:rules` if you touched the rules.
- **Questions for Josh:** one at a time, multiple choice, recommended option first, plus "Other". Check "Decisions" below before asking; the answer may already be there. Balance changes and anything about the kids' real-life rewards need his answer first.

## Plug-in points

All called from your module's `init()`. The comment block above them in `core.js` is the reference; this table is the summary.

**After PR 30:**

| Call | Use |
|---|---|
| `onRender(fn)`, `onRender(fn, 'before')` | Draw on every render (or before the views) |
| `headerChip(chip, text)` | A header chip and its words in the status line |
| `settingDefaults({...})` | Defaults for your keys in `meta/settings` |
| `stateDefaults({key: value})` (`rules.js`) | Your key in a fresh save |
| `listen(name, ref, onSnap, {owner})` | A Firestore listener started at sign-in and stopped at sign-out |
| `onLoadChar(fn)`, `onProfile(fn)`, `onReady(fn)` | Run when a hero is loaded, the profile changes, sign-in is done |
| `beforeAward(fn)` | `fn(ctx)` may change `ctx.xp` / `ctx.stars` and push to `ctx.notes` before a reward is paid |
| `afterAward(fn)` | `fn(ctx)` runs after a reward is paid; may push to `ctx.notes` |
| `addView(id, label, {owner})` | A view, its nav link and its route |
| `adminCard(id, title, fn)`, `labCard(title, html)`, `labAct(name, fn)` | Admin and Test lab |
| `feature(name, label)`, `flag(name)` | Register a feature switch; read it |
| `shopExtra(shopKey, fn)` (`town.js`) | Extra HTML at the end of one shop's sheet |
| `armAction(kind, fn)` (`board.js`) | A two-tap confirm action |

`ctx` for the award hooks is `{xp, prof, st, diff, txt, party, boss, stars, notes: []}`. Hooks run in the order they were added.

**Added in S3** (the comment block in `core.js` lists each event's data):

| Call | Use | Needed by |
|---|---|---|
| `on(event, fn)` / `emit(event, data)` | Events: `battleWin` (from `combat.js`; `how` says `'battle'` or `'passive'`), `arrive` and `discover` (from `travel.js`; a discovery gets both), `levelUp` (from `award()`), `cook` (from `recipes.js`, after a real recipe is cooked). `on()` returns a function that removes the listener. More names may be added the same way. | Pets (hearts, finds), bestiary, gathering, streaks |
| `sceneActor(fn)`, `sceneBubble(fn)` | `fn(size)` returns a sprite that stands beside the hero in the scene strip; `fn()` returns the kid board banner's speech-bubble line (first non-empty wins) | Pets |
| `mapActor(fn)` | `fn(w, id)` returns SVG for a `w` by `w` figure at 0,0 that `travel.js` stands beside a hero's figure on the world map (first non-empty wins); `id` is a family hero, none means the player. `sceneActor`'s `fn(size, id)` takes the same `id` | Pets (P5, P6) |
| `memberExtra(fn)` | `fn(id)` returns HTML shown under that hero on the Family party list | Pets (P6) |
| `fxSource(fn)` | `fn(state)` returns extra `fx` that `fxSum()` adds to gear, perks and today's spell | Pets (abilities), gear (set bonuses, G3b) |
| `meets(hero, req)`, `heroFrom(state, {ilvl, tool})` (`req-rules.js`) | One requirement shape, `{lv, st, ilvl, prof, tool}` (`st: {all: 8}` for every stat), returning `{ok, met, missing, unknown}`. `heroFrom` builds the hero side from a save | Places (M1), gathering spots, recipes, elite monsters |
| `apAtLeast(have, need)` (`rules.js`) | Compare AP to the nearest tenth. Use it wherever AP is compared to a cost | Gathering, travel |

Don't patch another module's functions from yours to get these; ask B.

## Stage 0: get ready to fan out (stream B)

- **S1: safety.** Done (PR 29). Unknown save keys survive, old tabs stop saving over newer saves, rules tests in CI, rules publish on merge, lazy imports stamped, root `*.js` linted as modules.
- **S2: plug-in points and the `board.js` split.** Done (PR 30).
- **S3: shared groundwork for the new plans** (new; small, about half a day):
  1. `on` / `emit` with the four events above.
  2. `fxSource(fn)`.
  3. `req-rules.js` with `meets()` and tests (economy G0). Nothing calls it yet.
  4. AP compare helper: compare AP amounts rounded to one decimal, so 0.1 + 0.2 never leaves a hero a hair short (economy "AP in tenths"). Use it where `travel.js` compares AP.
  5. Empty modules and stylesheets for wave 1, wired into `app.js` and `index.html`: `pets.js` + `pets.css`, `gather.js` + `gather.css`, `gear.js` + `gear.css`.

Done when: checks pass, nothing visible changes, and a lab button can `emit('arrive', ...)` and see a listener fire.

## Workstreams

Each stream lists its next PRs in order. Items marked *Ask Josh* are in "Decisions".

### A. Kid rewards

- **Owns:** `treasure.js`, `treasure.css`, `kid.js`, `kid.css`, `kid-rules.js`, `shop/*` and `asks/*` in the rules, the `kid` flag on a character.
- **Queue:**
  1. Step 5, kid mode. **Done (PR 37).**
  2. Kid path gaps (small, one PR): a fifth tab, Treasure, on the kid tab bar (decided), and a pets line on the kid board (today's hearts, "ready to grow") when `pets` is on, agreed with I.
  3. Step 6, kid sign-in (decided, see Decisions): the sign-in screen from `UI-STYLE.md` "Sign-in" (Who's playing tiles, a 3-picture PIN for a kid), riding on a grown-up's sign-in that the device remembers. A grown-up sets a kid's pictures in Admin; store a hash next to `kidPin`. While a kid's hero is being played: no Admin, no editing Star prices or her own `kid` flag, grown-up screens behind the parent PIN (kid mode already does this). Picture art goes in `docs/KID-MODE-ART.md` as a request if the existing icons don't cover a 3×3 grid. Later: her own email on the family list for her own device.
  4. 2.10, parent-set rewards: fold the old level rewards (`state.rewards`) into the Treasure Shop, and let Admin switch built-in dailies off per character. **Built** behind `levelgifts` and `dailyoff` (plan 18).
  5. **Grown-up rewards** (decided, wave 3): a shelf for each grown-up hero with a starter set to edit (spending money, a massage, quiet time, a night off cooking). Decide and build who hands a grown-up's reward over: the other grown-up through the same "To hand over" card, or a self-claim when there is no one else. Star prices for grown-up quests need a look, since grown-ups do longer quests; values in Admin. Treasure is easy to reach for a grown-up (today it is under More). Ask Josh before changing how grown-ups earn Stars.
  6. Wish list: a kid asks for something that isn't in the shop (`asks` with `kind: 'wish'`); a grown-up prices it and it appears on her shelf.
  7. Kid-proposed quests: she writes a goal, a grown-up approves it and attaches Stars (2.3 from the other direction; reuse the inbox).
  8. When stream I reaches P3: the rules change for `asks` with `kind: 'release'`.
- **Collides with:** C on the board rows; F's shared board (2.2), which reuses the same check flow. Every other stream's kid view (pets, armoury) follows A's kid-mode look; A publishes the CSS classes in its first PR.

### B. Platform

- **Owns:** `core.js`, `app.js`, `nav.js`, `util.js`, `rules.js`, `req-rules.js`, `chars/*` and `meta/*` in the rules, `deploy.yml`, `checks.yml`, `rules.yml`, `eslint.config.js`.
- **Queue:**
  1. S2, S3. **Done (PRs 30, 36).**
  2. 1.7: draw only the visible view; move `spawnEncounters()` and the daily reset out of the render path into a `tick()` run at load, on focus and on day change.
  3. 1.10: offline. Because saves are transactions, add a local outbox: keep the unsaved state in `localStorage`, show "Offline: will save when you're back", retry on reconnect, and run the normal `rev` check then. Update the Firebase SDK in the same PR, in every file that imports it. **Built** behind `offline` (plan 19; SDK now 13.5.1).
  4. Stat totals for G3b, when E asks: one `statTotal(st)` (real-life part + gear part capped at half the real-life part, at least 1) that everything reading a stat uses (AP pool from STR, Road quest AP from END). Pet offers keep using the real-life part.
  5. 1.13 (short freeze, announce it here first): move the log to `chars/{id}/log`, publish a small summary (name, look, level, XP, map position, Stars, the pet companion's `{kind, stage, pal, name}`) for the party list and map, prune the feed.
  6. 2.11: service worker and installable app. Lazy-load `admin.js` and `lab.js` for the owner. **Built** behind `installable` (plan 20); the lazy load is left out (other modules import `admin.js`).
  7. Empty modules for later waves as streams ask.
- **Collides with:** everyone, on data shape. That's why 1.13 is a freeze.

### C. Quests and board

- **Owns:** `board.js`, `creator.js`, `hero.js`, `quests/*` in the rules.
- **Queue:**
  1. Edit a quest you made (rest of 1.12): name, steps, minutes. Progress on a chain must survive an edit; decide and test what happens when a step is removed. In the same pass, from the map tools review: the Quest Creator sets a quest's Stars itself (today only Admin can), for grown-ups only.
  2. "Run it again" and templates for finished chains. **Built** behind `templates` (plan 18: "Make one like it").
  3. 2.9: a first-run tour and a "How it works" view (`addView`). **Built** behind `tour` (plan 18).
  4. "Good next quest" line on the board. **Built** behind `nextquest` (plan 18).
- **Parked:** 3.4 in-app quest planning (Cloud Functions, see Decisions).
- **Collides with:** A on board rows; E on the Character tab in `hero.js` (G3b shows "Strength 6 + 3"; E makes that change with a few lines).

### D. World, travel and gathering

- **Owns:** `travel.js`, `travel.css`, `town.js`, `town.css`, `map.js`, `mapart.js`, `places.js` (content keyed by place id), `gather.js`, `gather.css`, `travel-rules.js`, `gather-rules.js`.
- **Queue:**
  1. **Economy G0 (D's part) and map M1. Done (PR 40).** `has` per town moved to G2.
  2. **Economy G1, gathering. Done (PR 40)**, behind `flag('gather')`.
  3. **Map review M2 to M6:** the list is written (`MAP-PLACES.md`, with the editor's list import). **Waiting on Josh's paste.** When the new places exist, move the gathering spots to them (Deepvein Mine, Gullwing Sands, Windmill Row, Glasswalk, Stargazer's Rest).
  - **Map quest markers. Done:** the arrival bonus is capped at 120 XP and 25 gold (settings `qmXp`, `qmGold`; higher values clamped when read, `qmReward()` in `travel-rules.js`), and a marker can point at a real quest (`q` on the marker, picked in the Map editor). The marker card offers to take the quest or shows it on the board.
  4. **Economy G2, town part:** town specialities and the workshop sheets in `town.js`, together with E's crafting.
  5. 2.8 route planning: shortest path by AP over places the hero may enter (`meets()`), in `travel-rules.js` with tests; `state.map.route` as a queue; arriving starts the next leg; "Turn back" clears the route.
  6. 2.6 things to do at landmarks and camps: one interaction per place in `places.js`, each reusing an existing mini-game or reward.
  7. **Map review M7:** fog lifts per place (with G for the `build.py` fog step), after the place list is final.
  8. 3.2 story quests. **Built** behind `story` (plan 15; `story-rules.js`, `story.js`): a tale per region, map steps and real-life quests in turn, ending at the landmark; finishing one teaches a recipe and emits `storyDone`. The armour set recipes (G3c, plan 16) hang on that event.
  9. **Economy G4, place and spot part:** `req` on places and spots, the "what you need" card, kid wording.
  10. 3.8 retire the canvas map styles (or keep one as a low-memory option).
- **Collides with:** G, through the Map editor and its output; E on `shop.js` (`has`, packs) and `town.js` (workshops, through `shopExtra`); I on the Stable building.

### E. Combat, items, gear and crafting

- **Owns:** `combat.js`, `combat.css`, `battle.js`, `shop.js`, `craft.js`, `craft.css`, `craft-rules.js`, `gear.js`, `gear.css`, `gear-rules.js`.
- **Queue:**
  1. **Economy G3a, gear model and screen. Done (PR 38)**, behind `flag('gearstats')`.
  - **Next, before G2:** the 1 AP fight cost and the balance pass (both decided, see Decisions). One small PR, values in `settingDefaults()`, the start-battle check through `apAtLeast()`.
  2. **Economy G2, crafting:** `CRAFT` in `shop.js` (output, materials, gold fee, workshop type, profession skill); `craft-rules.js` with tests; earned recipes in `state.craft.known`; refining; meals; the market; monsters stop dropping gathered materials. Workshop sheets through `shopExtra` and D's town work. Behind `flag('craft')`. Needs D's G1.
  3. **Economy G3b, gear stats:** stat points on gear, capped totals (with B's `statTotal`), "Strength 6 + 3" on the Character tab, set bonuses through `fxSource`.
  4. Bestiary: **built** behind `bestiary` (plan 17): wins per monster in `state.bestiary`, a book in the Titles pane of the Character tab, a title for all of them.
  5. Family word lists: **built** behind `wordlists` (plan 17): an Admin card, stored in `meta/settings`.
  6. **Economy G3c, armour sets:** **built** behind `sets` (plan 16): all seven regions at Uncommon in three types, taught by the region's story; the step to Rare; a set bonus. Epic and Legendary wait for elites and long real-life achievements. Armour drawn on the hero waits for the Pixel Lab trial.
  7. **Economy G4, monster and recipe part**, then **G5**: tools and their slot, the ferry (with D), stat gems.
- **Replaced:** 2.1 crafting as a Forge section in the Blacksmith (now G2). 3.6 stats with effects is mostly covered by G3b and the pets' stat abilities; the rest was closed with the balance pass (see Decisions).
- **Collides with:** D on `town.js` and `shop.js`; I on the Stable entry in `SHOPS`; C on the Character tab.

### F. Family and social

- **Owns:** `family.js`, `family.css`, `house.js`, `house.css`, `family-rules.js`, `feed/*`, `house/*` and raid documents in the rules.
- **Queue:**
  1. 2.5 active days: **built** behind `activedays` (plan 8f; `activeDays` in `rules.js`, `days.js`). A kid's hero sees this week, total active days and the best week, never days in a row. Still open: the weekly family summary.
  2. 2.7 feed reactions: **built** behind `reactions` (plan 17): three fixed reactions stored as a map on the feed line; the rules gained an update that may touch the reactions field and nothing else. The Bond point for the person reacted to waits for 1.13.
  3. Weekly family summary on Mondays.
  4. **Built** behind `houseboard` (plan 22; 1.13 parked by Josh). 2.2 shared household board (after B's 1.13): `house/{questId}` with who did it and when. A chore can be claimed again the same day by anyone (decided), so the Complete button stays and the row adds "Last done today by ... (2 times today)". A grown-up may set a daily limit on a single chore, off by default. A kid's Stars for a repeat still go through the chore check from step 4.
  5. 3.1 family boss raids, after 2.2.
  6. 3.11 thank-you tokens: **built** behind `thanks` (plan 24; `thanks-rules.js`, `thanks.js`, a `thanks` collection with its own rules block). One a day per hero; a grown-up's pays a Star, a kid's pays XP only (decided 2026-12-18). The same plan built routines (`routines`), the songbook (`songbook`) and printables (`printables`).

### G. Art pipeline and Map editor

- **Owns:** `art-src/`, `editor.js`, `editor.css`, the art data in `look.js`, `world.js`, `roads.js`, `build-map.yml`.
- **Queue:**
  1. **Map art pass. V1 to V7 and V11 done** (PRs 41, 44), plus the seeded generator stage 1 and seed 2 as the live map (PRs 47 to 49). The bridge art and the first-pass pieces are wired (`docs/plans/12-wire-delivered-art.md`, `13-map-build-catchup.md`), slanted river crossings included. Left: V8 to V10 (rule changes, Opus); cobble (V8) and the reef tile set (off, see plan 13).
  - **Map editor, from the map tools review:** a preview of what a publish will change before it is sent.
  2. The `build.py` fog step for M7, with D.
  3. 3.7 art pipeline in one command (atlases, `HERO_ART` / `BATTLE_ART` as JSON, a `WORLD_S` check). Pets' `PET_ART` follows the same JSON pattern.
  4. Hero painter provisions for armour (economy "How armour looks"): an armour layer in the draw order that draws nothing yet, and room in the hero atlas for extra part columns. Then the Pixel Lab armour trial.
  5. Further Map editor stages as Josh asks.
- **Collides with:** D, whose map data goes through the editor. The editor field additions in D's G0 PR are D's, a few lines in `editor.js`.

### H. Real-life content

- **Owns:** `recipes.js`, `recipes.css`, `reading.js`, `recipes/*` in the rules.
- **Queue:**
  1. Cooking recipe book: a `recipes` collection (real name, fantasy name, flavour text, servings, ingredients, steps, difficulty, which steps a young helper can do, an icon). A Recipes view (`addView`). "Cook it" opens the quest modal and pays Cooking XP and skill through `award()` with the recipe's difficulty. Helper steps let a kid character earn from the same cook.
  2. Fantasy text helper: the "copy a prompt for Claude, paste the result back" pattern already in `creator.js`, pointed at a recipe.
  3. Library card: a shelf of finished books and a reading history in `reading.js`.
  4. Later: a songbook for Bardcraft. A real cook gives a free in-game meal of the same name (with E, after G2) and a pet treat (with I, P6).
- **Collides with:** C, lightly, on the quest modal.

### I. Pets (new)

Plan: `docs/PETS.md`. Everything behind `flag('pets')`.

- **Owns:** `pets.js`, `pets.css`, `pets-rules.js`, `tests/pets.test.js`, `art/pets*`, `art-src/pets/`.
- **Queue:**
  1. **P0, art. Done (PR 43).**
  2. **P1, first friend. Done (PR 39).**
  3. **P2, growing up. Done (PR 52):** real art, stages 2 to 4, colours, the Pets screen in `UI-STYLE.md` option D. The Colours button moves to the Stable in P3.
  4. **P3, the stable:** finds from the world with the bad-luck guard, region palettes, six slots, the Stable building in every town (an entry in `SHOPS`, a few lines in E's `shop.js`, agreed with E), letting go (through A's inbox for a kid).
  5. **P4a, abilities, first set:** traits, the three-offer pick, plain bonuses and the bonus Star with its Admin switch and daily cap, through `fxSource` and `beforeAward`.
  6. **P4b, the rest:** material, travel, shop and cache abilities (needs D's G1); forging ones (needs E's G2); swapping at the Stable.
  7. **P5, side by side. Done:** the battle abilities (PR 71), then idle loops beside the hero on every screen, on the map and in battle with the effect strips (`docs/plans/09-pet-side-by-side.md`).
  8. **P6, family. Done** (`docs/plans/11-pets-family.md`): pets on the party list and map, playdates, giving a find, a treat from cooking, tricks, feed lines. It reads the other heroes' saves directly; move to the public summary when B's 1.13 lands.
- **Collides with:** E on `shop.js` (the Stable); A on `asks` rules; D on finds from `arrive`/`discover` (events only, no imports).

### J. Home (planned, ready to build)

Build plan: `docs/plans/23-home.md` (H0 done 2026-12-17: one home per hero with visits, fixed spots, isometric rooms, opened from the Me tab, bought at the Land office, built now behind the switch). Asked for by Josh on 2026-12-17. Everything behind a `home` switch. The name is `home`, never `house` (taken by the Household board).

- **Will own:** `home.js`, `home.css`, `home-rules.js`, `tests/home.test.js`, `art/home/`.
- **What it is:** a hero buys a cottage in Hearthstead with gold, fills the spots in its rooms with furniture and decorations, and makes it bigger over the year. Furniture is bought for gold, crafted at the workshops from gathered materials, or earned as a keepsake from real life (a finished book, a cooked recipe, a finished goal).
- **Queue:**
  1. **H0, planning pass: done.** Prices, levels, spots, recipes, keepsake rules and the save are in the plan. The art request was rewritten for isometric rooms (`docs/ART-REQUESTS-HOME.md`, same 79 file names).
  2. **H1, the cottage:** buy it at a Land office in Hearthstead (an entry in `SHOPS`, a few lines in E's `shop.js`), one room with spots, plain furniture for gold, the "My home" screen. Stand-in pictures until the art lands.
  3. **H2, crafted furniture:** recipes added to `CRAFT` at start from `home-rules.js`, the way `sets-rules.js` adds the armour sets. Needs `craft`.
  4. **H3, expansions:** rooms and a garden by gold and level, paced over the year against plan 10's table.
  5. **H4, keepsakes and trophies:** decorations from real life (library, recipe book, goals, active days), region decorations from `storyDone`, monster trophies.
  6. **H5, pet and family:** the companion at home; visiting from the Family party list (`memberExtra`).
- **Standing rules it must keep:** no Stars in or out; nothing about the home gates a real-life quest; furniture gives no bonuses until Josh says so after the playtest; every price and level in `settingDefaults()`.
- **Collides with:** E on `shop.js` (the Land office, furniture recipes in `CRAFT`) and the workshop sheets; D on `town.js`; I on showing the pet; H and A on the events keepsakes listen for (a "book finished" event may need adding); B to wire the module and view.

## Order

**Done:** Stage 0 (S1 to S3). Wave 1: kid mode (A), gathering G0 and G1 (D), the gear screen G3a (E), pets P0 to P2 (I), the map art pass and seed 2 (G), the UI review and its build on every screen.

Josh set the order on 2026-12-16 (see Decisions): **game depth first, then the real-life half, then playtesting.** He wants the game functionally complete for kids and parents before anyone plays it live. The kid's login can be built alongside. Flags stay off until the playtest.

1. **Wave 2, game depth:**
   - E: the 1 AP fight cost and the balance pass first (small), then G2 crafting, with D.
   - D: map quest markers (decided); G2's town part (specialities, workshop sheets); the M2 to M6 follow-up once Josh has pasted the places.
   - I: P3, the stable, then P4a, first abilities.
   - A, alongside: the kid path gaps, then step 6, the kid picture sign-in.
   - B, alongside: 1.7.
   - G, as art lands: bridges; V8 to V10.
2. **Wave 2b, more depth,** as wave 2 streams finish: E's G3b gear stats; D's routes (2.8) and landmarks (2.6); I's P4b; C's edit a quest and Stars in the Quest Creator (parents need it to run the game).
3. **Wave 3, the real-life half:**
   - A: grown-up rewards (parents earn real rewards too), the wish list, then kid-proposed quests. This is the stated goal of the game: she sets a goal and earns toward it.
   - H: the library card and the recipe book, two threads side by side (decided).
   - F: streaks (kid-safe: never shown as lost) and feed reactions.
   - A: 2.10, parent-set rewards and dailies per character.
4. **Freeze:** B's 1.13, then 1.10 and 2.11. Fit it between waves; F's 2.2 shared board follows it.
5. **Playtest.** Josh switches the flags on, sets the parent PIN, and the family plays for about a week. Each stream then does one tuning PR from what was seen: numbers in `settingDefaults()`, wording, anything a kid got stuck on.
6. **Later:** story quests (3.2) with armour sets (G3c); raids (3.1); G4, G5; P5, P6; generator stages 2 and 3; **the home (stream J, plan 23)**, planning pass first, and its art is a large Pixel Lab ask.

Because nothing is played until step 5, the usual check is missing. Until then: every feature keeps its numbers in `settingDefaults()`, has a Test lab control, and is smoke-tested with every flag on and as a kid hero (trap 9). Expect the tuning round after the playtest to be a big one.

Four streams at once is the limit, plus B. The bottleneck is Josh: each stream asks him questions, and he enters map data in the editor.

### Goals

How to tell the plan is working. Proposed by the review; Josh sets them.

- **By the end of wave 2:** the in-game loop closes: AP is spent on travel, gathering and fights; materials become gear and meals at workshops; a pet can be found, stabled and given an ability. A kid can sign in by herself.
- **By the end of wave 3:** a kid can wish for a reward and propose a goal of her own, and a parent can price, approve and edit all of it without leaving the app. Each grown-up has a shelf of real rewards of their own.
- **Playtest:** in a normal week she finishes real-life quests on at least 5 days, and time in the game is roughly matched by real-life effort. Josh's read of the log decides; nothing in the code enforces it beyond AP.
- **Standing:** no in-game feature pays Stars without Josh's OK; no real-life quest is ever gated; `main` stays deployable with every flag off or on.

## Waiting on Josh

Nothing here blocks a coding thread today, but each item holds something up.

| What | Where | Unblocks |
|---|---|---|
| Paste the 28 places and trails; remove the 4 old trails listed in the doc | Map editor > "Add a list of places and trails", from `docs/MAP-PLACES.md` | M2 to M6, moving the gathering spots, fog per place (M7) |
| Bridge art | Pixel Lab, from `docs/ART-REQUESTS.md` "Bridges" (the diagonal and stone arch pairs first) | Bridges that sit square on slanting rivers |
| Check the `FIREBASE_SERVICE_ACCOUNT` secret | Actions > Publish Firestore rules > Run workflow | The first rules change (step 6 login or pets P3 will bring one) |
| Close PR 42 | GitHub | Nothing; it is a stale edit to the Status table that this review replaces |

## Decisions

### Open

None right now. Ask new ones one at a time; record the answer here.

### Decided

- **The home's planning questions** (2026-12-17, stream J): one home per hero, the family visits read-only; fixed spots, no free grid; rooms are isometric (picked from a side-by-side trial); a kid opens "My home" from the Me tab and buys the cottage and rooms at the Land office in Hearthstead; build now, behind the `home` switch; the cottage can be bought from level 20, so its art is not urgent. Plan: `docs/plans/23-home.md`.
- **The home and real life** (2026-12-17, stream J): gold builds it, real life fills it. The cottage, rooms and furniture cost gold and crafting; keepsakes (a finished book, a cooked dish, a finished goal, a story trophy) come only from real-life quests. No real-life goal is required for an expansion. Sketch: `docs/plans/23-home.md`.
- **Wave 3's real-life content** (2026-12-16): the library card and the recipe book are built at the same time, as two threads in stream H. They don't share files (`reading.js`; `recipes.js`, `recipes.css`), so each claims its own line in H's Status row.
- **Kid sign-in** (2026-12-16): a grown-up signs in once on a device and it remembers the family. The sign-in screen then shows the "Who's playing" tiles; a kid taps her tile and her 3 secret pictures and plays her hero on the grown-up's sign-in. Grown-up screens still ask for the parent PIN while a kid's hero is being played. No new Firestore rules. The picture PIN is a speed bump, not security. Her own account on her own device (the earlier decision below) can be added later; it is no longer step 6's first job.
- **Kids' Treasure tab** (2026-12-16): a fifth tab on the kid tab bar (Quests, Map, Pets, Treasure, Me). Stream A, in the kid path gaps PR.
- **Grown-ups earn real rewards too** (2026-12-16): parents get real-life rewards from their own Stars, such as extra spending money, a massage, quiet time. The Treasure Shop already gives every hero Stars and lets an item be for one hero; what is missing is in stream A's queue ("Grown-up rewards"). Wave 3.
- **Map quest markers** (2026-12-16): a marker pays a small arrival bonus at most (the Map editor caps XP and gold at about a discovery's worth; existing higher values are clamped when read), and a marker can point at a real quest, so the big reward comes from doing that quest. Stream D, `travel.js` and a few lines in `editor.js`.
- **Order of the next waves** (2026-12-16): game depth first, then the real-life half, then playtesting. The game should be functionally complete for kids and parents before live play. The kid's login can be built alongside; flags stay off until the playtest. The review had recommended playtesting first; Josh chose otherwise.
- **Map art pass** (2026-12-16): Fable does the `build.py` painting changes (V1 to V7, V11); Opus does the data, rule and code changes (M-items, V8 to V10). Start a Fable session for stream G's painting PRs.
- **Head and hands in shops** (2026-12-16): six starter pieces (cap, hood, helm, work gloves, kitchen mitts, gauntlets; Normal and Uncommon) sold at the Outfitter and Blacksmith while `gearstats` is on, so the new slots aren't empty until crafting. Stand-in icons until Pixel Lab art (`docs/ART-REQUESTS-GEAR.md`).
- **Outfit colours** (2026-12-16): a set chest piece recolours the outfit to the set's region colours; rarity shows on top as trim (Rare), a soft glow (Epic) and a shimmer (Legendary). Confirms `ECONOMY.md`'s third assumption.
- **Market** (2026-12-16): the Crossroads Keep market buys every material and sells tier 1 and 2 materials only, at a high price. Tier 3 (obsidian, star crystal) is gathered only. Confirms `ECONOMY.md`'s first assumption.
- **Crafting cost** (2026-12-16): crafting costs gold and materials only, no AP. AP is spent on travel and gathering. Confirms `ECONOMY.md`'s second assumption.
- **Battles cost AP** (2026-12-16): a fight costs 1 AP (a setting), so battles draw on the same AP as travel and gathering. No separate daily battle cap. Stream E, a small PR in wave 1 or 2.
- **Balance pass (2.4)** (2026-12-16): take roadmap section 6's tweaks as starting values, all in `settingDefaults()`: boss XP `max(150, minutes × 2)`; battle rewards ×0.75 / ×1 / ×1.25 by challenge; Second Wind becomes 2× XP on the next three quests today; gear drops about 8%, only at or below the region's shop tier, otherwise extra materials (region materials only, per `ECONOMY.md`); dropped gear states its level need. Stream E, one small PR. With the economy plan and the 1 AP fight cost, 2.4 is closed.
- **New places (M3)** (2026-12-16): use `MAP-REVIEW.md`'s list of 14 as is. Stream D writes names, descriptions, levels and road links for Josh to enter in the Map editor in one session; names can change later in the editor.
- **Goal:** motivate a 7-year-old to set goals and earn real rewards, with a 50/50 balance between real life and the game. This settles most design questions.
- **Stars:** real rewards are bought with Stars, a separate currency earned only from real-life quests.
- **Rules publish automatically** when a PR merges (2026-12-15). Josh's one-time setup: in the Firebase console, Project settings > Service accounts > Generate new private key; then in the GitHub repo, Settings > Secrets and variables > Actions > New repository secret named `FIREBASE_SERVICE_ACCOUNT`, with the whole key file as its value. Without it `rules.yml` skips the publish with a note. It runs only when `firestore.rules` changes on `main`, or by hand (Actions > Publish Firestore rules > Run workflow).
- **The kid gets her own login** (2026-12-15; reordered by "Kid sign-in" above): her own email on the family list, on her own device. The parent PIN in step 5 still matters for a shared tablet.
- **Recipe book:** everyone on the family list can add a recipe and edit their own; only grown-ups delete. Rules for `recipes/*`: create if `allowed()` with your own `uid`; update by the maker or an owner; delete by an owner. Version 1 uses an icon, no photos.
- **Shared board:** a household chore can be claimed more than once a day, by anyone. The board shows who last did it and how many times today. Optional per-chore daily limit, off by default.
- **Cloud Functions are parked** until the rest of Phase 2 is in. That parks 3.4 and 3.5 (Blaze plan). Don't add a `functions/` folder before then.
- **Pets** (details in `PETS.md`): both halves (real life and adventure) count toward bond, each capped daily; a collection with one companion out; nothing is ever lost when away; bonus Stars capped at 1 a day with an Admin switch; the stable is its own town building; a kid letting a pet go needs a grown-up's OK; three ability offers (top stat, top profession, kind-only).
- **Economy** (details in `ECONOMY.md`): resources only from gathering spots, gathered by spending AP; a pack limit, no town storage; town specialities; gear adds stats, capped at half the real-life part; requirements gate in-game content only, never real-life quests; AP to the nearest tenth; rarity Normal to Legendary; item levels; top gear crafted only, from recipes earned in substantial quests; cloth, leather and metal sets per region, four armour slots, upgraded by crafting; gear has its own inventory and screen; no gathering skills; armour shows as icons and outfit colours first, with room for full armour art after a Pixel Lab trial.

## Pull request checklist

- [ ] Checks pass (`format`, `lint`, `test`; `test:rules` if the rules changed)
- [ ] Tests for any new rules file
- [ ] A Test lab control for the feature
- [ ] Looked at on a phone-width screen (390 px), by keyboard, and as a `kid` character if a kid can reach it
- [ ] New state key registered with `stateDefaults()`, `state.v` bumped, and added to "Names already taken"
- [ ] Unfinished work is behind a flag
- [ ] No requirement on a real-life quest; no new source of Stars without Josh's OK
- [ ] PR text lists: shared files touched, rules changes, anything Josh must do, enter in the Map editor, or decide

## Status

| Stream | State | Branch / PR |
|---|---|---|
| A. Kid rewards | Steps 1 to 5 done (kid mode: PR 37, flag `kid`). Kid path gaps and step 6 picture sign-in built together. Next: 2.10 parent-set rewards | |
| B. Platform | S1 to S3 done (PRs 29, 30, 36). Deploy retry (PR 50). Next: 1.7 | |
| C. Quests and board | Edit a quest and Stars in the Creator built behind `questedit` (plan `docs/plans/02-edit-quest-stars.md`). Next: "Run it again" templates | |
| D. World, travel, gathering | G0 (D's part, M1) and G1 done (PR 40, flag `gather`). `MAP-PLACES.md` written. Quest markers capped and linked to real quests. Next: G2's town part with E; M2 to M6 follow-up after Josh's paste | |
| E. Combat, items, gear, crafting | G3a, the 1 AP fight and balance pass, G2 crafting done. G3b gear stats built behind `gearstats` (plan `docs/plans/03-gear-stats.md`). G3c armour sets built behind `sets` (plan `docs/plans/16-armour-sets.md`). Next: Epic and Legendary steps (need elites) | |
| F. Family and social | Not started (wave 3) | |
| G. Art and Map editor | Pixel Lab pass done (PR 43). Map art V1 to V7, V11, generator stage 1, seed 2 live (PRs 41, 44, 47 to 49). Next: bridges when the art lands; V8 to V10; editor change preview | |
| H. Real-life content | Not started (wave 3: library card and recipe book as two threads) | |
| I. Pets | P0 to P2 done (PRs 39, 43, 52, flag `pets`). Next: the pets line on the kid board (with A); P3 and P4a (wave 2) | |
| J. Home | H0 done: build plan in `docs/plans/23-home.md`, rooms isometric. Art being remade for isometric. Next: H1 | |
| UI pass | `UI-STYLE.md` (PR 45) applied to every screen (PR 51). Picture sign-in and kids' Treasure tab built by A | |

Finished threads' branches are gone. A new thread for a stream claims its row with its branch and draft PR.
