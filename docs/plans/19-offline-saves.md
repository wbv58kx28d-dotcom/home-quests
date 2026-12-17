# 19. Offline-tolerant saves and the Firebase SDK update (platform 1.10)

The first part of item 6. Done first, ahead of 1.13 (the character document slim-down), because 1.13 changes the save's shape for every feature and the combat rework (PR 89) is still open on the same files.

## Today

Saves run in a Firestore transaction that checks `rev` (see `core.js`, `writeSave`). A transaction needs the server, so with no signal the status says "Not saved: unavailable" and the change lives only in the open tab. Closing the tab loses it. The SDK is pinned at 10.12.2 from the CDN.

## Build

### SDK

- Every `https://www.gstatic.com/firebasejs/10.12.2/...` import moves to **13.5.1**, the current release, in every file in one go (the CDN files of one version import each other, so versions can't be mixed).
- The app's own use of the API is unchanged: every name it imports is still exported by 13.5.1 (checked against the package's CDN build). The dev dependency used by the rules tests is already 13.5.1.

### The outbox (switch `offline`)

- Every save first writes the hero's state to `localStorage` as `hq-outbox-<hero id>`: `{base: the rev it was loaded at, state, ts}`. A save that reaches the server clears it.
- A save that fails because the network is gone (`unavailable`, `deadline-exceeded`, or the browser says it is offline) keeps the outbox and the status reads **"Offline: will save when you're back"**. When the browser comes back online the save is tried again, through the same transaction and `rev` check as always.
- When a hero is loaded and an outbox is waiting whose `base` equals the stored `rev` (nobody saved since), the outbox state is used and saved: the progress made offline, even in a tab that was closed, is kept. A toast says so.
- When the stored `rev` has moved on (another device saved since), the outbox is dropped and the newer save wins, the same rule as today's conflict check. A toast says the offline change was not kept.
- A save written by newer code (`tooNew`) is never replaced by an outbox.
- The Test lab never writes an outbox.
- No save key, no `STATE_V` change, no rules change. The outbox is per device.

### Firestore's own cache (same switch)

- With `offline` on, the game starts Firestore with its persistent local cache (`persistentLocalCache` with the multi-tab manager), so quests, the shop and the family read from the device when the signal drops. Firestore starts before the settings are read, so the switch is remembered on the device (`hq-offline-cache`) and the cache takes effect from the next load.

## Pure rules (`offline-rules.js`)

- `outboxKey(cid)`, `outboxEntry(base, state, ts)`, `outboxPick(box, storedRev, storedState)`: `'use'`, `'drop'` or `''`.
- `offlineError(e, online)`: true for a lost connection.

## Checks

- `tests/plan19.test.js` for the rules, plus a check that every Firebase import in the site names the same version.
- Smoke: with the stub's network switched off, a quest completes, the status says offline and the outbox holds it; back online it saves and the outbox clears. A reload with an outbox at the stored rev keeps the progress; with a moved rev it is dropped.
- `npm test`, lint, format.

## Next in item 6

2.11 (installable app: a service worker caching the shell and art; lazy `admin.js` and `lab.js`), then 1.13 once PR 89 is in, then 2.2 (the shared household board) on top of 1.13.
