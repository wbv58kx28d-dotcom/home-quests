# Home Quests

**[▶ Play Home Quests](https://wbv58kx28d-dotcom.github.io/home-quests/)**

A family RPG quest board: daily quests, quest chains with bosses, professions with skill levels, and a shared household board. Static site for GitHub Pages; logins and saves use Firebase (Authentication + Firestore).

- `index.html`: the page. `style.css` holds the shared look; each area adds its own stylesheet (`travel.css`, `town.css`, `combat.css`, `lab.css`, `editor.css`, `treasure.css`, `family.css`, `craft.css`, `recipes.css`, `house.css`, `gather.css`, `gear.css`, `pets.css`, `kid.css`), linked in that order
- `data.js`: game data
- `look.js`: character looks; heroes are drawn from `art/heroes.png` (Pixel Lab art: race x build bases plus hair, facial hair and hat layers, recoloured in the browser). Sources and scripts in `art-src/heroes/`
- `app.js`: the entry point. It imports the game's modules and runs each one's `init()` in order:
  - `util.js`: tiny DOM and date helpers
  - `core.js`: Firebase, the session state and saves, sign-in, rendering, XP and completion, the Iron Path, and the plug-in points below
  - `board.js`: the quest board, the quest modal and quest actions
  - `hero.js`: Professions, Character and My quests
  - `family.js`: Party, the family feed and the adventure log
  - `reading.js`: books, reading sessions and the bookshelf
  - `creator.js`: Quest Creator and the character creator
  - `admin.js`: Admin (owner only), including the Features card
  - `travel.js`: the world map, camera, travel and Action Points
  - `treasure.js`: Stars, the Treasure Shop, the grown-ups' inbox, grown-up checks (a kid's real-life Stars wait for Approve; Admin > Game settings picks the skills, all by default) and the savings goal
  - `nav.js`: routing between views and the phone tab bar
  - `town.js`: towns and shops
  - `combat.js`: monsters and battles
  - `lab.js`: the Test lab (owner only)
  - `craft.js`, `recipes.js`, `house.js`: empty, ready for crafting, the recipe book and the shared household board
  - `gather.js`, `gear.js`, `pets.js`: empty, ready for gathering, gear and pets
  - `kid.js`: kid mode: the big-picture board for a kid's hero and the parent PIN on grown-up screens
  - `chest.js`: the 3D reward chest over the whole screen; `chest3d.js` draws it (plain WebGL, no library)
- `rules.js`: pure game rules (levels, XP quotes, save migration, `apAtLeast`) shared by the modules and the tests
- `kid-rules.js`: kid mode's PIN check and the order of the kid board's tiles
- `req-rules.js`: `meets(hero, req)`, the one requirement check for in-game content (never real-life quests)
- `config.js`: Firebase web settings (public by design; Firestore security rules protect the data)

### Adding a feature

Several sessions work in parallel: see `docs/PARALLEL-PLAN.md` for who owns which files.

Put a feature in the module it belongs to, or a new one imported from `app.js`. Plug it in from that module's `init()` rather than editing shared code or lists. All of these are in `core.js` unless noted; the comment above them there has the details:

- `onRender(fn[, 'before'])`: draw on every render
- `headerChip(chip, text)`: a chip in the header and its words in the status line
- `settingDefaults({...})`: defaults for the feature's keys in `meta/settings`
- `stateDefaults({...})` (`rules.js`): the feature's keys in a fresh save. Raise `STATE_V` in the same PR, so tabs running older code stop saving instead of dropping the key
- `listen(name, ref, onSnap, {owner})`: a Firestore listener from sign-in to sign-out
- `onLoadChar(fn)`, `onProfile(fn)`, `onReady(fn)`: after a hero loads, after the admin renames or re-dresses the hero, once after sign-in
- `beforeAward(fn)`, `afterAward(fn)`: around paying a reward; `fn(ctx)` may change `ctx.xp` and `ctx.stars` (before) and push notes for the toast
- `addView(id, label, {owner})`: a new tab (section, nav link, route)
- `adminCard(id, title, fn)`, `labCard(title, html)`: a card on Admin or the Test lab
- `labAct(name, labDo => ...)`: what a Test lab `<button data-labact="name">` does
- `feature(name, label)` and `flag(name)`: a switch on the Admin Features card (and per tab in the Test lab); give each new one a group in `feature-groups.js`, where the card folds them with a whole-group switch
- `shopExtra(shopKey, fn)` (`town.js`): extra HTML at the end of one shop's sheet
- `armAction(kind, fn)` (`board.js`): what a confirmed two-tap `data-arm="kind:id"` button does
- `on(event, fn)`, `emit(event, data)`: game events (`battleWin`, `arrive`, `discover`, `levelUp`); the Test lab's Game events card shows them
- `fxSource(fn)`: `fn(state)` returns extra `fx` that `fxSum()` adds to gear, perks and today's spell

A module can read another module's variables but not assign them (imports are read-only), so a module that lets others replace a variable exports a setter (`setState`, `setLab`...).

Security rules are in `firestore.rules`. Publish them by pasting into Firebase console > Firestore > Rules (or `firebase deploy --only firestore:rules`). They hold no email addresses: owners come from the `meta/allow` document (`owner`, or an `owners` list for more than one grown-up).

## Checks

The site has no build step. Tests and lint are for development only (Node 22):

```
npm install
npm test        # rules.js maths and save migrations, data cross-checks, every mini-game at every difficulty
npm run lint
npm run format       # Prettier; CI fails on unformatted code (npm run format:check)
npm run test:rules   # firestore.rules against the Firestore emulator (needs Java): every tests/rules/*.mjs
npm run play         # two robot players on the real screens for weeks, every switch on (docs/plans/61-robot-players.md)
```

They run on every pull request (`.github/workflows/checks.yml`), except `npm run play`: that runs only on high-risk changes (payouts, the save, a new day or week) or with the label `simulate`.

## Deploying

`.github/workflows/deploy.yml` publishes the site to GitHub Pages on every push to main (and after the Map editor's "Build map" run). It publishes only what the site uses (not `art-src/`, apart from the editor's sprites) and stamps every script and stylesheet URL with the commit, so browsers never mix old and new files. Pages must be set to Settings > Pages > Source: GitHub Actions.
