# 56. Town shops in groups, a sign for every workshop

Switch `shopsigns` (off), group Gear, crafting and home. No new save keys, no new art.

## Why

Finding where to turn hide into leather was hard. Hearthstead's Workshops sheet held seven workshops in one list, about nine phone screens long (fourteen with a home and a plant shelf), with the Tannery six screens down. Things that could be made now were mixed with recipes to buy and recipes the town can't make. The Outfitter was eight screens, with the stylist at the very bottom.

## What changes with the switch on

- **The town page** groups its signs: Buy (Blacksmith, Outfitter, Market), Make (one sign per workshop), Learn (Mage Tower, Trainer's Hall), Pets and home (Stable, Land office). Each workshop's sign names what goes in ("Hide into leather, boots, packs") and has a green badge with how many things can be made there now.
- **Each workshop has its own sheet**, in this order: Ready to make, Not ready yet (short of materials, gold, skill or room, with the reason), then folded: Recipes to learn, Made only at another town, You already have these, Furniture for your home. Furniture that is ready sits with the other ready things. Armour set improvements and things for the plants follow, in the workshop that makes them.
- **A recipe to learn says where it is made** when this town's workshop can't make it, before the gold is spent.
- **The Market** at Crossroads Keep has its own sign, with its seeds.
- **The Outfitter** has tabs: Gear, Looks (folded by kind), Stylist.
- **The Blacksmith** lists swords, bows and staffs under their own headings when class battles are on.
- On a tablet the signs sit four across and the rows in two columns.

With the switch off, everything is as before, except that a heading with nothing under it (the Blacksmith's Head and Hands in small towns) is no longer shown.

## How it works

`SHOPS` in `shop.js` has an entry per workshop (`ws_forge` and so on) and one for the market; `shopGate` shows either those or the old Workshops sign. `SIGN_GROUPS` is the order on the town page. The sheets still come through `shopExtra`, now per workshop; `shopReady` gives a sign its count, and `shopFold` draws a folded part that stays open through a redraw. `recipeShelf` in `craft-rules.js` picks the part a recipe goes in.

Starting from a material ("what can I make with this hide?") is on the Me tab: [58-material-uses.md](58-material-uses.md).

Tests: `tests/plan56.test.js`.
