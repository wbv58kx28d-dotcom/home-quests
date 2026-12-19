# Plan 37: Choose your starting weapon

**Goal:** the hero feels like hers from the first minute. A new hero picks a sword, a bow or a staff, which starts her as a Knight, a Ranger or a Mage (class battles, plan C1). Nothing is locked: the weapon in hand is the class, so she can switch any time by holding another.

Behind a new switch, `firstweapon` (off). It needs `classes` on, since bows and staffs only exist with class battles.

## Josh's calls (2026-12-19)

- The pick gives the **tier 1 weapon free, already in her hand**: Iron short sword (Knight), Ash short bow (Ranger), Apprentice staff (Mage). No class XP head start.
- **Any hero with no weapon yet** gets the pick: new heroes and existing ones who never got a weapon. A hero who owns any weapon (in the pack or in hand) is left alone.

## How it works

- On loading a hero (`onLoadChar`), once nothing else is showing (Who's playing picker, another card, the tour, a town, a battle, cook mode), a "Choose your weapon" card opens with three big buttons. Each shows her own hero holding that weapon (the battle idle loop, `heroBattleStrip`), the class badge and name, the weapon's name and one line a 7 year old gets:
  - Knight: "Brave and tough. Takes a hit and keeps on going."
  - Ranger: "Quick and sharp-eyed. Fast answers hit twice as hard."
  - Mage: "Clever with magic. Hits extra hard when the element is right."
- A tap puts the weapon in `state.inv`, equips it, sets `state.wpick` to the class, saves, writes a feed line ("picked up an Ash short bow and became a Ranger") and shows a toast.
- The first-run tour waits until the card is closed (it already waits on any open card).
- Closing the card without a pick (tap outside, Escape) puts it off until the hero is loaded again.

## Save

- `state.wpick`: `''` until picked, then `knight` / `ranger` / `mage`. **STATE_V 18.**
- The Admin reset's "Gear" group clears it with the pack, so a reset hero picks again.

## Not changed

- Shop and crafting recipes for the first bow and staff stay as they are.
- No rules change: the hero writes only its own save.

## Art

None needed: the weapon icons, class badges and the hero-holding-weapon battle strips were delivered with plan C1 (`docs/ART-REQUESTS-COMBAT.md` sections 1 and 5).

## Code

- `firstweapon-rules.js` (pure): `START_WEAPON`, `PICK_LINE`, `ownsWeapon`, `pickDue`, `pickWeapon`.
- `firstweapon.js`: the card, switch, `stateDefaults({ wpick: '' })`.
- Tests: `tests/plan37.test.js`.
