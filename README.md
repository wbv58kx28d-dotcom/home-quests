# Home Quests

A family RPG quest board: daily quests, quest chains with bosses, professions with skill levels, and a shared household board. Static site for GitHub Pages; logins and saves use Firebase (Authentication + Firestore).

- `index.html`: the page. `style.css` holds the shared look; each area adds its own stylesheet (`travel.css`, `town.css`, `combat.css`, `lab.css`, `editor.css`, `treasure.css`), linked in that order
- `data.js`: game data
- `look.js`: character looks; heroes are drawn from `art/heroes.png` (Pixel Lab art: race x build bases plus hair, facial hair and hat layers, recoloured in the browser). Sources and scripts in `art-src/heroes/`
- `app.js`: the entry point. It imports the game's modules and runs each one's `init()` in order:
  - `util.js`: tiny DOM and date helpers
  - `core.js`: Firebase, the session state and saves, sign-in, XP and completion, the Iron Path, and the plug-in points below
  - `board.js`: the quest board, Professions, Character, My quests, Log and Family views, the quest modal and quest actions
  - `creator.js`: Quest Creator and the character creator
  - `admin.js`: Admin (owner only)
  - `travel.js`: the world map, camera, travel and Action Points
  - `treasure.js`: Stars, the Treasure Shop, the grown-ups' inbox and the savings goal
  - `nav.js`: routing between views and the phone tab bar
  - `town.js`: towns and shops
  - `combat.js`: monsters and battles
  - `lab.js`: the Test lab (owner only)
- `rules.js`: pure game rules (levels, XP quotes, save migration) shared by the modules and the tests
- `config.js`: Firebase web settings (public by design; Firestore security rules protect the data)

### Adding a feature

Several sessions work in parallel: see `docs/PARALLEL-PLAN.md` for who owns which files.

Put it in the module it belongs to, or a new one imported from `app.js`. Plug it in from that module's `init()` rather than editing shared lists (all in `core.js`):

- `onRender(fn)`: draw on every render
- `headerChip(chip, text)`: a chip in the header and its words in the status line
- `settingDefaults({...})`: defaults for the feature's keys in `meta/settings`
- `labAct(name, labDo => ...)`: what a Test lab `<button data-labact="name">` does

A module can read another module's variables but not assign them (imports are read-only), so a module that lets others replace a variable exports a setter (`setState`, `setLab`...).

Security rules are in `firestore.rules`. Publish them by pasting into Firebase console > Firestore > Rules (or `firebase deploy --only firestore:rules`). They hold no email addresses: owners come from the `meta/allow` document (`owner`, or an `owners` list for more than one grown-up).

## Checks

The site has no build step. Tests and lint are for development only (Node 22):

```
npm install
npm test        # rules.js maths and save migrations, data cross-checks, every mini-game at every difficulty
npm run lint
npm run format       # Prettier; CI fails on unformatted code (npm run format:check)
npm run test:rules   # firestore.rules against the Firestore emulator (needs Java)
```

They run on every pull request (`.github/workflows/checks.yml`).

## Deploying

`.github/workflows/deploy.yml` publishes the site to GitHub Pages on every push to main (and after the Map editor's "Build map" run). It publishes only what the site uses (not `art-src/`, apart from the editor's sprites) and stamps every script and stylesheet URL with the commit, so browsers never mix old and new files. Pages must be set to Settings > Pages > Source: GitHub Actions.
