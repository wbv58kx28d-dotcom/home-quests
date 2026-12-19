# Home Quests: review and roadmap

> Written on 2026-12-14 against commit `d55b5b2`, before `app.js` was split into modules. The item numbers (0.1, 1.7, 2.1...) are what `docs/PARALLEL-PLAN.md` refers to. The `file:line` references point at the old single-file `app.js` and no longer match; much of Phase 0 and Phase 1 is already done. For what is done and what is open, see "Where things stand" in `docs/PARALLEL-PLAN.md`.
>
> **Review of 2026-12-16:** Phases 0 and 1 are done except 1.7, 1.10, 1.13 and the editing half of 1.12. Of Phase 2: 2.12, 2.13 (savings goal), 2.3 (as chore checks) and 2.15 (kid mode, behind a flag) are built; 2.1 was replaced by `docs/ECONOMY.md`; 2.4 is decided but not built. Not started: 2.2, 2.5 to 2.11, 2.14, 2.16 to 2.19 and all of Phase 3. The kid guardrails in 5.6 still hold; the daily battle cap there was replaced by the 1 AP fight cost. The next waves and goals are in "Order" in `docs/PARALLEL-PLAN.md`.
>
> **2026-12-18:** 2.18 (printables), the rest of 2.19 (the Bardcraft songbook and the Hearthkeeping routines) and 3.11 (thank-you tokens) are built behind the switches `printables`, `songbook`, `routines` and `thanks` (`docs/plans/24-real-life-bridges.md`).
>
> **2026-12-19:** every Phase 0, 1 and 2 item is built except 1.13 (parked by Josh) and 2.17 (family pot, never started). Of Phase 3: 3.2, 3.10 (as the kid Knight path, `docs/plans/28-paths.md`) and 3.11 are built; 3.3 was built the same day as seasons and festivals (`docs/plans/31-seasons-weather.md`); 3.1, 3.7, 3.8 and 3.9 are not; 3.4 and 3.5 are parked; 3.12 (the home) has H1 to H3 built (PR 133). The full remaining list is "What's left" in `docs/PARALLEL-PLAN.md`.

