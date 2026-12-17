# Plan 11: pets and the family (pets P6)

**Goal:** pets become something the family shares. Everyone sees everyone's pet, pets have playdates, a spare find can go to someone who'd love it, cooking a real meal bakes a treat, and a pet learns tricks to show off.

**From:** `docs/PETS.md` P6. The recipe book is in (PR 78). Roadmap 1.13 (the slim summary) is not, so this reads the other heroes' saves, which every family member already downloads. Checked against `main` after PR 82.

## One rule for all of it

**Nothing here writes to another hero's save**, so there is no rules change. A playdate and a gift are written in the doer's own save; the other hero's game sees them the next time it draws and does its half (`famSync()` in `pets.js`). Whatever is read from someone else's save goes through `pubPet()`, which keeps only kind, stage, colours, name, bond and trick, and trusts none of it.

## What she sees

| Piece | What happens |
|---|---|
| **Everyone's pets** | On the Family screen each hero's pet stands with them in the party scene, and the party list has a line for it: picture, name, "Grown cat · 250 hearts · 4 tricks". On the world map a family hero's pet sits at their feet (still, smaller than yours). |
| **Playdates** *(Josh's call, 2026-12-17: either way, once a day)* | One bonus heart a day, outside the daily limits, for each of the two pets. It happens when she finishes a real-life quest and picks a family hero under "Who joined you?", or when she arrives at a place on the map where a family hero is standing. The other hero's pet gets its heart the next time that hero plays that day. Both pets must have hatched. |
| **Giving a find** | A find that hasn't hatched (the one waiting for room in a full stable, or an egg or foundling in the stable that isn't her only pet) gets a "Give to family" button. She picks who. It moves to their stable the next time they play, with its region colours. Until then she can take it back. Named, hatched pets can't be given. Only heroes who've met their first pet can be given one, so nobody skips the introduction. |
| **A treat from cooking** | Cooking a real recipe from the family recipe book gives one treat a day. |
| **Tricks** | A hatched pet learns a trick at 15, 60, 120, 200, 350 and 500 hearts: Hop, Spin, Take a bow, Roll over, Dance, Backflip. The Pets screen lists them; tapping one plays it and makes it the pet's show-off trick. On the Family party list, tapping anyone's pet plays its show-off trick. |
| **The feed** | "welcomed Ember, a baby dragon", "watched Pip grow into a grown wolf", "found a dragon egg", "set up a playdate: Pip and Biscuit", "gave Mia a shy kitten", "taught Pip a new trick: Spin". |

A kid needs no grown-up's OK to give a find: it stays in the family, it hasn't been named, and it can be taken back until it's picked up.

## Numbers (Admin > Pets)

| Setting | Start | What |
|---|---|---|
| `petPlaydate` | 1 | Playdate hearts a day; 0 turns playdates off |
| `petCookTreat` | 1 | Treats a day from cooking |

A treat is still one heart and a pet still eats at most 2 a day, so cooking plus a playdate adds at most 2 hearts to a 10-heart day. The trick marks are data (`TRICKS` in `pets-rules.js`); at 5 to 10 hearts a day the last one comes after two to three months.

## How it's built

- **`pets-rules.js`** (pure, tested): `pubPet`, `playdate`, `owedPlaydate`, `canGive`, `giveFind`, `takeBack`, `giftsFor`, `takeGift`, `clearGiven`, `cookTreat`, `TRICKS`, `tricksOf`, `nextTrick`, `showTrick`, `newTricks`.
- **Save.** Inside `state.pets`, which is already registered, so no `STATE_V` bump (as P3 did for `wait` and `rel`): `gifts` (finds on their way: `{id, to, kind, found, at}`), `got` (ids picked up, so the giver can drop them), `gn` (gift counter), today's `pd` (playdates) and `cook` (treats from cooking), and on a pet `trick` (show-off trick) and `tk` (tricks already announced).
- **Platform, small additions to `core.js`:** `sceneActors(size, id)` and `mapActors(w, id)` take a family hero's id; a new plug-in `memberExtra(fn)` adds HTML under a hero on the party list; a new event `cook {id, n}` from `recipes.js`.
- **`family.js`** stands each hero's pet next to them in the party scene and calls `memberExtras(id)`. **`travel.js`** draws family heroes' pets after the heroes so none is hidden. Neither imports `pets.js`.
- **Tricks are CSS** moves of the sprite (`.trick-<id>` in `pets.css`). With reduced motion the pet gets a gold outline for a moment.
- Everything stays behind `flag('pets')`.

## Tests

- Rules: `pubPet` against rubbish; a playdate is once a day, outside the limits, and the other hero is owed theirs exactly once; a find goes out of one save, into the other, and is cleared; the waiting find can be given; a hero with no pet can't take one; taking back; a treat a day from cooking; tricks by bond, the show-off trick, new ones told once.
- Headless with two heroes: both pets in the party scene and list; tapping plays the trick; giving the waiting find, the other hero picks it up on their next turn and the giver's list clears; arriving where the other hero stands gives one playdate heart (not two), and the other hero gets theirs; two cooks give one treat; both pets on the map; the feed lines; no console errors.

## Art

Nothing is needed. One optional ask is added to `art-src/pets/README.md` (Step 10) and the index: drawn trick animations, to replace the CSS moves one day.

## Left for later

- When 1.13 lands, read `{kind, stage, pal, name, bond, trick}` from the public summary instead of the save, and move `gifts`, `got` and today's `pd` there too.
- The Welcome party ability's treat and Curious's cache pick are unchanged.
