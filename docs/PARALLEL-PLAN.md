# Parallel workstreams plan

How work on Home Quests is split so several Claude sessions can work at once with few merge conflicts. Read this before starting a feature. Update your own row in the Status table when your stream starts, opens a PR or finishes.

Last updated: 2026-12-21 (evening), checked against `main` at `a891f63` (PR 203). Everything in waves 1 to 3 and the platform items is built behind switches; "What's left" below is the whole remaining list. The roadmap pass of that morning was reviewed a second time the same day and re-ordered (see "Order"). Reconciled with the feature plans:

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

Checked against `main` at `09ba09b` on 2026-12-21 (PR 200). `STATE_V` is 25. The game has 75 switches, all off by default; `docs/PLAYTEST.md` lists them with what each needs. Built since the 2026-12-19 pass: the home's H4, the plant shelf (N1, N2) and the My plants page, Cloudclimb Tower, the rune board, the card table, quest types as tabs, Quest boards, good-day dailies, Stars by size and the 10 Star daily cap, Treasure repriced, difficulty settings and the slower year curve, the first weapon pick, Make your hero, the storybook, seasons, real-life stats, grown-up Treasure. Merged later on 2026-12-21, after the pass began: the XP and AP lean (PR 186, `lean`), tower chests opened by hand (188), routines that fold open to tick (189, `boardticks`), rune board elements by class level (190), the Armoury stat sheet (191), quests together and the reward record (192, `together`, `rewards`), the rewards table on a finished quest (194, `recap`), weakness symbols in fights (195), town shops in groups (196, `shopsigns`) and the lasting record of requests that fixes repeated Star payouts (197), what each material makes (198 and 201, `matuse`), gold for family card games (199), the "do this next" card (200, `dofirst`) and a shorter Gear page with a Profile tab (203).

