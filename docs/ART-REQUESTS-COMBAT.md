# Art requests: class battles (plan C1)

For the Pixel Lab session. Class battles (`docs/plans/C1-battle-classes.md`, switch `classes`) run today on stand-ins: coloured tiles with words for the elements, borrowed icons for the new weapons and monster parts, and the sword battle strip for every class. Nothing here blocks the build; each piece makes it read better for a seven-year-old.

Style for all of it: "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, light from the upper left, the same outline weight as `art/icons/*.png`. Icons are 48×48 with about 3 px clear on each side and must read at 18 px on a dark panel (`#2e2b33`).

**Delivered 2026-12-18 (sixth Pixel Lab pass, `art-src/requests/combat.py`; every take in `art-src/requests/cand/combat/`): sections 1, 2, 3, 4 and 6, all at their paths, not wired yet. Section 5 followed the same day (below).** Notes for wiring: the effect strips are 6 frames of 80×80 that fade out over the last two; the three moves animate in place (the arrow and the bolt don't travel), so the code moves them across; `mv_bolt` was drawn cyan and made grey-white so it tints like the other two. Preview sheets: `art-src/combat-preview/`.

## 1. Element icons (most useful first)

One per element and one for Mend, 48×48. They go on the big element tiles in a fight, so a non-reader can pick by picture.

| File | Element | Its mini-game | Look | Tile colour |
|---|---|---|---|---|
| `art/icons/el_fire.png` | Fire | Number duel | A single bright flame with a small spark | `#e2622b` |
| `art/icons/el_leaf.png` | Leaf | Word forge | One broad green leaf with a curled stem | `#4f9a4a` |
| `art/icons/el_water.png` | Water | Memory pairs | A round blue drop with a white glint | `#3d84c6` |
| `art/icons/el_stone.png` | Stone | Path puzzle | A chunky grey-brown rock with one crack | `#8c7b68` |
| `art/icons/el_storm.png` | Storm | Rhythm strike | A yellow lightning bolt under a small dark cloud | `#c9a227` |
| `art/icons/el_light.png` | Light | Lore riddle | A soft golden sun-star with short rays | `#d9b64a` |
| `art/icons/el_shadow.png` | Shadow | Rune | A violet crescent moon with a wisp of dark mist | `#6b5a9c` |
| `art/icons/el_mend.png` | Mend (the heal) | Calm focus | A pale green heart with a small sparkle | green |

## 2. Weapon icons and class badges

48×48, matching `art/icons/sword.png`, `longsword.png`, `greatsword.png`. Today the bows show the feather icon and the staffs the scroll.

| File | Item | Look |
|---|---|---|
| `art/icons/bow.png` | Ash short bow (tier 1) | A plain pale wooden short bow, strung |
| `art/icons/longbow.png` | Yew longbow (tier 2) | A taller dark wooden bow with a wrapped leather grip |
| `art/icons/starbow.png` | Star-string bow (tier 3) | An elegant bow with a glowing pale blue string and small star studs |
| `art/icons/staff.png` | Apprentice staff (tier 1) | A plain wooden staff with a knot at the top |
| `art/icons/oakstaff.png` | Carved oak staff (tier 2) | A carved oak staff holding a small blue crystal |
| `art/icons/runestaff.png` | Runed staff (tier 3) | A dark staff with glowing runes and a floating gold star at its head |
| `art/icons/class_knight.png` | Knight badge | A small shield with a sword across it |
| `art/icons/class_ranger.png` | Ranger badge | A small shield with a bow and arrow |
| `art/icons/class_mage.png` | Mage badge | A small shield with a staff and a star |

## 3. Monster part icons

48×48. Each monster drops its own part, and the Fine weapon recipes need them. Today each borrows the icon in brackets (`MAT_ICON` in `battle.js`; a line is deleted there when its picture arrives).

| File | Part | From | Look |
|---|---|---|---|
| `art/icons/p_wolf.png` | Silver pelt (`hide`) | Gray Wolf | A rolled silver-grey fur pelt |
| `art/icons/p_boar.png` | Boar tusk (`fang`) | Wild Boar | One curved ivory tusk |
| `art/icons/p_goblin.png` | Goblin buckle (`coin`) | Goblin Thief | A dented brass belt buckle |
| `art/icons/p_spider.png` | Spider silk (`feather`) | Forest Spider | A spool of shining white thread |
| `art/icons/p_treant.png` | Heartwood (`wood`) | Angry Sapling | A small glowing amber-cored piece of wood |
| `art/icons/p_bandit.png` | Bandit badge (`coin`) | Road Bandit | A tin badge with a crossed-out crown |
| `art/icons/p_crab.png` | Crab shell (`hide`) | Giant Crab | A red-orange shell plate |
| `art/icons/p_pirate.png` | Pirate coin (`coin`) | Pirate Raider | A gold coin with a tiny anchor stamped on it |
| `art/icons/p_gnoll.png` | Gnoll charm (`amulet`) | Gnoll Raider | A bone-and-bead charm on a cord |
| `art/icons/p_harpy.png` | Harpy feather (`feather`) | Harpy | A long teal feather with a purple tip |
| `art/icons/p_golem.png` | Golem core (`ore`) | Stone Golem | A round stone with a glowing blue centre |
| `art/icons/p_troll.png` | Troll moss (`herb`) | Mountain Troll | A clump of thick green moss with tiny mushrooms |
| `art/icons/p_imp.png` | Imp ember (`flame`) | Fire Imp | A small coal glowing orange |
| `art/icons/p_salamander.png` | Salamander scale (`hide`) | Lava Salamander | A black scale with glowing orange edges |
| `art/icons/p_wyvern.png` | Wyvern frost-scale (`crystal`) | Frost Wyvern | A pale blue icy scale |
| `art/icons/p_wraith.png` | Wraith wisp (`star`) | Sky Wraith | A small swirl of pale light in a glass vial |

## 4. Hit effects

Strips of 80×80 frames, laid out like `art/pets/fx_ember.png` (one row, 6 frames, plays once). Until they arrive a hit is a number popping off the monster.

- Seven element hits, played on the monster: `art/battle/fx_fire.png` (a burst of flame), `fx_leaf.png` (a swirl of leaves), `fx_water.png` (a splash), `fx_stone.png` (rocks bursting up), `fx_storm.png` (a lightning strike), `fx_light.png` (a golden flash with rays), `fx_shadow.png` (a violet puff of mist).
- Three class moves in plain white, which the game tints with the element's colour: `art/battle/mv_slash.png` (a curved sword slash), `mv_arrow.png` (an arrow streaking left to right), `mv_bolt.png` (a ball of magic flying left to right).
- `art/battle/fx_block.png`: a round shield flash for a blocked big hit.

## 5. The hero with a bow and with a staff

**Delivered 2026-12-18 (`art-src/battle/s5_bowstaff.py`, `pick_weap.py`).** The six weapons are layers in `art/heroes_battle.png` and in `BATTLE_ART.weapons` in `look.js`, so a hero with one of them equipped already shows it in battle (`battleHero` in `combat.js`). Bows are drawn in an **archer stance** (Josh, 2026-12-18: hold the bow by its frame, ready to shoot). `s8_archer.py` poses each body with a drawn bow, removes the bow to get the archer body, makes its own 8-frame idle, and swaps the bow tiers in on the pose; `atlas_b.py` adds six archer rows under the guard rows (masks from `arch_masks.py`, hair/hat/face parts and eyes reused at the head offset) and writes `arch[base] = {row, off, head}` to `BATTLE_ART`. `heroBattleStrip` uses those rows for any weapon ending in `bow`. Earlier tries (bow at rest, `s5_bowstaff.py`; bow swapped into the sword grip, `s7_bowswap.py`) are kept as the guard-row bow columns, unused while `arch` is there.

The battle atlas (`art-src/hero`, `BATTLE_ART` in `look.js`) has the 8-frame idle loop for the six body types holding `sword`, `longsword` and `greatsword`. The same loop is wanted holding a bow and holding a staff, three tiers each, as weapon layers in the same layout: `bow`, `longbow`, `starbow`, `staff`, `oakstaff`, `runestaff`. Until then a Ranger and a Mage are drawn with the sword strip.

## 6. Small pieces

| File | What | Look |
|---|---|---|
| `art/icons/focus_on.png`, `focus_off.png` | A Focus pip, full and empty, 24×24 | A small gold gem, and its dark empty socket |
| `art/icons/windup.png` | The "big hit coming" warning, 48×48 | A red-orange exclamation burst |
| `art/icons/hunt.png` | Hunting ground sign, 48×48 | A wooden signpost with a paw print |
| `art/icons/bounty.png` | Bounty poster, 48×48 | A parchment poster with a monster silhouette and a star |

## 7. Family raid bosses and the family pot (plan 52, asked 2026-12-21)

For `docs/plans/52-family-raids.md` (switches `raid`, `pot`). The raid's first step is built and uses each region's monster with a drawn crown as a stand-in; the pot comes later, so nothing waits on these. **Changed 2026-12-21:** the pot's pictures are `starpot.png` and `starpot_full.png`; `pot.png` is already the kitchen's cooking pot and must not be replaced. Wanted before the raid is switched on for the family.

Each boss is a bigger, grander cousin of a monster already in `art/mon/`, so it reads as "the king of those". Same view and light as `art/mon/*.png`, transparent background, 96×96 (twice the usual monster), facing left. Friendly-scary, for a seven-year-old: big and proud, never gory. Names can change in the build; the file names stay.

| File | Boss | Region | Based on | Look |
|---|---|---|---|---|
| `art/mon/raid_vale.png` | The Bramble King | Emberhollow Vale | `boar.png` | A huge old boar with a crown of brambles and berries, moss on its back, small bright eyes |
| `art/mon/raid_wood.png` | Old Mother Oak | Whisperwood | `treant.png` | A broad walking oak with a lantern hanging from one branch and a sleepy, stern face |
| `art/mon/raid_coast.png` | Captain Clatterclaw | Saltreach Coast | `crab.png` | A giant crab wearing a tattered pirate hat, one claw much bigger than the other |
| `art/mon/raid_plains.png` | The Gale Queen | Goldmeadow | `harpy.png` | A great harpy with wheat-gold wings spread wide and a circlet of feathers |
| `art/mon/raid_crag.png` | The Iron Colossus | Ironcrag Highlands | `golem.png` | A towering stone golem banded with iron, a glowing forge-orange crack in its chest |
| `art/mon/raid_ash.png` | Cinderback | Ashen Wastes | `salamander.png` | A long lava salamander with a ridge of glowing embers down its back, curled like a cat |
| `art/mon/raid_peaks.png` | The Winter Wyrm | Starfall Peaks | `wyvern.png` | A pale blue wyvern with frost on its wings and a crown of icicles, stars behind its head |

| File | What | Size | Look |
|---|---|---|---|
| `art/town/raid_banner.png` | The banner across the raid card | 320×96, opaque | Hearthstead's square at dusk from the front, lanterns lit, a big shadow falling across the cobbles from the right; room on the right third for the boss picture to be drawn over it |
| `art/icons/starpot.png` | The family pot | 48×48 | A round clay jar with a cork lid and a painted gold star, a few Stars peeking out of the top |
| `art/icons/starpot_full.png` | The pot when full | 48×48 | The same jar brimming over with glowing Stars, lid off beside it |
| `art/icons/raid.png` | The raid's icon (board line, feed) | 48×48 | A crowned monster silhouette over two crossed wooden swords |


## 8. The regions' Elites (plan 64, asked 2026-12-21)

For `docs/plans/64-ranks-legendary.md` (switch `ranks`). Built; until these land each Elite is the monster it is based on with the Elite badge, so nothing waits on them. Same size, view and light as the monster it is based on in `art/mon/`, transparent background. Each should read as one old, famous individual of its kind at map size, and look nothing like the raid bosses in section 7.

| File | Elite | Based on | Look |
|---|---|---|---|
| `art/mon/elite_vale.png` | Old Greymuzzle | `wolf.png` | A big shaggy old wolf, white muzzle, one torn ear, a scar over one eye |
| `art/mon/elite_wood.png` | Nightsilk | `spider.png` | A black spider with a silver moon mark on its back and glowing pale thread |
| `art/mon/elite_coast.png` | Saltbeard | `pirate.png` | A pirate with a huge salt-white beard, small shells tied in it, a brass spyglass |
| `art/mon/elite_plains.png` | Baron Hackle | `gnoll.png` | A gnoll in a stolen red velvet coat and a dented crown |
| `art/mon/elite_crag.png` | Grumbledeep | `troll.png` | A stone-grey troll with a miner's lamp strapped to its head and crystals growing on its shoulders |
| `art/mon/elite_ash.png` | Sparkwick | `imp.png` | A fire imp with candle-flame hair, blue at the roots, juggling an ember |
| `art/mon/elite_peaks.png` | The Pale Lantern | `wraith.png` | A tall wraith holding a cold white lantern, snow drifting through it |

## 9. Chore monsters (plan 67, asked 2026-12-22)

For `docs/plans/67-chore-monsters.md` (switch `chmon`). Built; until these land each one is an ordinary monster's picture, so nothing waits on them. 96×96, transparent background, same view and light as the rest of `art/mon/`. Funny more than scary: they stand on a 7-year-old's board beside "Tidy your room". Save the file, then set `pic` (the name without `.png`) on its row of `KINDS` in `chmon-rules.js`.

| File | Monster | Stand-in | Look |
|---|---|---|---|
| `art/mon/chore_room.png` | The Messy Room Monster | `goblin.png` | A round, grinning heap of blankets, socks and picture books with two big eyes peeking out |
| `art/mon/chore_laundry.png` | The Laundry Golem | `golem.png` | A golem of folded and crumpled clothes, a laundry basket for a hat, clothes pegs for teeth |
| `art/mon/chore_dish.png` | The Dirty Dish Imp | `imp.png` | A small imp balancing a wobbling stack of plates, a soup bowl on its head, soap bubbles |
| `art/mon/chore_toys.png` | The Toy Troll | `troll.png` | A chubby troll built of wooden blocks and a toy train, a teddy bear under one arm |
| `art/mon/chore_study.png` | The Homework Wraith | `wraith.png` | A friendly wraith of loose paper sheets, an ink-blot face, a pencil behind its ear |
| `art/mon/chore_garden.png` | The Weed Giant | `treant.png` | A shaggy giant of dandelions and long grass, a watering can stuck on one hand |
