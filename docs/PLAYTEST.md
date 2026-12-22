# Playtest checklist

Everything built since the first playtest sits behind a switch in **Admin > Features**, all off. The switches are in folding groups (Setup and speed, Quests, Recipe book...); a group's own tick box turns every switch in it on or off, and shows a dash when only some are on. This page is the list of switches, a suggested order to turn them on, and what to try on real devices. A test (`tests/plan21.test.js`) fails if a switch is added without a line here.

Before a session: try a switch in the **Test lab** first (it turns a switch on for that tab only and never writes the family's data), then turn it on in Admin for everyone.

## The switches

Grouped in the order I'd turn them on. "Needs" means turn that one on first.

### 1. Foundations (safe, mostly invisible)

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `fastdraw` | Draws only the screen that is showing; daily resets on a tick | Move between tabs; the day rolls over at the reset hour | |
| `offline` | Saves wait on the device with no signal; Firestore's cache from the next load | Airplane mode, finish a quest, close the tab, reconnect, reopen: the XP is there | |
| `installable` | Service worker: opens fast and offline; Install button on the Me tab, under Profile | Install it on the phone; open it in airplane mode | `offline`, to open with no signal (the family's data comes from its device cache) |
| `levels` | The one-year curve to level 60 | Levels shown on the board, the Me tab, the family list | |

### 2. Real-life core

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `kid` | Kid board, picture sign-in, grown-up PIN | Sign in as her with the pictures; grown-up screens ask for the PIN | |
| `questedit` | Edit a quest, set its Stars in the Quest Creator | Edit a step on a live chain; her progress stays | |
| `dailyoff` | Built-in dailies off per hero (Admin) | Untick Dishes for her | |
| `stylist` | From hero level 10, looks are tried on anywhere and kept at a town's Outfitter for 15 gold (below 10 the Me tab saves for free) | Below level 10: change a look on the Me tab and Save. From level 10: try a new hair style on the Me tab (gold "Not kept yet!" note), walk to a town, keep it at the Outfitter; the gold goes down by 15 | |
| `nextquest` | "Good next quest" on the board | It picks an orange step in her lowest skill | |
| `templates` | "Make one like it" on finished quests | Copy a finished chain; steps start at her skill | |
| `activedays` | Days played, best week (never a broken streak for a kid) | | |
| `weeksum` | The family week on the Family tab | | |
| `lifestats` | Real-life stats (plan 44): a Real life pane on the Me tab with steps today and this week, the last two weeks and six months of steps, real-life quests by profession, Stars earned, real-life days and best week. The tally (`state.life`) is kept whether the switch is on or not | Log steps (or run the Shortcut), finish a real-life quest, open Me > Real life and check the numbers moved; a battle win must not count | |
| `tour` | First-run tour and a How it works tab | First load of each hero on a device | |

### 3. Rewards

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `grownrewards` | A shelf for each grown-up, claimed by themselves | | |
| `wishes` | She asks for a reward that isn't in the shop | Price her wish from the inbox | |
| `kidgoals` | She proposes a goal; a grown-up turns it into a quest | | |
| `repeatprice` | A treasure bought again before its "every N days" is up costs 25% more per early buy; each full gap takes one step off | Buy the same treat twice in a row, see the price go up | — |
| `growntreasure` | Grown-up Treasure: treat yourself at your own price; your own goal opens the Quest Creator | Add a treat, make a goal quest | `wishes`, `kidgoals` |
| `recap` | A finished quest opens a table of what it paid (Stars, XP, gold, AP, skill, hearts, materials) with the new totals; one routine tick shows small icons instead (plan 55) | Finish a quest, press Undo in the popup, finish it again; tick one routine item, then the last; finish a kid quest whose Stars wait for a check | |
| `cheer` | Celebrations (plan 62): a finished quest chimes with a few sparks, each Star rings and flies to the count at the top, a new level gets its badge with confetti and a fanfare, and a beaten family raid boss gets the biggest one. One tick of a list is a single soft note. Me > Profile > Sound turns all the game's sounds off on that device (the same switch as the drum game's). With "reduce motion" on, nothing flies | Sound on: tick one thing, finish a quest with a Star, gain a level (Test lab), approve one of her quests and open her hero. Then turn Sound off and do one more. Check it on the iPhone with the ring switch both ways | |
| `chest3d` | Reward chests open in 3D: tower chests, rare drops from fights (gear, or the region's own material) and the Good Week chest (plan 65) | Test lab, 3D chest: open both, drag to turn, tap to close; then clear a new tower floor | `tower` and `craft` for all of them |
| `levelgifts` | Treasure Shop rewards that unlock at a level; old level rewards move over | Set a gift at her next level; she levels up and asks for it | |

### 4. Reading and cooking

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `library` | Library card, stamps, shelf, reviews | Finish a book | |
| `lessons` | Math, spelling and reading lessons by skill: a worked example, practice with hints, then a test of 5. Passing pays a Star once a day | Do a lesson as her and pass the test; fail one on purpose and retest; do a spelling lesson with the sound on and check the word is read aloud; do a reading lesson on her tablet and check the passage and answers fit the screen; move her skill in Admin > Lessons | |
| `readtime` | Reading by the minute: a timer, minutes or pages, and a Star for every 15 reading minutes | Time 10 minutes, then log 4 chapter-book pages: the Star lands on the second session | |
| `questkit` | Easier quest making, phone first: pick one hero in "Who it's for", a quick chore form, labelled step chips (minutes, Easy/Medium/Hard), one quest list with Edit and Copy in Admin and the Quest Creator, built-in quests folded with search and Copy, "+ New" on the board, Admin cards folded on a phone | On your phone: add a quick chore for her and check it is on her board only; edit it and move it to the household board; copy a built-in and check the built-in hides; open Admin and use the jump buttons | |
| `chorelib` | Chore library: about 120 common chores and habits in 15 categories (search, kid-friendly filter) to add in one tap for a hero or the household board; hearts mark a hero's favourites, which go to the top of the library and the board; a daily or repeatable can be set to weekdays (garbage night shows only on Wednesdays) | On your phone: find "floss" and add it for yourself, add "Put garbage and recycling out" to the household board and check it shows only on Wednesday (Test lab clock); heart two chores and check they sit at the top of the board; as her, heart a chore on the whole board | |
| `questboards` | Quest boards (plan 46): a grown-up screen (More, Quest boards) that shows one hero's whole board by quest type for any day. Every row has a switch, its Stars and Edit, whatever made it (tick list, built-in, library, your own); rows that are the same thing twice are flagged; + Add is one list with Make my own. While on, Quick chore, the Chore library card, the Quest Creator's quest list and Admin's Quests, Built-in dailies and Routines cards are hidden. Try: switch a tick list off for one hero, set a chore to Wednesdays and look at Wed, add a library chore that is already in a routine. Also (plan 48): Edit on a tick list has "Add tick" for a tick of your own, and the Dailies card has "+ New routine". |
| `starsize` | Stars by size (plan 47): a quest with no Stars set by a grown-up pays about a Star per 15 minutes (1 to 4), a tick list of four or more ticks pays 2, and a repeatable of 10 minutes or less pays its Stars once a day (XP every time; the row says "once a day", then "again tomorrow"). A number you set still wins. Try: do a 5-minute chore twice, look at a 45-minute chore's Stars, take a tick out of a routine. |
| `starcap` | Star cap (plan 49): dailies and repeatables pay up to 10 Stars a day for every hero (Admin, Game settings has the number); past it each Star becomes 20 XP and 10 gold and the toast says so. Quest chains, reading, lessons, songs, recipes, paths and the Good Day streak are never capped. The Today badge shows "★ 7 of 10 today". Try: fill the cap with chores, do one more, then finish a chain step. |
| `questtypes` | Quest types (plan 35): the Quests tab and her board show one folding card per named type, in a fixed order (Dailies, Festival quests, Repeatables, Reading, Lessons, Songbook, Recipes, Quest chains, Paths, Pet quest, Offers); a type with something due today starts open, the rest folded, and the device remembers; each header says how often and shows a symbol with one to three bars for Stars, XP and AP; the "I need" chips swap the cards for one list of single quests that pay it, most first | On your phone and as her: tap I need Stars and check the top row pays the most, tap a type's Open row; read the type names top to bottom, fold and open a few, reload and check they stayed; do a daily, a repeatable and a chain step from inside the cards; check nothing went missing against the board with the switch off | |
| `lean` | XP and AP lean (plan 35): moving your body pays AP, using your mind pays XP. Dailies pay half the XP and double the AP; Reading and Songbook practice pay XP ×1.5 and half the AP; a Lesson pays double XP and half the AP. Bosses, Stars and every other type are as before. The eight numbers are in Admin > Game settings | Do a daily list and check the dialog and toast show the halved XP and doubled AP; log 15 reading minutes (45 XP before difficulty); pass a lesson; check the type headers' XP and AP bars moved; change a number in Admin and check a tile follows | |
| `questtabs` | Quest tabs (plan 45, needs `questtypes`): the type cards become tabs, one type open at a time. A Top/Side toggle on the board picks the layout per device: Side (default) is a rail down the right edge with "I need" on top, the types with counts, and the Cloudclimb Tower at the bottom; Top is a row of chips you swipe along under a Tower banner. A new visit opens on the first type with something due | As her and on your phone: try both layouts, tap through every tab, do a quest from inside one, tap I need then Stars, tap a row's Open, tap the Tower and check it opens the tower page (needs `tower` and `classes`); reload and check the layout stayed | |
| `battlehub` | Battle screen (plan 35): bounty, monsters nearby and the hunting ground on a screen of their own, opened from a big Battle button on the Map and her Play row; the Monsters nearby card leaves the Quests tab and the Map panel | Open Battle from the Map and from her board, start a fight and a hunt from it, check the Quests tab no longer shows monsters | `classes` for hunting |
| `tower` | Cloudclimb Tower (plan 40): a free practice arena on the Battle screen. No AP, 100 floors that get harder (her own level's floor suits moderate gear; the top ten want the best gear and near perfect play), a chest on every new floor, her highest floor kept; the first 5 wins a day pay (Admin > Battles and balance), then cleared floors are practice | Open Battle, climb floors 1 and 2, check the chest's gold and loot land, lose a fight and check trying again is free, win 5 times and check the stairs up say tomorrow while a cleared floor still starts a fight that pays nothing | `classes`; `battlehub` for its card on the Battle screen |
| `runes` | The rune board (plan 50): a class battle on one board of element runes that lasts the whole fight. Drag a chain through touching runes of one element: 3 or more is a solid hit, 6 or more a critical that leaves a Spark. Chains earn Focus for a class power (Whirl, Quick Swap, Transmute). About a quarter of monsters are Tough and spoil the board, tower Guardians are Elite. A win in par turns or fewer pays extra class XP. Admin > a hero's Edit picks their games: Rune board, Mini-games or Both (grown-ups start on the board, kids on the mini-games) | Set your hero to Rune board and fight a map monster, a hunt pack and a tower Guardian: check the drag feels right on your phone, the damage numbers and shakes read clearly, a Tough monster's ash or hex shows up, and the class power works. Set her hero to Both and check the pick at the start of a fight remembers the last choice | `classes`; `tower` for Guardians |
| `raid` | Family raid (plan 52, step R1): a new boss comes to Hearthstead every Monday with one health bar for the whole family. Every real-life quest hits it for its worth, up to 120 a day for each hero; battles, steps and games don't. The bar is on the Family tab, and as one line on each hero's board. When it is empty, everyone who took part gets gold. If it isn't by Sunday night, the boss leaves and nothing is lost. Admin > Family raid has the numbers | Test lab, Family raid: leave it 20 health, finish a quest, get the gold, jump to next Monday. Then for real, on two devices: finish a quest on each and watch both hits land on the same bar; press Undo on one and check it never hits; finish one in airplane mode and check it lands when the signal is back | |
| `cards` | The card table (plan 51): Thirty-One for 2 or 3 heroes in the same town, each on their own device. A town's page has a Card table section: start a table, family in that town sits down, the host deals. Practice games against 1 or 2 bots work anywhere and never touch the family's data. **Needs the new `tables` rule in firestore.rules published first** (practice works without it) | Practice with 2 bots and play a whole game: the deck and pile glow on your turn, the scoring suit lights up, knock opens after one turn each, a 31 ends the round. Then two of you stand in the same town on two devices: start a table, sit down, deal, and check each move shows on the other phone within a second. Finish it: the winner gets gold and the other a little (Admin > Card table has the amounts and the daily cap) | rules published for family tables |
| `storybook` | Storybook: each finished week becomes a short chapter about the hero's real week (quests done most, days in a row, monsters beaten, places found, levels, Stars), kept in a book on the kid board (My storybook) and in More; from Sunday the week's chapter-so-far can be read at bedtime and the first load after Monday seals it; Read to me; print a chapter or the whole book | As her: finish a few quests on different days and win a fight, then on Sunday (Test lab clock) open My storybook and read the draft with Read to me; move the clock to Monday and check the chapter is sealed, the New chapter! ribbon shows and clears once opened; as a grown-up, pick her book and print the whole book | |
| `pace` | Daily pace for kid heroes: her daily quests (dailies, routines, repeatable chores, lessons, reading) pay in full up to a daily amount of XP and of Stars, and half after that. Chain steps, one-off quests, bosses and battles are never counted or cut. The numbers are in Admin > Game settings (200 XP, 8 Stars, 50% to start; 0 = no limit) | As her: do daily quests until the board says the daily goal is smashed, check the next chores pay half XP and a Star every second time, then do a chain step and check it pays in full; the next day everything pays in full again | `kid` |
| `livemap` | The living map (plan 31): the map follows the real season (snow in winter, blossom in spring, autumn leaves), the clock (dawn, dusk, a deep-blue night with lit towns) and today's weather (real weather at home once a town is set in Admin > Map weather and seasons; made up otherwise). Wind streaks, gusts through the woods, rain, snow, fog, cloud shadows, fireflies, stars and water glints move; reduce motion or the map's Motion button keeps it still | On a phone: open the Map and check it is smooth while dragging and zooming; set your town in Admin and check the tag on the map matches the sky outside; use the Test lab's Map sky buttons to see each season, weather and hour; turn Motion off and check nothing moves | |
| `map3d` | Emberhollow Vale opens in 3D in the Map tab: turn it with the two arrows, drag, pinch, tap places as before. All (or Whole map) shows the painted map, Me goes back in; every other region is still painted (plan 66, step M1) | With the hero in the Vale: open the Map, turn it, tap a place, set out, walk a trail. Test lab, Map in 3D: show frames a second; it should hold 30 on the iPad | `livemap` for the season and the hour |
| `seasons` | Seasons (plan 31): today's weather helps one element by 15% in class battles (rain: Water, storm: Storm, clear day: Light, clear night: Shadow, snow and fog: Stone, windy: Leaf), shown in the element picker; a festival each season (Frostfire Nights Dec 15 to Jan 5, Blossom Fair, Lantern Midsummer, Harvest Moon) with five real-life quests that pay a Star each, and a keepsake for doing three | As her: do a festival quest from the kid board and check the Star (and the grown-up check if it is on); do three and check the keepsake toast; in a class battle check the weather line and that the helped element hits harder | `classes` for the fight bonus |
| `kidsplit` | Kid board in parts: Today is the short must-do list (her routines and daily quests, plus the lesson) and the only part the counter counts; repeatable chores are Extra quests to pick from (four shown, the rest under More quests); chain steps are Story quests and name their quest | As her on her tablet and a phone: check Today is short and the counter reads like 0 of 3, finish it and see All done!; open More quests, do one and check the fold stays open; check a Story quest row names its quest | `kid` |
| `together` | Quests together (plan 53): "Who joined you?" takes everyone who helped, and each family hero picked earns the quest's full reward (XP, gold, Stars, AP) and a line in their own log. A kid's Stars still wait for a grown-up's check, and the daily Star cap still applies. Tick lists and the road quest stay per hero | Finish a household one-off and pick two family heroes; wait for Undo to go, then open each hero and check the reward message, the Stars and the log line; do a daily both of you have and check the helper's is ticked too and can't be paid twice; press Undo once and check nobody gets anything | |
| `rewards` | Rewards on the Me tab (plan 54): tiles for Stars, gold, XP and materials; tap one to see where it came from this month and every entry by day, spending included. The record is kept from the update on, switch or not | Do a chore, win a battle, gather something and ask for a Treasure; open Me > Rewards, tap each tile and check the four show with the right amounts and words | |
| `boardticks` | Board ticks: a routine (or any tick list) folds open on the board when tapped, on the kid board (big picture tiles) and the grown-up board (a short list with tick boxes and a "With" picker for party XP); each tap ticks one item and saves at once with Undo; Stars land on the last tick. One-tap buttons say Tick instead of Done; a kid's not-done rows show an empty orange ring; the green ✓ means done | As her on a phone and a tablet: tap Morning routine and check it folds open, tick two pictures (Undo shows), fold it shut and see the tiny pictures with two ticked; tick the rest and check the row turns green with its Stars; check a chore row shows an empty ring. As a grown-up: open a routine, pick someone in With, tick one and check the XP has the party bonus; check chores say Tick | `kid`, `routines` or `goodday` |
| `dofirst` | Do this next (plan 59): one big card on top of the kid board with her next quest (the routine that fits the hour, then the other dailies, then the rest), a Read to me button that says it aloud, and Something else to see another one. The savings goal and the streak become slim lines next to it. The board below is unchanged | As her on a phone and a tablet: check the card is the first thing under the picture; tap Read to me with the sound on, tap it again to stop; tap Start on a routine and tick two pictures in any order; tap Something else a few times; finish a one-tap quest from the card and check it pays and the next one comes up. Try it in the morning and after 4 PM | `kid`; best with `boardticks` |
| `paths` | Paths: story chapters for every class and skill, from the Trainer's Hall. A class chapter opens 2 levels before 10, 20 and 30 and is the key to that level (class XP banks meanwhile; a grown-up's Iron Path bosses are the Knight keys); a skill's chapter opens 5 under its cap and ends in the rank trial | With `classes` on, give her Knight XP for level 9 in Admin; check the Squire's Path chapter is on her board, she stays at level 9 after a win, and the boss opens level 10 and tier 2. Push a skill to 21 of 25 and do its chapter to Journeyman. Visit a Trainer's Hall | |
| `recipes` | The family recipe book | Cook a dish | |
| `cookmode` | One step per screen, timers, read-aloud | | `recipes` |
| `shoplist` | A shopping list from picked dishes | | `recipes` |
| `kitchenhelp` | The helper's hero earns its own reward | Cook with her as helper | `recipes` |

### 4b. More real-life bridges

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `routines` | A morning and an evening routine with picture tick boxes, set per hero (Admin) | Tick her morning routine on the kid board; the Star waits for a check | |
| `goodday` | Good-day dailies (plan 36): tick lists of once-a-day things for a baseline good day. A kid's hero gets Healthy body (water bottle, fruit and veggie, wash hands) and Share your day (best and hardest part, one thankful thing); a grown-up's gets Take care of you, Family time and Home and head. Each list is one daily ticked a few boxes at a time: each tick pays its share of XP to its own skill, the Star lands with the last tick. Every list done = a Good Day: 3 in a row pays a bonus Star, 7 in a row 3 Stars and the Good Week chest (150 XP). Admin > Routines and good-day dailies changes what is in each. Also turns on parts for the morning and evening routines | As her: tick 2 of 3 in Healthy body, check the row shows 2/3 and no Star yet; tick the last one later and check the Star lands (or waits for a check). Finish both lists and check the streak line reads 1. As a grown-up: finish your three lists and check "Good Day!" in the feed | |
| `songbook` | Songs she is learning, practice in minutes, performing as the boss | Add a song, practise twice (one Star a day), mark it, perform it | |
| `thanks` | One thank-you a day to give to someone in the family | Thank her from your hero, then play hers: 1 Star and Bond XP. Hers to you pays XP only | |
| `printables` | Quest cards, a routine chart, certificates and reward coupons to print (grown-ups' tab) | Print her routine chart for the fridge | |

### 5. The game world

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `routes` | Plan a route to a far-off place | | |
| `placefog` | A light mist over the open lands that lifts around each place she visits (map review M7) | Open the map: only where she has been is clear; walk to a new place and its mist lifts | |
| `places` | Things to do at landmarks and camps | | |
| `gather` | Gathering spots and the pack limit | | |
| `pets` | Starter quest, hatching, hearts, the Stable | A real-life quest gives a heart; a landmark win doesn't | |
| `gearstats` | Rarity, item level, the Armoury | | |
| `craft` | Workshops, recipes, the market | | `gather` |
| `shopsigns` | Town shops in groups (Buy, Make, Learn, Pets and home), a sign and a short list for every workshop, tabs in the Outfitter (plan 56) | In Hearthstead with some hide: open the Tannery, make leather, fold open Recipes to learn; at Crossroads Keep open the Market | `craft` for the workshops |
| `needs` | Some places, gathering spots and the toughest monster of each region ask for a real-life stat; the card says how much and what raises it (plan 63). The numbers for places and spots go live with the place list (Actions > Build map > Run workflow, tick the list) | Battle screen near Whisperwood: the Angry Sapling shows its need and no Fight button; map: tap Smuggler's Cove. Test lab: "What places ask for" | |
| `matuse` | Tap a material on the Me tab to see what it makes, then what that makes, and which town makes each (plan 58) | Me tab, Gear, Materials: tap Hide and follow it from leather to boots; tap something nothing uses yet | `craft` |
| `story` | A tale for every region | | |
| `sets` | Armour sets for every region | | `craft`, `gearstats`, `story` |
| `home` | My home: a cottage at the Land office in Hearthstead (level 20, 150 gold), five more rooms over the year, furniture on fixed spots; gold and crafting only, no Stars | Give the cottage in the Test lab, buy a table at the Land office, put the candle on it, take the table away and see the candle come back; make a desk at a workshop and place it; Test lab "Every keepsake", then hang a wolf trophy on a plaque and put her bookshelf by the wall; with `pets`, buy a pet basket, place it and find the pet on it; from Family, tap Visit under another hero with a cottage | `craft` for the workshop pieces |
| `nursery` | The plant shelf (plan 39, phases N1 and N2): a shelf from the Land office holds three pots; seeds grow a day for each day they are watered, through four sizes; a plant nobody waters droops, is sick, then shrinks a size, and never dies; "Water your plants" on the quest board; plant food and tonic from herbs at a workshop, seeds found while gathering, big house plants at the Crossroads Keep market, picking from a plant at its best; no Stars or XP | Test lab "Give a shelf, pots and seeds", open My home, put the shelf by a wall; with a cottage and no plants yet, open "My plants" from the Me tab: three intro cards, pick one of three first seeds, and a free shelf with the seed planted is in the main room; the shelf is drawn straight on, tap an empty place and plant a seed, tap a plant to see its growth bar; water from the quest board; "A watered day goes by" until it changes size; "A dry day goes by" twice (thirsty), four times (sick), ten times (smaller); make up a missed day with AP or gold; at a workshop make plant food and tonic under "For your plants", feed a watered plant, give tonic to a sick one, pick from one at its best after seven more watered days; gather herbs until a seed turns up; in Admin tick a hero under "Waters real plants too" and see the daily become a real-life quest | `home` |
| `classes` | Class battles: the weapon is the class, elements, abilities, hunting grounds, the daily bounty | Fight with a sword, then a bow; class XP only from that weapon | The Fine weapon recipes also need `craft` and `gearstats` |
| `firstweapon` | Starting weapon: a hero with no weapon picks a free sword, bow or staff on load, shown in her own hero's hands; the pick is her class | Reset a test hero's Gear in Admin, load it, check the card shows three heroes holding weapons, pick the bow and check it's in hand and the first fight is as a Ranger; reload and check the card doesn't come back | `classes` |
| `herostart` | Make your hero: a brand new hero (no XP) picks a name and look first, with the hero pinned at the top while the looks scroll; then the weapon pick and the tour | Reset a test hero's Level in Admin, load it, check the card comes up before the weapon card, scroll the looks and check the hero stays in sight, tap Next and check the weapon card and then the tour follow; reload and check it doesn't come back | |
| `bestiary` | A book of beaten monsters | | |
| `wordlists` | Family words and riddles in the mini-games (Admin) | Paste a spelling list | |

### 6. Family

| Switch | What it does | Try | Needs |
|---|---|---|---|
| `houseboard` | The Household board is shared: who did each chore today, a daily limit per chore, house chains shared | Do a chore as Mum; her board says "Last done today by Mum" | |
| `reactions` | Cheer, strong, heart on the feed | React from another hero's device | |

## Her hero

Make her hero in **Admin > New character** with "This is a kid" ticked. That one tick gives her:

- the kid board and picture tab bar (with `kid` on), with the grown-up parts of her Me tab behind the PIN;
- no workout plan;
- a morning and an evening routine (with `routines` on), teeth and feeding the dog included;
- the kid starter quests in place of the grown-up ones (`KID_STARTER` in `data.js`): chores that wait for a check, reading, study, practice, two together quests and three chains with a boss. Hide any of them, or change their Stars, under **Admin > Built-in quests > For a kid's hero**. A chain's boss step has its own Stars number.

Still by hand: the grown-up PIN and her three pictures (Admin, Kid mode), her routine items if the starter ones don't fit, and the Treasure Shop prices.

To run the first weeks again, open her hero in **Admin > Edit** and use **Reset**: tick the parts that go back to a new hero's start (level and stats, quests, gear and gold, map and battles, Stars and Treasure requests, pets; unlocked looks are off by default) and press **Reset ticked parts** twice. Name, look, the kid tick, routines and anything not listed stay. Admin XP grants, thank-you tokens and kitchen helps already paid are not paid again; with Stars ticked her reward requests are deleted so approved checks don't pay twice.

## Real devices

Check on each device the family will use (her tablet, each grown-up's phone):

- [ ] Sign in, pick a hero, and the right board shows (kid board for her).
- [ ] Finish a real quest: XP, Stars and the toast; the feed line shows on another device within a few seconds.
- [ ] Two devices, same hero: play on one, then the other. The second loads the newer save and says so.
- [ ] With `offline`: airplane mode, finish a quest, close the app, reconnect, reopen. The progress is there.
- [ ] With `installable`: install to the home screen (Android: the Install button on the Me tab, under Profile; iPhone/iPad: Share, then Add to Home Screen). It opens full screen and opens in airplane mode.
- [ ] Text is readable and every button is easy to hit on her screen size; nothing runs off the side.
- [ ] Sound and read-aloud (cook mode) work, and stay off when the device is muted.
- [ ] Mini-games are playable by touch on her tablet (Rhythm, Path, Pairs).
- [ ] The map pans and zooms smoothly; the battery doesn't drain fast while it is open.
- [ ] Kid PIN: grown-up screens are locked while she plays.
- [ ] After a deploy, the app picks up the new version on the next open.

## The smoke test with every switch on

`npm run play` does this on high-risk pull requests and those labelled `simulate`: two robot players use the screens for three weeks with every switch on ([plan 61](plans/61-robot-players.md)). A new switch is on for them without doing anything; a new screen needs a line in `tests/play/robot.mjs`.

The older one-off: `smoke-harness/s27-allflags.mjs` (in the project files) turns on every switch, opens every screen as a grown-up and as a kid, finishes a quest, and checks that the "Something broke" banner never shows and the console stays clean. Run it after any build that adds a switch: `node run.mjs <repo> s27-allflags.mjs` from a copy of the harness folder.
