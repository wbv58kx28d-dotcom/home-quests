# UI style guide

The look Josh picked during the screen-by-screen UI review. Each screen got three mockups; his pick, and the parts
of it he liked, are recorded here so coding threads can apply one consistent style. Mockups (all screens, one page
each): the Home Quests UI review design canvas (link in the review thread).

The review covered every player-facing screen (Admin, Lab and the Map editor were skipped). Built (PR 51 and the pets PR 52)
for every screen except Sign-in (the picture PIN is a new feature) and a Treasure tab for kids. Shared classes are listed in
`PARALLEL-PLAN.md` "Names already taken"; reuse them for new screens. Mockups only use art that is already in the repo; new art goes as requests in an `ART-REQUESTS*.md` doc.

## Foundations (from the kid board pick, 2026-12-16)

Picked: **B, "Adventure night"**. It keeps today's dark theme and makes the game world the first thing she sees.

- **Theme: dark**, today's tokens in `style.css` `:root` stay: `--bg #1b1a1e`, `--pan #25232a`, `--line #3b3741`,
  `--ink #efe8dd`, `--dim #aaa2a4`, `--acc #ff8a2a` (actions), `--gold #f4c34f` (headings, Stars), `--d-gr #62c96d`
  (done).
- **Type:** headings in Pixelify Sans 700 (gold, 24px on the kid board); numbers (Stars, counts) in Jersey 10
  (`HQ Digits`) in `#ffd95a`; body and labels in a rounded sans at 800-900 weight, 15-19px for kid screens.
- **Cards and rows:** `--pan` fill, 2px `--line` border, 14px corners, 8px gap between rows.
- **Pixel art** always `image-rendering: pixelated`, at whole-number scales.

## Kid board

- **Scene banner on top** (about 210px): the battle background art (`art/battle/<region>.png`) with her hero
  standing in it and her pet beside the hero. A speech bubble from the pet gives one short nudge ("4 more quests and
  I'll grow!"). Name + level pill top left, Star count pill top right, both on a dark translucent pill.
- **Savings goal card** under the banner: goal picture, "Saving for <reward>", a fat gold bar, `3/10` in big digits.
- **"Today" with a segmented bar**: one segment per quest, green = done, gold = waiting for a check, grey = to do.
- **Do this next** (switch `dofirst`, 2026-12-21): one big card under the banner with an orange 3px border, a 112px
  picture, the name at 27px, a blue-edged **Read to me** button and one orange button. The savings goal and the streak
  shrink to slim lines under it (beside it on a tablet). The rest of the board stays as it is.
- **Quests as full-width rows**, not tiles: 64px picture, name (19px), Star line under it, and a **52px round
  button on the right**. States:
  - to do: orange round button with a check mark (raised, 4px darker shadow under it);
  - waiting for a grown-up's check: gold tinted row, dashed gold circle, "A grown-up will check";
  - done: green tinted row, picture faded, solid green check circle, "Done · ★ 1 earned".
- **Play** section after the quests: two wide cards (Adventure, Treasure), picture left, label right.
- Real-life quests come first on the screen; the game stays visible (banner, pet, Play) so the 50/50 balance shows.
- **Tab bar (kid):** four tabs, Quests, Map, Pets, Me; 32px pixel icons; the active tab is orange with a 3px orange
  line along its top edge.

## Header and tab bar (every screen)

Picked: **A, "Scene strip"** (2026-12-16).

- **Scene strip header**, about 112px tall, on every screen: the region's battle background (`art/battle/<region>.png`,
  the region she's in on the map), cropped low so the ground shows, with her hero and pet standing small in the middle.
  It is a short version of the kid board's banner (the kid board keeps its taller banner with the pet's speech bubble).
- Top left: name + level pill (`Mia · Lv 4`, Pixelify Sans 700). Top right: number pills in Jersey 10, `★ 3` (gold
  `#ffd95a`) and `AP 2` (blue `#8fc8ff`). Pills are dark translucent (`rgba(20,19,23,.85)`), 16px corners.
- **XP bar** is a 6px green (`--d-gr`) strip along the bottom edge of the scene, no numbers (numbers stay on Hero).
- Page title under the strip: Pixelify Sans 700, 24px, gold, 16px side margins.
- **Tab bar**: `#141317` fill, 1px `--line` top border, 76px tall. Grown-up/full: five tabs, Quests, Map, Pets, Me,
  More. Kid: four tabs, Quests, Map, Pets, Me (no More). 30-32px pixel icons over a 13-14px 800-weight label; the
  active tab is orange (`--acc`) with a 3px orange line along its top edge, others `--dim`.

