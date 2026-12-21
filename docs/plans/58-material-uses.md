# 58. What each material makes

Switch `matuse` (off), group Gear, crafting and home. Needs `craft`. No new save keys, no new art.

## Why

The town signs (plan 56) say what each workshop does with a material, but only once you are in the town. With hide in the pack, the question comes earlier: what is it for, and where do I take it?

## What shows

- **Materials sit in an even grid** (with the switch on or off), grouped as Gathered, Made at workshops, Meals and From monsters. Each keeps its place as the counts change.
- **Materials on the Me tab are buttons.** Tapping one opens a box with how many you have and what it makes.
- **It follows the chain.** "Made from Hide" lists leather and the short bow; "Then made from Leather" lists boots, cap, gloves and the rest. A thing that needs both is listed once, at the first step.
- **Each row says where** (the workshop, then the towns that have it at the right size), what it needs against what you have, and either "Ready to make" or the first thing missing.
- **Recipes not learned yet** and **furniture** are folded, unless they are all there is.
- Armour set improvements for pieces you own and things for the plant shelf are in the lists too.
- A material nothing uses yet says so, and that the market buys it. A meal says what eating it gives.

It only shows. Making and learning stay in the towns.

## How it works

`matSteps` in `craft-rules.js` builds the steps. `matuse.js` draws them from `craftUses()` in `craft.js`, and other modules add their own with `matUses(fn)` (`plants.js`, `sets.js`). Rows are checked as if standing in the workshop's own town, so only your own gaps show.

Tests: `tests/plan58.test.js`.
