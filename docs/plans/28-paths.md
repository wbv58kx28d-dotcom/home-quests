# Plan 28: Paths, story ladders for every class and profession

**State:** built (switch `paths`, off). Path names: Squire's Path (kid Knight), Knight's, Ranger's, Mage's, Bard's, Tinker's, Cook's, Keeper's (Hearthkeeping), Scholar's (Lore), Friend's (Fellowship). Words in `paths-data.js`, rules in `paths-rules.js`, screens in `paths.js`, tests `tests/plan28.test.js`.

**Goal:** the Iron Path format (chapters of real-life sessions with step lists, a boss at the end, a trainer who tells the story) for every battle class and every profession. Like class quests in classic MMOs: at the big class milestones a trainer sets a real-life chapter, and finishing it is what opens the next tier. Fighting earns the level, real life earns the key.

**From:** Josh, 2026-12-18. He liked the Iron Path and asked for the same for other parts of the game, then for it to be tied into the classes and professions.

## Josh's calls (2026-12-18)

1. **The chapter is the key.** A class's next tier does not open on class level alone; its path chapter must be finished too.
2. **A real-life theme per class.** Knight is body, Ranger is outdoors, Mage is mind.
3. **Professions get chapters too.** Each rank-up (Apprentice to Journeyman and so on) becomes a chapter, and today's rank trial is its boss.
4. **Iron Path becomes the grown-up Knight path.** Its program, chapters and bosses stay as they are; it gains a trainer and story text, it gates a grown-up's Knight tiers, and saved progress carries over.

## How it works today

- **Iron Path** (`data.js` `IRONCH`, `PLAN`, `PHASES`; `core.js` `ironSeq`/`ironAvail`/`ironObj`; board card in `board.js`): opt-in per hero (`profile.iron`), 4 chapters of 7-session circuits, a boss per chapter, then endless tiers. It pays as profession `iron`, Stars kinds `iron` and `iron-boss`. Save: `state.iron = { tier, ch, done }`.
- **Classes** (plan C1, switch `classes`, `class-rules.js`): Knight/Ranger/Mage, class XP only from fights, levels 1 to 30. Tier 2 abilities open from 10 (one element a level to 16), tier 3 from 20, tier 2/3 weapons at 10/20, the title Master at 30.
- **Professions:** skill is capped (`state.cap[k]`, 25 a rank). At the cap the board offers a one-line **rank trial** (`PROF[k].trial[ri]`, `board.js` `D.trial`) that raises the cap by 25. The trials are written for grown-ups ("Design and solder your own board").
- **Trainer's Hall** is already in every town (`shop.js` `SHOPS.trainer`, a named trainer per town in `TOWNS[...].keep.trainer`), selling perks.

## The design

Behind a new switch, `paths` (off). With it off, everything is as today. Class paths also need `classes` on; profession paths work without it.

### 1. One Path system

A path is a list of chapters. A chapter has:

