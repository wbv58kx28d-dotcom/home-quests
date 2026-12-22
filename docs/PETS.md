# Pets: design, roadmap and art list

A plan for a pet module in Home Quests. Written 2026-12-15 against `main` at `3042ff7` (Stage 0 S1 landed, S2 open as PR 30). Nothing here is built yet.

All numbers are starting values to tune in play. They belong in `settingDefaults()` so Josh can change them in Admin without a deploy.

## What it is

Heroes find eggs and baby animals while questing and exploring. A find becomes a pet, the pet bonds with its hero, grows through five stages, learns abilities shaped by the hero's stats and professions, and gets a new choice of colours each time it grows.

The first three kinds are **dragons, wolves and cats**. More kinds follow the same pattern.

## Decided with Josh

| Question | Answer |
|---|---|
| What bonds and grows a pet | Real-life quests and in-game play both count, half and half. This follows Josh's goal of a 50/50 balance between real life and the game. |
| How many pets | A collection. One companion is out at a time, and only the companion bonds, grows and uses abilities. |
| What abilities do | Each ability is one small real-life perk or one in-game perk: travel, professions, crafting, loot, battle or a bonus Star. |
| Which abilities are offered | Three offers each time a slot opens: one from the hero's top stat, one from their top profession, one only that kind of pet can learn. |
| When the hero is away | Nothing is lost. Bond and growth never go down, and the pet gives a welcome-back bonus. |
| Kinds to start | Dragon, wolf, cat. |
| Growth stages | Five per kind (see "Growing"). |
| Bonus Stars from pets | Yes, capped at 1 a day in total, with an on/off switch in Admin. |
| The stable | Its own building in every town. |
| A kid letting a pet go | Needs a grown-up's OK through the grown-ups' inbox. |

## The loop

1. **Find** an egg or a baby animal.
2. **Warm it up** by doing a few quests. A dragon egg hatches; a shy pup or kitten comes out of hiding.
3. **Name it.**
4. **Bond** every day through real-life quests and through adventuring together.
5. **Grow** when both the hero's level and the bond are high enough. Pick a palette. From the third stage on, pick a new ability.
6. **Find more**, keep them in the stable, and swap the companion in town.

## Finding

- **The first pet is guaranteed.** A starter quest, "A sound in the hedgerow", is a three-step introduction that teaches how the game plays, for kids and grown-ups alike (Josh, 2026-12-16): 1) do a real-life quest (Stars and AP; the intro then tops up the AP pool for the cheapest road from home), 2) travel on the map, 3) play one mini-game to coax the find out (win or lose; the same games fight monsters). Then a choice of the three kinds. Steps count only in order (`INTRO` in `pets-rules.js`). A new player, and a 7-year-old in particular, should have a pet in the first day.
- **After that, finds come from play:**

| Source | Chance | Hook |
|---|---|---|
| Discovering a new place | 25% | `arrive()` in `travel.js` |
| Opening the weekly cache | 15% | weekly cache in `board.js` |
| Finishing a quest chain or a boss step | 10% | `award()` with `boss` |
| Finishing a book | 10% | book finish in `reading.js` |
| Winning a battle | 3% | `victory()` in `combat.js` |

- **Bad-luck guard:** each miss adds to a counter; the tenth eligible event since the last find always pays out. No find is ever bought with Stars. Finds are never sold for real money or real rewards.
- **Every kind can be found from the first region on.** The region decides the *colours*: a pet found in the Ashen Wastes arrives with the Ashen palette unlocked, and that palette can't be had any other way. This gives late regions something to offer without making a child wait months for a dragon.
- **The stable holds six pets.** A find with a full stable waits (one at a time) until there's room. Letting a pet go pays a few treats. For a `kid` character, letting go files a request in the grown-ups' inbox (`asks` with `kind: 'release'`, the same flow as chore checks) and happens only when a grown-up approves; for everyone else it's the usual two-tap confirm with Undo.
- Built in P3: chances, the guard, stable size, treats for letting go and treats a day are Admin numbers (`petFind*`, `petGuard`, `petSlots`, `petLetGo`, `petTreatDay`). Finished books count as boss steps (they share the 10%). The weekly cache is spotted by its reward text in `afterAward`. Region palettes are `REGION_PALS` in `pets-rules.js`, one per map region for every kind. A hero's only pet can't be let go. Swapping happens only at a town's Stable; the Pets screen lists the stable. A kid's let-go request is settled by `pets.js` from its own listener on `asks` with `kind == 'release'`.

