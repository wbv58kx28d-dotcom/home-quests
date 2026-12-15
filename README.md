# Home Quests

A family RPG quest board: daily quests, quest chains with bosses, professions with skill levels, and a shared household board. Static site for GitHub Pages; logins and saves use Firebase (Authentication + Firestore).

- `index.html`, `style.css`: the page
- `data.js`: game data
- `look.js`: character looks; heroes are drawn from `art/heroes.png` (Pixel Lab art: race x build bases plus hair, facial hair and hat layers, recoloured in the browser). Sources and scripts in `art-src/heroes/`
- `app.js`: sign-in, saving and game logic
- `config.js`: Firebase web settings (public by design; Firestore security rules protect the data)

Security rules are in `firestore.rules`. Publish them by pasting into Firebase console > Firestore > Rules (or `firebase deploy --only firestore:rules`). They hold no email addresses: owners come from the `meta/allow` document (`owner`, or an `owners` list for more than one grown-up).
