# Plan 45: Quest tabs

Switch `questtabs` (off by default; needs `questtypes`). Group: Quests, chores and routines.

## Why

With plan 35 every quest type is a folding card, all on one long scrolling page. Josh (2026-12-21) asked for a
sub-tab per quest type instead, plus a button for the Cloudclimb Tower on the Quests tab. He picked two layouts
from mockups and wants both, with a toggle so each player chooses.

## What it does

- The type cards become tabs. One type is open at a time, drawn as a plain card (same header: name, how often,
  reward bars, status badge) with its rows below. Nothing folds.
- **Side** (default, mockup C3): a rail down the right edge, in thumb reach on a big phone. From the top: an
  "I need" tab, the types (picture, short name, count badge, gold when due today), then the Tower.
- **Top** (mockup A): the Tower as a banner (best floor, reward fights left today, Climb), then a row of chips you
  swipe along, with "I need" as the last chip.
- A small Top / Side toggle above the tabs. The choice is kept on the device (`hq-qlayout`).
- The open tab is kept for the visit. A new visit opens on the first type with something due today, else the first.
- **I need** tab: the reward chips (no "All types"), then the same ranked single-quest list as before. A row's Open
  goes to that type's tab.
- **Resources** (added 2026-12-23, needs `gather`): under the reward chips, an "On the map" row with a chip for every
  material that has a gathering spot (herbs to star crystal). No quest pays these, so a tap opens the Map with the
  spot in the middle and its card up, on the 3D land or the painted map, whichever that region uses. With several
  spots (grain today) it goes to the one fewest AP away that she can enter, and the card links to the others. A spot
  in a region still shut to her shows under its fog, with the level on the card. Hide, fang and monster parts have
  no fixed place, so they get no chip.
- **Tower**: shows only when `tower` and `classes` are on. Goes to `#tower`.
- Kid board and grown-up board both use it (it lives in `typeCards`).
- **Wide screens** (Josh 2026-12-21: the iPad left empty space): with tabs on, the board drops its 760px cap and the
  kid board widens to 1180px from 900px wide. A type's rows flow into as many columns as fit: kid tiles from 300px,
  grown-up rows from 400px, Repeatables and the I need list from 540px (they carry a when-picker and a heart). One
  column on a phone. From 900px the rail is a 190px labelled list (picture, name, count in a row); 760-899px it is
  110px; the top chips wrap instead of scrolling.

## Code

- `questtypes-rules.js`: `LAYOUTS`, `layoutRead`, `pickTab`, `tabCount`, `tabName` (pure, tested in
  `tests/questtabs.test.js`).
- `questtypes.js`: `tabsOn()`, `cardHtml()` (one card, folding or as a tab page), `tabsHtml()`, `towerBtn()`,
  click handlers `data-qttab`, `data-qtlay`.
- `gather.js`: `matChips()`, `data-findmat`, `data-findplace`; `spotsFor`, `nearestSpot` in `gather-rules.js` (tested
  in `tests/gather.test.js`); `showPlace(id)` in `travel.js` opens the Map on any place.
- `questtypes.css`: `.qtt`, `.qtside`, `.qttop`, `.qttab`, `.qttower`.
- No save change, no rules change, no Stars change.

## Not done / later

- Short tab names that are not the type's own name: Festival, Chains, Pet. If the rail feels crowded with many
  types, an icon-only rail (mockup C2) is the fallback.
- Tower art: uses `art/icons/cloudclimb.png` and `art/tower/sky_3.png`. No new art asked.
