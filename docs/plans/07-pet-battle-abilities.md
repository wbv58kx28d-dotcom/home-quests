# Plan 7: pet battle abilities (pets P5, the logic)

**Goal:** the last five pet abilities work, so every ability in `docs/PETS.md` is live. The pet stays a still sprite in battle; the idle loops are art that's already requested (`art-src/pets/README.md` Step 7).

**From:** `docs/PETS.md` P5 and the "still not live" note under P4b. Checked against `main` after PR 70.

## The five abilities

| Ability | Who learns it | In a fight |
|---|---|---|
| Ember | Dragon | One free hit: a plain round's damage (a quarter of the monster's health plus the hero's level), no streak or weakness bonus. It can land the last blow. |
| Distract | Cat | 8 more seconds on the timer that's running. |
| Sharp eyes | Top stat INT | A hint in the number duel and the Lore riddle: half the wrong answers are crossed out. |
| Guard | Wolf | The first hit on the hero is blocked. The streak still ends. |
| Quick paws | Top stat FLX | Every timed game in the fight runs 10% longer. |

Each is good for one use a fight (Quick paws lasts the whole fight).

## How she uses them

**She taps the pet** *(asked of Josh on a card; this is the recommended answer and what's built)*: a row under the health bars shows the pet's name and one button per ability, "Ember: free hit", "Distract: more time", "Sharp eyes: hint". Distract lights up only while a timer runs and Sharp eyes only in a game that can give a hint. Guard and Quick paws need no tap and show as a note. A used ability reads "used".

## How it's built

- `battle.js` gets one small object, `mgBoost` (`mul`, `add`, `timed`, `hint`), that the timer and the two pick-the-answer games read. Left alone it changes nothing, so the Test lab arcade, the pet's play time and landmark activities are untouched.
- `pets-rules.js`: `battleHelp(pet)`, `canAssist(help, used, kind, now)`, `freeHit(max, level, hp)`, pure and tested. The five abilities become `live: true`, so they're offered when a slot opens.
- `combat.js`: asks `petBattleHelp()` at the start of a fight, draws the row, applies each assist, and resets `mgBoost` when the fight closes.
- No new save keys: uses live in the battle object, which isn't saved.

## Balance

A fight is 3 to 6 rounds. Ember is worth about one won round, Guard about one lost round, the other three make one round easier. A pet has at most three abilities, and battle XP is already cut by `battleXpPct`.

## Tests

- All 27 abilities are live.
- `battleHelp`, `canAssist` (once a fight; Distract needs a timer; Sharp eyes needs a hint-able game), `freeHit` (never more than the health left).
- Headless: a fight with all five on one pet: hint crosses out 2 of 4 and keeps the right answer, Distract moves the timer bar up, Ember takes 24 of 70, the first lost round is blocked and the second hurts, the fight is won, and the timer is back to normal after. With no pet the row is hidden.

## Art

Nothing new. Still open from before: the 12 idle loops (P5) and optional small icons for the three buttons; until then the buttons are words.
