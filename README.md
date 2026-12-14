# Home Quests

A family RPG quest board: daily quests, quest chains with bosses, professions with skill levels, and a shared household board. Static site for GitHub Pages; logins and saves use Firebase (Authentication + Firestore).

- `index.html`, `style.css`: the page
- `data.js`: game data
- `look.js`: character looks; heroes are drawn from `art/heroes.png` (Pixel Lab art: race x build bases plus hair, facial hair and hat layers, recoloured in the browser). Sources and scripts in `art-src/heroes/`
- `app.js`: sign-in, saving and game logic
- `config.js`: Firebase web settings (public by design; Firestore security rules protect the data)

Security rules are pasted into Firebase console > Firestore > Rules and are not kept in this repository.
