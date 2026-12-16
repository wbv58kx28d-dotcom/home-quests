# Parallel workstreams plan

How work on Home Quests is split so several Claude sessions can work at once with few merge conflicts. Read this before starting a feature. Update your own row in the Status table when your stream starts, opens a PR or finishes.

Last updated: 2026-12-16, reviewed against `main` at `bc8ebdd` (PR 29) and the S2 branch (PR 30). Reconciled with the three feature plans:

| Doc | What it holds | Streams |
|---|---|---|
| `docs/ROADMAP.md` | The original review and phased roadmap. Item numbers (1.7, 2.1...) come from here. Its `file:line` references predate the module split. | All |
| `docs/PETS.md` | The pet module, phases P0 to P6, the Pixel Lab art list | I, B (P0) |
| `docs/ECONOMY.md` | Gathering, town workshops, crafting tied to real-life professions, gear rarity and level, requirements. Phases G0 to G5. **Replaces roadmap 2.1.** | D, E, B (G0) |
| `docs/MAP-REVIEW.md` | World map critique; changes M1 to M8 (places, roads, gates) and V1 to V11 (how `build.py` paints) | D, G |

Where this file and a feature plan disagree on *who* or *when*, this file wins. Where they disagree on *what*, the feature plan wins; fix this file.

## Where things stand

| Area | State |
|---|---|
| Phase 0 quick fixes | Done |
| 1.1 to 1.6, 1.8, 1.9, 1.11, 1.14 | Done |
| 1.12 quest and book management | First part done; editing your own quests is open |
| 1.7, 1.10, 1.13 | Open (stream B) |
| Kid rewards steps 1 to 4 (Stars, Treasure Shop, savings goal, chore checks) | Done |
| Module split | Done (PR 26) |
| Stage 0 S1: safety | Done (PR 29) |
| Stage 0 S2: plug-in points, `board.js` split | Done (PR 30) |
| Stage 0 S3: events, `fxSource`, `meets()`, AP compare, empty wave 1 modules | **PR 36. Wave 1 waits on it.** |
| Pets, economy, map plans | Written (`PETS.md`, `ECONOMY.md`, `MAP-REVIEW.md`); nothing built |
| Everything else in Phase 2 and 3 | Open |

## Read this first: traps

1. **New save keys.** S1 made `mergeState()` keep keys it doesn't know and made a client stop saving when the save's `state.v` is newer than its own. That protects only clients that have S1. Every new key still needs `stateDefaults()` and a bump of `state.v` (see ground rules).
2. **`world.js` and `roads.js` are written by a machine.** The Map editor's publish (`build-map.yml`) copies `world.js` from the `map-publish` branch over `main` and regenerates `roads.js` and the map art. A hand edit to either file in a PR is lost at the next publish. Place ids can also disappear when Josh edits the map. New places, roads, place levels and gathering spots are entered by Josh in the editor, from a list you give him. If the editor lacks a field you need, add the field to `editor.js` (stream G's file; a few lines, say so in the PR).
3. **Rules and site go live a minute or two apart**, and phones keep old code open. A `firestore.rules` change must work with both the old and the new site: add, don't tighten.
4. **`core.js` and the feature modules import each other in a circle.** It works because nothing uses another module's exports while the files are first loading. Use other modules' exports only inside functions and `init()`.
5. **Saves use `runTransaction`**, which fails without a network. Turning on the offline cache (1.10) will not make saves queue on its own.
6. **None of the plans has been played.** Every number in `PETS.md` and `ECONOMY.md` is a starting value and belongs in `settingDefaults()`.

### Names already taken

Two plans reaching for the same name is the commonest quiet conflict. Check here before adding a state key, a collection, a module or a flag, and add your row.