- **One menu** (switch `onemenu`, plan 74, 2026-12-22): a tab with more than one screen starts with a row of picture
  buttons (`.menurow`: 32px icon, 14px label, 2px border, orange when open). More is picture tiles in two groups.
  Tablets use the tab bar too. A screen lives in one place only, and Me has five tabs.

- **Close-up rules** (2026-12-22): an outline around a row sits outside the row's edge, so nothing inside moves or
  touches it (6px clear). Words get the width first: on a phone, tags, XP, prices and buttons go under a name before the
  name wraps past three lines. Pixel art never shrinks to fit (`img.pix` has `flex-shrink: 0`). A number stays with its
  star (`★ 35` never splits over two lines). Cards on one screen are 20px apart. Check folds open as well as closed.

## Pets

Picked: **D, "Outdoor scene, hearts + paw prints"** (2026-12-16), after a second round built from Josh's notes on A-C.

- **Tall scene banner** (about 300px) replaces the short strip on this screen: the outdoor scene for **where she is on
  the map** (region battle background, e.g. `art/battle/wood.png` near Mossgate, `coast.png` at Port Brine), never
  an indoor stable. Same pills as the strip, plus a small place tag under the name pill (`Near Mossgate`). **Only the pet** stands in this
  scene, big (about 140px), on the left: no hero sprite here (a tiny hero next to a big pet looks odd). XP strip along
  the bottom edge.