| Area | State |
|---|---|
| Phase 0; Phase 1 except 1.13 | Done. 1.7 behind `fastdraw`, 1.10 behind `offline` (SDK 13.5.1), 1.12's editing half behind `questedit` |
| 1.13 slim the character document | **Parked by Josh** (2026-12-17). See finding 5 below |
| Phase 2 | Built, each behind its switch, except **2.17 family pot** (never started). 2.1 was replaced by `ECONOMY.md` |
| Phase 3 | Built: 3.2 story, 3.3 seasons (plan 31), 3.10 (as the kid Knight path in plan 28), 3.11 thank-yous, 3.12 the home, 3.1 raids (plan 52), 3.9 chore monsters (plan 67). Not built: 3.7 art pipeline, 3.8 canvas map styles. Parked: 3.4, 3.5 (Cloud Functions). 3.6 closed by the balance pass |
| Economy (`ECONOMY.md`) | G0 to G3c built (`gather`, `craft`, `gearstats`, `sets`). G4 requirements built (`needs`, plan 63). G5 built: tools, the ferry, stat gems (`tools`, `ferry`, `gems`, plan 68) |
| Pets (`PETS.md`) | P0 to P6 all built (`pets`) |
| Battles | Class battles (plan C1, `classes`) with their art wired. Cloudclimb Tower (plan 40, `tower`): 100 floors, a Guardian every fifth, Guardian trophies open Epic armour. The rune board (plan 50, `runes`): a puzzle fight with Tough and Elite ranks. A Battle screen (`battlehub`). Admin picks each hero's games |
| Map | 28 places live. Art V1 to V7 and V11, bridges, seed 2, gathering spots on the new places, fog per place (`placefog`), find-my-hero arrow, full-screen toggle, sharp zoom. Open: V8 to V10 |
| Real-life half | Built: Treasure Shop (repriced for 10 Stars a day, plan 42), goals, wishes, grown-up rewards and Treasure, level gifts, library card, reading by the minute, recipe book with cook mode and shopping list, lessons (math, spelling, reading), routines and own routines, good-day dailies, songbook, thank-yous, printables, chore library, Quest boards, grown-up checks per skill, Stars by size (`starsize`), the daily Star cap (`starcap`), daily pace, the storybook, real-life stats |
| Parents | Built: quest editing, Quest boards (one screen for a hero's quests), parent tools, shared household board, weekly summary, Admin reset with toggles and for every hero, intro tour, Admin Features in groups, difficulty per hero (Easy, Normal, Hard) |
| The home (stream J, plan 23) | **Built** behind `home` (H1 to H4 in PRs 133 and 146, H5 on 2026-12-21). The plant shelf (plan 39, `nursery`): N1 and N2 built with the My plants page; **N3 open** |
| Pixel Lab art | Fourteen passes delivered and wired. Open: the raid bosses and the family pot (asked 2026-12-21, `docs/ART-REQUESTS-COMBAT.md` section 7); stand-ins cover them |
| Firestore rules publish (`rules.yml`) | **Publishes for real since 2026-12-21** (the service account secret and its two roles are set). A rules change goes live when its PR merges; earlier green runs had skipped the publish |
| Played by the family | **Only a little.** A group quest and some tower fights have been done for real; nothing has met a full week of play. That first group quest found that helpers were paid nothing (fixed in PR 192). Otherwise checked by unit tests, the all-switches smoke test and simulated playthroughs run by hand |

Flags are listed as shipped (off by default). Josh may have switched some on in Admin; the repo can't see that.

## What's left

The whole remaining list as of 2026-12-21, in Josh's order of that evening: first two steps that make the rest safe and clear, then two lanes side by side.

### Before the lanes

| # | What | Plan | Notes |
|---|---|---|---|
| S1 | ~~Requests pay their Stars once~~ | plan 57 | **Done (PR 197).** Old approvals could pay again on every load once a hero had more than 200 answered requests |
| S2 | **Robots that play the real screens on high-risk PRs** | **Done** ([plan 61](plans/61-robot-players.md)) | A simulated kid and a simulated grown-up play three weeks in the running game, with every switch on, as the `play` job of `checks.yml` (`npm run play`, `tests/play/`). Josh, 2026-12-21: only on high-risk changes, not on every PR. They check what unit tests can't: Stars counted a second way, errors, dead buttons, save size, and that every kind of play still happens |
| S3 | ~~Her first screen: one "do this next" card~~ | plan 59 | **Done (PR 200)**, behind `dofirst`. One big card with her next quest and Read to me, with slim lines for savings and the streak. The raid adds its own slim line there |

### Family lane: things the family does together

| # | What | Plan | Notes |
|---|---|---|---|
| F0 | ~~The home, H5, and the Star follow-ups~~ | `docs/plans/23-home.md`, `docs/plans/49-star-cap.md` | **Done (2026-12-21).** The pet at home and visits from the Family list (PR 206). A finished book and a doubled chore pay their Stars once, and a kid sees when the cap has turned a Star into XP and gold (plan 49, "Paid once") |
| F1 | ~~Raids, R1: the shared bar~~ | `docs/plans/52-family-raids.md` | **Built**, behind `raid` (`STATE_V` 26, new `raids` rule). What the build changed is in the plan, "R1 as built" |
| F2 | ~~One shared celebration~~ | [plan 62](plans/62-celebration.md) | **Built**, behind `cheer`. A big win calls `emit('cheer', {size: 'win', head, sub, pic})`; R2 uses that for the finishing battle |
| F3 | ~~Raids, R4: the trophy~~ | `docs/plans/52-family-raids.md` | **Built**: R2 (the finishing battle), R3 (the family pot, switch `pot`, `STATE_V` 27, new `pot` rule) and R4 (the home trophy and titles). Only the bosses' own pictures are left, when Pixel Lab delivers them |
| F4 | ~~Chore monsters (3.9)~~ | [plan 67](plans/67-chore-monsters.md) | **Built**, behind `chmon` (`STATE_V` 28, new `chmons` rule). Made on Quest boards; Stars outside the daily cap, inside a weekly number for each hero |
| F5 | ~~"Quest together" button~~ | [plan 70](plans/70-quest-together.md) | **Built**, behind `questpal` (needs `together`). Who is in town comes from each hero's save, as on the town page; the card table's `tables` only knows who is sitting at a table |

### Game lane: depth in the adventure

| # | What | Plan | Notes |
|---|---|---|---|
| G-1 | **G4 requirements** | [plan 63](plans/63-requirements.md) | **Done** (switch `needs`). The numbers for places and spots go live with the place list: Actions > Build map > Run workflow, list ticked |
| G-2 | **Ranks everywhere, then Legendary** | [plan 64](plans/64-ranks-legendary.md) | **Done** (switches `ranks`, `legendary`). One feat opens one armour set (Josh, 2026-12-21) |
| G-3 | ~~G5 tools, the ferry, stat gems~~ | [plan 68](plans/68-tools-ferry-gems.md) | **Built** (switches `tools`, `ferry`, `gems`) |
| G-4 | **The plant shelf, N3** | `docs/plans/39-plant-nursery.md` | Plant book rewards, a bloomed plant in the home, planters, the Heartwood tree. Any time; touches only the nursery and home files |
| G-5 | **The map in 3D** | [plan 66](plans/66-map-3d.md) | Josh, 2026-12-21, after a 3D test of the home valley: 3D land first, then 3D places, one region at a time, with a still overworld picture. Behind `map3d`. Starts with Emberhollow Vale (M1) |

### Tidy lane: fills a gap when a lane is waiting on Josh

| # | What | Notes |
|---|---|---|
| T1 | **Art pipeline in one command (3.7), with the canvas map styles retired (3.8)** | One small build. `mapart.js` and Admin's map style picker still carry the three old palettes; the art scripts have grown to about a dozen (`atlas.py`, `sets.py`, `droop.py` and more), each run by hand |
| T2 | ~~Map V8 to V10 and the editor's publish preview~~ | **On hold** (Josh, 2026-12-21): the Map editor and the painted map wait while the map goes 3D (G-5, plan 66) |
| T3 | **Armour drawn on the hero** | The style is settled: the heroes stay as they are (Josh, 2026-12-21, after seeing three lo-fi samples). 216 armour layers are asked for in `docs/ART-REQUESTS-GEAR.md` section 4, a first batch of 12 to check before the rest. Code follows the art |

### Parked

- **1.13 slim the character document** (Josh, 2026-12-17 and again 2026-12-19). The save is now at version 25.
- **3.4 and 3.5** (Cloud Functions, Blaze plan).
- **Generator stages 2 and 3**; **her own account on her own device**.

### After the family plays

One tuning PR per area from what was seen (numbers in `settingDefaults()`, wording, anything a kid got stuck on). Already noted for it: tier 3 Fine weapons stay Epic, `installable` needs `offline`, art is cached only as seen, level gifts unlock on hero level, home recipe prices, whether the year pace holds once `lean`, `starsize` and `starcap` are all on.

### What the pass found (2026-12-21)

1. **The raid plan was sized for a game that has changed.** It counted a hit as "the XP the quest paid" and sized the boss for about 90 XP a day. Since then: each hero has a difficulty (a kid on Easy is paid 150%, a grown-up on Hard 75%), the curve runs to 105,000 XP, a regular kid was measured at about 230 XP a day, the lean (merged since, off by default) halves what Dailies pay, and past the Star cap a daily pays extra XP. Left alone, a kid would out-hit a grown-up for the same chore and every hero would reach the daily hit cap by lunchtime. Fixed in the plan, then corrected by the second review (finding 11).
2. **"Elite" now means three things, and Epic is no longer waiting for it.** `ECONOMY.md` says an elite is a region's big monster whose trophy upgrades armour to Epic. Cloudclimb Tower shipped that upgrade another way: Guardian trophies from floor 30 (`sets-rules.js` `IMPROVE`). The rune board has its own ranks (Normal, Tough, Elite: an Elite is a tower Guardian "and bosses when they come"), used in rune fights only; the same monster in a mini-game fight is a plain one. The tower also calls a lone monster above floor 60 an elite, which is only 30% more health. So the old item is smaller and different: make rank one rule for every fight and the map, decide whether a region elite is a second way to the Epic trophy, and define Legendary (the code waits for "a long real-life achievement").
3. **The raid's finishing battle has more than one battle to be.** The plan said "the normal mini-game battle". Admin now picks each hero's games (mini-games or the rune board), there is a Battle screen, and the rune board already has a rank made for bosses. The plan now says: the finishing battle uses the hero's own game, the boss is an Elite, and it shows on the Battle screen while it waits.
4. **The pot's three Stars a win are out of step with the prices.** `raidPot` 3 was set when a kid earned about 6.5 Stars a day. Treasure is now priced for 10 a day (a weekly treat 35, a fortnightly one 70, a monthly one 150). At 3 a week a movie-night pot would take most of a year without gifts. The raid's Stars are a special event, so by Josh's rule of 2026-12-21 they sit outside the daily cap; that part fits. Josh chose 5 Stars for each hero who wins their finishing battle (2026-12-21).
5. **Two plans were numbered 34** (family raids and grown-up Treasure). Raids is now `52-family-raids.md`; grown-up Treasure, already built, keeps 34.
6. **Quest together and the card table want the same thing**: knowing which family heroes are in the same town right now, on their own devices. The card table built it (`tables`, plan 51). Quest together should sit on that, so it needs no presence design of its own. Since then most of it shipped another way (PR 192), and only a small add-on is left (F5).
7. **The armour trial was drawn before the lo-fi direction.** Settled the same day: the heroes keep their style, so armour matches them. See T3.
8. **Two things were missing from the list:** the plant shelf's N3 and the three Star follow-ups. Both are added above.
9. **The stack of unplayed systems is the biggest risk left, and it is growing.** 75 switches, save version 25, about twenty systems since the last pass, many marked "first pass" or "prototype". Josh's order stands (finish the game, then play). Within it, the protection is robots that play simulated weeks with every switch on (S2), and every new number kept in Admin. Still parked alongside this: 1.13, and folding settled switches into the base game.
10. **This file had drifted again**: it said H4 was open, that class battle art was not wired, that the rules publish worked (it had been skipping the publish until the secret was set on 2026-12-21). Fixed in this pass, along with stale rows in the art index.
11. **Second review, the same evening: three holes in the raid's damage.** (a) The plan said the Star cap's extra XP doesn't hit, but `award()` adds it before it sets `ctx.baseXp`, so it would have. Potions and gear bonuses are in that number too, which broke the plan's own rule that gold can't buy damage. (b) A quest done together (PR 192) is paid to each helper through `award()`, so one quest would have hit once per helper. (c) A helper is paid when they next open the game, which can be the week after, so an old quest could hit a new boss. All three are fixed in plan 52.
12. **The safety net the plan leaned on did not work with every switch on.** Fixed by S2. That is why it comes before the lanes.
13. **The lanes share more than `combat.js`.** Of the 11 merges between PR 185 and PR 197, `board.js` was changed by 5, `feature-groups.js` by 5, `core.js` by 4, `rules.js` by 3. Plan numbers 56, 58 and 60 were each picked by two threads on the same day. See "Rules between the lanes".

## Read this first: traps

1. **New save keys.** S1 made `mergeState()` keep keys it doesn't know and made a client stop saving when the save's `state.v` is newer than its own. That protects only clients that have S1. Every new key still needs `stateDefaults()` and a bump of `state.v` (see ground rules).
2. **`world.js` and `roads.js` are written by a machine.** The Map editor's publish (`build-map.yml`) copies `world.js` from the `map-publish` branch over `main` and regenerates `roads.js` and the map art. A hand edit to either file in a PR is lost at the next publish. Place ids can also disappear when Josh edits the map. New places, roads, place levels and gathering spots are entered by Josh in the editor, from a list you give him. If the editor lacks a field you need, add the field to `editor.js` (stream G's file; a few lines, say so in the PR).
3. **Rules and site go live a minute or two apart**, and phones keep old code open. A `firestore.rules` change must work with both the old and the new site: add, don't tighten.
4. **`core.js` and the feature modules import each other in a circle.** It works because nothing uses another module's exports while the files are first loading. Use other modules' exports only inside functions and `init()`.
5. **Saves use `runTransaction`**, which fails without a network. Turning on the offline cache (1.10) will not make saves queue on its own.
6. **None of the plans has been played.** Every number in `PETS.md` and `ECONOMY.md` is a starting value and belongs in `settingDefaults()`.
7. **Pixel Lab can't be reached from a cloud thread** (the proxy refuses it). Art is never drawn by a coding thread: write the request into an art request doc (see ground rules) and use a stand-in until it lands.
8. **The deploy can flake** ("no artifact github-pages"). The workflow retries once (PR 50). If it still fails, start a fresh run from Actions; "re-run failed jobs" fails with "multiple artifacts".
9. **The switches interact** (67 of them; `docs/PLAYTEST.md` lists what each needs). `pets` moves Family off the tab bar; `kid` hides More. Test a new screen with every flag on and as a kid hero, since that is how it will be played.