| Name | Kind | Owner | What |
|---|---|---|---|
| `recipes` | Firestore collection, `recipes.js` | H | The real family cook book |
| `state.craft` | State key | E | Crafting: `known` (earned crafting recipes; `ECONOMY.md` calls this `state.recipes`, use `state.craft.known` instead), anything else crafting saves |
| `CRAFT` | Data in `shop.js` | E | Crafting recipe list with workshop type (`ECONOMY.md`'s generalised `FORGE`) |
| `state.mats` | State key (exists) | D | The pack: gathered materials, monster drops and (G2) refined goods. G1 kept this key rather than add `state.pack`; the limit comes from the worn bag (`equip.pack`) and Strength |
| `state.map.keep`, `state.map.gprog` | Keys in `state.map` | D | Keep gathering: the place id ('' when off) and AP put toward the next unit |
| `gather` (on a place), `lv` (on a place) | `world.js` fields | D | A gathering spot `{mat, ap}` (`{mat: ''}` turns a default spot off) and the level a place needs. Set in the Map editor; defaults in `gather-rules.js` |
| `GATHER_SLOTS`, `SHOPS.*.gather` | Data in `shop.js` | D | The pack slot, shown in shops only while `flag('gather')` is on |
| `state.inv`, `state.equip` | State keys (exist) | E | Gear (G3a, `gear-rules.js`): `inv` holds catalogue ids and pieces of their own `{uid, id, r, ilvl}`; `equip` has nine slots (`armor` became `chest`, moved by `mergeState()`, `STATE_V` 2) and holds an id or a uid |
| `armoury` | View | E | Reached from the Character tab, no nav link |
| `state.pets` | State key | I | See `PETS.md` "Data" |
| `state.bestiary` | State key | E | Wins per monster |
| `craft`, `gather`, `gearstats`, `pets`, `kid` | Flags | E, D, E, I, A | |
| `asks` `kind: 'release'` | Inbox entry type | I (rules change by A) | A kid letting a pet go |
| `kid.js`, `kid.css`, `kid-rules.js` | Module, stylesheet, rules file | A | Kid mode: the kid board, the parent PIN |
| `kidPin`, `kidUnlockMin` | Keys in `meta/settings` | A | Hash of the parent PIN; minutes the grown-up screens stay open |
| `body.kid`, `body.kidlock`, `.kidtile`, `.kidtiles`, `.kidpic`, `.kidcard`, `.kidbig`, `.kidbar`, `.kidh` | CSS classes | A | Kid mode's look; other streams' kid views reuse them (list in `kid.css`) |
| `art/kid/` | Art folder | A | Kid board pictures (`docs/KID-MODE-ART.md`) |
| `.scene`, `.pill`, `.xpstrip`, `.bubble`, `button.big`, `.segbar`, `.pghead`, `.krow`, `.qb`, `.segtabs`, `.ptag` | CSS classes | UI pass | The `docs/UI-STYLE.md` look: region scene, dark pills, XP strip, the pet's speech bubble, the orange action button, segmented bar, page title, kid quest row, small rectangle row button, segmented tabs, outlined profession tag. Reuse them; `style.css` lists them |
| `body[data-view]` | Attribute | UI pass | The view being shown (`board`, `pets`, ...), set by `nav.js` on every route change |

## Ground rules

- **One stream = one session = one branch.** Branch from the latest `main`, keep one open PR at a time, and keep PRs small (a day's work or less). Merge `main` into your branch; don't rebase a branch others may have seen.
- **Open a draft PR as soon as you start.** That is the claim on the work. Update only your own row in the Status table.
- **Stay in your files.** If you must change a file another stream owns, keep it to a few lines and say so in the PR.
- **Plug in; don't edit shared lists.** See "Plug-in points". If the plug-in you need is missing, ask stream B for it rather than editing `core.js` yourself. A new module and stylesheet must be wired into `app.js` and `index.html` by stream B (see B's queue), so ask early.
- **New saved fields:** one top-level key per feature in `state`, registered with `stateDefaults()`, and `state.v` bumped. Never rename or repurpose an existing key. Anything shared by the family, or that can grow without limit, goes in its own collection, not in the hero's save. Add the key to "Names already taken".
- **Pure logic goes in `<feature>-rules.js`** at the repo root (no DOM, no Firebase imports), with `tests/<feature>.test.js`. Modules that import Firebase from a URL can't be loaded by the tests, so anything worth testing has to live in a rules file. `rules.js` itself is for core maths only.
- **Never hand-edit `world.js` or `roads.js`.** Content keyed by place goes in your own file, keyed by place id, and must cope with an id that no longer exists.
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
| `on(event, fn)` / `emit(event, data)` | Events: `battleWin` (from `combat.js`; `how` says `'battle'` or `'passive'`), `arrive` and `discover` (from `travel.js`; a discovery gets both), `levelUp` (from `award()`). `on()` returns a function that removes the listener. More names may be added the same way. | Pets (hearts, finds), bestiary, gathering, streaks |
| `sceneActor(fn)`, `sceneBubble(fn)` | `fn(size)` returns a sprite that stands beside the hero in the scene strip; `fn()` returns the kid board banner's speech-bubble line (first non-empty wins) | Pets |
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
  1. Step 5, kid mode: a simpler board for a `kid` character (big pictures, few words, the savings bar up top), and a parent PIN on the grown-up screens. The PIN is a speed bump for a 7-year-old, not security; the rules (`isOwner()`) remain the real lock. Say so in the code comment.
  2. Step 6, kid's own login (decided: her own email on the family list). What a `kid` login may and may not do: no Admin, no editing Star prices or her own `kid` flag, grown-up screens hidden.
  3. 2.10, parent-set rewards: fold the old level rewards (`state.rewards`) into the Treasure Shop, and let Admin switch built-in dailies off per character.
  4. Wish list: a kid asks for something that isn't in the shop (`asks` with `kind: 'wish'`); a grown-up prices it and it appears on her shelf.
  5. Kid-proposed quests: she writes a goal, a grown-up approves it and attaches Stars (2.3 from the other direction; reuse the inbox).
  6. When stream I reaches P3: the rules change for `asks` with `kind: 'release'`.
- **Collides with:** C on the board rows; F's shared board (2.2), which reuses the same check flow. Every other stream's kid view (pets, armoury) follows A's kid-mode look; A publishes the CSS classes in its first PR.

### B. Platform

- **Owns:** `core.js`, `app.js`, `nav.js`, `util.js`, `rules.js`, `req-rules.js`, `chars/*` and `meta/*` in the rules, `deploy.yml`, `checks.yml`, `rules.yml`, `eslint.config.js`.
- **Queue:**
  1. S2 (PR 30), then S3.
  2. 1.7: draw only the visible view; move `spawnEncounters()` and the daily reset out of the render path into a `tick()` run at load, on focus and on day change.
  3. 1.10: offline. Because saves are transactions, add a local outbox: keep the unsaved state in `localStorage`, show "Offline: will save when you're back", retry on reconnect, and run the normal `rev` check then. Update the Firebase SDK in the same PR, in every file that imports it.
  4. Stat totals for G3b, when E asks: one `statTotal(st)` (real-life part + gear part capped at half the real-life part, at least 1) that everything reading a stat uses (AP pool from STR, Road quest AP from END). Pet offers keep using the real-life part.
  5. 1.13 (short freeze, announce it here first): move the log to `chars/{id}/log`, publish a small summary (name, look, level, XP, map position, Stars, the pet companion's `{kind, stage, pal, name}`) for the party list and map, prune the feed.
  6. 2.11: service worker and installable app. Lazy-load `admin.js` and `lab.js` for the owner.
  7. Empty modules for later waves as streams ask.
- **Collides with:** everyone, on data shape. That's why 1.13 is a freeze.

### C. Quests and board

- **Owns:** `board.js`, `creator.js`, `hero.js`, `quests/*` in the rules.
- **Queue:**
  1. Edit a quest you made (rest of 1.12): name, steps, minutes. Progress on a chain must survive an edit; decide and test what happens when a step is removed.
  2. "Run it again" and templates for finished chains.
  3. 2.9: a first-run tour and a "How it works" view (`addView`).
  4. "Good next quest" line on the board.
- **Parked:** 3.4 in-app quest planning (Cloud Functions, see Decisions).
- **Collides with:** A on board rows; E on the Character tab in `hero.js` (G3b shows "Strength 6 + 3"; E makes that change with a few lines).

### D. World, travel and gathering

- **Owns:** `travel.js`, `travel.css`, `town.js`, `town.css`, `map.js`, `mapart.js`, `places.js` (content keyed by place id), `gather.js`, `gather.css`, `travel-rules.js`, `gather-rules.js`.
- **Queue:**
  1. **Economy G0 (D's part) and map M1:** an optional `lv` per place and `canEnter()` using the higher of place and region, through `meets()`; a `gather: {mat, ap, req}` field per place; road lengths to one decimal; `has: [...]` per town in `TOWNS` (agree the `shop.js` lines with E). The three Map editor fields (`lv`, `gather`, decimal road length) go in `editor.js` in the same PR; then give Josh the list of values to enter.
  2. **Economy G1, gathering:** spots at the eight existing places, the Gather card, "keep gathering", the pack limit on `state.mats`, the packs (sold at the Outfitter), lab controls. Behind `flag('gather')`. Emit nothing new; listen to `arrive`.
  3. **Map review M2 to M6:** the list of new places and roads for Josh (M3 list agreed as is), then he enters them in the editor in one session. When the new places exist, move the gathering spots to them (Deepvein Mine, Gullwing Sands, Windmill Row, Glasswalk, Stargazer's Rest).
  4. **Economy G2, town part:** town specialities and the workshop sheets in `town.js`, together with E's crafting.
  5. 2.8 route planning: shortest path by AP over places the hero may enter (`meets()`), in `travel-rules.js` with tests; `state.map.route` as a queue; arriving starts the next leg; "Turn back" clears the route.
  6. 2.6 things to do at landmarks and camps: one interaction per place in `places.js`, each reusing an existing mini-game or reward.
  7. **Map review M7:** fog lifts per place (with G for the `build.py` fog step), after the place list is final.
  8. 3.2 story quests, after 2.6. **Plan these with E:** the armour set recipes (G3c) are handed out by story quests.
  9. **Economy G4, place and spot part:** `req` on places and spots, the "what you need" card, kid wording.
  10. 3.8 retire the canvas map styles (or keep one as a low-memory option).
- **Collides with:** G, through the Map editor and its output; E on `shop.js` (`has`, packs) and `town.js` (workshops, through `shopExtra`); I on the Stable building.

### E. Combat, items, gear and crafting

- **Owns:** `combat.js`, `combat.css`, `battle.js`, `shop.js`, `craft.js`, `craft.css`, `craft-rules.js`, `gear.js`, `gear.css`, `gear-rules.js`.
- **Queue:**
  1. **Economy G3a, gear model and screen:** rarity and item level on every piece; the nine worn slots (the current `armor` slot becomes chest); the Armoury view, reached from the Character tab, with compare; the sixteen existing items carried over (owned stays owned, worn stays worn). Twelve armour icons and five rarity frames can be placeholders. Behind `flag('gearstats')`.
  2. **Economy G2, crafting:** `CRAFT` in `shop.js` (output, materials, gold fee, workshop type, profession skill); `craft-rules.js` with tests; earned recipes in `state.craft.known`; refining; meals; the market; monsters stop dropping gathered materials. Workshop sheets through `shopExtra` and D's town work. Behind `flag('craft')`. Needs D's G1.
  3. **Economy G3b, gear stats:** stat points on gear, capped totals (with B's `statTotal`), "Strength 6 + 3" on the Character tab, set bonuses through `fxSource`.
  4. Bestiary: wins per monster in `state.bestiary`, a card on the Character tab, a title for all of them. Listen to `battleWin`.
  5. Family word lists for Word forge and riddles (`adminCard`, stored in `meta/settings`).
  6. **Economy G3c, armour sets:** the first two regions at Uncommon, the upgrade steps; then one region per PR. Needs D's story quests (3.2) for the recipes, and the Pixel Lab armour trial before committing to full armour art.
  7. **Economy G4, monster and recipe part**, then **G5**: tools and their slot, the ferry (with D), stat gems.
- **Also:** a fight costs 1 AP and the balance tweaks (both decided, see Decisions), one small PR whenever it fits; the start-battle check uses B's AP compare helper.
- **Replaced:** 2.1 crafting as a Forge section in the Blacksmith (now G2). 3.6 stats with effects is mostly covered by G3b and the pets' stat abilities; the rest was closed with the balance pass (see Decisions).
- **Collides with:** D on `town.js` and `shop.js`; I on the Stable entry in `SHOPS`; C on the Character tab.

### F. Family and social

- **Owns:** `family.js`, `family.css`, `house.js`, `house.css`, `family-rules.js`, `feed/*`, `house/*` and raid documents in the rules.
- **Queue:**
  1. 2.5 streaks: current and best streak from `state.days`, in `family-rules.js` with tests. For a kid character show only "days this week" and the best streak; never show a streak as lost.
  2. 2.7 feed reactions: three fixed reactions stored as a map on the feed line. Rules change: today `feed` allows create only, so add an update that may touch the reactions field and nothing else.
  3. Weekly family summary on Mondays.
  4. 2.2 shared household board (after B's 1.13): `house/{questId}` with who did it and when. A chore can be claimed again the same day by anyone (decided), so the Complete button stays and the row adds "Last done today by ... (2 times today)". A grown-up may set a daily limit on a single chore, off by default. A kid's Stars for a repeat still go through the chore check from step 4.
  5. 3.1 family boss raids, after 2.2.

### G. Art pipeline and Map editor

- **Owns:** `art-src/`, `editor.js`, `editor.css`, the art data in `look.js`, `world.js`, `roads.js`, `build-map.yml`.
- **Queue:**
  1. **Map art pass** from `MAP-REVIEW.md`, one V-item per PR, with before-and-after crops: V1, V2, V4, V7 first, then V5, V6, V11; V3 and new landmark sprites when Pixel Lab art exists. V8 to V10 are rule changes with a clear answer. Decided: a Fable session does V1 to V7 and V11; Opus does V8 to V10.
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
  1. **P0, art:** `art-src/pets/` and the first atlas (`PETS.md` art list A to C). Start with the three Grown sprites for Josh to pick. Code doesn't wait for this: placeholders behind `petSprite(pet, size)`.
  2. **P1, first friend:** `pets-rules.js` with tests; `state.pets`; the starter quest; warming up; the hatch and naming moment; both bond halves (listen to `battleWin`, `arrive`, `discover`; real-life hearts through `afterAward`); the Pets view; lab controls. Needs B's S3.
  3. **P2, growing up:** stages 2 to 4, the palette picker, "ready at level N", recolour for gold.
  4. **P3, the stable:** finds from the world with the bad-luck guard, region palettes, six slots, the Stable building in every town (an entry in `SHOPS`, a few lines in E's `shop.js`, agreed with E), letting go (through A's inbox for a kid).
  5. **P4a, abilities, first set:** traits, the three-offer pick, plain bonuses and the bonus Star with its Admin switch and daily cap, through `fxSource` and `beforeAward`.
  6. **P4b, the rest:** material, travel, shop and cache abilities (needs D's G1); forging ones (needs E's G2); swapping at the Stable.
  7. **P5** side by side on the map and in battle; **P6** family, after B's 1.13 and H's recipe book.
- **Collides with:** E on `shop.js` (the Stable); A on `asks` rules; D on finds from `arrive`/`discover` (events only, no imports).

## Order

1. **Stage 0:** S1 done; **merge S2 (PR 30)**; then S3 (B alone, about half a day). Nothing else merges into `core.js` in between.
2. **Wave 1, four streams, as soon as S3 is in:**
   - A: kid mode (step 5).
   - D: economy G0 (D's part, with M1), then G1 gathering.
   - E: economy G3a, the gear screen. It stands on its own.
   - I: pets P0 and P1.
   B carries on alongside with 1.7 and 1.10.
3. **Wave 2,** as wave 1 streams finish: E and D together on G2 (crafting and workshops; needs G1); H (recipe book); F (streaks, reactions); G (the map art pass); D's M2 to M6 once Josh has edited the place list. I continues with P2 when its art is in.
4. **Freeze:** B's 1.13.
5. **Wave 3:** C (edit quests, onboarding); D's routes, landmarks and story quests, planned with E's G3c armour sets; F's 2.2 shared board and 3.1 raids; I's P3 to P6; E's G3b, G4, G5.

Four streams at once is the limit, plus B. The bottleneck is Josh: each stream asks him questions, he tries each feature, and he enters map data in the editor.

## Decisions

### Open

None right now. Ask new ones one at a time; record the answer here.

### Decided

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
- **The kid gets her own login:** her own email on the family list, on her own device. The parent PIN in step 5 still matters for a shared tablet.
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
| A. Kid rewards | Steps 1 to 4 done. Kid mode (step 5) merged in PR 37, behind the `kid` flag (PR 35, a duplicate, is closed). From here stream A belongs to the session on `claude/project-thread-8bck04` (Josh's choice, 2026-12-16) | `claude/project-thread-8bck04` |
| B. Platform | S1, S2 done (PRs 29, 30). S3 open (PR 36) | `claude/project-thread-7g28yq` |
| C. Quests and board | Not started (wave 3) | |
| D. World, travel, gathering | G0 (D's part, with M1) and G1 in one PR, behind `flag('gather')`. `has` per town moved to G2, where workshops first read it. Next: M2 to M6 place list | `claude/project-thread-5j7jhj` |
| E. Combat, items, gear, crafting | G3a gear screen in a PR. Art asks in `docs/ART-REQUESTS-GEAR.md` | `claude/project-thread-gr75qw` |
| F. Family and social | Not started (wave 2) | |
| G. Art and Map editor | Pixel Lab pass (PR 43): all of `ART-REQUESTS*.md` sections marked needed now, kid mode A and B (`art/kid/`, `KID_ART` filled), all pet art (`art-src/pets/`: 15 stage sprites from Josh's picks, hatch and peek strips, icons, stable, hedgerow). For stream I: masks, atlas, wiring. For the map: `build.py` lines to use the new sprites, textures and tile sets | `claude/project-thread-boyqd2` |
| H. Real-life content | Not started (wave 2) | |
| I. Pets | P1 done (PR 39). P2 (growing up: real art from `art/pets.png`, stages 2 to 4, growth moment, colour picker, recolour for gold, Pets screen in UI-STYLE option D) on `claude/project-thread-qkuyj1`. Next: P3 the stable, P4a abilities | `claude/project-thread-qkuyj1` |