- **Pet speech bubble** in the banner (from option C): cream `#fffaf0` bubble, dark text, 17px 900 weight, one or two
  short lines that react to what she just did and nudge the next thing ("That walk was fun! Can we explore the
  forest next?"). The kid board's bubble uses the same style.
- Title row: pet name (Pixelify Sans 26px gold) with a gold stage pill on the right (`Young cat`).
- **Status card** (from option A), two rows, a different symbol for each side so she can tell them apart:
  - **Real life: hearts** (`♥`, pink `#ff6b7a`), filled per real-life quest, up to the daily cap (5);
  - **Adventure: paw prints** (light blue `#8fc8ff`), filled per adventure (fights, map, mini-games), same cap;
  - empty slots `--line` grey; a one-line hint under them ("Hearts come from real-life quests. Paw prints come
    from adventures.").
- **Growing up** (from option B): four stage tiles in a row (Baby, Young, then later stages); past stages show the
  sprite, the current stage has an orange border and orange label, future stages are black silhouettes labelled
  with the level they need (`Lv 10`). Under it: "84 of 200 to grow into a Grown cat".
- Big orange **Play with <pet>** button (the house action button: `--acc` fill, 14px corners, 4px darker shadow).
- Stable row (other pets) can sit under the button; it wasn't part of the picked mockup.
- Art asks for this screen are in `docs/ART-REQUESTS-UI.md`.

## Map

Picked: **E, "Big map, trip card"** (2026-12-16), a blend of round-1 options B and C that Josh asked for.

- **Full-width map** under the scene strip (about 320px tall, no frame), zoom buttons top right (44px, dark
  translucent). Her hero is a round orange-ringed marker; place names are small dark pills; monsters are red-ringed
  round markers with the monster sprite. The **planned route** is drawn as a dotted orange line.
- **Trip card** overlaps the bottom of the map by about 30px: "Next trip", `Hearthstead to The Old Mill` (Pixelify
  22px), a **segmented AP meter** (one light-blue `#8fc8ff` block per AP the trip costs), "2 of 4 AP · 2 more to go",
  then a big orange **Set out now** button and a ghost **Change** button. Setting out with fewer AP than the trip costs
  is allowed (AP earned later keep her moving), so the button is never disabled for that.
- **"You're in" row**: current place name and an orange **Enter town** button.
- **Monsters nearby**: one row each, sprite in a red-bordered square, name (+ red `Target` tag), red HP bar, where
  and how long it stays ("On your trip · 3 days left"), orange **Fight** button.
- **Earn AP** card: steps today with a light-blue bar to the next AP and a ghost **Log** button, then a line for
  quests ("Every 10 minutes of quests = 1 AP"). This is where real life feeds the trip.
- Light blue `#8fc8ff` means AP everywhere (header pill, meter, costs).

## Treasure

Picked: **B, "Goal first"** (2026-12-16).

- **Goal card first**, gold border (`--gold`) on a warm dark fill (`#2b2618`), 16px corners: a 96px picture of the
  reward, "Saving for", the reward name (Pixelify 24px), `★ 3 of 10` in big digits, then a **10-block bar**, one block
  per Star of the price (gold = saved, `--line` = still to go).
- **Pet nudge** inside the goal card: the pet sprite with a cream speech bubble (Pets style) that names a real-life
  quest she can do today to get closer ("7 more stars! Clean your room today and you'll get one.").
- **Everything in the shop**: one row per reward with picture, name, price in gold digits, a thin progress bar toward
  that price (green when she can afford it, gold otherwise) and the limit ("Once a week"). Right side: an orange
  **Ask** button when affordable, else "5 more".
- **Waiting on a grown-up**: gold-tinted rows (same as the kid board's "waiting for a check" state) with the Stars
  held.
- Today rewards carry an emoji icon set in Admin; the mockups show pixel art. A picture picker for rewards (from
  `art/icons/` and `art/kid/`) would match this look; until then emoji stay.
- Built: Treasure is the fourth of five kid tabs (Quests, Map, Pets, Treasure, Me), in More's place.

## Hero (Me)

Picked: **A, "Character sheet with tabs"**, with the stat radar added as its own tab (2026-12-16).

- **Tall hero scene** (about 300px) in place of the strip: the region scene for where she is, with **only her hero**
  standing big (about 96px wide) in the middle. Star and AP pills top right, XP strip along the bottom edge. (Same
  rule as Pets: the page's subject stands alone in its scene.)
- Under it: a **level ring** (64px, green progress arc for XP, the level number in Jersey 10 with a tiny "LEVEL"
  label), her name (Pixelify 26px), title in gold, "48 XP to level 5".
- **Segmented tabs**: Bars, Radar, Look, Gear, Titles. Dark `#141317` track with a 2px `--line` border, 14px corners;
  the active tab is an orange (`--acc`) pill with dark text, others `--dim`. Each tab at least 44px tall.
  - **Bars**: one row per stat (Strength, Endurance, Flexibility, Mind, Craft, Bond), 14px bar in the stat's own
    colour, the number in Jersey 10 at the end, and one line saying which real-life quests grow which stat.
  - **Radar**: today's hexagon radar (STR, END, FLX, INT, CRE, CHA), orange outline with a translucent orange fill,
    axis labels in each stat's colour, and a one-line hint naming her best stat.
  - Look, Gear and Titles hold today's Appearance, Gear and Titles cards in the same card style (Gear links to the
    Armoury screen, reviewed next).
- Stat colours: Strength `#ff8a6b`, Endurance `#62c96d`, Flexibility `#8fc8ff`, Mind `#c49bff`, Craft `#f4c34f`,
  Bond `#ff6b7a`.
- **Level rewards** on the Profile tab: a numbered circle per level (orange ring = still to come, solid green = got it),
  the reward, and "Level 5" or "Got it" on the right.

## Armoury

Picked: **A, "Paper doll"**, with the pet's gear tips from option C (2026-12-16).

- It stands open at the top of the Gear pane on the Me tab (2026-12-21); there is no separate Armoury page.
- **Paper doll card**: her hero standing big in the region scene in the middle (about 270px tall); the armour and
  weapon slots in two columns on each side (left: Head, Hands, Weapon; right: Chest, Feet, Trinket), 64px each with
  the slot name under it. The other slots (Shield, Pack, Tool) sit in a small row under the card.
- **Stat sheet** under the paper doll: tiles for Damage per turn, Health, Armour and Item level; grown-ups can unfold
  "All stats" (attack, defence, gear bonuses). The numbers come from the same functions a class battle uses
  (`heroSheet` in combat.js), and the compare card shows what wearing a piece would change.
- **Tapped item**: tapping a worn piece opens its own stats right under the paper doll (item level, damage or health
  it gives, stat points, bonuses, its gem, Take it off). A stored piece opens the compare card with the same numbers.
- **Slot frames** show rarity: a 3px border in the rarity colour (Normal `#a7a3ad`, Uncommon `#4fc85a`, Rare
  `#4a9bf0`, Epic `#b77cf2`, Legendary `#ff8a2a`) around the item icon on a dark tile; empty slots are dashed
  `--line` borders. Wherever an item is named, its rarity word sits next to it in the same colour (outlined tag), so
  colour is never the only cue.
- A slot with something better in the bag gets a small **green ▲ badge** on its top-right corner.
- **Pet gear tip** (from C): above New gear, a blue-bordered card with the pet and a cream speech bubble that
  recommends an upgrade in plain words ("Ooh, an Iron Helm! It's better than your cap. Want to wear it?").
- **Compare card** for the new piece, bordered in its rarity colour: 72px framed icon, "New for your head", name
  (Pixelify), rarity tag, a green "▲ Better" (or grey "Same" / red "▼ Worse") verdict; a small table This / Worn /
  difference for Defence, Item level and Needs level; a big orange **Wear it** and a ghost **Keep in bag**.

## Battle

Picked: **E, "A + pet in the fight"** (2026-12-16). Full screen, no header strip or tab bar (as today).

- **Top bar** over the scene: "‹ Run away" (ghost button, 44px tall) on the left, an Easy / Medium / Hard segmented
  control on the right (orange = chosen).
- **Fight scene**, about 270px tall, using the region's battle background. Pet and hero stand on the left facing
  right, the monster on the right facing left (always facing each other). Sprites stay small (hero about 64px, pet
  about 46px, monster about 104px) so all three fit. Damage pops in Jersey 10 white with a red drop shadow ("−18",
  "−27 CRIT!"). A dark pill with a flame icon shows the win streak ("x2 streak").
- **Pet bubble** in the scene: a short cream speech bubble from the pet that cheers or hints about the current game
  ("Times tables! You've got this!"), same style as the Pets and Armoury bubbles.
- **VS bar** under the scene on `#141317`: hero name and green HP bar on the left, orange "VS", monster name and
  `#ff6b7a` HP bar on the right (fills from the right), HP numbers in Jersey 10 gold.
- **Weak and Resists chips** (class battles, 2026-12-21): in place of a sentence, a green chip (up arrow, element
  picture, "Weak") and a red one (down arrow, element picture, "Resists"). `weakChips` in combat.js; the hunting
  ground and the tower use the same chips. Up/green always means hits harder, down/red means resisted.
- **Chips row**: "Weak to steps" in AP blue on the left; **round dots** on the right ("Rounds" + one dot per round:
  green won, red lost, orange now, dark to come).
- **Mini-game card** (standard card): game name in Pixelify gold, a short instruction on the right, a timer bar
  (blue; gold for reading games), then the game. Answer buttons are big (76px for numbers in a 2×2 grid, 60px full
  width rows for word answers) with a dark 3D press shadow.
- One short line under the card explains the rule in kid words.

## Quest board (grown-up)

Picked: **A, "Kid board, grown up"**, with small rectangle buttons instead of the big round checks (2026-12-16).

- Scene strip header and the five-tab bar (Quests, Map, Pets, Me, More).
- **"Waiting on you" card** first, gold border on a dark gold fill: the kid's quest that needs a check, with Approve
  (orange) and Not done (ghost) side by side. One card per waiting quest.
- **Today**: section heading with "2 of 5 done · resets 4 AM", the segmented progress bar from the kid board, then quest
  rows (icon, name, meta line with time, XP, profession or AP). Each row ends in a **small rectangle button** (44px
  tall, 12px corners, orange with a 3px dark-orange press shadow): "Done" for quick quests, "Start" for ones that open
  a quest sheet (Iron Path, chain steps). A finished row turns green-tinted and its button becomes a green ✓ block.
- Weekly cache as one dim line under the list ("active 3 of 5 days, 2 more opens it").
- **Iron Path** card: chapter name on the heading's right, step bar (green filled blocks) ending in a red-outlined
  diamond for the boss, then the next workout row with Start.
- **Quest chains**: one card each, profession tag in the profession colour (outlined), step bar in that colour with a
  boss diamond, next step and Start.
- **New offers**: rows with a ghost Accept button.
- The same small rectangle buttons are used everywhere a grown-up acts on a row (Start, Done, Accept, Fight); the
  big 52px round checks stay on the kid board only.

## Professions

Picked: **B, "Grid + detail"** (2026-12-16).

- Scene strip header, five-tab bar (lives under Me).
- **Grid**: 2×3 tiles, one per profession (Bardcraft, Tinkering, Cooking, Hearthkeeping, Lore, Fellowship). Each tile
  has a 64px progress ring in the profession colour (skill out of 100) around its pixel icon, the name, and "skill / cap"
  in Jersey 10 gold. A gold "Trial!" badge sits on the corner of a tile whose skill has reached its cap. The chosen tile
  gets a border in its profession colour.
- **Detail card** under the grid for the chosen profession, bordered in its colour:
  - icon, name (Pixelify 22px), "Skill 25 of 25 · grows Creativity";
  - **rank ladder**: four diamonds (Apprentice, Journeyman, Expert, Master), filled for ranks passed, outlined in the
    profession colour for the current one, grey for locked (labels stay readable, `#9a93a0` or lighter);
  - **rank trial card** when at the cap (gold border on dark gold): what to do, "150 XP · skill cap goes to 50", and a
    big orange "Trial done" button; below the cap, a dim line "Trial at 50: …";
  - the profession's quests, each with its skill-up colour dot and progress on the right, and a one-line dot legend
    (orange +3, yellow +2, green +1, grey XP only).
- Profession colours come from `PROF[k].c` in data.js.

## Family + log

Picked: **B, "Party banner"** (2026-12-16). Lives under More for grown-ups.

- **Party banner** replaces the scene strip on this screen: about 200px of region scene with every family member's hero
  standing together (the kid slightly smaller, the pet beside them), each with a small dark name tag "Dad · 12" in
  that person's colour. Party name pill top left ("The Hearth Party"), AP pill top right.
- Each person gets a **member colour** (orange, blue, purple, …) used for their name tag, feed name and avatar ring.
- **Waiting on you** approve card next (same as the grown-up board).
- **Party bonus card**: chest icon, "Quests done together give everyone +10% XP", and how many party quests this week
  in Jersey 10 gold.
- **Segmented tabs**: Family feed / My log (same style as the Hero tabs).
- **Feed rows** in one card: 40px round avatar ringed in the member colour, "**Mia** finished Daily walk" with the
  name in the member colour, a dim line with time and reward, and the quest's icon on the right. My log uses the same
  rows without the avatar and with "+XP" in Jersey 10 gold on the right, plus "XP this week" in the tab's header.

## Quest Creator

Picked: **C, "Live preview"** (2026-12-16). Lives under More.

- Scene strip header, five-tab bar.
- **Preview** at the top, inside a dashed `#4a4552` frame labelled "PREVIEW · how it shows on your board": the quest
  card exactly as the grown-up board draws it (icon, name, profession tag, step bar with boss diamond, next step and
  Start). It updates as the form changes.
- **Folding sections** below, one card each, the open one bordered orange:
  - **Basics**: goal, profession, type (Chain, One-off, Repeat, Daily). Collapsed it shows a one-line summary and a
    green ✓ once filled.
  - **Steps**: numbered rows (name, minutes, a skill-up colour dot with "difficulty N", a red boss diamond that is
    filled on the boss step, a ⋮ menu). Under the list, two ghost buttons: "+ Add step" and "Plan with Claude"
    (copy the planning prompt, paste the answer back).
  - **Sharing**: who it's for (Just me, Offer to the family, Household) and Party quest.
- A big orange **Create quest** button at the end.

## Sign-in

Picked: **B, "Who's playing + secret pictures"** (2026-12-16). This is a proposal for the kid's own login (plan stream A
step 6). Today the gate is email or Google only, and the hero is chosen in a menu after sign-in.

- No header strip or tab bar. Logo "Home Quests" in Pixelify gold with a dark drop shadow, and the tagline under it.
- **Sunset splash** (Josh picked B, 2026-12-21): the sign-in gate and "Who's playing?" share the app icon's look: its sunset sky fills the screen (`art/app/splash-tall.png`, `splash-wide.png` in landscape), its shield is the crest above the name (`art/app/crest.png`), and cards sit on dark glass (`rgba(27,26,30,.9)`). Classes `.splash`, `.splashtop`, `.splashcrest`, `.splashname`, `.splashtag` in `style.css`.
- **Who's playing?**: a tile per family member (hero sprite, name, level in Jersey 10 gold). The chosen tile gets a
  border and name in their member colour.
- **Kid**: a card "Hi Mia! Tap your 3 secret pictures", three progress dots, and a 3×3 grid of pixel-art pictures
  (pets, chest, boots, potion, …) as a picture PIN.
- **Grown-up**: tapping a grown-up's tile, or the link "Grown-up? Sign in with Google or email" under the grid, opens
  the usual Google, email and password form.
- Built (`kid.js`, "Who's playing?"): a grown-up signs in once and Firebase remembers the device. On a shared device
  (a kid's hero has been played there, or Admin's Kid mode card says so) each new visit opens the picker; kids switch
  later with "Switch player" on their board. A grown-up's tile asks for the parent PIN; "Grown-up with another
  account?" asks the PIN and signs out. Admin sets each kid's pictures on the Kid mode card. Only heroes this sign-in
  may play get a tile (its own and heroes with no login).
