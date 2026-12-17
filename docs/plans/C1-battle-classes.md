# Plan C1: battles with classes, elements and abilities

**Goal:** a fight becomes a turn-based battle where she picks an ability, and a learning mini-game decides how well it lands. The weapon in her hand is her class, each class has its own level, and elements beat each other in a wheel. The thinking stays at the centre: every ability runs a mini-game, and the smart pick is usually the element she finds harder.

**Switch:** `classes`, off by default. With it off, battles work exactly as they do today.

**Checked against `main` at 7d26cca** (after PR 87). This is an original design; class, element and ability names below are ours.

## Josh's calls (2026-12-17)

1. The mini-game belongs to the **element**, not the fighter type. Every class has every element (a fire sword strike, a fire arrow, a fire spell), so every hero meets every mini-game, and elements work rock/paper/scissors.
2. **The weapon type is the class.** She changes class by changing weapon, any time. Classes level on their own. **Hero level and class level are separate:** hero level opens areas and quests; class level gives the class bonuses, the quality of weapon that class may use, and which special attacks she has. Abilities come in tiers: tier 1 hits one enemy, higher tiers get stronger and then hit an area.
3. A class levels up **only by fighting with its weapon**. Hero level is untouched.
4. A mini-game result has **three grades and never a zero**: wrong is a weak glancing hit, right is the full ability, fast or flawless is a critical with a bonus.
5. On the monsters' turn, normal hits just land. **Only a big, telegraphed attack** gives her a quick block game.
6. **Focus pips** limit the strong abilities: tier 1 is free and good answers earn pips; tiers 2 and 3 spend them.
7. **More fights:** hunting grounds in every region, more wandering monsters, and a daily bounty. Monsters drop special parts that gear recipes need.
8. The first build has **three classes: sword, bow, staff**.

## 1. Elements and their mini-games

Seven elements, each tied to one of the eight mini-games in `battle.js`. The eighth game, Calm focus, is the heal.

| Element | Mini-game | What she practises |
|---|---|---|
| Fire | Number duel | Maths |
| Leaf | Word forge | Spelling |
| Stone | Path puzzle | Planning ahead |
| Storm | Rhythm strike | Timing and music |
| Water | Pairs | Memory |
| Light | Lore riddle | Reading and knowledge |
| Shadow | Rune | Patterns |
| (Mend) | Calm focus | Breathing and calm |

**The wheel:** Fire burns Leaf, Leaf cracks Stone, Stone grounds Storm, Storm shocks Water, Water douses Fire. Light and Shadow sit outside the wheel and are each strong against the other.

- Strong element: 150% damage, and the hit is marked "Strong!".
- The monster's own element: 50% damage, "It shrugs it off".
- Anything else: 100%.

Every monster gets an element (table in section 7). The battle screen always shows it, and the ability buttons show a green up arrow or a grey down arrow, so she never has to memorise the wheel. The old "weak to steps / quests / battles" stays as it is and only affects how real life wears a wandering monster down.

## 2. Classes

The weapon's type sets the class. A new field on weapons, `wt`, is `sword`, `bow` or `staff`. With no weapon she fights as a Knight with a wooden practice sword (tier 1 power, no stats).

| Class | Weapon | Main stat | Class bonus | Ability names, tier 1 / 2 / 3 |
|---|---|---|---|---|
| Knight | Sword | Strength | 20% more health; normal monster hits hurt 15% less | Strike / Cleave / Whirl |
| Ranger | Bow | Flexibility | A critical does 200% instead of 150% | Arrow / Piercing Arrow / Arrow Rain |
| Mage | Staff | Mind | A strong element does 175% instead of 150% | Bolt / Blast / Tempest |

An ability's name is its element plus the class word: "Fire Strike", "Leaf Arrow", "Storm Tempest". That gives 63 abilities from 7 elements, 3 tiers and 3 classes without 63 things to learn.

The main stat is the hero's total stat (real life plus the capped gear part, `statTotal`), so real-life quests make her class hit harder. Gear stats keep their half-of-real-life cap.

### Class levels