## Warming up

A new find needs **6 hearts** before it becomes a baby (see "Bond" for hearts). At the daily limit that is one day; at a relaxed pace, two or three.

- Dragon: the egg wobbles, cracks, hatches.
- Wolf and cat: the shy foundling peeks out, then comes to the hero.

The hatch gets its own full-screen moment with the naming box, not a toast.

## Bond

Bond is counted in hearts and never goes down.

Each day has **two halves of 5 hearts**:

| Half | Earned by | Limit |
|---|---|---|
| Real life | 1 heart for each real-life quest, meaning anything that pays Stars (including a kid's quest still waiting for a grown-up's check) | 5 a day |
| Adventure | 1 heart for each battle won, place reached, place discovered, or game of "play with your pet" (one of the existing mini-games) | 5 a day |

So the most a pet can gain in a day is 10, and neither half can make up for the other. The pet screen shows the two halves as two rows of hearts, so it's plain which half is still empty.

- **Welcome back:** after 3 or more days away, the first real-life quest fills the whole real-life half. This reuses the existing `rested()` test in `core.js`.
- **Treats** give 1 extra heart outside the limits, at most 2 a day. They come from letting a find go and, once the recipe book exists, from cooking a real recipe (see Phase 6).
- Hearts earned while no pet is out are not saved up.

## Growing

A pet grows when the hero's level **and** its bond both reach the mark. Level keeps a pet in step with its hero; bond makes sure a pet found late still has to be raised.

| Stage | Name | Hero level | Bond (total hearts) | Soonest | At this stage |
|---|---|---|---|---|---|
| 0 | Egg / foundling | – | – | – | Warming up |
| 1 | Baby | – | 6 (warming) | day 1 | Name it |
| 2 | Young | 4 | 60 | about a week | Pick a palette (4 to choose from) |
| 3 | Grown | 10 | 200 | about 3 weeks | Palette (4 more) + first ability |
| 4 | Elder | 18 | 500 | about 7 weeks | Palette (2 more) + second ability |

A third ability slot opens at 800 hearts with no new art, as a long-term goal.

Growing is a full-screen moment: old sprite, new sprite, then the palette picker. If the level mark is the only thing missing, the pet screen says "Ready to grow at level 10".

## Colours

Pets are recoloured in the browser the way heroes are (`heroPaint()` in `look.js`): the art has a mask with three zones, and a palette is three colours.

| Mask zone | Dragon | Wolf | Cat |
|---|---|---|---|
| Red | Scales | Coat | Coat |
| Green | Belly and wing skin | Underfur and muzzle | Markings and paws |
| Blue | Horns, spines, eyes | Eyes and collar | Eyes and collar |

- 4 palettes unlock at Young, 4 more at Grown, 2 more at Elder, plus one for each region the kind was found in.
- A palette choice is free at the moment of growing. Changing later costs gold at the stable, which gives gold another use.
- Palettes are data only (a name and three colours). No extra art.
- Built in P2: palettes are `PALETTES` in `pets-rules.js`; the Admin number `petRecolour` (50 gold) is the later-change price. Until the Stable exists (P3) the colour change sits on the Pets screen behind a Colours button.

## Abilities

A pet has **three ability slots**: one at Grown, one at Elder, one at 800 hearts. Each time a slot opens the game makes **three offers and the player picks one**:

1. one from the hero's **highest stat**,
2. one from the hero's **highest profession**,
3. one that only **that kind of pet** can learn.

