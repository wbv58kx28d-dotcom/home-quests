# 16. Armour sets: a set for every region (economy G3c)

`docs/ECONOMY.md` "Armour sets": seven regions, three armour types, four pieces each. A story (plan 15) teaches a region's set; the hero crafts the pieces at Uncommon, improves them, and wearing several of one region's pieces gives a bonus in that region's real-life skill. Behind a new switch, `sets`, which needs `craft`, `gearstats` and `story` to be of use.

## What she sees

1. She finishes the story of Emberhollow Vale. The ending says "New armour recipes: the Hearthguard set".
2. At a Tailor, Tannery or Forge, the four Hearthguard pieces that workshop makes join its list of recipes. Each costs the region's material (herbs in the Vale), the base for its type and a little gold, like any recipe. The basic pieces can be made at Hearthstead's small workshops, so the first sets don't wait for a far town.
3. She wears them from the Armoury. The Armoury shows "Hearthguard 2 of 4" and what the set gives.
4. Later, a real-life boss step in the region's skill teaches how to improve that region's set to Rare. Improving happens at the type's speciality town and keeps the piece.

## The data

All generated, so a set is one line and a new region costs nothing but a colour.

| Region | Set | Material | Item level | Colour | Skill to craft |
|---|---|---|---|---|---|
| vale | Hearthguard | herb | 1 | `#d9713a` | 0 |
| wood | Mosswarden | wood | 4 | `#5c8f3f` | 0 |
| coast | Tidecaller | fish | 6 | `#2f9fb0` | 10 |
| plains | Harvest | grain | 8 | `#d9a528` | 15 |
| crag | Ironbound | ore | 12 | `#5d6f8f` | 20 |
| ash | Cinderforged | obsidian | 18 | `#8c2f2f` | 30 |
| peaks | Starfall | star | 25 | `#8f7be0` | 45 |

| Type | Workshop (its real-life skill) | Base material | Pieces: head, chest, hands, feet | Stats: head, chest, hands, feet |
|---|---|---|---|---|
| Cloth | Tailor (Fellowship) | 1 leather | hood, robe, wraps, slippers | INT, INT + CHA, CRE, CHA |
| Leather | Tannery (Hearthkeeping) | leather | cap, jerkin, bracers, boots | FLX, END + FLX, FLX, END |
| Metal | Forge (Tinkering) | ingots | helm, breastplate, gauntlets, sabatons | STR, END + STR, STR, END |

- **Cost of a piece:** 2 of the region's material and 2 base (the chest 3 and 3; cloth always 1 leather), and gold of 20 + 6 × item level (the chest half as much again).
- **Stat points** come from the gear stats already built (plan 03): item level and rarity. A set piece has no % bonus of its own; the set has.
- **Items** are 84 catalogue entries added to `ITEMS` when the game starts (`set_<region>_<type>_<slot>`), marked so that shops and monster drops never offer them. Recipes are 84 `CRAFT` entries of a new kind, `how: 'story'`: hidden at the workshop until known, never sold.
- **Icons:** the 12 delivered grey armour icons and their masks (`art/icons/armour/`) are recoloured once, by a script, into 84 small files (`art/icons/set_<region>_<type>_<slot>.png`). Files, not a canvas in the page, so every place that draws an item icon works unchanged. `art-src/armour/sets.py` holds the colours; rerun it to change one.

## Learning

- `storyDone {region}` teaches all 12 recipes of that region (the three types; there are no classes and pieces mix). The story's ending lists it. *Open question to Josh; built this way.*
- **Rare:** a real-life boss step in the region's own skill (the Vale's is Hearthkeeping), once that region's story is told, teaches "improve the Hearthguard set to Rare". Like other earned recipes it can be bought instead (the Rare recipe price, `recipeGold3`), at a workshop that could do the work.
- **Epic** is reachable since plan 40: the step needs a Guardian trophy from Cloudclimb Tower (floor 30 up). **Legendary** is in the table (`IMPROVE`) but not reachable: it wants a long real-life achievement that doesn't exist yet, and the Armoury says nothing about it until it does.

## Improving

At the workshop of the piece's type in its speciality town (Port Brine's Tailor, Crossroads Keep's Tannery, Anvilhold's Forge), an "Improve" list shows the set pieces she owns of that type.

| To | Skill | Region material | Base | Gold |
|---|---|---|---|---|
| Rare | 20 | 4 | 2 | 80 |
| Epic | 45 | 6 | 3 | 200, and a trophy |
| Legendary (later) | 70 | 8 | 4 | 500, and 3 star crystal |

The piece becomes a piece of its own in `state.inv` (`{uid, id, r, ilvl}`, the form the Armoury already reads); if she was wearing it, she still is.

## The set bonus

Counted by region, whatever the type, so cloth and metal pieces of one region add up.

- **2 pieces:** +5% XP in the region's skill.
- **4 pieces:** +10% instead, and trips into that region cost 1 AP less (the `trip:<region>` bonus pets already use).

It goes through `fxSource`, so everything that reads bonuses sees it.

## Where it lives

- `sets-rules.js` (pure): the tables, `setItems()`, `setRecipes()`, `setCount()`, `setFx()`, `improveCheck()`, `improveApply()`, `upgradeFor()`.
- `sets.js`: adds the items and recipes, listens for `storyDone` and boss steps, draws the Improve list (a second `shopExtra('workshop')`), the Armoury line, a Test lab card.
- `craft-rules.js`: a recipe may name the town tier it needs (`at`) apart from its rarity tier, so an Uncommon set piece can be made at Hearthstead. `craft.js`: story recipes are hidden until known.
- `story.js`: the ending shows lines that listeners of `storyDone` add (`notes`).
- `gear.js`: the Armoury prints the set lines.
- Save: nothing new. Recipes and upgrades are ids in `state.craft.known`; pieces are in `state.inv`.

## Not in this plan

- Armour drawn on the hero (the Pixel Lab trial comes first; `docs/ART-REQUESTS-GEAR.md` section 4).
- Epic and Legendary (elites, long achievements).
- Set pieces as monster drops or shop stock.

## Checks

- `tests/sets.test.js`: 84 items and 84 recipes, every icon file exists, costs, the bonus at 1, 2 and 4 pieces and across types, improve checks and apply, the upgrade a boss step teaches.
- Smoke: finish the Vale story in the Test lab, craft a piece at Hearthstead, wear two, see the bonus; learn the upgrade, improve at the speciality town, still worn.
- `npm test`, lint, format.
