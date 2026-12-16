# Parallel workstreams plan

How work on Home Quests is split so several Claude sessions can work at once with few merge conflicts. Read this before starting a feature. Update your own row in the Status table when your stream starts, opens a PR or finishes.

Last updated: 2026-12-15, reviewed against `main` at `47d6d29` (PR 26). Roadmap numbers (1.7, 2.1...) refer to `docs/ROADMAP.md`; commit that file next to this one so a new session can look them up.

## Where things stand

| Area | State (from the commit history) |
|---|---|
| Phase 0 quick fixes | Done |
| 1.1 to 1.6, 1.8, 1.9, 1.11, 1.14 | Done |
| 1.12 quest and book management | First part done; editing your own quests is open |
| 1.7, 1.10, 1.13 | Open (stream B) |
| Kid rewards steps 1 to 3 (Stars, Treasure Shop, savings goal) | Done |
| Kid rewards step 4 (chore checks) | On `claude/project-thread-swz80q`, one commit ahead of `main`, not merged |
| Everything in Phase 2 and 3 | Open |

## Read this first: three traps in the current code

These are the reasons Stage 0 exists. Each was checked against `47d6d29`.

1. **A tab running old code erases new features' saved data.** `mergeState()` (`rules.js:106`) copies only the keys that `fresh()` lists, so a field the running code doesn't know is dropped on load and the next save writes the hero back without it. Checked by running it: a save with an extra `craft` key comes back without it. The `rev` check does not help, because the old tab loads the newer save first and then saves normally. With several streams each adding a state key and deploying daily, a phone tab left open since yesterday will wipe today's new field. `state.v` exists but nothing reads it.
2. **`world.js` and `roads.js` are written by a machine.** The Map editor's publish (`build-map.yml`) copies `world.js` from the `map-publish` branch over `main` and regenerates `roads.js` and the map art. A hand edit to either file in a PR is lost at the next publish. Place ids can also disappear when Josh edits the map.
3. **The plug-in points cover only part of what a feature touches.** A new feature today still has to edit: `fresh()` in `rules.js`, the listener list in `core.js start()` (which imports `treasure.js` directly for `shop` and `asks`), `award()`, the `VIEWS` list in `nav.js`, the nav links and sections in `index.html`, the Admin and Test lab markup in `index.html`, the stylesheet list, `app.js`, and the module file list in `eslint.config.js`. A file missing from that last list is linted as a classic script and fails on its first `import`. Two streams appending to the same list conflict every time.

Smaller ones:

- `firestore.rules` tests (`npm run test:rules`) are not run by CI (`checks.yml` runs format, lint and `npm test` only).
- The deploy stamps `from './x.js'` imports only. A lazy `import('./lab.js')` or a bare `import './x.js'` would ship without a version stamp and could pair old and new code.
- Saves use `runTransaction`, which fails without a network. Turning on the offline cache (1.10) will not make saves queue on its own.
- `board.js` (890 lines) holds six views plus the quest modal. Streams A, C, F and H all need it.
- `core.js` and the feature modules import each other in a circle. It works because nothing uses another module's exports while the files are first loading. Keep it that way: use other modules' exports only inside functions and `init()`.
- Stream E's plan said crafting "renders into its own slot in the Blacksmith sheet". There is no slot: `shopSheet()` in `town.js` builds one HTML string.
- Crafting and the Cooking recipe book would both want the name `RECIPES`. Crafting data is called `FORGE`; cooking recipes live in a `recipes` collection.

## Ground rules