- Each class has its own level, 1 to 30, stored as XP per class.
- **Class XP** comes only from winning a fight with that weapon in hand at the end. A lost or abandoned fight gives none. XP per win is 10 + 2 × the monster's content level, per monster beaten, times the challenge multiplier (easy 0.75, hard 1.25, as rewards work today).
- A monster more than 5 content levels under the class level gives a quarter of the class XP, so a high class cannot be ground on wolves, but a new class levels quickly in the Vale.
- The curve reuses the shape of the hero curve (`LEVEL_XP`), scaled so the cap takes about 600 wins. At 10 to 18 AP a day, with travel and gathering also wanting AP, that is roughly a year for one main class with enough left over to take a second class to about 20. One Admin number, `classXpPct`, scales it.
- A level-up shows on the victory screen with what it opened.

### What a class level opens

| Class level | Opens |
|---|---|
| 1 | Fire, Leaf and Water at tier 1; Mend |
| 2 | Stone |
| 3 | Storm |
| 5 | Light |
| 7 | Shadow |
| 10 | Tier 2 of Fire; **tier 2 weapons** of this class |
| 11 to 16 | Tier 2 of Leaf, Water, Stone, Storm, Light, Shadow, one a level |
| 20 | Tier 3 of Fire; **tier 3 weapons** of this class |
| 21 to 26 | Tier 3 of the other six, one a level |
| 30 | Class title "Master Knight / Ranger / Mage" |

Every class level also adds a little power (section 4).

## 3. A turn

The fight is hero turn, then monsters' turn, until one side is out.

**Her turn**