### Names already taken

Two plans reaching for the same name is the commonest quiet conflict. Check here before adding a state key, a collection, a module or a flag, and add your row.

| Name | Kind | Owner | What |
|---|---|---|---|
| `recipes` | Firestore collection, `recipes.js` | H | The real family cook book |
| `state.craft` | State key | E | Crafting: `known` (earned crafting recipes; `ECONOMY.md` calls this `state.recipes`, use `state.craft.known` instead), anything else crafting saves |
| `menu-rules.js`, `menu.js`, `menu.css`, switch `onemenu`, `.menurow`, `.mtiles`, `.mn` | Modules, switch, classes | B | The menu (plan 74): a new screen needs a line in `ROWS` or `MORE` |
| `CRAFT` | Data in `shop.js` | E | Crafting recipe list with workshop type (`ECONOMY.md`'s generalised `FORGE`) |
| `state.mats` | State key (exists) | D | The pack: gathered materials, monster drops and (G2) refined goods. G1 kept this key rather than add `state.pack`; the limit comes from the worn bag (`equip.pack`) and Strength |
| `q` (on a quest marker), `qmXp`, `qmGold` | `world.js` field, settings | D | The real quest a marker points at (a quest id), and the caps on a marker's arrival bonus |
| `state.map.keep`, `state.map.gprog` | Keys in `state.map` | D | Keep gathering: the place id ('' when off) and AP put toward the next unit |
| `gather` (on a place), `lv` (on a place) | `world.js` fields | D | A gathering spot `{mat, ap}` (`{mat: ''}` turns a default spot off) and the level a place needs. Set in the Map editor; defaults in `gather-rules.js` |
| `GATHER_SLOTS`, `SHOPS.*.gather` | Data in `shop.js` | D | The pack slot, shown in shops only while `flag('gather')` is on |
| `state.inv`, `state.equip` | State keys (exist) | E | Gear (G3a, `gear-rules.js`): `inv` holds catalogue ids and pieces of their own `{uid, id, r, ilvl}`; `equip` has nine slots (`armor` became `chest`, moved by `mergeState()`, `STATE_V` 2) and holds an id or a uid |
| `needs` | Switch, `needs.js` | D, E (plan 63) | What places, spots and monsters ask for. `needCheck(req)`, `needHtml`, `needTxt`, `needShort`; `needPct` in `meta/settings` |
| `req` (on a place, in its `gather`, on a monster spot) | `world.js` field | D (plan 63) | A requirement for `meets()`. Set in the Map editor or by `needs` and `gather` lines in `docs/MAP-PLACES.md`. Monsters' own are `MONSTER_REQ` in `req-rules.js` |
| `ranks` | Switch, `rank-rules.js`, `combat.js` | E (plan 64) | Tough and Elite in mini-game fights, the regions' Elites (`ELITES`). `eliteDays`, `eliteTrophies` in `meta/settings`. A foe may carry its own `rank` and name `n` (the raid's boss will) |
| `state.map.elite` | Key in `state.map` | E (plan 64) | `{region: game day its Elite was last beaten}` |
| `legendary`, `state.craft.feats`, `feat` (on a character) | Switch, key in `state.craft`, character field | E (plan 64) | The feats used, and the feat Admin picked `{k, n}` (`feats-rules.js`) |
| `armoury` | View | E | Reached from the Character tab, no nav link |
| `state.pets` | State key | I | See `PETS.md` "Data" |
| `state.asked`, `state.bought` | State keys (`STATE_V` 24) | A (plan 57) | Requests this hero has settled and Treasure it has bought (`asks-rules.js`). `state.asksDone` is the old list, only read now |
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
| `questtabs`, `hq-qlayout` | Flag, localStorage key | Quests (plan 45) | Quest types as tabs, one type open at a time; `hq-qlayout` is this device's layout, `side` (rail on the right, default) or `top` (chips). The open tab is kept for the visit only |
| `dofirst`, `kidnext.js`, `.kntop` / `.kn*` | Flag, module, CSS | Kid board (plan 59) | The "Do this next" card. A slim line beside it is a `.knline` added to `aside` in `topHtml()` (`kid.js`); the family raid's line goes there |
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
| `home` (switch), `home.js`, `home.css`, `home-rules.js`, `state.home`, `art/home/` | Reserved: switch, module, stylesheet, rules file, state key, art folder | J (plan 23) | Player housing: a home to buy, furnish and make bigger (`docs/plans/23-home.md`). Built through H4. **Not `house`:** `house.js`, `house/*` and `houseboard` are the shared Household board |
| `onRender(fn, {view})`, `onTick(fn)` | Plug-in points in `core.js` | B (plan 6) | A renderer names its screen; once-a-day work runs on hero load and day change (`docs/plans/06-render-per-view.md`) |
| `state.helped`, flag `kitchenhelp` | State key (v7), switch | H (plan L3) | The helper notes this hero has been paid for (`kitchenhelp.js`) |
| `state.songs`, `state.songDay`, `state.thanked`; collection `thanks`; flags `routines`, `songbook`, `thanks`, `printables` | State keys (v10), Firestore collection, switches | F, H (plan 24) | Songbook, thank-you tokens, routines, printables (`songbook*.js`, `thanks*.js`, `routines*.js`, `print*.js`) |
| `state.read`, flag `readtime` | State key (v11), switch | H (plan 25) | Reading by the minute: `bank` = minutes kept toward the next Star |
| `state.lessons`, flag `lessons` | State key (v12), switch | H (plan 26) | Where a hero is on each subject's ladder (`lessons*.js`) |
| `state.paths`, flag `paths`, `paths-data.js`, `paths-rules.js`, `paths.js` | State key (v13), switch, modules | plan 28 | `{ [class or profession]: { ch, done } }`. Class paths also need `classes` |
| `state.favs`, flag `chorelib`, `chorelib*.js` | State key (v14), switch, modules | C (plan 29) | Favourite quests and library chores |
| `checkProfs` | Key in `meta/settings` | A | The skills whose Stars wait for a grown-up's check for a kid hero (`needsCheck()` in `rules.js`); every skill when unset |
| `questkit`, `pace`, `kidsplit`, `stylist`, `weeksum`, `cookmode`, `shoplist`, `offline`, `installable`, `levelgifts`, `dailyoff`, `templates`, `nextquest`, `tour`, `houseboard` | Switches | plans 27, 30, 18 to 20, 22, L1, L2 and the kid board | What each does is in `docs/PLAYTEST.md` |
| `state.book`, `state.fest`, `state.home`; switches `storybook`, `livemap`, `seasons`, `home` | State keys (v15, v16, v17), switches | plans B1, 31, 23 | The storybook's chapters; festivals `{ [festival id + year]: { done, kept } }`; the home (steps bought, furniture owned and where it stands) |
| `raid` (switch), `raids` (collection), `state.raid` (v26), `raid-rules.js`, `raid.js`, `raid.css`, `raidLine()`, `.rd*`; `joined` on `award()` | Built | F (plan 52) | Family boss raids, steps R1 and R2 (`openRaid()` in `combat.js`, `data-raidfight`, `raid` on `battleWin`). `joined` marks the pay for a quest someone else finished |
| `chmon` (switch), `chmons` (collection), `state.chmon` (v28), `chmonWeek`, `chmonWeeks` (settings), `chmon-rules.js`, `chmon.js`, `chmon.css`, `chmonLine()`, `chmonCard()`, `.cm*`; `afterPay()` in `core.js` | Built | F (plan 67) | Chore monsters |
| `playtime` (switch), `state.map.play`, `playMin`, `playDay` (settings), `playtime-rules.js`, `playtime.js`, `playtime.css`, `playLine()`, `.play*` | Built | F (plan 75) | The active play timer for kids' heroes |
| `cheer` (switch, event), `cheer.js`, `cheer-rules.js`, `cheer.css`, `#cheer`, `.ch*` | Built | F (plan 62) | The shared celebration. `hq-mgsound` (localStorage) is the one sound switch for the device |
| `pot` (switch), `pot` (collection), `state.pot` (v27), `pot-rules.js`, `pot.js`, `pot.css`, `potWin()`, `potWaits()`, `.pot*` | Built | F (plan 52) | The family pot, step R3. Its picture is `art/icons/starpot.png`; `pot.png` is the kitchen's cooking pot |
| `map3d` (switch), `map3d.js`, `map3d-*.js`, `art/map3d/`, `art-src/build3d.py`, `hq-map3dfps` (device key) | Built | D | The map in 3D (plan 66), steps M1 and M2, and M4 as far as Whisperwood: Emberhollow Vale, Whisperwood, the whole map's regions, signposts, Hearthstead's shop buildings |
| `villages` (switch), `villages.js`, `VILLAGES` (shop.js) | Built | D | Main towns with all seven workshops, villages with one ([plan 69](plans/69-towns-villages.md), step V1) |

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
  3. **Map review M2 to M6:** the list is written (`MAP-PLACES.md`, with the editor's list import). **Done:** the 28 places are on the live map. **Open, unblocked:** move the gathering spots to the new places (Deepvein Mine, Gullwing Sands, Windmill Row, Glasswalk, Stargazer's Rest) and place the delivered `gather_*` sprites in `build.py`.
  - **Map quest markers. Done:** the arrival bonus is capped at 120 XP and 25 gold (settings `qmXp`, `qmGold`; higher values clamped when read, `qmReward()` in `travel-rules.js`), and a marker can point at a real quest (`q` on the marker, picked in the Map editor). The marker card offers to take the quest or shows it on the board.
  4. **Economy G2, town part:** town specialities and the workshop sheets in `town.js`, together with E's crafting.
  5. 2.8 route planning: shortest path by AP over places the hero may enter (`meets()`), in `travel-rules.js` with tests; `state.map.route` as a queue; arriving starts the next leg; "Turn back" clears the route.
  6. 2.6 things to do at landmarks and camps: one interaction per place in `places.js`, each reusing an existing mini-game or reward.
  7. **Map review M7:** fog lifts per place (with G for the `build.py` fog step). **Open, unblocked** now the place list is on the map.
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
  7. **Economy G4, monster and recipe part**, then **G5**: tools and their slot, the ferry (with D), stat gems. **Both built** (plans 63 and 68).