Reviewed at commit `d55b5b2` (merge of PR #12, "Map: shallows, river water and cliffs"). The clone is shallow, so only that one commit of history was visible.

Method: I read every source file in full (`index.html`, `app.js`, `battle.js`, `data.js`, `look.js`, `map.js`, `mapart.js`, `shop.js`, `config.js`, both READMEs), skimmed `style.css`, `roads.js` and the art folders, and syntax-checked copies of the JS with Node. I did not run the game: it needs a Firebase sign-in on the allow list. Everything below is from reading the code, so the bugs are "will happen given this code path", not "observed in a browser".

---

## 1. Executive summary

**What it is.** A family habit tracker dressed as an RPG. Real-life activity (chores, workouts, reading, music practice, family time) is logged as quests that pay XP, gold and Action Points. Those feed a game layer: levels, six stats, six professions with skill caps and rank trials, a painted world map with AP-based travel, towns with shops, wandering monsters, and battles fought through eight mini-games. It is a no-build static site on GitHub Pages, with Firebase Auth and Firestore for sign-in and saves, and an email allow list for the family.

**Overall health.** The game layer is far more complete and polished than the repo size suggests: undo on every completion, an owner-only test lab with a movable clock, careful map gestures, a real art pipeline. The weak spots are the save model, a handful of reward bugs, and maintainability. All state for a character is one Firestore document that every client overwrites whole, with no conflict check. The code is about 180 KB of very dense, global-scope JavaScript with no tests, no lint and no build, and the Firestore security rules are not in the repo.

**The owner's stated goal (added after the first pass).** A main purpose of the game is to motivate a 7-year-old to set her own goals as quests, aimed at things she wants: toys, experiences, iPad time. Effort such as reading should convert into those real rewards. The game as built does not do this yet. The only real-world hook is the self-set "Real-life rewards" list at level milestones (`app.js:160, 252, 316`), gold only buys in-game items, and nothing in the UI is sized for a young reader. Section 5 designs the missing pieces, and the priorities below now reflect that goal.

**Top 5 priorities**

1. **Stop saves from overwriting each other.** A stale tab, a second device, a shared no-login character, or the admin edit dialog can each silently erase progress (B1, B2). This matters more once the balance being erased buys real things, and a child's character is the most likely one to be a shared no-login character.
2. **Fix the reward bugs that can wreck a character's numbers.** Uncapped book pages, the party bonus mismatch, and the fragile boss detection (B3, B4, B6).
3. **Put the Firestore rules and a small test suite in the repo.** The rules are the only access control and currently cannot be reviewed; the pure game maths is easy to test.
4. **Build the real-reward loop for the child's character.** A parent-run Treasure Shop, a currency that only real effort earns, savings goals, parent confirmation, and a kid mode (section 5.1 to 5.3; roadmap 1.15, 1.16, 2.12 to 2.15).
5. **Close the advertised loops and lighten the phone experience.** Materials have no use, journeys cannot be cancelled, quests cannot be abandoned or edited, the household board is not shared, about 4 MB of map art loads on every visit, and the phone layout is top-heavy.

---

## 2. Current state snapshot

### Core loop
Pick a quest on the board → open its modal, tick objectives, optionally name who joined → `award()` pays XP, stat XP, profession skill, gold (1 per 5 XP) and AP → AP moves the hero along a road or fills the pool → arriving discovers places → towns sell gear, spells and perks that raise XP and AP percentages → monsters near you lose HP from quests and steps, or are finished in a mini-game battle for loot.

### Systems inventory

| System | What exists | Where |
|---|---|---|
| Sign-in | Google popup (redirect fallback), email + password with verification, allow list in `meta/allow`, first user becomes owner | `app.js:60-127` |
| Characters | One doc per character in `chars`; characters with no email are playable by anyone via "Playing as" | `app.js:38-49, 128, 379` |
| Levels and titles | Level n needs 100·n XP; 6 level titles, 5 achievement titles | `app.js:18-19, 250`; `data.js:55` |
| Stats | STR, END, FLX, INT, CRE, CHA; 1 point per 150 stat XP; radar chart. END raises Road quest AP, STR raises the AP pool | `app.js:152, 245-249, 450-451` |
| Professions | Bardcraft, Tinkering, Cooking, Hearthkeeping, Lore, Fellowship; skill 1 to 100, caps at 25/50/75/100 lifted by rank trials; skill-up colours compare step difficulty to skill | `data.js:3-12`; `app.js:20, 153, 224-234, 303` |
| Daily quests | Daily walk (Iron Path users), Dishes, Road quest while travelling, custom dailies; reset hour set by admin; weekly cache at 5 active days | `app.js:184-194, 291-297` |
| Iron Path | Opt-in workout plan: 4 chapters × 7-session circuits, full exercise lists with cues, chapter bosses, endless tiers | `data.js:14-35`; `app.js:166-169, 196-202, 286-290` |
| Quest chains | 13 starter quests, custom quests in Firestore (`quests`), scopes me / offer / household, types chain / once / repeat / daily, boss steps, party flag | `data.js:38-52`; `app.js:203-220, 298-302, 331-355` |
| Quest Creator | Step editor; owner-only "copy a planning prompt for Claude, paste the JSON back" | `app.js:331-355` |
| Reading | Add books, log pages (3 XP per page), finishing is a boss | `app.js:221-223, 305-307, 315` |
| Rested bonus | 2× XP on the first quest after 3 days away | `app.js:142-144` |
| Rewards | Self-set real-life treats at level milestones | `app.js:160, 252, 316` |
| World map | 7 regions gated by level, 14 places, 17 roads; 4000×2560 painted map with fog images, pan / pinch / wheel zoom; three older canvas styles still selectable | `map.js`; `mapart.js`; `app.js:440-613` |
| Travel | AP from steps, quest minutes, pages, Road quest; daily quest-AP cap; pool of 20 + STR bonus; discovery XP | `app.js:444-485` |
| Steps | Manual entry, or an iPhone Shortcut that opens `#steps-N` | `app.js:478-485, 543-553, 618` |
| Towns and shops | 6 towns in 3 tiers; Blacksmith, Outfitter (also sells looks early), Mage Tower (one spell a day), Trainer's Hall (perks) | `shop.js`; `app.js:622-669` |
| Monsters | 16 monsters across 7 regions, up to 3 at once, leave after 3 days, each weak to steps, quests or battle; drop materials, sometimes an item | `battle.js:4-24`; `app.js:674-698` |
| Battles | Hero HP from level and END; one mini-game per round from a shuffled bag; streak damage; Calm focus heals | `app.js:699-749` |
| Mini-games | Number duel, Rune lock, Memory pairs, Word forge, Path puzzle, Rhythm strike, Calm focus, Lore riddle; easy / medium / hard | `battle.js:26-224` |
| Looks | 3 races × 2 builds, 9 slots, level unlocks, recoloured in the browser from a masked atlas; animated battle strips | `look.js` |
| Family | Party list sorted by XP, live feed (last 40), other heroes drawn on the map | `app.js:263-265, 507` |
| Admin | Characters, allow list, invite text, game settings, quest scope / retire / delete, hide starter quests | `app.js:381-438` |
| Test lab | Throwaway hero in localStorage, clock jumps, cheats, arcade with win/loss tally, hero preview, save inspector | `app.js:751-878` |

### Art and assets
- `art/` is 5.5 MB: `world.webp` 2.2 MB (4000×2560, lossless), seven fog PNGs at about 300 KB each (500×320), hero atlases 75 KB and 153 KB, 10 town scenes, 7 battle backdrops, 16 monsters, 40 icons, 9 mini-game sprites.
- `art-src/` is 5.8 MB and well documented: Pixel Lab sources, Python build scripts (`build.py` paints the world and writes `roads.js` and the fog images), job id files, cached intermediates.
- Data cross-checks pass: every road has a painted path, every place has a landmark box, every monster has a valid region, every weapon has battle art.

---

## 3. Findings

Severity: **High** = can lose or corrupt progress, **Med** = wrong rewards or a broken flow, **Low** = cosmetic or rare.

### 3.1 Bugs and risks

| # | Sev | Where | Problem |
|---|---|---|---|
| B1 | High | `app.js:52-55, 117-121` | **Last write wins on the whole character.** `save()` sends the entire in-memory `state` with `updateDoc`. The `chars` listener refreshes the `chars` map but only reloads `state` when `adminRev` rises. So a tab that has been open since morning still holds the morning state, and its next save erases whatever another device did since. The iPhone step Shortcut makes this likely: it opens `#steps-N` in a possibly stale phone tab, which logs steps and saves over the desktop's quests. No-login characters, which the design invites several people to play, hit the same problem. |
| B2 | High | `app.js:394, 405-411` | **Admin edit writes back a stale copy.** `adminEdit` captures `c=chars[id]` when the dialog opens. Snapshots replace `chars` with new objects, so `c` never updates. "Save changes" always writes `state: merge(c.state)`, even when only the name or look changed, and bumps `adminRev`, which makes the player's client load that old state. Anything the player did while the dialog was open is lost. |
| B3 | Med | `app.js:276, 306` | **Book pages are not capped for XP.** `b.read` is clamped to the book length but XP is `pages × 3` on the raw input. Typing 2000 instead of 20 on a 300-page book pays 6,000 XP plus the finish bonus, and the daily AP too. |
| B4 | Med | `app.js:213, 218, 268, 273-276` | **Party bonus is inconsistent.** Board rows quote XP with `party:q.party`, but the modal only applies the bonus when a companion is chosen, and `openQuest` never uses its `party` argument. Party quests therefore pay less than the board shows unless the player picks someone. The label also hard-codes "+25% XP" although the rate is `settings.partyPct` plus perks and spells. |
| B5 | Med | `app.js:52, 128, 137, 379` | **Saves in the last half second can be dropped.** Saving is debounced 500 ms. Switching character, an admin-triggered reload and starting test mode all `clearTimeout(saveT)` without flushing, and nothing flushes on `pagehide` (only the feed queue does). Complete a quest and close the tab straight away and the feed line posts but the XP may not. |
| B6 | Med | `app.js:147` | **Boss boosts are detected by matching log text.** `/^Boss defeated|: reached /` runs on the message. A normal step named something like "Email: reached out to the plumber" gets shield and Iron Will bonuses; any wording change breaks real bosses. |
| B7 | Med | `app.js:116-123` | **Unvalidated Firestore data can blank the board for everyone.** `render()` assumes each quest has a known `prof` and a `steps` array (`PROF[q.prof].c`, `q.steps.length`, `spr(q.prof)`). One malformed quest document throws inside the snapshot callback and the UI stops updating for the whole family. The three collection listeners also have no error callback, so a permission error (for example after being removed from the allow list) fails silently. |
| B8 | Med | `app.js:98-102` | **Any failure reading the allow list shows "not invited".** A network error or Firestore outage gets the same screen as a real denial. |
| B9 | Med | `app.js:223, 194, 555` | **Background re-renders wipe typing.** Every save by any family member triggers a full `render()` on every client. The map panel, admin settings and name field guard against this; the "Add a book" form and the walk-goal input do not, so half-typed text disappears. The open iPhone instructions `<details>` also snaps shut. |
| B10 | Low | `app.js:467-471` | **No way to cancel a journey.** Once `map.to` is set, every other road says "Finish your current journey first". A mistaken 15 AP trip to the Sky Citadel is several days of being stuck. |
| B11 | Low | `app.js:618, 485` | **Shortcut steps go to whichever character was last selected** on that phone, which may be a shared no-login character rather than the phone owner's. |
| B12 | Low | `app.js:149` | Early Riser uses `new Date().getHours() < 9`, so a quest at 1 AM counts as early, and it ignores the test lab clock. |
| B13 | Low | `app.js:290` | `ROMAN[state.iron.tier-1]` is unclamped in the toast: from tier 9 it reads "Iron Path undefined begins". Other uses clamp to VIII. |
| B14 | Low | `data.js:15-20`; `app.js:168` | `PHASES` has seven entries but chapters only use indices 0, 2, 4, 6. The odd entries (apparently the second week of each chapter) are never reached, so circuit 2 repeats circuit 1's prescription. |
| B15 | Low | `battle.js:136-137, 143` | `mgSoundOn()` reads `localStorage` outside any `try`. Where storage is blocked, Rhythm strike throws while drawing, `done` never fires and the battle hangs until the player flees. Everywhere else storage access is wrapped. More generally a thrown error in any mini-game stalls the battle. |
| B16 | Low | `app.js:264, 19` | `titleFor(m.level)` throws if a character doc lacks `level` or has 0, which would break the Family tab. |
| B17 | Low | `app.js:747, 690` | Level requirements are checked when buying but not when equipping from the pack, so dropped items bypass them. May be intended as a lucky find; decide and say so. |
| B18 | Low | `index.html` | No favicon, web app manifest or touch icon: a 404 on every load and a blank icon when added to a phone home screen. |
| B19 | Low | repo | Three `.pyc` files are tracked under `art-src/**/__pycache__/` although `.gitignore` lists the folder. |
| R1 | Risk | `README.md` | **Security rules live only in the Firebase console.** They are the entire access model (allow list, owner powers, who may write which character) and cannot be reviewed, diffed or restored from the repo. The client also trusts every value it reads. |
| R2 | Risk | deploy | **No cache busting.** Seven classic scripts and a module load by bare filename. After a deploy a browser can pair a cached `data.js` with a new `app.js` and crash on a missing global. |
| R3 | Risk | deploy | `art-src/` (sources, scripts, job id files) is published with the site. I found no secrets in it (`pl.py` reads the token from the environment), but it doubles the published size for no benefit to players. |
| R4 | Risk | `app.js:3-5` | Firebase SDK pinned at 10.12.2 from the CDN, with no offline persistence. Offline, the status sits on "Saving…" and the write is lost if the tab closes. |

### 3.2 Code quality and architecture

- **Density.** `app.js` is 878 lines but 106 KB; many lines run several hundred characters with one-letter names (`D`, `P`, `m`, `L`, `h`). It reads like minified code and makes review and diffing hard. A formatter alone would help a lot.
- **Everything is global.** Seven classic scripts define globals that the `app.js` module depends on by load order. There are real name traps: `look.js:76` defines a global `shift()` (colour maths) while `app.js:12` defines a module-level `shift()` (reset hour); `data.js:37` has global `S`, `mapart.js:3` has global `T`, and `app.js` reuses both as local names.
- **One render for everything.** `render()` rebuilds all nine views, including the hidden map SVG, look pickers and lab, on every action and every remote snapshot. It also mutates and saves state as a side effect (`spawnEncounters()` at `app.js:172`, the daily reset at `:186`).
- **Twelve document-level click listeners** each test every click. A single dispatcher keyed on `data-action` would be simpler to follow.
- **Magic numbers repeated.** Boss XP 150 appears at `app.js:144, 202, 219, 229, 307`. The 150 stat divisor is recomputed at `:180` and `:245` even though `statPts()` exists at `:674`. `lvlFrom(state.xp).l` and `myLevel()` are used interchangeably.
- **Leftovers.** `COLORS` in `data.js:54` is unused. `STARTER_OFFER` is an alias of `STARTER_OFFER_ALL` (`app.js:41-42`). `hq-mapstyle` is read from localStorage (`:489, :525`) but nothing writes it. `.swatches` CSS has no markup. The three canvas map styles and their 14×12 landmark grids in `mapart.js` are legacy now that the painted map is the default.
- **Function names as data.** `MG_NAMES` is keyed on `g.name` (`app.js:755, 806, 871`), which would break under any minifier.
- **No tests, lint, types or CI.** The pure functions (`lvlFrom`, `quote`, `color`, `merge`, `earnAP`, `encHit`, the mini-game generators) are very testable once they can be imported.
- **Good practice worth keeping.** Consistent `esc()` on user text, `textContent` for toasts, two-click confirms on destructive admin actions, a versioned `merge()` with migrations, the test lab, pointer-capture handling on the map with a comment explaining why.

### 3.3 UX

- **Phone layout.** The hero band (portrait, XP bar, six stat tiles) sits above every view, then a sticky nav that becomes a 4-column grid of nine links, so three rows. On a phone the quest list starts far down and the nav permanently covers a slice of the screen.
- **The status line is overloaded**: "into / need XP to level · total · gold · AP" in one string (`app.js:177`).
- **No abandon, edit or history for quests.** Accepted offers cannot be dropped. Makers can only retire a quest, not fix a typo or a step. Finished chains vanish with no completed list, and a starter chain such as "Learn a song: ocarina" cannot be run again for a second song.
- **Books** cannot be removed or edited, and finished ones disappear instead of going to a shelf.
- **Toasts carry too much.** A single completion can chain XP, skill, region bonus, boosts, gold, monster damage, AP and arrival into one line that disappears in 3 to 7 seconds. Loot and level-ups deserve a moment of their own.
- **Battles ignore where you are.** Any listed monster can be fought from anywhere, so the map position only matters for spawning.
- **The "Challenge" selector changes difficulty but not rewards**, so easy is always the best choice.
- **Earned rewards** cannot be marked as claimed or removed, and an adult cannot set a reward for a child's character.
- **Built-in dailies are not configurable.** "Hide starter quests" covers `STARTER` only; "Dishes" shows for everyone.
- **First run** drops a new player on the Character tab with a toast. There is no short explanation of quests, AP or the map.

### 3.4 Game design, content and balance

- **The household board is not shared.** Scope `house` only controls visibility. Progress lives in each character's `state.prog` and `state.reps`, so two people can both claim "Clean the kitchen" today, and a household chain is really a separate copy per person.
- **Repeatables have no cooldown and nothing is verified.** That suits adults on the honour system. For children's characters there is no approval step.
- **Screen play competes with real activity.** A wolf fight is about four mini-games for roughly 40 XP plus gold and loot; a 25-minute walk pays 50 XP. In later regions one fight pays 120+ XP. Losing or fleeing costs nothing. With up to three monsters a day, battles can out-earn chores.
- **Second Wind** (800 gold, level 12) doubles XP on every quest all day, every day. It outclasses every other spell, which give +15% to one profession.
- **Item drops undercut the shops.** Each win has a 20% chance of any unowned item up to region level + 4 (`app.js:690`). In the Ironcrag that includes the greatsword (1,200 gold) and Hearthfire amulet (1,500).
- **Materials have no sink.** Seven materials accumulate; the Character tab says they are "for crafting", which does not exist.
- **Boss XP is flat 150**, so a boss step longer than 75 minutes pays less than an ordinary step of the same length.
- **Pacing.** Level n needs 50·n·(n−1) XP in total: level 8 is 2,800, level 12 is 6,600, level 18 is 15,300, level 25 is 30,000. At 100 to 200 XP a day, the Ashen Wastes are three to five months away and Starfall Peaks six months or more. Content between is thin: 14 places, 16 monsters, titles stop at level 20, look unlocks at 15. Everything in every shop costs about 14,800 gold, roughly 74,000 XP, or level 39.
- **Landmarks and camps do nothing after discovery.** Only towns have an interior. The Sky Citadel is described as "the end of every great journey" but arriving is the same 120 XP as any landmark.
- **Stats are mostly cosmetic.** FLX, INT, CRE and CHA have no mechanical effect.
- **Streaks.** `state.days` already records active days but only feeds the weekly cache.

**Findings that matter once gold buys real things**

- **Screen play pays gold faster than real effort.** `award()` pays 1 gold per 5 XP whatever the source (`app.js:150`), and a win adds bonus gold on top (`:691`). One wolf fight, about a minute of mini-games, pays 14 gold (8 from its 40 XP plus 6 bonus). A 30-minute chore pays 12. A Frost Wyvern pays 57. If gold buys iPad time, the best way to earn screen time is more screen time.
- **Gold also comes from non-effort sources**: discoveries (`:476`), the weekly cache (`:297`), arriving anywhere, and the admin's XP adjustment does not pay gold at all (`:405-406`), so there is no clean way for a parent to hand out a bonus.
- **There is exactly one grown-up.** `isOwner` is true only for the single `allow.owner` email (`app.js:99`). A second parent cannot see the Admin tab, approve anything or create characters.
- **A child playing on the owner's sign-in has the owner's powers.** A no-login character is played through "Playing as" (`app.js:43, 176, 379`), and the Admin and Test lab tabs stay visible because they follow the signed-in user, not the character. Any approval or reward shop needs a grown-up gate in that situation.
- **The party list is an XP leaderboard** (`app.js:263`) that ranks a 7-year-old against adults doing 25-minute workouts.
- **The Quest Creator is all text and numbers** (minutes, difficulty 1 to 100), and anything created goes live at once (`app.js:338-347`). A child cannot realistically propose her own goal with it.
- **Nothing punishes a missed day today**, which is right for a child and worth protecting: the weekly cache needs 5 of 7 days (`app.js:189-193`), the rested bonus welcomes a player back (`:142`), and losing a battle costs nothing.

### 3.5 Performance

- **Map art loads on every visit.** `<img id="mapImg" src="art/world.webp">` (`index.html:52`) has no lazy loading and sits in a hidden section, which browsers still fetch: 2.2 MB down and about 41 MB decoded (4000×2560×4). A new player also loads six fog PNGs (about 1.8 MB) because `mapLayer()` builds the SVG even when the Map tab is closed.
- **Full re-render per snapshot.** Each save produces two `chars` snapshots (local, then server timestamp) on the writer and one or more on every other client, each a full `render()`. Each character doc carries its whole state including a 300-entry log, so every client downloads everyone's full save on every change.
- **Hero recolouring** runs per pixel in JavaScript and caches data URLs per look. The Appearance picker draws a 40 px hero for every option, on every render.
- **Fonts.** Two Google Fonts families block first paint on a third-party request; Jersey 10 is already self-hosted.
- **The feed collection grows without bound**; only the newest 40 are read.

### 3.6 Accessibility and mobile

- **Dialogs.** The quest modal (`#ov`), town and battle overlays have no `role="dialog"` or `aria-modal`, no focus trap and no focus return. Only the shop sheet has a dialog role.
- **Toasts are silent to screen readers** (`#toast` has no `aria-live`), yet they carry every reward message and the Undo button, which lasts 7 seconds.
- **The map is pointer-only.** Places and monsters are SVG groups with no tab stop. The "Roads from" list and the monsters card are a workable keyboard path for travel and fights; viewing a distant town is not reachable.
- **Skill-up colour is colour-only** (orange / yellow / green / gray dots with a `title`, which touch users never see).
- **Timed mini-games** have no pause or extended-time option beyond the difficulty select. Reduced motion is respected for the idle animation and several effects, which is good.
- **Nav** has no `aria-current`; switching views does not move focus or announce the change.
- **Good:** 44 px minimum buttons, visible focus rings, 16 px inputs (no iOS zoom), page zoom allowed, `touch-action` set on the map and drum, keyboard support in Rhythm strike and Calm focus.

---

## 4. Roadmap

Effort: **S** = under half a day, **M** = one to three days, **L** = a week or more.

### Phase 0: quick fixes (all small, no dependencies unless noted)

| # | What | Why | Effort |
|---|---|---|---|
| 0.1 | Clamp logged pages to the pages left in the book before computing XP and AP; cap the input's `max` | B3 | S |
| 0.2 | Admin edit: re-read `chars[id]` at save time and only write `state` when XP is actually adjusted | Removes most of B2 before the proper fix in 1.1 | S |
| 0.3 | Flush the pending save before `loadChar`, on character switch, on test-mode start, and on `pagehide` / `visibilitychange` | B5 | S |
| 0.4 | Pass `boss:true` into `award()` from the four boss call sites and delete the regex | B6 | S |
| 0.5 | Party bonus: preselect a companion requirement for party quests (or apply the bonus automatically), and build the label from `partyMul()` | B4 | S |
| 0.6 | Validate quests as they arrive from Firestore (known `prof`, non-empty `steps`, numeric fields) and skip bad ones; wrap `render()` in a try/catch that shows a "something broke, reload" banner; add error callbacks to the listeners | B7 | S |
| 0.7 | Tell a network failure apart from `permission-denied` on the allow-list read | B8 | S |
| 0.8 | Add "Turn back" to a journey: return to the origin and refund progress to the pool (perhaps minus 1 AP) | B10 | S |
| 0.9 | Guard `bookForm` and `walkGoal` against re-render while focused, the way the map panel already is; keep the `<details>` open state | B9 | S |
| 0.10 | Small ones: clamp `ROMAN` in the toast (B13); wrap `mgSoundOn()` in `try` and catch mini-game errors so a round is skipped rather than stalling (B15); default `level` in `titleFor` (B16); early-riser window from reset hour to 9 AM using `now()` (B12) | Cheap robustness | S |
| 0.11 | Add a favicon, touch icon, `manifest.json` and `theme-color` | B18; makes "Add to Home Screen" presentable on family phones | S |
| 0.12 | `git rm --cached` the three `.pyc` files | B19 | S |
| 0.13 | Lazy-load the map: set the image `src` and build the SVG layer only when the Map tab is first opened | Roughly 4 MB off first load for everyone who opens the board | S |
| 0.14 | Shortcut steps: credit the signed-in user's own character, or name the character in the toast | B11 | S |

### Phase 1: stability and refinement

| # | What | Why | Effort | Depends on |
|---|---|---|---|---|
| 1.1 | **Conflict-safe saves.** Keep a `rev` counter on each character. Save inside a Firestore transaction that checks the stored `rev` matches what this tab loaded; on mismatch, reload the server state, tell the player, and do not write. Also reload `state` when a snapshot shows a newer `rev` from another device and the tab has no unsaved changes. | The real fix for B1 and B2. It also makes shared no-login characters safe. | M | 0.3 |
| 1.2 | **Admin changes as grants.** Have the admin append to a small `grants` array (XP delta, reason) that the owning client applies and clears, instead of writing the player's state. | Admin can never clobber a live session | S | 1.1 |
| 1.3 | **Commit `firestore.rules`** (and `firebase.json` so `firebase deploy --only firestore:rules` works). Review them against the client: who may write `chars/*`, `quests/*`, `meta/*`, `feed/*`. | R1 | S | none |
| 1.4 | **Make the code importable and tested.** Convert the classic scripts to ES modules with explicit exports, starting with pure logic (`lvlFrom`, `quote`, `color`, `merge`, AP maths, encounter maths) in a `rules.js`. Add `node --test` cases, including `merge()` migrations and a "every mini-game generator runs 1,000 times without throwing" check. | Removes the global name traps; protects the reward maths during later balance work | M | none |
| 1.5 | **Format and lint.** Run Prettier once in its own commit, add ESLint with a small rule set, and a GitHub Action that runs lint and tests on pull requests. | Readable diffs; the project is already developed through PRs | S | 1.4 helps |
| 1.6 | **Split `app.js`** along its existing section comments: `auth`, `state/save`, `quests`, `map`, `town`, `battle-ui`, `admin`, `lab`. Lazy-import `lab` and `admin` for the owner only. | Maintainability; less code for non-owners | M | 1.4 |
| 1.7 | **Render per view.** Render only the visible view plus the header, and re-render on `hashchange`. Move `spawnEncounters()` and the daily reset out of `render()` into a `tick()` run at load, on focus and on day change. | Performance, and removes save-inside-render | M | 1.6 |
| 1.8 | **Phone layout.** Collapse the hero band to one compact row (portrait, level, XP bar) outside the Character tab; move stats to Character. Replace the three-row nav with a bottom tab bar of four or five items (Board, Map, Family, Character, More). Split the status line into separate XP, gold and AP chips. | The most-used screen on the most-used device | M | none |
| 1.9 | **Cache busting and deploy hygiene.** Add a version query to script and CSS URLs (a short step in a Pages workflow can stamp the commit hash). Publish only the site files so `art-src/` is not served, either by a workflow that uploads a filtered artifact or by moving sources to a separate branch. | R2, R3 | S | none |
| 1.10 | **Offline-tolerant saves.** Turn on Firestore's persistent local cache, show a clear "offline, will sync" state, and update the SDK to a current version. | R4 | S | 1.1 (conflict check must cope with queued writes) |
| 1.11 | **Dialog and announcement accessibility.** One shared dialog helper with role, label, focus trap and focus return for the quest modal, town, shop and battle. `aria-live="polite"` on the toast and a longer Undo window when a screen reader or keyboard is in use. `aria-current` on nav. A shape or letter inside the skill-up dots. | Section 3.6 | M | none |
| 1.12 | **Quest management.** Abandon an accepted quest, edit a quest you made (name, steps, minutes), a "Completed" list, "Run it again" for finished chains, remove or edit a book, a bookshelf of finished books. | Section 3.3 | M | none |
| 1.13 | **Slim the character document.** Move the log to a `chars/{id}/log` subcollection (or keep only the last 50 inline), and publish a small public summary (name, look, level, XP, map position) for the party list and map so clients are not downloading every full save on every change. Prune old feed entries. | Performance and Firestore read cost | M | 1.1, 1.3 |
| 1.14 | **Self-host the two Google Fonts** as woff2 with `font-display: swap`. | Faster first paint, no third-party request | S | none |
| 1.15 | **Parent role and grown-up gate.** Add a `parents` email list beside `owner` in `meta/allow` and replace most `isOwner` checks with `isParent` (keep allow-list and delete powers owner-only). Add a 4-digit grown-up PIN that is asked for before Admin, approvals and reward delivery whenever the active character is a child's. | Both parents can run the game; a child on a parent's sign-in cannot approve her own rewards (section 3.4). The PIN is a speed bump, not security, and should be described that way. | S | 1.3 |
| 1.16 | **Per-character settings.** A `cfg` object on the character doc, edited in the admin dialog (`app.js:394-403`): `kid` (kid mode), `approve` (completions need a nod), `challenge` (locks mini-game difficulty, replacing the free choice at `:706`), `battlesPerDay`, `quietHours`. | One home for every child control that later items need | S | 1.2 |

### Phase 2: new features (details in sections 5 and 6)

**Suggested build order**, given the owner's goal: 2.12 → 2.13 → 2.15 → 2.3 → 2.14 → 2.16 → 2.17, then the rest as interest dictates. 2.12 and 2.13 can ship before kid mode because a parent can sit with her at first.

| # | What | Why | Effort | Depends on |
|---|---|---|---|---|
| 2.1 | **Replaced by `docs/ECONOMY.md`** (gathering, workshops, gear; phases G0 to G5). Original idea: **Crafting at the Blacksmith.** Now also the place where cooked dishes become battle and travel supplies (section 5.4). | Materials already drop and the UI already promises it | M | 1.4 |
| 2.2 | **A truly shared household board** with claims, cooldowns and shared chain progress | Matches what the board says it is | M | 1.3, 1.13 |
| 2.3 | **Parent nod (approval) for chosen characters.** *Revised.* XP, gold and skill still land at once so the game responds immediately; only Stars (2.12) wait for a parent's tap. One "Waiting for a nod" card for the parent with Approve all. Details in 5.1. | Protects the real-world value without making a 7-year-old wait for her level-up | M | 1.15, 1.16, 2.12 |
| 2.4 | **Balance pass.** *Revised; much of it is now settled by `docs/ECONOMY.md`, see Decisions in `PARALLEL-PLAN.md`.* The in-game list in section 6 still applies. Add: Stars only from real effort (5.1), a per-character daily battle cap, and locked challenge for children. | With real rewards attached, the screen-play loop (section 3.4) becomes the main thing to get right | S to M | 1.4 (tests), 2.12 |
| 2.5 | **Streaks and a weekly family summary.** *Revised:* for kid-mode characters show total active days and "best week", never a streak that can break. | Uses data that is already recorded; see guardrails in 5.6 | S | none |
| 2.6 | **Things to do at landmarks and camps** | 8 of 14 places are empty after discovery | M | none |
| 2.7 | **Feed reactions** | Cheap social reward | S | 1.3 |
| 2.8 | **Route planning** | Multi-hop travel without re-opening the map at each stop | S | 0.8 |
| 2.9 | **Onboarding tour and a "How it works" page** | New family members currently learn by poking | S | 1.8 |
| 2.10 | **Admin control of built-in dailies; milestone gifts move into the reward catalog.** *Revised.* Per-character daily lists replace the hard-coded `DAILY` (`data.js:53`), so a child gets child-sized dailies (5.5). The old self-set "Real-life rewards" become catalog entries with an unlock level and no price, so a parent can set them for a child and they get the same "handed over" tracking (5.1). | Section 3.3 | S | 2.12 for the rewards half |
| 2.11 | **Installable app** with a service worker that caches the shell and art | Fast repeat loads on phones | M | 0.11, 1.9 |
| 2.12 | **Treasure Shop: real-world rewards bought with Stars.** Parent catalog, per-character stock, tickets, parent hand-over, limits and cooldowns (5.1). | The owner's main goal | M to L | 1.1, 1.3, 1.15 |
| 2.13 | **Savings goals and the wish list.** "Saving up for" with a progress bar in the header; a child adds a wish, a parent prices it (5.2). | Turns "I want that" into a visible target, which is the goal-setting habit the owner is after | S to M | 2.12 |
| 2.14 | **Cooking recipe book.** Real family recipes with fantasy names, cooked as quests, with helper steps for a child (5.4). | Owner request; gives Cooking real content instead of one starter chain | M | 1.3; 2.1 for dishes as items |
| 2.15 | **Kid mode.** Big picture tiles, short words, read-aloud, four-tab nav, simplified toasts (5.3). | A 7-year-old cannot use the current screens alone | M | 1.8, 1.16 |
| 2.16 | **Kid-proposed quests.** A picture-led "My goal" form creates a proposed quest; a parent approves it, sets minutes and difficulty, and can attach a prize (5.2). | She sets the goal, which is the point | S to M | 1.15, 2.12 |
| 2.17 | **Family pot.** Pooled Stars for shared experiences such as a park day or movie night (5.2). | Gives adults' effort somewhere to go and makes rewards cooperative | S | 2.12 |
| 2.18 | **Printable quest cards, certificates and reward coupons** (5.5). | Something to put on the fridge; works away from screens | S | none |
| 2.19 | **Real content for the other professions**: Bardcraft songbook, Lore library card, Hearthkeeping chore chart (5.5). | Same idea as the recipe book, for the other professions | M in total, each S | 1.12 for Lore |

### Phase 3: longer term

| # | What | Why | Effort | Depends on |
|---|---|---|---|---|
| 3.1 | **Family boss raids**: a weekly world boss whose HP is one shared Firestore document; everyone's quests and steps wear it down | The passive monster system already does this per person; the shared version is the natural co-op goal | L | 1.1, 1.3 |
| 3.2 | **Story quests**: a short chain per region ending at its landmark, with the Sky Citadel as a real finale | Gives the level gates and landmarks a purpose | L | 2.6 |
| 3.3 | **Seasons**: a monthly theme with its own title, look and monster reskins | Long-term retention without new systems | M | 2.1 |
| 3.4 | **Plan quests in-app**: replace copy-and-paste with a small Cloud Function that calls the Claude API and returns the step JSON | The prompt and parser already exist (`app.js:349-355`); needs a server-side key | M | 1.3 |
| 3.5 | **Step import without a Shortcut**: a tiny authenticated endpoint the Shortcut can POST to, so steps arrive without opening the site; an Android route (Health Connect via a helper app or Tasker) | Removes the stale-tab risk at the source and covers Android | L | 1.1 |
| 3.6 | **Stats with effects**: FLX for mini-game time, INT for riddle hints, CRE for crafting yield, CHA for party bonus | Makes the radar chart matter | M | 2.1, 2.4 |
| 3.7 | **Art pipeline in one command**: a `Makefile` or `build_all.py` that rebuilds atlases, writes `HERO_ART` / `BATTLE_ART` JSON to files the site imports (no more pasting into `look.js`), and checks that `WORLD_S` matches `build.py`'s `S` | Removes two manual sync steps documented in the READMEs | M | 1.4 |
| 3.8 | **Retire the canvas map styles**, or keep one as the low-memory option for old phones | 114 lines and three palettes to maintain; a lighter map is useful for weak devices | S | 0.13 |
| 3.9 | **Chore monsters**: a parent spawns a named monster tied to a real job ("The Messy Room Monster") that only that kind of quest can hurt (5.5) | Reuses the passive-damage system for a child-sized goal | S to M | 1.15 |
| 3.10 | **Squire's Path**: a child-sized movement plan in the Iron Path format (5.5) | Lets her train alongside a parent's Iron Path session | M | 1.16 |
| 3.11 | **Thank-you tokens**: each family member can give a small daily bonus to someone else (5.5) | Recognition from people other than the admin | S | 1.2, 2.12 |
| 3.12 | **A home of her own**: buy a cottage, fill it with furniture and decorations, make it bigger over the year (added 2026-12-17; sketch in `docs/plans/23-home.md`, stream J in `docs/PARALLEL-PLAN.md`) | A long-term use for gold and gathered materials, and a room that shows what she has done in real life | L | 2.1 (as `ECONOMY.md` G2), new art |

---

## 5. Design: real-life rewards, recipes and kid goals

These are the features the owner asked for after the first pass. They are designed against the current code, and each maps to roadmap items above.

### 5.1 Treasure Shop: real rewards for real effort (2.12, 2.3, 2.4, 2.10)

**The currency question first.** The request was for gold to buy real rewards. I recommend a second currency instead, called Stars here, and keeping gold for the in-game shops.

| Option | How it works | For | Against |
|---|---|---|---|
| A. One gold for everything | Real rewards are priced in gold; battles, discoveries and drops stop paying gold | Simplest to explain; no new number on screen | Every in-game purchase competes with iPad time, so a child will never buy a sword and the town shops go dead for her. All 16 item prices and the Phase 2 balance work become entangled with real-world prices. |
| **B. Stars beside gold (recommended)** | Real effort pays XP, gold and Stars. Game play pays XP, gold and loot but never Stars. Only Stars buy real rewards. | The screen-play loop from section 3.4 cannot touch real rewards. The existing economy is left alone. A parent prices rewards in a currency with one clear meaning: about one Star per few minutes of real effort. | One more currency. Needs an icon (the art pipeline can produce one in the existing icon style). |

How Stars are earned, in code terms: `award()` (`app.js:145`) gains a `real` flag. The call sites that represent real effort pass it: quest steps (`:302`), repeatables (`:299`), dailies and the Road quest (`:293, :296`), Iron Path (`:287, :289`), rank trials (`:304`), reading (`:307`) and logged steps (`:482`). Victories (`:692`), discoveries and arrivals (`:476`) and the weekly cache (`:297`) do not. Stars come from the base XP before the rested, gear, spell and region multipliers, at a rate set per character (`cfg.starRate`, default 1 Star per 5 base XP). Keeping multipliers out means a parent can reason about prices: 20 pages of reading is always 12 Stars, a 15-minute chore is always 6.

If the owner prefers option A, the minimum changes are: remove the bonus gold at `:691`, pay no gold when `prof` is null, cut drops as in the balance list, and accept that in-game shops and real rewards share a wallet.

**Catalog.** A new `rewards` collection, shaped like `quests` so the listener and render code can be copied (`app.js:116`):

| Field | Meaning |
|---|---|
| `n`, `kidText` | Name, and a short line in simple words ("30 minutes of iPad") |
| `pic` | One of the 40 existing icons, or a photo. Photos: shrink to 256 px in a canvas and store the data URL in the document (about 20 to 30 KB), which avoids adding Firebase Storage and its rules. |
| `price` | In Stars |
| `kind` | `ticket` (consumable, can be bought again), `once` (a toy; leaves the shelf when bought), `family` (bought from the family pot, 5.2), `gift` (free at `unlockLvl`; this replaces the old milestone rewards) |
| `for` | Character ids, or everyone. A parent's shelf and a child's shelf can be completely different. |
| `limit` | For example 2 per day or 5 per week; `cooldownH` for a wait between purchases |
| `minutes` | For screen-time tickets, so caps can add them up |
| `active`, `by` | Shelf on or off; who added it |

Parents manage it from a "Treasure Shop" card on the Admin tab. Two helpers make pricing sane:
- **Earning-rate hint.** The log already stores the time of each entry (`app.js:154`); once Stars are logged the same way, the price field can say "at her last two weeks' pace, about 9 days".
- **Starter shelf.** A one-tap set of examples to edit: 30 minutes of iPad (15 Stars), pick the movie (20), stay up 20 minutes late (25), a trip for ice cream (40), a small toy (300).

**Buying and handing over.** Buying is the existing `buy()` flow with its undo (`app.js:654-659`): Stars come off, a ticket goes into `state.tickets`, a log line is written. A ticket is then a thing she owns:

1. **Bought.** The ticket sits in "My tickets" with its picture. Tickets do not expire.
2. **Use it.** She taps the ticket when she wants the reward. That writes a `redemptions` document (`asked`) and the parents see it on a "To hand over" card on the Family tab, with a feed line.
3. **Handed over.** A parent taps Done (behind the grown-up gate, 1.15). For screen-time tickets the parent's tap can start a visible countdown on her screen.
4. **Not now / refund.** A parent can send the ticket back to her pack ("not tonight") or refund the Stars. Refunds go through the grants mechanism (1.2), so the parent never writes her state.

One-off rewards skip step 2: buying a toy goes straight to "To hand over", since the parent has to go and get it. Write the Stars change and the redemption in one Firestore batch so they cannot come apart; this is why 1.1 comes first.

**Limits for screen-time rewards.** Per character, set by a parent: a daily and weekly cap on ticket minutes used (not bought, so she can save tickets), hours when screen tickets can be used, and a shop pause switch. When a cap is reached the ticket says "Ready tomorrow" instead of failing.

**How approval fits (2.3).** With `cfg.approve` on, a completion pays XP, gold and skill at once, and its Stars show as "waiting" in the header until a parent approves. This keeps the instant feedback that makes the game fun while the part with real-world value waits for an adult. The parent card lists the day's completions with Approve all, or Send back on a single one, which removes its waiting Stars and nothing else.

**What happens to the old Rewards feature.** Entries in `state.rewards` migrate in `merge()` (`app.js:34-37`) to private `gift` entries. Reaching the level puts a ticket in the pack instead of only showing a toast (`:160`), which also fixes the "cannot be marked as claimed" gap from section 3.3. The form on the Character tab (`index.html:181-184`) stays for adults; for a child, parents add gifts from the catalog.

**Where it lives.** Its own nav tab, always available. The town shops only open when the hero stands in that town (`app.js:637`), and real rewards should never be blocked by where the hero is on the map. A fifth shop sign in Hearthstead that opens the same screen keeps the flavour.

### 5.2 Goals she sets herself: savings goals, wishes, proposed quests, family pot (2.13, 2.16, 2.17)

**Savings goal.** One reward can be pinned as "Saving up for". The header then shows its picture and a progress bar, in the same style as the XP bar (`index.html:26`), with a plain line under it: "12 more Stars. That is about 2 reading times." The estimate divides the gap by her usual Stars per quest. Reaching the goal fires the level-up style celebration and a feed line. Buying something else while saving is allowed, and the bar simply moves back; no warnings or scolding.

**Wish list.** In kid mode the shop has an "I wish for…" tile. She picks a picture (icon, or a photo taken with the tablet camera), types or dictates a few words, and it is saved as a `rewards` document with `status: 'wish'` visible only to her and the parents. A parent opens it, sets a price or says "not this one" with a short reason, and it appears on her shelf, already pinned as the savings goal if she has none. A wish with no price yet shows as "Waiting for a grown-up", so she can see it was heard.

**Proposed quests ("My goal").** Today anything made in the Quest Creator goes live at once (`app.js:344-346`), and the form needs minutes and a 1-to-100 difficulty. In kid mode the creator becomes three taps: what is it (a few words, with dictation), which kind (six profession pictures), big or small. It saves a quest with `status: 'proposed'`. A parent then:
- breaks it into steps, either by hand or with the existing "planning prompt for Claude" (`app.js:349-355`). Extend the prompt with the player's age and "steps of 10 to 20 minutes a 7-year-old can do mostly alone", and make the planner available to parents rather than the owner only (`:259`);
- sets minutes and difficulty;
- optionally attaches a **prize**: a `prize` field naming a catalog reward. Defeating the chain's boss step puts that ticket straight in her pack. This is the "learn to ride without training wheels and we go to the bike park" case, where the reward belongs to the goal and should not need saving for.

The proposed quest shows on her board as "Waiting for a grown-up" until approved.

**Family pot.** A `family` reward has a shared progress bar on the Family tab. Anyone can drop Stars in; each gift posts a feed line with the giver's hero. When it fills, the parents get it on the "To hand over" card. This gives the adults' Stars a purpose and lets a child see the whole family working toward movie night. The weekly raid (3.1) can later pay into the pot.

### 5.3 Kid mode (2.15)

A per-character switch (`cfg.kid`), so adults' screens do not change.

- **Four tabs with pictures**: Quests, Map, Treasure, Me. Professions, Log, Creator and Family fold into Me. No Admin or Test lab even on the owner's sign-in, unless the grown-up PIN is entered.
- **Quest tiles instead of rows.** One large tile per quest: picture, two or three words, and the reward as icons with numbers. Hide the secondary detail the adult rows show ("difficulty 7 · circuit 2 · boosts +13%").
- **Read to me.** A speaker button on every quest, reward and recipe step using the browser's built-in speech (`speechSynthesis`); no service or key needed.
- **Simple words.** A second, shorter string where it matters (`kidText` on rewards, quests and recipe steps), aimed at an early reader: short sentences, no abbreviations. "AP" becomes "steps for the road", "Rank trial" becomes "Big test".
- **One reward at a time.** The current toast joins up to eight facts with dots (`app.js:159-162`). In kid mode show a full-width card for a second or two: the Stars earned flying to the savings bar, then level-ups and loot as their own cards.
- **Completion in one step.** The quest modal's "Who joined you?" select and objective checklists (`app.js:268-279`) stay for multi-step things like recipes, but a simple chore is one big "I did it!" button, with Undo as now.
- **Mini-games.** Difficulty comes from `cfg.challenge`, not the selector. The easy word and riddle lists (`battle.js:77, 199-204`) already suit this age; the medium spelling list and hard myth trivia do not. Add longer timers at this setting and let parents add her school spelling words (see section 6).
- **Dictation.** Text fields in kid mode get the platform's microphone for free on iPad; do not build anything custom.

### 5.4 Cooking: the family recipe book (2.14)

**Data.** A `recipes` collection:

| Field | Meaning |
|---|---|
| `n` | The real name ("Grandma's chili") |
| `fn`, `blurb` | The fantasy name and one or two lines of flavour ("Dragon-Fire Chili. Simmered over embers from the Ember Rift; said to warm a traveller for three days.") |
| `photo` | Same 256 px data-URL approach as rewards |
| `serves`, `prep`, `cook` | Servings and minutes |
| `diff` | 1 to 100, on the same scale as quest steps |
| `ings` | List of `{qty, unit, n}`, real names only so the shopping list is usable |
| `steps` | List of `{t, kidText, kid, timer}`: `kid` marks a step a child helper can do (wash, measure, stir, tear herbs, set the table); `timer` is optional minutes |
| `tags`, `by`, `notes` | "weeknight", "baking", who added it, family notes |

Both names are always shown together, fantasy name large and real name beneath it, so nobody has to remember what "Dragon-Fire Chili" is on a Tuesday.

**Cooking is a quest.** No new reward maths is needed. "Cook this" opens the existing quest modal (`app.js:268`) with two sections, exactly as Iron Path sessions do (`:168-169`): "Gather" lists the ingredients as tick boxes, "Cook" lists the steps. Completion calls `award()` with `prof: 'cook'`, `diff: recipe.diff` and `min: prep + cook`. That gives, for free:
- Cooking skill by skill-up colour (`color()` at `app.js:20`): a recipe at or above her skill is orange and pays +3, an old favourite goes green and then gray. The recipe book shows the same coloured dot as quest steps, so "what should we cook to level up?" has an answer.
- The Saltreach Coast region bonus (`map.js:7`), the Kindle spell and the Herb pouch (`shop.js:20, 28`), which already key on the Cooking profession.
- The +10 XP for ticking every objective (`:144`).

Additions specific to recipes:
- **First time cooked** pays a discovery bonus, like finding a place (`DISCOVER_XP`, `map.js:36`), and stamps the recipe "Discovered by" with the cook's hero.
- **Cook counts** per recipe per character, with a "Signature dish" mark at five.
- **Rank trials link in.** The Cooking trials are "Cook a full multi-dish meal", "Host a dinner for guests" and "Invent a recipe of your own" (`data.js:7`). The third can be completed by adding an original recipe; the first by cooking two or more recipes in one session.
- **Boss recipes.** A parent can mark a recipe as a feast, which pays the boss rate.

**Kid helper role.** When a helper is picked in "Who joined you?", the steps marked `kid` are shown to them in simple words with the read-aloud button. The cook gets the party bonus as now. The helper gets their own award: "Kitchen helper: Dragon-Fire Chili", with XP for the minutes of the kid steps, Cooking skill at a kid difficulty (roughly a third of the recipe's), and Stars. Because one client must not write another character's state (B1), the helper's award is written as a grant (1.2) that their client applies. A recipe can also be flagged "she can lead this one" (sandwiches, scrambled eggs, fruit salad), which swaps the roles.

**Fantasy text with the existing Claude pattern.** Reuse the copy-prompt, paste-JSON flow from the Quest Creator (`app.js:349-355`). The parent pastes or types a real recipe in any format and copies a prompt that asks for JSON only: the real name kept as is, a fantasy name and blurb drawing on the game's own places and monsters (the prompt includes the lists from `map.js` and `battle.js`), cleaned ingredients, steps with `kid` flags and `kidText` for a given age, a difficulty on the 1-to-100 scale with the same guidance the quest prompt uses, and times. The import parser is the same shape as `cfImport` (`:352-355`): slice from first brace to last, clamp numbers, cap lengths. The parent edits anything before saving. With 3.4 this becomes one button.

**Recipe book screen.** Reached from the Cooking card on the Professions tab, and from a tavern sign in each town for flavour. Photo cards with the fantasy name, coloured skill dot, time, and badges for "kid can help" and "new". Filters by time, tag and colour. Two modes on a recipe:
- **Cook mode**: one step per screen in large type, next and back, timers, the screen kept awake (`navigator.wakeLock`), read-aloud.
- **Shopping list**: tick several recipes, get one merged ingredient list to copy or share.

**Materials and crafting.** Do not make game materials a requirement for cooking real food; a missing "herb" must never stop dinner. Run the link the other way: cooking a real recipe produces a game item. Each cook grants one "packed meal" named after the dish, a consumable that heals in battle or gives a little AP. This is the consumable slot already proposed for crafting (the Trail ration in section 6), and it means real cooking is the only source of the best travel food. Optionally, spending a matching material (fish, herbs) when cooking adds a small XP garnish.

**Seeding.** The starter chain "Cook a special meal" (`data.js:43`) becomes "pick a recipe from the book"; ship three or four simple example recipes so the screen is not empty.

### 5.5 More real-life bridges (2.18, 2.19, 3.9 to 3.11)

Ranked by how well they serve the goal for the effort.

**Worth doing soon**

- **Hearthkeeping chore chart (part of 2.10 and 2.19).** Replace the single hard-coded "Dishes" daily (`data.js:53`) with per-character routines: "Morning" (make bed, brush teeth, backpack ready) and "Evening" (tidy toys, set the table, pyjamas). Each routine is one quest whose objectives are picture tick boxes, using the modal's existing checklist and all-objectives bonus (`app.js:270, 144`). One tap target per routine keeps it quick, and each pays Stars.
- **Lore library card (part of 2.19).** Reading is the owner's own example, and three things in the current book flow do not fit a young reader. Books need at least 10 pages and default to 300 (`app.js:223, 315`); difficulty is pages divided by 5 (`:221`), so every picture book is trivially gray once skill passes 10; and only solo page counts are logged. Add: a "minutes read" option beside pages; "read together" as a first-class choice (a parent reading to her, or her reading aloud to someone) that uses the party bonus; a reading level a parent can set per book so difficulty reflects effort for her; a one-line review and star rating as the "boss" on finishing; and the bookshelf from 1.12 as her library card.
- **Printables (2.18).** A print stylesheet and three layouts built from what is already on screen: a quest card (hero from `heroSvg`, quest name, step boxes to tick by hand, the prize), a certificate on a boss defeat or rank trial, and reward coupons that mirror tickets. Cheap, and it puts the goal on the fridge.
- **A fairer party list.** For kid-mode characters, and arguably everyone, show "this week" effort and personal bests in place of lifetime XP rank (`app.js:263`).

**Good, a little later**

- **Bardcraft songbook (part of 2.19).** A list like books: song, instrument, status (learning, can play it, performed). Practice is logged in minutes against a song. The existing starter chains for ocarina, guitar and piano (`data.js:39-41`) become templates that start from a songbook entry, and "Perform it for family" stays the boss, with the audience able to react in the feed (2.7).
- **Chore monsters (3.9).** A parent creates a named monster attached to a real job: "The Messy Room Monster", "The Laundry Golem". It uses the encounter structure as is (`app.js:681`) with a `weak` rule extended to a profession, so only Hearthkeeping quests hurt it, and it cannot be fought with mini-games. The lab's spawn form (`:866-867`) is most of the UI. Defeating it pays Stars and a certificate.
- **Squire's Path (3.10).** The Iron Path data format (`data.js:14-31`) with child-sized sessions: animal walks, bike ride, playground circuit, family walk, stretch along with a parent. Sessions done alongside a parent's Iron Path workout count as party quests for both. Now part of plan 28 (Paths) as the kid Knight path: `docs/plans/28-paths.md`.
- **Thank-you tokens (3.11).** Each family member gets one or two a day to give to someone else with a short note; each is worth a few Stars and a feed line. Today only the owner can give a bonus, through "Give or take XP" (`app.js:399`).
- **Tinkering gallery.** A photo and a name for finished builds (LEGO, crafts, the microcontroller epic), shown on the profession card. The rank trial "Demo a finished build" (`data.js:6`) completes by adding one.

**Considered and not recommended**

- **Selling real rewards for in-game gold as well as Stars.** It reopens the screen-play loop.
- **Losing Stars as a consequence.** See guardrails.
- **Auto-enforced screen time** (locking the iPad). The game cannot do it reliably from a web page; a visible countdown plus a parent is honest about what it is.

### 5.6 Guardrails for a child's character

- **Stars are never taken away.** The admin dialog can remove XP (`app.js:399`); it should have no way to remove Stars other than refunding a purchase. Behaviour problems stay outside the game.
- **No streak that breaks.** Keep the 5-of-7 weekly cache. For kid mode, count total active days and best week (2.5). The rested bonus already makes coming back after a gap feel good.
- **Parents own the exchange rate and the shelf.** Prices, limits, quiet hours and the pause switch are all per character and behind the grown-up gate.
- **Screen play is capped, not banned.** `cfg.battlesPerDay` (suggest 2 or 3) with a friendly "the monsters are resting" message; battles never pay Stars.
- **Quiet hours.** In the set hours a kid-mode character sees a night-time screen with tomorrow's quests and nothing to tap.
- **No pressure from other players.** No lifetime leaderboard for her, and feed lines about her are positive events only.
- **Honest about trust.** A child's Stars live in her own character document, which her client writes. That is fine for a family, and the parent nod (2.3) is the control. It is not tamper-proof and should not be described as such.
- **Photos stay small and private.** Reward and recipe photos are stored in Firestore behind the allow list, and the site already asks search engines not to index it (`index.html:8`). Avoid photos of the child herself in catalog entries.

---

## 6. Feature ideas grounded in what exists

**Crafting (2.1).** Add `RECIPES` to `shop.js` next to `ITEMS`, in the same tuple style: output, materials, gold fee, town tier. The Blacksmith sheet gets a "Forge" section listing recipes with have / need counts from `state.mats`. Good first recipes: upgrade paths that already exist as tiers (Iron short sword + 4 ore + 2 fang → Steel longsword at a discount), and consumables that fit the daily-spell slot idea (a Herb tonic from 3 herbs that restores battle HP once; a Trail ration from 2 fish + 1 herb worth +2 AP). Region materials (`fish` on the coast, `crystal` in the highlands) then give a reason to travel back.

**Shared household board (2.2).** Store completions in `house/{questId}` with `lastDoneBy`, `lastDoneAt` and, for chains, shared `prog`. Add an optional cooldown per repeatable ("Clean the kitchen: once a day"). Show "Done today by Sam" instead of a Complete button, and let a second person join for the party bonus rather than claim it again. Feed lines already carry the name and look.

**Approval (2.3).** A per-character flag set in the admin edit dialog. Completions go to `state.pending` with the computed reward; the admin sees a "Waiting for a nod" card on the Family tab with Approve and Send back. The existing undo snapshot shows how to hold a reward before it is final.

**Balance pass (2.4).** Concrete changes, each a one-line edit once tests exist:
- Boss XP becomes `max(150, minutes × 2)`.
- Battle rewards scale with challenge (for example ×0.75 easy, ×1 medium, ×1.25 hard), or an admin sets each character's challenge.
- A fight costs 1 AP, or a monster can only be fought once real activity has taken it below half HP. Either keeps mini-games as the finisher for real effort, which is how the code comments already describe them.
- Second Wind becomes "2× XP on your next three quests today" or costs a material each cast.
- Drop chance falls to about 8%, limited to items at or below the region's shop tier; otherwise drop extra materials.
- Decide whether dropped gear ignores level requirements (B17) and state it on the item.

**Streaks and weekly summary (2.5).** `state.days` already holds a count per game day. Show a current and best streak on the header, a 12-week heat grid on the Log tab, and on Mondays post one feed line per family member ("Alex: 5 active days, 640 XP, defeated 3 monsters"). A title for a 7-day and 30-day streak fits the existing achievement titles list at `app.js:250`.

**Landmarks and camps (2.6).** Each landmark gets one themed interaction tied to its region's bonus profession, reusing systems that exist:
- Moonwell Ruins (Lore region): once a day, a Lore riddle for a small XP bonus.
- The Standing Stones: a Rhythm strike that grants a one-day Fellowship boost.
- Tidewatch Lighthouse: only enterable during certain hours ("reachable only at low tide" is already in its description).
- Dragon's Tooth and the Ember Rift: a fixed elite monster with a guaranteed crafting material.
- Camps (Bramble Crossing): a rest that refills battle HP or banks a few AP over the pool cap.

**Feed reactions (2.7).** Three fixed reactions (cheer, flex, heart) stored as a map on the feed document. A reaction from someone else gives the recipient 1 CHA stat XP, which finally gives Bond a second source.

**Route planning (2.8).** `ROADS` is a small graph; run Dijkstra on AP cost over places the hero may enter and store `map.route` as a queue. `arrive()` pops the next leg automatically. The gold dashed line on the map already draws partial progress and can draw the rest of the route dimmed.

**Bestiary and collection.** `state.wins` is a single number. Record wins per monster id and add a Bestiary card on the Character tab with silhouettes for the unseen ones, plus a title for defeating all 16. The art is already there.

**Quest templates.** Let a finished chain be saved as a template ("Learn a song: ___") and re-run with a new name, with difficulty raised by the profession's current skill so it stays orange or yellow.

**Per-player quest suggestions.** The Professions tab already knows each quest's skill-up colour. Add a "Good next quest" line to the board that picks the open step with the best colour in the hero's lowest profession, with a small bonus for the current region's profession.

**Party quests on the map.** When two heroes stand in the same place (the town screen already lists who is there), offer a one-tap "Quest together" that pre-fills the companion and posts one joint feed line.

**More mini-game content, cheaply.** Word lists and riddles are plain arrays (`battle.js:76-82, 198-216`). Add an admin text box to append family words (spelling lists from school, names, in-jokes), stored in `meta/settings`.

---

## 7. Suggested next 3 concrete steps

1. **Ship the Phase 0 data-safety set in one pull request**: 0.1 (book pages clamp), 0.2 (admin edit re-read), 0.3 (flush saves), 0.4 (boss flag), 0.6 (validate quests, guard render), plus 0.13 (lazy-load the map). All are small edits in `app.js` and remove the ways a character can be damaged today. The book clamp matters most for a child, since reading is about to be worth real things.
2. **Add the `rev` check to saves (1.1), commit the Firestore rules (1.3), and add the parent role with the grown-up gate (1.15)** together, since the transaction and the rules should agree on who can write what. Test it by opening the site in two tabs with the same character, completing a quest in each, and confirming the second tab reloads instead of overwriting.
3. **Build a first version of the Treasure Shop (2.12) with one savings goal (2.13).** Smallest useful slice: Stars from the `real` flag in `award()`, a parent catalog card, a shelf with picture tiles, buy with undo, a "To hand over" card, and the progress bar in the header. Leave limits, wishes, the family pot and kid mode for the following passes. Decide the gold-versus-Stars question (5.1) before starting, because it changes what `award()` pays.

After that: kid mode (2.15) with the phone layout pass (1.8), the parent nod (2.3), then the recipe book (2.14).