- **One stream = one session = one branch.** Branch from the latest `main`, keep one open PR at a time, and keep PRs small (a day's work or less). Merge `main` into your branch; don't rebase a branch others may have seen.
- **Open a draft PR as soon as you start.** That is the claim on the work. Update only your own row in the Status table.
- **Stay in your files.** If you must change a file another stream owns, keep it to a few lines and say so in the PR.
- **Plug in; don't edit shared lists.** See "Plug-in points". If the plug-in you need is missing, ask stream B for it rather than editing `core.js` yourself.
- **New saved fields:** one top-level key per feature in `state` (for example `state.craft = {...}`), registered with `stateDefaults()`. Never rename or repurpose an existing key. Anything shared by the family, or that can grow without limit, goes in its own collection, not in the hero's save.
- **Pure logic goes in `<feature>-rules.js`** at the repo root (no DOM, no Firebase imports), with `tests/<feature>.test.js`. Modules that import Firebase from a URL can't be loaded by the tests, so anything worth testing has to live in a rules file. `rules.js` itself is for core maths only.
- **Never hand-edit `world.js` or `roads.js`.** Content keyed by place goes in your own file, keyed by place id, and must cope with an id that no longer exists.
- **Ship behind a flag.** A feature that isn't finished merges switched off (`flag('craft')`) so `main` stays deployable and Josh turns it on when he's ready to try it. The Test lab shows flagged features regardless.
- **Every feature gets a Test lab control** (`labAct`) that puts the hero in the state needed to see it.
- **`firestore.rules`:** one `match` block per collection, and a test for it. Once Stage 0 lands, merging to `main` publishes the rules automatically (until then Josh pastes them in by hand). The rules and the site go live a minute or two apart, and phones keep old code open, so a rules change must work with both the old and the new site: add, don't tighten. Say "rules change" in the PR title.
- **Before pushing:** `npm run format`, `npm run lint`, `npm test`, and `npm run test:rules` if you touched the rules.
- **Questions for Josh:** one at a time, multiple choice, recommended option first, plus "Other". Check "Decisions for Josh" below before asking; the answer may already be there. Balance changes and anything about the kids' real-life rewards need his answer first.

## Plug-in points

All called from your module's `init()`.

**Exist today (`core.js`):**

| Call | Use |
|---|---|
| `onRender(fn)` | Draw on every render |
| `headerChip(chip, text)` | A header chip and its words in the status line |
| `settingDefaults({...})` | Defaults for your keys in `meta/settings` |
| `labAct(name, labDo => ...)` | What a Test lab `data-labact="name"` button does |

**Added by Stage 0 (names are the contract; B may adjust details, then update this table):**

| Call | Use | Replaces |
|---|---|---|
| `stateDefaults({key: value})` (`rules.js`) | Your key in a fresh save | Editing `fresh()` |
| `listen(name, queryFn, onDocs)` | A Firestore listener started at sign-in and stopped at sign-out | Editing `start()`; `core.js` importing `treasure.js` |
| `onLoadChar(fn)` | Run when a hero is loaded or reloaded | `processAsks()` called from `loadChar()` |
| `beforeAward(fn)` | `fn(ctx)` may change `ctx.xp` / `ctx.stars` and push to `ctx.notes` before a reward is paid | The single-slot `gateStars()` from the step 4 branch |
| `afterAward(fn)` | `fn(ctx)` runs after a reward is paid; may push to `ctx.notes` | `encHit()` called inside `award()`; needed by streaks, raids, bestiary |
| `addView(id, label, {owner})` | Creates the `<section class="view">`, the nav link and the route | Editing `VIEWS`, `#nav` and `index.html` |
| `adminCard(id, title, fn)` | A card on the Admin tab | Editing the Admin markup |
| `labCard(title, html)` | A group of buttons on the Test lab tab | Editing the Test lab markup |
| `shopExtra(shopKey, fn)` (`town.js`) | Extra HTML at the end of one shop's sheet | Editing `shopSheet()` |
| `flag(name)` | True when the feature is switched on in Admin, or in the Test lab | |

Hooks run in the order they were added. `ctx` for the award hooks is `{xp, prof, st, diff, txt, party, boss, stars, notes: []}`; each note is a string appended to the reward toast.

## Stage 0: get ready to fan out (stream B, before anything else starts)

Merge the step 4 branch first (it touches `core.js`, `board.js`, `rules.js` and `index.html`), then land these two PRs. Nothing else should merge into `core.js` or `board.js` in between.

### PR S1: safety

1. `mergeState()` keeps keys it doesn't know. Test: a save with an unknown key survives a load.
2. Use `state.v`: bump it whenever a stream adds a state key. A client that loads a save with a higher `v` than its own shows "Update ready: reload" and does not save.
3. Run `npm run test:rules` in CI. Let the runner pick up `tests/rules/*.mjs` so each collection's tests sit in their own file.
4. `deploy.yml`: also stamp `import('./x.js')` and bare `import './x.js'`.
5. Publish the rules automatically: a `rules.yml` workflow that runs `firebase deploy --only firestore:rules` on a push to `main` that changes `firestore.rules`, after the rules tests pass. It signs in with a service account key stored as the GitHub secret `FIREBASE_SERVICE_ACCOUNT`. Josh creates the key and the secret (see Decisions); the account needs permission to publish rules (the Firebase Rules Admin role), which B should confirm on the first run. If the secret is missing, the job should skip with a clear message, not fail.
6. `eslint.config.js`: treat root `*.js` as modules by default and list the classic scripts instead (`data.js`, `look.js`, `world.js`, `worldtry.js`, `map.js`, `roads.js`, `shop.js`, `battle.js`, `mapart.js`, `a11y.js`).

Done when: all checks pass, and the Test lab's save inspector shows an unknown key surviving a reload.

Note: item 1 protects only clients that already have it. Land S1 before any new state key ships, and give it a day to reach the family's phones.

### PR S2: plug-in points and the `board.js` split (move only, no behaviour change)

1. Add the plug-in points in the table above. Move the `shop` and `asks` listeners and `processAsks` into `treasure.js` through `listen` and `onLoadChar`. Move `encHit` into `combat.js` through `afterAward`. Port `gateStars` to `beforeAward`.
2. Move `render()`, `renderAll()` and `setHTML()` from `board.js` to `core.js`, so `core.js` no longer imports `board.js`.
3. Split `board.js`:
   - `board.js`: the board, quest rows, the quest modal, quest actions
   - `hero.js`: Professions, Character, My quests (`renderProfs`, `renderChar`, `renderMine`)
   - `family.js`: Party, feed, Log (`renderFamily`, `renderFeed`, `renderLog`)
   - `reading.js`: books (`bookBlock` and the book actions)
4. Create the empty modules and stylesheets the streams below will fill, already wired into `app.js` and `index.html`: `craft.js`, `recipes.js`, `house.js`, `craft.css`, `recipes.css`, `family.css`, `house.css`. After this, a stream adding a feature touches none of the shared lists.
5. A "Features" card on the Admin tab listing the flags.
6. Update `README.md` and this file's tables.

Done when: checks pass; the site behaves exactly as before; `core.js` imports no feature module except through the plug-in points (`lab.js` and `editor.js` may stay for now).

## Workstreams

Each stream lists its next PRs in order. "Ask Josh" items are in the decisions list.

### A. Kid rewards

- **Owns:** `treasure.js`, `treasure.css`, `shop/*` and `asks/*` in the rules, the `kid` flag on a character.
- **Queue:**
  1. Step 4, chore checks: merge the existing branch.
  2. Step 5, kid mode: a simpler board for a `kid` character (big pictures, few words, the savings bar up top), and a parent PIN on the grown-up screens. The PIN is a speed bump for a 7-year-old, not security; the rules (`isOwner()`) remain the real lock. Say so in the code comment.
  3. 2.10, parent-set rewards: fold the old level rewards (`state.rewards`) into the Treasure Shop, and let Admin switch built-in dailies off per character.
  4. Wish list: a kid asks for something that isn't in the shop (`asks` with `kind: 'wish'`); a grown-up prices it and it appears on her shelf.
  5. Kid-proposed quests: she writes a goal, a grown-up approves it and attaches Stars. This is roadmap 2.3 from the other direction; reuse the inbox.
  6. Step 6, kid's own login (decided: she signs in with her own email on the family list). Sign-in by email already works for anyone on the list, so this step is what a `kid` login may and may not do: no Admin, no editing Star prices or her own `kid` flag, grown-up screens hidden.
- **Collides with:** C on the board rows; F's shared board (2.2), which should reuse the same check flow.

### B. Platform

- **Owns:** `core.js`, `app.js`, `nav.js`, `util.js`, `rules.js`, `chars/*` and `meta/*` in the rules, `deploy.yml`, `checks.yml`, `eslint.config.js`.
- **Queue:**
  1. S1, then S2.
  2. 1.7: draw only the visible view; move `spawnEncounters()` and the daily reset out of the render path into a `tick()` run at load, on focus and on day change.
  3. 1.10: offline. Because saves are transactions, add a local outbox: keep the unsaved state in `localStorage`, show "Offline: will save when you're back", retry on reconnect, and run the normal `rev` check then. Update the Firebase SDK in the same PR, in every file that imports it.
  4. 1.13 (short freeze, announce it here first): move the log to `chars/{id}/log`, publish a small summary (name, look, level, XP, map position, Stars) for the party list and map, prune the feed.
  5. 2.11: service worker and installable app. Lazy-load `admin.js` and `lab.js` for the owner.
- **Collides with:** everyone, on data shape. That's why 1.13 is a freeze.

### C. Quests and board

- **Owns:** `board.js`, `creator.js`, `hero.js`, `quests/*` in the rules.
- **Queue:**
  1. Edit a quest you made (rest of 1.12): name, steps, minutes. Progress on a chain must survive an edit; decide and test what happens when a step is removed.
  2. "Run it again" and templates for finished chains.
  3. 2.9: a first-run tour and a "How it works" view (`addView`).
  4. "Good next quest" line on the board.
- **Parked:** 3.4 in-app quest planning (parked, see Decided).
- **Collides with:** A on board rows.

### D. World and travel

- **Owns:** `travel.js`, `travel.css`, `town.js`, `town.css`, `map.js`, `mapart.js`, a new `places.js` (content keyed by place id).
- **Queue:**
  1. 2.8 route planning: shortest path by AP over places the hero may enter, in `travel-rules.js` with tests; `state.map.route` as a queue; arriving starts the next leg; "Turn back" clears the route.
  2. 2.6 things to do at landmarks and camps: one interaction per place in `places.js`, each reusing an existing mini-game or reward.
  3. 3.8 retire the canvas map styles (or keep one as a low-memory option).
  4. 3.2 story quests, after 2.6.
- **Collides with:** G, through the Map editor's output; E, through `shopExtra`.

### E. Combat, items and stats

- **Owns:** `combat.js`, `combat.css`, `battle.js`, `shop.js`, `craft.js`, `craft.css`.
- **Queue:**
  1. 2.1 crafting: a `FORGE` list in `shop.js` (output, materials, gold fee, town tier); `craft-rules.js` with `canForge()` and `forge()`; a Forge section in the Blacksmith through `shopExtra('smith', ...)`; undo through `withUndo`; lab buttons for materials.
  2. Bestiary: wins per monster in `state.bestiary`, a card on the Character tab, a title for all of them. Recorded through `afterAward` or in `victory()`.
  3. Family word lists for Word forge and riddles (`adminCard`, stored in `meta/settings`).
  4. 2.4 balance pass, then 3.6 stats with effects. Both need Josh first. Stars already keep real rewards away from battle gold, so this is about game feel now, not fairness.
- **Collides with:** D on `town.js` (only through `shopExtra`).

### F. Family and social

- **Owns:** `family.js`, `family.css`, `house.js`, `house.css`, `feed/*`, `house/*` and raid documents in the rules.
- **Queue:**
  1. 2.5 streaks: current and best streak from `state.days`, in `family-rules.js` with tests. For a kid character show only "days this week" and the best streak; never show a streak as lost.
  2. 2.7 feed reactions: three fixed reactions stored as a map on the feed line. Needs a rules change: today `feed` allows create only, so add an update that may touch the reactions field and nothing else.
  3. Weekly family summary on Mondays.
  4. 2.2 shared household board (after A's step 4 and B's 1.13): `house/{questId}` with who did it and when. A chore can be claimed again the same day by anyone (decided), so the Complete button stays and the row adds "Last done today by ... (2 times today)". A grown-up may set a daily limit on a single chore, off by default. A kid's Stars for a repeat still go through the chore check from step 4.
  5. 3.1 family boss raids, after 2.2.

### G. Art pipeline and Map editor

- **Owns:** `art-src/`, `editor.js`, `editor.css`, the art data in `look.js`, `world.js`, `roads.js`, `build-map.yml`.
- **Queue:** 3.7 art pipeline in one command (atlases, `HERO_ART` / `BATTLE_ART` as JSON, a `WORLD_S` check); further Map editor stages as Josh asks.

### H. Real-life content (new)

Josh asked for the professions to hold real family content. Nobody owned this.

- **Owns:** `recipes.js`, `recipes.css`, `reading.js`, `recipes/*` in the rules.
- **Queue:**
  1. Cooking recipe book: a `recipes` collection (real name, fantasy name, flavour text, servings, ingredients, steps, difficulty, which steps a young helper can do, an icon). A Recipes view (`addView`). "Cook it" opens the quest modal and pays Cooking XP and skill through `award()` with the recipe's difficulty, so the skill-up colours work unchanged. Helper steps let a kid character earn from the same cook.
  2. Fantasy text helper: the "copy a prompt for Claude, paste the result back" pattern already in `creator.js`, pointed at a recipe.
  3. Library card: a shelf of finished books and a reading history in `reading.js`.
  4. Later: a songbook for Bardcraft; cooked dishes as small in-game items (talk to E first).
- **Collides with:** C, lightly, on the quest modal.

## Order

1. **Merge step 4** (A).
2. **Stage 0:** S1, then S2 (B alone; about a day). A can keep working inside `treasure.js`.
3. **Wave 1, four streams:** A (kid mode), E (crafting), H (recipe book), F (streaks, reactions). These are the features Josh has asked for by name, and each sits in its own module. B carries on with 1.7 and 1.10.
4. **Wave 2:** C (edit quests, onboarding), D (routes, landmarks), G (art pipeline), as wave 1 streams finish.
5. **Freeze:** B's 1.13.
6. **Wave 3:** 2.2 shared board, 3.1 raids, 3.2 story quests, 3.6 stats with effects.

Four streams at once is the limit. The bottleneck is Josh: each stream asks him questions, he tries each feature, and he publishes the rules.

## Decisions for Josh

Open. Ask them one at a time; record the answer here.

1. **Balance pass** (2.4): which of the changes in the roadmap he wants.

Decided:

- The rules are published automatically when a PR merges (2026-12-15). Josh's one-time setup: in the Firebase console, Project settings > Service accounts > Generate new private key; then in the GitHub repo, Settings > Secrets and variables > Actions > New repository secret named `FIREBASE_SERVICE_ACCOUNT`, with the whole key file as its value. Stage 0 (S1) adds the workflow.
- The kid gets her own login: her own email on the family list, on her own device (confirmed 2026-12-15; it was already step 6 of the kid reward loop). The parent PIN in step 5 still matters for a shared tablet.
- Recipe book: everyone on the family list can add a recipe and edit their own; only grown-ups delete (2026-12-15). Rules for `recipes/*`: create if `allowed()` with your own `uid`; update by the maker or an owner; delete by an owner. Version 1 uses an icon, no photos.
- Shared board: a household chore can be claimed more than once a day, by anyone; a kitchen sometimes needs cleaning twice (2026-12-15). The board shows who last did it and how many times today. Optional per-chore daily limit, off by default.
- Cloud Functions are parked until the rest of Phase 2 is in (2026-12-15). That parks 3.4 in-app quest planning and 3.5 step import; both need Firebase's paid Blaze plan. The copy-and-paste planner and the iPhone Shortcut stay as they are. Don't add a `functions/` folder before then.
- Real rewards are bought with Stars, a separate currency earned only from real-life quests (built in steps 1 to 3).

## Pull request checklist

- [ ] Checks pass (`format`, `lint`, `test`; `test:rules` if the rules changed)
- [ ] Tests for any new rules file
- [ ] A Test lab control for the feature
- [ ] Looked at on a phone-width screen (390 px) and by keyboard
- [ ] New state key registered with `stateDefaults()` and `state.v` bumped
- [ ] Unfinished work is behind a flag
- [ ] PR text lists: shared files touched, rules changes, anything Josh must do or decide

## Status

| Stream | State | Branch / PR |
|---|---|---|
| A. Kid rewards | Step 4 chore checks waiting to merge | `claude/project-thread-swz80q` |
| B. Platform | Split done (PR 26). Next: S1, S2 | `claude/project-thread-ffsl0c` |
| C. Quests and board | Not started (wave 2) | |
| D. World and travel | Not started (wave 2) | |
| E. Combat, items, stats | Not started (wave 1, after S2) | |
| F. Family and social | Not started (wave 1, after S2) | |
| G. Art and Map editor | Not started (wave 2) | |
| H. Real-life content | Not started (wave 1, after S2) | |