- **Replaced:** 2.1 crafting as a Forge section in the Blacksmith (now G2). 3.6 stats with effects is mostly covered by G3b and the pets' stat abilities; the rest was closed with the balance pass (see Decisions).
- **Collides with:** D on `town.js` and `shop.js`; I on the Stable entry in `SHOPS`; C on the Character tab.

### F. Family and social

- **Owns:** `family.js`, `family.css`, `house.js`, `house.css`, `family-rules.js`, `feed/*`, `house/*` and raid documents in the rules.
- **Queue:**
  1. 2.5 active days: **built** behind `activedays` (plan 8f; `activeDays` in `rules.js`, `days.js`). A kid's hero sees this week, total active days and the best week, never days in a row. 
  2. 2.7 feed reactions: **built** behind `reactions` (plan 17): three fixed reactions stored as a map on the feed line; the rules gained an update that may touch the reactions field and nothing else. The Bond point for the person reacted to waits for 1.13.
  3. Weekly family summary on Mondays. **Built** behind `weeksum` (plan L1).
  4. **Built** behind `houseboard` (plan 22; 1.13 parked by Josh). 2.2 shared household board (after B's 1.13): `house/{questId}` with who did it and when. A chore can be claimed again the same day by anyone (decided), so the Complete button stays and the row adds "Last done today by ... (2 times today)". A grown-up may set a daily limit on a single chore, off by default. A kid's Stars for a repeat still go through the chore check from step 4.
  5. 3.1 family boss raids, after 2.2. **Not built.** Draft plan: `docs/plans/52-family-raids.md`; build after the home. One shared raid document, so it does not wait for 1.13.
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

### J. Home (built; the plant shelf N3 open)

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

**Done:** Stage 0; waves 1, 2, 2b and 3; the platform items except 1.13; the 2026-12-19 list through the home's H4 (art wiring, gathering spots, fog per place, H1 to H4); the lean; the Star fix (PR 197); her first screen (PR 200).

**What remains** is the list in "What's left". Josh chose two lanes side by side (2026-12-21), and that evening the order below with the full version of each new step.

1. **The Star fix** (S1). **Done (PR 197).**
2. **Robots that play the real screens** (S2). **Done** (plan 61), on high-risk PRs only.
3. **Her first screen: the "do this next" card** (S3). **Done (PR 200).**
4. **Both lanes start.**
   - **Family lane:** H5 and the Star follow-ups; raids R1; the shared celebration; raids R2 to R4 with the family pot; chore monsters; the small "Quest together" prompt.
   - **Game lane:** G4; ranks everywhere and Legendary; G5. The plant shelf's N3 any time.
5. **Tidy lane**, when a lane waits on Josh: the art pipeline with the canvas map styles, V8 to V10, and armour on the hero once its first pictures arrive.

Why this order: the robots come first because every later step leans on them. Her first screen comes before raids because raids add to it. Raids are the only goal the family reaches together, so they lead their lane. The celebration comes before the raid's finishing battle so it is built once and used there. G4 leads the game lane because map elites and G5 both stand on it.

**Rules between the lanes**

- **Plan numbers are reserved before the work starts**, in the "Reserved" rows of `docs/plans/README.md`. A thread that needs a new number adds its row in its first commit and opens its draft PR straight away. Taken now: 61 the robots, 62 the celebration, 63 G4.
- **Save versions follow merge order.** Raids R1 took 26. Write the expected number in the draft PR, then check `rules.js` on `main` again just before merging: if another PR took it, move up by one.
- **`combat.js` has one holder at a time.** R1 has no battle, so the game lane does G4's monster part first; then R2 goes in.
- **`core.js`, `board.js`, `kid.js`, `rules.js` and `feature-groups.js` are shared.** Keep changes there to a few lines, name them in the PR, and merge `main` in before asking for the merge. If both lanes need a real change to one of them, the PR opened first goes first.
- **High-risk PRs keep the robots green** with every switch on. High risk is payouts (Stars, XP, gold), the save, and what happens on a new day or week; the `play` job works it out by itself ([plan 61](plans/61-robot-players.md)). For anything else you are unsure about, or a big change to a screen, add the label `simulate`.

**Playtest** comes when Josh chooses; nothing above blocks it, and every item stays behind a switch so it can land before or after. Each area then does one tuning PR from what was seen.

### Goals

How to tell the plan is working. Proposed by the review; Josh sets them.

- **By the end of wave 2:** the in-game loop closes: AP is spent on travel, gathering and fights; materials become gear and meals at workshops; a pet can be found, stabled and given an ability. A kid can sign in by herself.
- **By the end of wave 3:** a kid can wish for a reward and propose a goal of her own, and a parent can price, approve and edit all of it without leaving the app. Each grown-up has a shelf of real rewards of their own.
- **Playtest:** in a normal week she finishes real-life quests on at least 5 days, and time in the game is roughly matched by real-life effort. Josh's read of the log decides; nothing in the code enforces it beyond AP.
- **Standing:** no in-game feature pays Stars without Josh's OK; no real-life quest is ever gated; `main` stays deployable with every flag off or on.

## Waiting on Josh

Nothing here blocks a coding thread today.

| What | Where | Unblocks |
|---|---|---|
| Run the first batch of 12 armour pictures in the Pixel Lab session | `docs/ART-REQUESTS-GEAR.md` section 4 | The fit check, then the other 204 (T3) |
| Turn on and try `starsize`, `starcap` and `lean`, then Admin > Treasure Shop > "Update starter treasures" | Admin | The new Star numbers on the live shelves |
| Close PR 42 | GitHub | Nothing; it is a stale edit to the Status table |

Done since the last review: the 28 places are on the map, the bridge art is delivered and wired, and the rules publish has run green.

## Decisions

### Open

None.

Ask new ones one at a time, each with a best easy pick and a best long-term pick; record the answer here.

### Decided

- **The order, second look** (2026-12-21, evening): the Star fix, then robots that play the real screens on every PR, then her first screen, then both lanes, with the celebration before the raid's final battle. Josh picked the full version of each: robots in the checks, one "do this next" card that reads aloud, one shared celebration. "Quest together" shrinks to a small add-on. The six calls below stand.
- **Armour on the hero** (2026-12-21): the heroes keep today's art. Josh first chose to settle the hero style before any armour, then saw three lo-fi samples that evening and preferred the current heroes. Armour layers are drawn to match them (`docs/ART-REQUESTS-GEAR.md` section 4).
- **The weekly limit on chore monster Stars** (2026-12-22): a weekly Star budget for each hero, 15 to start, a number for each hero in Admin. One big job or a few small ones share it.
- **Travel costs half** (2026-12-23): a trip costs half its trail's length in AP, to the nearest tenth (`TRAVEL_COST` in `map.js`), and so does the ferry. `world.js` keeps the full lengths, so AP costs written in the map docs before this date are trail lengths.
- **What a chore monster pays** (2026-12-21): Stars, outside the daily cap. Beating one is a special quest, so its Stars are not counted in the 10 a day. One live monster per hero, and the grown-up who makes it sets its Stars. The weekly limit is the next line. This is a Star source with Josh's OK; the chores that hurt the monster keep paying their own Stars under the cap as usual. For F4's plan.
- **What Legendary asks for** (2026-12-21): a year-sized real-life feat. Each Legendary step needs one big real-life achievement that a grown-up picks for that hero in Admin, such as 100 active days, 25 finished books or a finished class path. No in-game trophy opens it. Planned with "ranks everywhere" in the game lane; the plan sets the list of feats (each read from the save, like the home's keepsakes), the default for a kid and for a grown-up, and what else the step costs. It gates gear only, never a real-life quest.
- **Where Epic armour comes from** (2026-12-21): the tower and region elites both. Each region gets one Elite monster on the map whose trophy counts for the Epic step the same as a tower Guardian's, so a hero who prefers the map has a way that runs through travel and AP. Part of "ranks everywhere" in the game lane, after G4; its plan sets where each elite stands, what it asks for (`req`, an average item level) and how often its trophy drops. Stand-in art: the region's monster with the `rank_elite` badge.
- **What a raid win pays the family pot** (2026-12-21): 5 Stars for each hero who wins their finishing battle (`raidPot` 5, an Admin number), in place of 3 a boss. A family of three adds 15 a week. Set against Treasure priced for 10 Stars a day.
- **How what's left runs** (2026-12-21): two lanes side by side. A family lane (the home's H5, raids and the family pot, chore monsters, the "Quest together" add-on) and a game lane (G4, ranks and Legendary, G5), with the tidy items filling gaps. The rules between the lanes are in "Order".
- **1.13 stays parked** (2026-12-19) until real play shows slow loads on a phone. Raids do not wait for it.
- **How often a raid boss comes** (2026-12-19): a new one every week.
- **What a raid win pays** (2026-12-19): in-game loot plus Stars into a family pot (2.17, built with the raid; switch `pot`, collection `pot`). A new source of Stars, with Josh's OK; they reach only the pot, never a hero's own count.
- **What wears the raid boss down** (2026-12-19): real life, then a finishing battle. Only real-life quests drain the shared bar; when it is empty each hero who helped gets one battle to finish it and take their loot.
- **Raids** (2026-12-19): plan now, build after the home. Draft plan: `docs/plans/52-family-raids.md`, with its own open calls. Names reserved: switch `raid`, collection `raids`, `state.raid`, `raid-rules.js`, `raid.js`, `raid.css`.
- **The never-started ideas all stay** (2026-12-19): family pot (2.17), seasons (3.3), chore monsters (3.9), Quest together, the art pipeline in one command (3.7) and retiring the canvas map styles (3.8) stay on the roadmap as later items. Each needs a plan before a build.
- **More keepsakes for the home** (2026-12-19, stream J): lessons, paths, the songbook, routines and reading time each give one keepsake line, for a big milestone only. The list is in `docs/plans/23-home.md` ("More keepsakes"); nine new pictures are asked for in `docs/ART-REQUESTS-HOME.md` section 4b. Part of H4.
- **Order of what's left** (2026-12-19): the home first (H1 to H3); a second thread alongside wires the delivered art, then moves the gathering spots and does fog per place. The rest follows as in "Order".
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
- **Economy** (details in `ECONOMY.md`): resources only from gathering spots, gathered by spending AP; no pack limit (removed 2026-12-22), no town storage; town specialities; gear adds stats, capped at half the real-life part; requirements gate in-game content only, never real-life quests; AP to the nearest tenth; rarity Normal to Legendary; item levels; top gear crafted only, from recipes earned in substantial quests; cloth, leather and metal sets per region, four armour slots, upgraded by crafting; gear has its own inventory and screen; no gathering skills; armour shows as icons and outfit colours first, with room for full armour art after a Pixel Lab trial.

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
| A. Kid rewards | Queue done: kid mode, sign-in, Treasure tab, grown-up rewards, wishes, goals, level gifts, grown-up checks per skill, daily pace, kid board in parts. Next: nothing queued | |
| B. Platform | 1.7, 1.10, 2.11 built behind switches. 1.13 parked by Josh. The robots are in the checks (S2, plan 61) | |
| C. Quests and board | Queue done: quest editing, templates, tour (rebuilt, PR 128), next quest, easy quest making (plan 27), chore library (plan 29), quest types with the lean, quest tabs, Quest boards, board ticks, the rewards table, the "do this next" card. Next: nothing queued | |
| D. World, travel, gathering | G0 to G2, routes, landmarks, story, quest markers, spots on the new places, fog per place built; what places and spots ask for (plan 63) built; 28 places live. Next: nothing queued | |
| E. Combat, items, gear, crafting | G2 to G3c, class battles, bestiary, word lists, the tower, the rune board, the Battle screen built. G4 requirements (plan 63) built. Next: ranks in every fight and on the map, Legendary, G5 | |
| F. Family and social | Active days, reactions, weekly summary, shared board, thank-yous, the card table (prototype), quests together, the reward record built. Next: raids R1 (plan 52), the shared celebration (plan 62), raids R2 to R4 with the pot, chore monsters (plan 67) and the "Quest together" button (plan 70) built | |
| G. Art and Map editor | Map art, bridges, seed 2 done; fourteen art passes delivered and wired. Next: the art pipeline in one command with the canvas map styles retired; V8 to V10 | |
| H. Real-life content | Library card, reading minutes, recipe book with cook mode, shopping list and helper reward, lessons, songbook, routines, printables built. Next: nothing queued | |
| I. Pets | P0 to P6 done, trick strips wired. The pet at home came with H5 | |
| J. Home | Built behind `home`, H5 included; plant shelf N1, N2 and My plants built (`nursery`). Next: N3 | |
| Paths (plan 28) | Built behind `paths` | |

Finished threads' branches are gone. A new thread for a stream claims its row with its branch and draft PR.
