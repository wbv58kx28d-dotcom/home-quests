# Parallel workstreams plan

How work on Home Quests is split so several Claude sessions can work at once with few merge conflicts. Read this before starting a feature, and update it when a stream starts, finishes or changes what it owns.

Last updated: 2026-12-15 (after PR 26, the app.js split).

## Ground rules

- **One stream = one session = one branch.** Branch from the latest `main` and keep one open PR at a time. Merge `main` into your branch rather than rebasing a branch that others may have seen.
- **Stay in your files.** Each stream owns the modules listed below. If you need to change a file another stream owns, keep the change small and mention it in the PR.
- **Plug in, don't edit shared lists.** From your module's `init()`, use the plug-in points in `core.js`:
  - `onRender(fn)`: draw on every render
  - `headerChip(chip, text)`: a header chip and its words in the status line
  - `settingDefaults({...})`: defaults for your keys in `meta/settings`
  - `labAct(name, labDo => ...)`: a Test lab button (`data-labact="name"`). Every new feature gets a lab control.
- **Imports are read-only.** To replace another module's variable, use its exported setter (`setState`, `setLab`...).
- **Styles** go in your area's stylesheet (`travel.css`, `town.css`, `combat.css`, `lab.css`, `editor.css`, `treasure.css`). Put a new one in `index.html` after the others.
- **Before pushing,** run `npm run format`, `npm run lint` and `npm test`. CI checks all three.
- **`firestore.rules`:** add your own `match` block. Josh republishes the rules by hand after any PR that changes them, so say so in the PR.
- **Questions for Josh:** ask one at a time, as multiple choice with a recommended option plus "Other". Balance changes and anything about the kids' real-life rewards need his answer first.

## Shared files (append-only, small edits)

| File | Notes |
|---|---|
| `core.js` | Session state, saves, `award()`, sign-in. Platform (B) owns it, but everyone imports it. Changes to `award()` need a note in the PR. |
| `index.html` | One `<section>` per view. Add sections; don't rearrange them. Change the nav in one stream at a time. |
| `rules.js`, `tests/` | Pure game rules. Prefer one test file per feature. |
| `data.js` | Content lists. Different streams usually touch different arrays. |
| `firestore.rules` | One `match` block per collection. |
| `.github/workflows/deploy.yml` | Root-level `*.js` and `*.css` deploy automatically. A new folder needs adding to its copy list. |

## Workstreams

### A. Kid rewards (active)
- **Items:** kid reward loop steps 4 to 6 (chore checks, kid mode and parent PIN, kid's own login). This stream also covers roadmap 2.3 (quest approval) and 2.10 (parent-set rewards, admin control of dailies).
- **Owns:** `treasure.js`, `treasure.css`, the approval part of `award()`, the Treasure and Admin shop cards, and `asks/*` and `shop/*` in the rules.
- **Collides with:** C on the board and quest completion, and F's 2.2. Hold 2.2 until approval lands.

### B. Platform
- **Items:** 1.7 render only the visible view (move `spawnEncounters()` and the daily reset into a `tick()`), 1.10 offline cache and SDK update, 1.13 slim character doc (log subcollection, public summary, prune feed), 2.11 service worker and installable app, and lazy-loading `admin.js` and `lab.js` for the owner.
- **Owns:** `core.js` (saves, Firebase imports), `app.js`, `nav.js`, the rules for `chars/*`, a new `sw.js`, and `deploy.yml`.
- **Collides with:** everyone on data shape. Run 1.13 as a short freeze, and land it before 2.2 and 3.1.

### C. Quests and board
- **Items:** edit your own quests (rest of 1.12), quest templates, "Good next quest" suggestions, 2.9 onboarding and How it works, 3.4 in-app planning through a Cloud Function.
- **Owns:** `board.js`, `creator.js`, and a new `functions/` folder.
- **Collides with:** A on the board render and completion.

### D. World and travel
- **Items:** 2.8 route planning, 2.6 things to do at landmarks and camps, 3.2 story quests (after 2.6), party quests on the map, 3.8 retire the canvas map styles.
- **Owns:** `travel.js`, `travel.css`, `map.js`, `mapart.js`, `roads.js`, and place content in `world.js`.
- **Collides with:** G on `world.js` and `art-src/build.py`, and E on `town.js`.

### E. Combat, items and stats
- **Items:** 2.1 crafting at the Blacksmith, a Bestiary, family word lists for mini-games, 3.6 stats with effects (after 2.1 and 2.4), 2.4 balance pass (ask Josh first), 3.3 seasons.
- **Owns:** `combat.js`, `combat.css`, `battle.js`, and `shop.js` (put RECIPES next to ITEMS). Crafting goes in a new `craft.js` that renders into its own slot in the Blacksmith sheet.
- **Collides with:** D on `town.js`, and on `award()` for 2.4 and 3.6.

### F. Family and social
- **Items:** 2.5 streaks and weekly summary, 2.7 feed reactions (both safe now), then 2.2 shared household board and 3.1 family boss raids (both after A's approval and B's 1.13).
- **Owns:** the Family, Log and feed parts of `board.js` (move them to a `family.js` first), plus `house/*`, raid documents and their rules.
- **Collides with:** A, B, and C on `board.js` until the family views move out.

### G. Art pipeline and map editor
- **Items:** 3.7 art pipeline in one command (atlases, HERO_ART / BATTLE_ART as JSON files, WORLD_S check), and any further map editor stages.
- **Owns:** `art-src/`, `editor.js`, `editor.css`, the art data in `look.js`, and `build-map.yml`.
- **Collides with:** D on `world.js`.

## Order

1. Done: split `app.js` (PR 26), Prettier, plug-in points, CSS by area.
2. Now: A resumes. C, D, E, G and the safe half of F (2.5, 2.7) can start. B does 1.7 and 1.10.
3. Short freeze: B's 1.13 (slim character doc).
4. Then: 2.2 and 3.1 (after A's approval lands), 3.2 (after 2.6), 3.6 (after 2.1 and 2.4).

Three or four streams at once is a sensible limit: each one asks Josh questions.

## Status

| Stream | State | Branch / PR |
|---|---|---|
| A. Kid rewards | Step 4 chore checks in review (rules change) | `claude/project-thread-swz80q`, PR 27 |
| B. Platform | Split done in PR 26 | `claude/project-thread-ffsl0c` |
| C to G | Not started | |
