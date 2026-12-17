# Plan 4: route planning (2.8)

**Goal:** she taps a far-off place, sees the way there and what it costs, and sets out once. Each leg starts by itself as Action Points come in. No re-opening the map at every stop.

**From:** `docs/ROADMAP.md` 2.8 and `docs/PARALLEL-PLAN.md` stream D item 5. Checked against `main` after PR 66.

## How it works today

- `state.map` holds where she is (`at`), the one place she is walking to (`to`), AP on that road (`prog`) and her AP pool (`ap`).
- She can only set out for a place joined by a road to where she stands. Tapping anything further says "No road from where you are. Travel through a neighbouring place."
- AP earned while on the road goes straight into the journey; reaching the end calls `arrive()`, which pays the arrival or discovery XP and leaves her standing there.
- "Turn back" returns her to where the leg started and refunds the AP on it, less 1.

## The design

### 1. Finding the route

`planRoute(from, to, roads, canEnter)` in `travel-rules.js`, pure and tested: the cheapest path by AP (Dijkstra) through places this hero may enter. It returns `{path: [ids after from], ap: total, legs: [ap per leg]}` or `null` when there's no way. Ties go to the path with fewer stops, then to the order in `ROADS`, so the answer is the same every time.

A locked place is never routed through, so a route can't walk her past a gate. If the place she tapped is itself locked, the card says what opens it, as today.

### 2. The route in her save

`state.map.route`: the places still ahead after the current `to`, in order. Empty when there is no route.

- **Set out** on a routed place starts the first leg and stores the rest.
- **Arriving** (`arrive()`) pays that stop as it does today (arrival XP, discovery, events, pet paw print), then, if a route remains, starts the next leg from the pool. A full pool can carry her through several stops in one go.
- **A new place pauses the route** *(open question for Josh; this is the recommended answer)*: the first time she reaches somewhere, the route waits there. The place card shows "Continue to <end>" with the legs left. Places she has seen before are walked through.
- **Turn back** returns her to the start of the current leg, refunds that leg as today, and clears the route.
- **Stop here**: a button on the journey card clears the rest of the route; she finishes the current leg and stays there.
- **Route broken** (a place on it became locked or lost its road after a Map editor publish): the route is dropped when the next leg would start, with a toast saying so. `mergeState` also drops ids that no longer exist.
- Pet travel abilities apply per leg exactly as today (each leg is a trip), and a trip never costs less than 1 AP. "The first trip of the day" is still only the first leg.

### 3. What she sees

- **Place card for a far place:** "Route to <place>", the stops as a short line ("Hearthstead, Old Mill, Mossgate"), the total AP, how many stops, the AP she has toward it on a meter, and **Set out**. If the route passes somewhere new, a line says so ("You'll discover 2 new places on the way").
- **Place card for a neighbouring place:** as today. A direct road is used when it's the cheapest way; when a longer-looking path is cheaper the card offers the cheap route and says how much it saves.
- **Journey card (on the road):** the current leg as today, plus "Then: Old Mill, Mossgate · 9 AP more" and **Stop here**.
- **Map:** the leg she's on keeps its gold dashes; the legs ahead are drawn in the same dashes, dimmed.
- **Kid mode:** the same cards with the kid wording that exists for trips; the route line uses place pictures where the kid board has them, else names.

### 4. Edge cases, decided

- Tapping the place she's walking to, or one on her route: shows the journey card, no second route.
- Planning a new route while on the road: not offered ("Finish your current journey first", as today). She can Stop here, arrive, then plan.
- Keep gathering: setting out ends it, as today.
- A route of one leg is just today's trip; nothing is stored.
- The Test lab's "arrive now" action finishes the current leg only.

## Save, rules, flags

- **Saves:** one new field inside `state.map`, `route: []`, added to the fresh map in `rules.js`. No `STATE_V` bump, the same as `keep` and `gprog` before it: `mergeState` copies every key of a saved `map`, so a tab running older code keeps the field instead of dropping it, and with no route it behaves as today.
- **Firestore rules:** none.
- **Flag:** new `routes` (off). Off: far places say "No road from where you are", and a stored route is ignored.

## Files touched

`travel-rules.js` (`planRoute`, `routeNext`), `travel.js` (cards, `setOut`, `arrive`, `turnBack`, the map layer), `rules.js` (fresh map, merge clean-up), `town.js` (the "set out" line in a town you aren't in), `lab.js` if its arrive action needs it, `style.css`, tests.

Not touched: `world.js`, `roads.js`.

## Tests and checks

- `tests/travel.test.js`: cheapest path on a small graph where the direct road is dearer than two hops; ties; a locked place in the way forces the long way round or gives `null`; unknown ids; from equals to; the real `ROADS` graph reaches every place from Hearthstead.
- `routeNext`: pauses at a new place, walks through a known one, drops a broken route.
- `mergeState`: a route with a deleted place is cleaned.
- Headless run: plan a three-leg route with a small pool (stops mid-leg), earn AP (carries on through a known stop, pauses at a new one), Continue, Stop here, Turn back; the map's dimmed line; flag off.

## Review before merge

AP is conserved on every path through the code: pool before + earned = pool after + AP on the road + AP spent on finished legs (a test adds it up over a random walk). No art needed.
