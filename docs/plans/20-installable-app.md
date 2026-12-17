# 20. Installable app: a service worker for the shell and the art (platform 2.11)

Second part of item 6. `manifest.json` and the app icons are already in place; what is missing is a service worker, so the game opens fast on a phone, opens with no signal, and counts as installable in Chrome.

## Build (switch `installable`, off)

- **`sw.js`** at the site root, self-contained (no imports). Four kinds of request:
  - **The page** (a navigation): network first, the cached copy when there is no signal, so the game still opens offline.
  - **Our scripts and stylesheets**: the deploy stamps every one with `?v=<commit>`, so a URL never changes meaning. Cache first, in a cache named for the deploy.
  - **Art and fonts** (`art/`, `fonts/`): stale while revalidate in a cache that outlives deploys (8 MB of art is not fetched again after every deploy; a changed picture shows on the visit after).
  - **The Firebase SDK files** (`www.gstatic.com/firebasejs/<version>/`): cache first; the version is in the URL. Everything else (Firestore, sign-in, GitHub, the Map editor's calls) goes straight to the network, untouched.
- **The deploy** writes the commit into `sw.js` (`const V = 'dev'` becomes the commit), so each deploy installs a new worker, which drops the old deploy's script cache when it takes over.
- **What a new worker fetches as it installs** (added in the conflict review, 2026-12-17): the deploy also writes two lists into `sw.js`, every script and stylesheet with its `?v=` (`FILES`) and the Firebase SDK files the scripts import (`LIBS`). Without them a new deploy's scripts were fetched through the old worker into the old deploy's cache, which the new worker then deleted, so the game would not open offline until a second visit with signal. Art is still cached as it is seen.
- **Registering** happens in `pwa.js` after sign-in, when the switch is on. With the switch off, any worker already installed is unregistered and its caches deleted: the switch is a real off button.
- **Install button**: in the Profile card on the Me tab, "Install Home Quests on this device" when the browser offers it (Chrome, Edge, Android). On an iPhone or iPad the line says how: Share, then Add to Home Screen. Nothing shows once it is running as the app.
- The Test lab and the Map editor's "try" mode never register a worker.

## Left out

- Lazy-loading `admin.js` and `lab.js`: other modules import from `admin.js` (the two-tap `armed` state), so splitting it out is a refactor of its own. With the scripts cached by the worker, the saving matters much less. Noted in the roadmap.
- Push notifications.

## Checks

- `tests/plan20.test.js`: `sw.js` loaded in a sandbox; its `route()` sorts URLs into the four kinds; the cache names follow `V`; the deploy step stamps `V`.
- Smoke: with the switch on, the worker registers and the shell, scripts and art are cached; with it off, the worker is gone.
- `npm test`, lint, format.