So the pet reflects how its hero lives, and a dragon still isn't a cat. Abilities already learned aren't offered again; if a source has run out, the next highest stat or profession is used. An ability can be swapped for a fresh offer at the Stable for gold.

The pool is 27 abilities. Three give a Star; the rest are in-game.

### From stats (2 per stat)

| Stat | Ability | What it does |
|---|---|---|
| STR | Pack carrier | A 15% chance of one more of whatever you gather (counts in the 3 a day) |
| STR | Heavy lifter | 20% chance to keep one ore or wood when forging |
| END | Trailmate | The first trip of the day costs 1 AP less |
| END | Long legs | Up to 3 unspent AP carry over the pool limit overnight |
| FLX | Quick paws | +10% time in timed mini-games |
| FLX | Light step | "Turn back" on a journey is free and refunds all the AP |
| INT | Bookworm's friend | **+1 Star** on the first reading log of the day |
| INT | Sharp eyes | One free hint per battle in the riddle and number games |
| CRE | Muse | **+1 Star** on the first practice or making quest of the day |
| CRE | Tinker's helper | Forge gold fees cost 15% less |
| CHA | Good company | **+1 Star** on the first quest of the day done with a family member |
| CHA | Crowd-pleaser | +5 to the party bonus percentage |

### From professions (1 per profession)

Each gives +10% XP on that profession's quests, and a 25% chance of one extra unit when the hero gathers the themed material. Materials come only from gathering spots (`docs/ECONOMY.md`), so an ability adds to a trip and never replaces one.

| Profession | Ability | Material |
|---|---|---|
| Bardcraft | Sings along | Crystal |
| Tinkering | Fetcher | Iron ore |
| Cooking | Kitchen helper | Herbs or fish |
| Hearthkeeping | Tidy paws | Wood |
| Lore | Page turner | Crystal |
| Fellowship | Welcome party | A pet treat |

### Only that kind (3 per kind)

| Kind | Ability | What it does |
|---|---|---|
| Dragon | Wingbeat | Trips into Ironcrag, the Ashen Wastes and Starfall cost 1 AP less |
| Dragon | Forge breath | 10% chance a forged item needs one material fewer |
| Dragon | Ember | Battle assist: one free hit per battle |
| Wolf | Pathfinder | Trips into Whisperwood and Goldmeadow cost 1 AP less |
| Wolf | Pack hunter | +1 fang or hide from a battle win |
| Wolf | Guard | Battle assist: blocks one hit per battle |
| Cat | Town cat | Town shop prices are 5% lower |
| Cat | Curious | Finds are a little more likely, and the weekly cache gives one extra pick |
| Cat | Distract | Battle assist: extra time on one mini-game per battle |

### Built-in traits

Each kind also has one trait from Baby onward, outside the slots:

| Kind | Trait | What it does |
|---|---|---|
| Dragon | Hoard | +5% gold from battles |
| Wolf | Tracker | The first battle win of the day brings back one more material |
| Cat | Lucky | A small extra chance of a material drop |

- Built in P4a: only abilities that work are offered (`live` in `ABILITIES`); P4b and P5 turn on the rest. When a kind has nothing live yet (the dragon), the next stat or profession fills the third offer. Bookworm's friend counts the first Lore quest of the day (reading is Lore), Muse the first Bardcraft or Tinkering quest, Good company the first party quest. The profession abilities give their +10% XP now; the extra gathered material comes with P4b. Tracker (wolf) was changed with Josh on 2026-12-16 to "the first battle win of the day brings back one more material", since weaknesses are always shown. Lucky (cat) is a 15% chance of one more material from a battle win; Hoard (dragon) is 5% of the battle's bonus gold, at least 1. The daily Star cap is the Admin number `petStarCap` (1).