- a **story line** from the trainer when it opens, one before the boss, one when it is done (two or three sentences each, written per path, spoken by whichever town's trainer she visits);
- **3 to 5 sessions** (kid) or the Iron Path circuits (grown-up Knight): each a real-life quest with a step list in the Iron Path quest sheet (sections, tick boxes, cues), minutes and a stat;
- a **boss**: a bigger real-life session. Done, the chapter is done.

Sessions and bosses are real-life quests: hero XP, AP and Stars like any quest, through the grown-up checks (PR 110) for a kid. New Stars kinds `path` and `path-boss` in Admin, defaulting to the `iron` and `iron-boss` values. Class XP is never paid by a path (C1's rule stands).

Every path has a **kid** and a **grown-up** version of its sessions; `isKid()` picks which. Same chapter names and story, different sessions.

### 2. Where she sees it

- **Trainer's Hall** gets a "Paths" section: every path, how far along it is, and the trainer's line for the open chapter. A chapter opens on its own (on the board) so a kid is never stuck waiting for a trip to town; the trainer's line is also on the chapter card.
- **Board:** an open chapter shows as a quest card like the Iron Path card today (chapter name, step bar, the next sessions, the boss row). One card per open chapter.
- **Classes card** and the victory screen: at the gate level, "Visit a trainer: *chapter name* opens tier 2" instead of the tier lines.

### 3. Class paths and the gate

- A class chapter **opens two levels before its gate**: at class level 8 for the tier 2 key, 18 for tier 3, 28 for Master. So the real-life part can happen alongside the fights, not as a wall after them.
- At the gate the class level **holds one under it** (9, 19, 29) until the chapter is done. Class XP keeps banking (`state.cls` stays raw XP; the shown level is `min(classLv(xp), pathCap(cls))`), so nothing is lost: finishing the chapter can jump her up several levels at once, with every unlock line shown.
- What the gate holds: the tier 2/3 abilities and weapons (C1's table, unchanged), and the Master title.
- Each class has three chapters. Kid sessions are 10 to 15 minutes, bosses 20 to 30.

| Class | Theme | Kid path | Grown-up path |
|---|---|---|---|
| Knight | Body | **Squire's Path** (roadmap 3.10): animal walks, playground circuit, bike ride, stretch with a grown-up, a balance course | **Iron Path**, as it is |
| Ranger | Outdoors | **Ranger's Path**: nature hunt (find 5 things), bird or bug spotting, a family hike, plant and water something, map your street | **Ranger's Path**: long walks, hikes, a trail run, yard or garden jobs, an outdoor day |
| Mage | Mind | **Mage's Path**: a lesson practice, a puzzle, a memory game, 15 reading minutes, teach a grown-up a fact | **Mage's Path**: learn a skill session, a course module, reading minutes, a puzzle, teach someone |

Sketch chapter names (final text in the build): Knight: The Squire's Oath, Shield and Stride, The Long Watch. Ranger: Tracks and Trails, The Quiet Hunter, Wild Lands. Mage: First Sparks, The Open Book, The Inner Tower. The Iron Path keeps its own chapter names.

**Iron Path as the grown-up Knight path:** no change to its data or `state.iron`. It stays open whenever `profile.iron` is on (it is a grown-up's program; it does not wait on class level). Its keys count by chapter: Re-entry's boss is the tier 2 key, Build's the tier 3 key, Push's the Master key. A hero already past them has the keys on load. Deload and the endless tiers carry on as today. A grown-up Knight without `profile.iron` plays the grown-up Knight's Path sessions instead.

### 4. Profession paths

- The rank trial becomes a chapter that **opens 5 skill points before the cap** and ends in the trial (the trial text is the grown-up boss). Finishing it raises the cap by 25, as today.
- Three chapters a profession (to Journeyman, Expert and Master, matching the three trials), 3 sessions in the first and 2 in the others.
- New kid bosses, because today's trials are grown-up ones.

| Profession | Kid sessions (examples) | Kid boss, first chapter |
|---|---|---|
| Bardcraft | Warm-up and a scale, learn 4 bars, play along to a song | Play a song for the family |
| Tinkering | Build from a kit, take apart something old, draw a plan | Build something with no instructions |
| Cooking | Wash and measure, crack eggs, make a snack alone (cook mode recipes count) | Help cook a whole dinner |
| Hearthkeeping | One room a chapter: tidy a shelf, sort toys, wipe and dust | That room, sparkling, shown to a grown-up |
| Lore | Reading minutes, a library visit, tell the story back | Finish a chapter book |
| Fellowship | Help a sibling or friend, write a card, plan a game | Run a family game night |

Grown-up sessions follow the same shape at grown-up size (Bard: practice blocks; Hearth: a room a chapter, the Flylady-style zone; Cooking: technique ladder).

### 5. Data and save

- `paths-rules.js` (pure, tested): `PATHS` table `{ id, kind: 'class'|'prof', key, theme, chapters: [{ n, story: { open, boss, done }, kid: { sessions, boss }, adult: { sessions, boss } }] }`, with sessions in the `PLAN` item shape (`t`, `min`, `st`, `main` steps). The grown-up Knight entry points at the Iron Path instead of its own sessions.
- Pure helpers: `chapterOpen`, `pathCap(cls)` (10/20/30 or the class cap), `keysFrom(state)`, `profChapterOpen(k)`.
- Save: `state.paths = { [id]: { ch, done: [], open: bool } }`. New key: register it and raise `STATE_V` (12 at the time of writing; check main), per the traps list. `state.iron` untouched.
- `paths.js`: Trainer's Hall section, board cards, the gate lines, the quest sheet reuse.

## Build steps

1. Rules and data: `paths-rules.js`, `PATHS` for the three classes (kid + grown-up) and six professions (kid + grown-up, chapter 1 fully written, later chapters can start as two sessions and the trial), tests.
2. Class gate: the `min(classLv, pathCap)` cap, banked XP, Iron Path keys, the Classes card and victory lines.
3. Trainer's Hall "Paths" section, story lines, board cards, quest sheet; profession trial replaced by its chapter.
4. Admin: switch `paths`, Stars kinds `path` and `path-boss`.
5. Smoke: a kid Knight at class XP for level 12 shows level 10 and the chapter; finishing its sessions and boss shows level 12 and the tier 2 lines. A grown-up with Iron Path past Re-entry has the tier 2 key on load. A kid at Hearthkeeping skill 20 sees the chapter, the boss raises the cap. All with `paths` off: as today.

## Art

None needed for the build: the Trainer's Hall scene, the boss icon and profession colours exist. Later, nice to have: a trainer portrait per class and a path banner, as requests in `docs/ART-REQUESTS.md`.

## Left for later

- Party credit when a kid's Squire's session and a grown-up's Iron Path session land the same day (roadmap 3.10's idea).
- Auto-ticking a Mage session from a finished lesson or reading timer.
- Parents writing their own path chapters in the Quest Creator.