1. She taps an **element** (seven tiles, with the strong/weak arrow against the monster she's aiming at).
2. If she has more than one tier of it, she taps the **tier**. Each shows its pip cost. With only tier 1 this step is skipped.
3. With more than one monster and a single-target ability, she taps the **target** (the first one is picked already).
4. The element's mini-game plays at the challenge she has set (easy, medium, hard), the same games as today.
5. The grade decides the result.

She can use **Mend** instead of attacking: Calm focus plays, and a pass heals 30% of her health. Once a fight, as today.

**Grades**

| Grade | How | Damage | Focus |
|---|---|---|---|
| Glancing | Wrong, or time ran out | 35% | none |
| Solid | Right | 100% | +1 pip from a tier 1 ability |
| Critical | Right with at least half the timer left (Admin number `critTime`), or every beat hit in Rhythm strike, which has no countdown | 150% | +2 pips from a tier 1 ability |

A glancing hit can never land the last blow on the last monster (it leaves 1 health), so every win ends on a right answer.

**Tiers and Focus**

| Tier | Hits | Power | Costs |
|---|---|---|---|
| 1 | One monster | 100% | Free, and earns pips |
| 2 | One monster | 200% | 2 pips |
| 3 | Every monster | 130% each | 3 pips |

She holds at most 5 pips, starts a fight with 0, and they don't carry over. Tiers 2 and 3 never earn pips. Pips are spent when the ability is chosen, so a glancing tier 3 is a real loss and worth thinking about.

**Monsters' turn**

- Each monster still standing hits for its attack value.
- Every third turn the lead monster **winds up**: at the start of her turn a banner says "The Troll is winding up a big hit!". After her action, a block game plays: the monster's own element's mini-game on easy with a short timer.
  - Miss: the big hit lands at 150% of a normal hit.
  - Solid: she blocks half of it.
  - Critical: she blocks all of it and gains 1 pip.
- A pet's Guard blocks the first hit of any kind, as today.

## 4. Numbers

All in `class-rules.js`, pure and tested, with Admin numbers for the ones marked.

- **Hero health:** 60 + 3 × hero level + 2 × Endurance, as today (Knight 20% more).
- **Power:** 8 + 2 × class level + 4 × weapon tier + main stat points.
- **Damage:** power × tier × grade × element × level gap, rounded, at least 1.
- **Level gap:** a monster's level is its region's (1, 4, 6, 8, 12, 18, 25). A class under that level hits 10% softer for each level it is short, down to a fifth. Being over adds nothing. This is what sends a new class back to the early regions.
- **Monster health and attack:** the tables in `battle.js` stay. In a pack each monster has 70% of its health and hits at 60% (two) or 40% (three).
- **What the tests hold the numbers to** (a simulation in `tests/class.test.js`, answering 70% right with one critical in four and always picking a good element): a class at the monster's level beats any single monster in 2.5 to 6 turns, wins at least 85% of the time and ends with 30% health or more; a pack of three at class level 18 and up takes 5 to 9 turns and is won at least 80% of the time; a class 8 levels under the monster loses more often than it wins.
- **Hero level still matters in a fight** only through health and through where she may go.

## 5. More fights

**Hunting grounds.** When she stands at any place outside a town, the Map tab shows a "Hunting ground" card. It lists the monsters of that region with their element; she picks one and a fight starts for the usual 1 AP. No daily limit: AP from real life is the limit.

- Pack size is her choice: one monster always, a pack of two from class level 10, a pack of three from 20. The monster she picked leads; the others are from the same region.
- A hunt pays class XP, gold (half a wandering monster's), parts and the special drop chance. It pays **no hero XP**, so hero level keeps coming about 70% from real life however much she hunts.
- No change to `world.js`: the row comes from the place's kind and region.

**More wandering monsters.** Up to 5 on the map (was 3) and 2 or 3 new a day (was 1 or 2), as Admin numbers `encMax` and `encNew`. These stay single monsters that real-life quests and steps wear down, they keep their wounds, and they pay hero XP as today.

**Daily bounty.** Each day one monster type is posted, picked from regions she may enter. Her first win against it that day (a hunt or a wanderer) pays double class XP and a sure special drop. It shows on the map sheet, the hunting rows and the kid board.

## 6. Special drops and gear recipes

Each of the 16 monsters gets one part of its own (table below). Winning a fight against it drops the part 25% of the time (`partPct`), always on the bounty.

Six new **Fine** recipes, at the forge (swords) and the sawmill (bows and staffs), make the **tier 2 and tier 3 weapon of each class** out of ordinary materials plus two kinds of monster part (for example: Fine yew longbow = 4 planks + 2 Spider silk + 2 Harpy feathers). A Fine weapon comes out one rarity above the shop's. That makes the three tier 3 Fine weapons Epic, the only Epic gear until elite monsters exist (armour sets stop at Rare, plan 16). It is meant: rarity moves a weapon's stat points, which are capped at half her real-life stats, not its hit power, and the recipe already asks for a real-life boss step and parts from two late monsters. Twelve of the sixteen parts are used; the other four (Silver pelt, Goblin buckle, Pirate coin, Gnoll charm) sell at the market and wait for armour recipes. Like other earned recipes, a Fine one is taught by a real-life boss step or bought with gold. The shop keeps selling the plain weapons for gold, so nobody is stuck behind a drop. The first bow and staff also have plain starter recipes at the sawmill.

Parts are ordinary materials in `state.mats`, so the pack, the market and the crafting screens handle them with no new save key.

## 7. Monsters: element and part

| Monster | Region | Element | Strong against it | Special part |
|---|---|---|---|---|
| Gray Wolf | Vale | Shadow | Light | Silver pelt |
| Wild Boar | Vale | Stone | Leaf | Boar tusk |
| Goblin Thief | Vale | Fire | Water | Goblin buckle |
| Forest Spider | Wood | Shadow | Light | Spider silk |
| Angry Sapling | Wood | Leaf | Fire | Heartwood |
| Road Bandit | Wood | Storm | Stone | Bandit badge |
| Giant Crab | Coast | Water | Storm | Crab shell |
| Pirate Raider | Coast | Storm | Stone | Pirate coin |
| Gnoll Raider | Plains | Stone | Leaf | Gnoll charm |
| Harpy | Plains | Storm | Stone | Harpy feather |
| Stone Golem | Crag | Stone | Leaf | Golem core |
| Mountain Troll | Crag | Leaf | Fire | Troll moss |
| Fire Imp | Ash | Fire | Water | Imp ember |
| Lava Salamander | Ash | Stone | Leaf | Salamander scale |
| Frost Wyvern | Peaks | Water | Storm | Wyvern frost-scale |
| Sky Wraith | Peaks | Light | Shadow | Wraith wisp |

Each region has at least two different "strong against it" elements, so one favourite mini-game never carries a whole region.

## 8. What else changes

| System | Change (only with the switch on) |
|---|---|
| **Gear** | Weapons get `wt`. Three bows and three staffs join the three swords (tiers 1, 2, 3), in the shop and as recipes. A weapon needs **class level** 1 / 10 / 20 instead of hero level; all other gear keeps hero level. Bows give Flexibility and staffs give Mind where swords give Strength (`SLOT_STAT` by weapon type). The shield slot works with every class. The Armoury shows which class a weapon is and the level it needs. |
| **Hero screen** | A "Classes" card: the three classes, level and XP bar each, the one in hand marked, and what the next level opens. |
| **Leveling** | Hero curve untouched. Battle hero XP stays at `battleXpPct` for wandering monsters and the bounty; hunts pay none. |
| **Rewards** | Gold and parts from hunts are new income: hunts pay half gold, and `docs/ECONOMY.md` gets the new sources. Gear drops (8%) stay on wandering monsters only. |
| **Pets** | All five battle abilities carry over through `mgBoost`: Ember is a free tier 1 hit of no element, Distract and Quick paws add time, Sharp eyes hints in Fire and Light, Guard blocks the first hit, including a big one. Pet XP and finds from battles are unchanged. |
| **Crafting** | New parts in `MATS`, new weapon recipes in `CRAFT`, both ignored while the switch is off. |
| **Old battle** | The streak bonus and the random game bag are not used in class battles (pips and her own pick replace them). Stew, flee and the AP refund before the first turn work the same. |
| **Shop spells** | The daily "spells" bought in town (Hearthfire, Second Wind and so on) are real-life boosts and stay as they are. Battle moves are called **abilities** everywhere so the two never share a word. |
| **Kid mode** | The bounty shows above the monster list on the board and the map. Battle buttons follow `docs/UI-STYLE.md` kid sizes. A bounty line on the kid board's own banner is left for the kid-mode stream. |
| **Test lab** | A "Class battles" card: set the class in hand to level 1, 10, 20 or 30, add 3 of every monster part, post the bounty again. |
| **Save** | Two new keys, `state.cls` (XP per class) and `state.hunt` (the day's bounty and whether it's claimed), registered, with `STATE_V` up by one. Coordinated with the roadmap thread before the bump. |
| **Firestore rules** | No change. |

## 9. How it's built

Four builds in one PR (this thread has one branch), each behind `classes`, each with tests and a headless smoke run. The turn loop lives in `combat.js` beside the old one, which is untouched while the switch is off.

1. **Rules and the new fight.** `class-rules.js` (elements, wheel, grades, power, damage, pips, class XP and levels, the simulation tests). `battle.js`: the timer reports how much time was left, and games report "flawless"; nothing else in the mini-games changes. `combat.js`: the new turn loop and screen, block game included, entered from `openBattle` when the switch is on. Save keys and the Classes card. Sword only is enough to play it.
2. **Packs, hunting grounds, bounty, more wanderers.** Targeting, tier 3 on every monster, the "Hunt here" row, `encMax` / `encNew`, the bounty.
3. **Bows, staffs, parts and recipes.** The six new weapons, class-level requirements, stats by weapon type, the 16 parts, the weapon recipes, Armoury labels. Until the bow and staff battle art arrives, the hero is drawn with the sword strip and the ability names and effects still follow the class.
4. **Polish and art wiring.** Pets check, Test lab tools, Admin card "Classes and abilities", art wired as it is delivered, `docs/ECONOMY.md` and `docs/PARALLEL-PLAN.md` updated.

## 10. Tests

- Wheel: every element has exactly one it is strong against and the monster's own is resisted; every region offers at least two different strong elements.
- Grades, pips (never above 5, never negative, tiers 2 and 3 refuse without pips), the glancing hit that cannot finish a fight.
- Class XP and the level table: 30 levels, the unlock at each level, the quarter XP rule.
- The fight simulation targets in section 4.
- Bounty: one a day, claimed once, sure drop.
- Weapon requirements use class level only with the switch on; with it off every existing test passes unchanged.
- Headless: a full fight as each class; a pack of three with a tier 3; a wind-up blocked, half blocked and missed; a class change between two fights; a hunt, a bounty win and a crafted tier 2 weapon.

## 11. Art

All requests go in a new `docs/ART-REQUESTS-COMBAT.md` and the index. None block the build: until art arrives, elements are coloured tiles with a word, and effects reuse the pet effect strips.

- 8 element icons (seven elements and Mend), 48×48.
- 7 element hit effects, strips of 80×80 frames like `art/pets/fx_*.png`.
- 3 class move effects (slash, arrow, bolt), tinted per element in code.
- The hero's battle strips holding a bow and a staff (three tiers each), for the six body types, to join the three swords in the battle atlas.
- 6 weapon icons (three bows, three staffs) and 3 class badges.
- 16 monster part icons, 48×48.
- A wind-up warning mark, a Focus pip (empty and full), a hunting-ground sign and a bounty poster.

## 12. Left out on purpose

- More classes (shield, wand): each is a new weapon type with its own row in the class table, later.
- Status effects (burn, freeze, stun) and monster abilities beyond the big hit.
- Tier-raising the mini-game difficulty: the challenge stays hers to set.
- Fights with other family members' heroes side by side.