- Built in P4b: travel, shop, gathering and forging abilities, and swapping an ability at the Stable (`petAbilSwap`, 150 gold, paid when the new one is picked). Hosts read plain fx keys through `fxSum()`: `pack` (gather.js), `apcap`, `turnfree`, `tripfirst` and `trip:<region>` (travel.js; a trip discount is a head start that isn't refunded on turning back, and a trip never costs less than 1 AP), `shop` (town.js, capped at 20% off), `forgefee` (craft.js, capped at 20% off). The extra materials come from two new events, `gather` (gather.js) and `craft` (craft.js). Changed while building: Long legs is "+3 room in your AP pool" (the pool has no overnight reset to carry over), Heavy lifter and Forge breath give back one of the recipe's materials (recipes use ingots and planks, not ore and wood), and Curious's extra weekly-cache pick waits until the cache has picks. Abilities that need gathering or crafting aren't offered while that feature is off. Still not live: the battle ones (Quick paws, Sharp eyes, Ember, Guard, Distract), which come with P5.

- Built in P5 (logic only, `docs/plans/07-pet-battle-abilities.md`): the five battle abilities, so all 27 are live. Ember is a free hit, Distract adds 8 seconds to the running timer, Sharp eyes crosses out half the wrong answers in the number duel and the Lore riddle, Guard blocks the first hit, Quick paws makes every timed game in the fight 10% longer. She taps a button in the pet's row to use Ember, Distract and Sharp eyes. The pet is still a still sprite in battle; the idle loops are open art.

- Built in P5 (side by side, `docs/plans/09-pet-side-by-side.md`): the companion plays its idle loop wherever it stands beside the hero (the scene strip on every screen, the party scene, battle) and on the Pets screen, and it follows the hero's figure on the world map once it has hatched. In battle it is drawn at about half the hero's height scale (88 px on a phone, 120 px on a wide screen), hops when it uses an ability, and Ember, Distract and Guard play their effect strips over the scene. The ability row shows the Pixel Lab pictures. Eggs and foundlings have no loop and stay still. The loops are a second sheet, `art/pets_idle.png`, fetched only when a pet with a loop is first drawn. With reduced motion everything stands still. New plug-in: `mapActor(fn)` in `core.js`.

- Built in P6 (family, `docs/plans/11-pets-family.md`): every hero's pet shows in the party scene, on the party list and at their feet on the map; a playdate heart once a day (a real-life quest done with a family hero, or arriving where one stands; Josh, 2026-12-17), for both pets; a find that hasn't hatched can be given to a family hero and taken back until it's picked up; one treat a day from cooking a real recipe; six tricks learned by bond (15 to 500 hearts), shown off on the Pets screen and the party list; pet lines in the family feed. Nothing writes to another hero's save: playdates and gifts sit in the doer's save and the other game picks them up. Admin numbers `petPlaydate` and `petCookTreat`.

### Rules

- Only the companion's abilities and trait are active.
- Bonus Stars from pets are capped at **1 a day in total** and sit behind an Admin switch ("Pets can give bonus Stars", on by default), because Stars buy real things. Decided with Josh. A kid's real-life Stars (the skills picked in Admin > Game settings) still wait for the grown-up's check, and a pet's bonus Star on those quests waits in the same check.
- Limits so abilities add flavour without breaking the economy: a trip never costs less than 1 AP; extra materials from abilities stop at 3 a day; discounts don't stack past 20%. AP amounts are kept to the nearest tenth, so travel abilities can be percentages (see `docs/ECONOMY.md`).
- An ability that needs a feature that isn't switched on (forging needs `flag('craft')`) isn't offered.
- Abilities are data in `pets-rules.js`: `{id, from: 'stat:STR' | 'prof:cook' | 'kind:dragon', fx: {...}}`. Most are plain bonuses on keys `fxSum()` already understands (`ap`, `party`, a profession id). The rest listen for events.

## Screens

- **Pets view** (`addView('pets', 'Pets')`): the companion large, its name, today's two rows of hearts, the growth bar with what's missing, abilities, then the stable.
- **Board card:** one gentle line, for example "Ember would love a story" when the real-life half is empty. Never "Ember is sad".
- **Header:** the companion as a small sprite next to the hero.
- **Stable:** its own building in every town, next to the Blacksmith, Outfitter, Mage Tower and Trainer's Hall. It is one more entry in `SHOPS` (`shop.js`) with `scene: 'stable'` and a keeper name per town in each town's `keep`, so it needs one scene image shared by all towns. Its sheet is drawn by `pets.js`: swap companion, recolour for gold, let a pet go. `shop.js` belongs to stream E, so that edit is a few lines agreed with E.
- **Kid mode:** big sprite, hearts as pictures, almost no numbers.

## Guardrails

- Nothing a pet has is ever lost, and a pet never looks sad, hungry or ill.
- Pets can't be bought, and nothing about them costs Stars.
- Pet names are family-only text; escape them with `esc()` like every other user text.
- The adventure half has a daily limit so that play can't outrun real effort, and the real-life half has one so that a pet isn't a chore list.

## Data

One key in the hero's save, registered with `stateDefaults()`:

```js
state.pets = {
  list: [
    {
      id: 'p1',
      kind: 'dragon', // dragon | wolf | cat
      name: 'Ember',
      stage: 1, // 0 to 4
      bond: 14, // total hearts
      warm: 6, // hearts while at stage 0
      pal: 'ember', // current palette id
      pals: ['ember', 'ashen'], // unlocked
      abil: [], // ability ids
      found: { at: 1765843200000, place: 'moonwell', how: 'discover' },
    },
  ],
  out: 'p1', // companion id, or null
  day: { d: '2026-12-15', real: 3, play: 1, treats: 0, star: 0 },
  miss: 4, // bad-luck counter
  starter: 1, // starter quest: 0 not begun, 1 in progress, 2 done
  treats: 2,
};
```

- Six pets at about 200 bytes each is small enough to stay in the hero's save.
- For other family members to see a pet, `{kind, stage, pal, name}` of the companion goes into the public summary once roadmap 1.13 lands. Until then everyone already reads everyone's save.
- Kinds, stages, palettes and abilities are data in `pets-rules.js`, so adding a kind is a data change plus art.

## Code layout

A new stream, **I. Pets**, in the parallel plan.

- **Owns:** `pets.js`, `pets-rules.js`, `pets.css`, `tests/pets.test.js`, `art/pets*`, `art-src/pets/`.
- **`pets-rules.js`** (pure, tested): `canGrow(pet, level)`, `grow()`, `addHeart(pets, half, today)`, `rollFind(pets, source, rng)` with the bad-luck guard, `offerAbilities(stats)`, `petFx(pets)` returning the active bonuses.
- **Plug-in points used** (all from PR 30): `stateDefaults`, `afterAward` (real-life hearts, and finds on boss steps), `beforeAward` (the bonus Star), `addView`, `adminCard`, `labCard`, `labAct`, `shopExtra`, `flag('pets')`, `settingDefaults`.
- **Two things missing from the platform.** First, `fxSum()` in `core.js` only adds up gear, perks and today's spell; ask stream B for an `fxSource(fn)` plug-in so the companion's bonuses are added too. Second: pets need to hear about a battle won, a place reached and a place discovered, which don't all pass through `award()`. Ask stream B for a small `on(event, fn)` / `emit(event, data)` in `core.js`, with `battleWin`, `arrive`, `discover` and `levelUp` emitted from `combat.js`, `travel.js` and `award()`. Don't import those modules into `pets.js` to patch their functions.
- **Art can lag code.** Until the atlas exists, draw a placeholder (the kind's first letter in a coloured circle, sized by stage) behind the same `petSprite(pet, size)` call.
- **Test lab:** give a find of each kind, +10 hearts on either half, jump a stage, next day, clear pets, force the next find.

## Roadmap

Each phase is one or two small PRs behind `flag('pets')`. Effort: S = under half a day, M = 1 to 3 days.

| Phase | What ships | Needs | Effort |
|---|---|---|---|
| P0. Groundwork | `on` / `emit` events and `fxSource` from stream B. `art-src/pets/` pipeline and the first atlas (stream G or I). | PR 30 | S + M |
| P1. First friend | `pets-rules.js` with tests; `state.pets`; the starter quest and its choice of three; warming up; the hatch and naming moment; both bond halves; the Pets view; lab controls. Stage 1 only. | P0 events; placeholder art is fine | M |
| P2. Growing up | Stages 2 to 4, the growth moment, the palette picker, "ready at level N", recolour for gold. | P1; real art by now | M |
| P3. The stable | Finds from the world with the bad-luck guard, region palettes, six stable slots, the Stable building in every town, swap companion, letting go for treats (through the inbox for a kid). | P2; the stable scene; a rules change for `asks` (`kind: 'release'`) | M |
| P4a. Abilities, first set | Built-in traits, the three-offer pick, and every ability that is a plain bonus or a Star (stat and profession XP abilities), with the Admin switch and daily Star cap. | P2; `fxSource` from stream B | M |
| P4b. Abilities, the rest | Material, travel, shop and cache abilities; forging abilities once crafting exists; swapping an ability at the Stable. | P4a; P3; crafting (stream E) for the forge ones | M |
| P5. Side by side | The companion beside the hero on the map and in battle with an idle loop; the three battle assists (Ember, Guard, Distract). | P4a; battle animation art | M |
| P6. Family | Pets on the party list and the feed ("Ember hatched!"); a playdate heart when two heroes are in the same place; gifting a spare find to a family member; treats from cooking a real recipe; pet tricks to show off. | Roadmap 1.13; the recipe book | M |
| Later | More kinds (owl, fox, turtle are natural next ones); seasonal palettes; a pet page in the Bestiary. | | |

Suggested order against the rest of the plan: P0 and P1 as soon as PR 30 merges, P2 when the art is in, then P3 and P4a in either order, then P4b.

## Art asset list for Pixel Lab

Match the existing art: Pixel Lab "Storybook detail", anchored on `art-src/style-anchor.png`, transparent background, same outline weight as `art/mon/*.png`. Put sources and scripts in `art-src/pets/` with a README, the way `art-src/heroes/` is laid out.

### A. Stage sprites (needed for P1 and P2): 15 images

One static sprite per kind per stage, on an **80×80** canvas (the same cell as the heroes' battle frames). The pet faces the same way as the hero's battle pose in `art/heroes_battle.png`, three-quarter view, feet on a common ground line. The creature gets bigger inside the canvas at each stage: roughly 28, 36, 48, 62 and 76 px tall.

Make **stage 3 (Grown) first** for each kind and get Josh's pick. Then derive the other stages from it with Pixel Lab's image edit, so the markings and the face stay the same animal.

| # | File | Describe it as |
|---|---|---|
| 1 | `dragon_0` | A large speckled dragon egg in a small nest of straw, faint warm glow |
| 2 | `dragon_1` | Baby dragon: big head, huge eyes, stubby wings and tail, sitting |
| 3 | `dragon_2` | Young dragon: longer neck, small horns, wings half grown, standing |
| 4 | `dragon_3` | Grown dragon: full wings folded, proud stance, spines down the back |
| 5 | `dragon_4` | Elder dragon: larger horns, wings part spread, long whiskers, calm and wise |
| 6 | `wolf_0` | A shy wolf pup peeking from a hollow log, only face and paws showing |
| 7 | `wolf_1` | Wolf pup: round, fluffy, oversized paws, sitting with tilted head |
| 8 | `wolf_2` | Young wolf: lanky legs, big ears, alert, standing |
| 9 | `wolf_3` | Grown wolf: full coat, strong chest, tail level, standing guard |
| 10 | `wolf_4` | Elder wolf: thick mane-like ruff, a noble face, larger and broader |
| 11 | `cat_0` | A shy kitten peeking out of a basket, eyes and ears showing |
| 12 | `cat_1` | Kitten: tiny, round, tail straight up, sitting |
| 13 | `cat_2` | Young cat: slim, long tail, playful crouch |
| 14 | `cat_3` | Grown cat: sleek, sitting tall, tail curled round its paws |
| 15 | `cat_4` | Elder cat: large and fluffy like a forest cat, ear tufts, a regal sit |

### B. Colour masks: 15 images, made by script

One mask per sprite, same size, with the three zones in the table under "Colours" painted pure red, green and blue. Follow `art-src/heroes/extract.py`. The simplest way to get clean masks is to generate every sprite in one fixed reference palette with three clearly different hue families (for example orange coat, cream belly, teal eyes and horns) and cut the zones by hue. Shading must survive the recolour, so the mask marks the zone and the body keeps the light and dark.

### C. Atlas and data: made by script

`art/pets.png`: one row per kind, columns for body and mask at each stage. `atlas.py` writes `PET_ART` as JSON (cell size, kinds, stages, the reference colours). Keep it as a JSON file the module imports; don't paste it into a script by hand.

### D. Icons: 15 images at 48×48 (9 for P1, 6 for P4), matching `art/icons/`

| File | What |
|---|---|
| `egg_dragon`, `find_wolf`, `find_cat` | The three finds, for toasts and the starter choice |
| `heart_full`, `heart_empty` | Bond hearts |
| `half_real` | A small house or book: the real-life half |
| `half_adventure` | A small sword or map: the adventure half |
| `treat` | A pet biscuit |
| `stable` | A stable door, for the town button |
| `abil_travel`, `abil_prof`, `abil_craft`, `abil_loot`, `abil_battle`, `abil_star` | One per type of ability (27 abilities share six icons). Not needed until P4. |

### E. Hatch and growth moments (P1 and P2): 3 short strips

| File | Frames | What |
|---|---|---|
| `dragon_hatch` | 6 at 80×80 | Egg wobbles, cracks, top lifts off, baby looks out |
| `wolf_peek` | 4 at 80×80 | Pup edges out of the log |
| `cat_peek` | 4 at 80×80 | Kitten climbs out of the basket |

Growing between later stages needs no art: a flash and a cross-fade between the two stage sprites.

### F. Idle loops (P5): 12 strips

An 8-frame idle loop at 80×80 for stages 1 to 4 of each kind, made the way the hero idles were (`art-src/battle/s4_anim.py`): breathing, a tail or wing flick, a blink. Each needs its mask frames too, by the same script as B.

### G. Scenes: 2 images at 256×144, matching `art/town/`

| File | What |
|---|---|
| `stable` | Needed for P3. Inside a warm stable: straw, lantern, three empty stalls. One image serves every town, like `smithy.png` and `outfit.png`. |
| `hedgerow` | Optional, P1. A hedgerow at dusk with something rustling, for the starter quest |

### Count

| When | Generated by Pixel Lab | Made by script |
|---|---|---|
| For P1 | 3 Grown sprites to approve, then 12 more; 9 icons; 3 strips (14 frames) | 15 masks, the atlas |
| For P3 and P4 | 2 scenes, 6 ability icons | |
| For P5 | 12 idle loops (96 frames) | 96 mask frames |

Palettes need no art. A first set to define in data:

| Kind | Young (4) | Grown (+4) | Elder (+2) |
|---|---|---|---|
| Dragon | Ember, Moss, Sky, Sand | Storm, Rose, Frost, Shadow | Gold, Starlight |
| Wolf | Grey, Timber, Snow, Russet | Midnight, Silver, Sandstorm, Ember | Moonlit, Ghost |
| Cat | Tabby, Ginger, Tuxedo, Cream | Smoke, Calico, Siamese, Midnight | Starlit, Sunbeam |

Plus one per region where the kind was found: Vale, Whisperwood, Saltreach, Goldmeadow, Ironcrag, Ashen, Starfall.

## Still to decide

Nothing open. Tuning the numbers (chances, hearts, level marks) is expected once it's playable.
