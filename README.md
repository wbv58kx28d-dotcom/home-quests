# Home Quests

A family RPG quest board: daily quests, quest chains with bosses, professions with skill levels, and a shared household board. Static site for GitHub Pages; logins and saves use Firebase (Authentication + Firestore).

- `index.html`, `style.css`: the page
- `data.js`: game data
- `look.js`: character looks; heroes are drawn from `art/heroes.png` (Pixel Lab art: race x build bases plus hair, facial hair and hat layers, recoloured in the browser). Sources and scripts in `art-src/heroes/`
- `app.js`: sign-in, saving and game logic
- `rules.js`: pure game rules (levels, XP quotes, save migration) shared by `app.js` and the tests
- `config.js`: Firebase web settings (public by design; Firestore security rules protect the data)

Security rules are in `firestore.rules`. Publish them by pasting into Firebase console > Firestore > Rules (or `firebase deploy --only firestore:rules`). They hold no email addresses: owners come from the `meta/allow` document (`owner`, or an `owners` list for more than one grown-up).

## Checks

The site has no build step. Tests and lint are for development only (Node 22):

```
npm install
npm test        # rules.js maths and save migrations, data cross-checks, every mini-game at every difficulty
npm run lint
npm run test:rules   # firestore.rules against the Firestore emulator (needs Java)
```

They run on every pull request (`.github/workflows/checks.yml`).

## Deploying

`.github/workflows/deploy.yml` publishes the site to GitHub Pages on every push to main (and after the Map editor's "Build map" run). It publishes only what the site uses (not `art-src/`, apart from the editor's sprites) and stamps every script and stylesheet URL with the commit, so browsers never mix old and new files. Pages must be set to Settings > Pages > Source: GitHub Actions.
