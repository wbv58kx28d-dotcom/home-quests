# Plan 51: the card table, Thirty-One with family

Switch `cards` (Family group). Rules in `cards-rules.js`, the table and its moves in `cards.js` and `cards.css`, tests in `tests/cards.test.js`. A town's page gets a "Card table" section through `townExtra()` in `town.js`.

## Why

Josh, 2026-12-21: could 2 or 3 people in the same town play a simple card game, each on their own device? Prototype a few basic card games, starting with his favourite, Thirty-One, with cards made from the art the game already has.

## The cards

A normal 52-card deck, dressed in the game's own icons (no new art needed):

- **Suits** are four elements: Fire, Water, Leaf, Stone (`art/icons/el_*.png`).
- **Faces** are the classes: Jack = Ranger, Queen = Mage, King = Knight (`class_*.png`), each with its name on a ribbon.
- **Aces** show the element on a gold laurel (`laurel.png`).
- Number cards show that many element pictures. Aces and faces carry a small points tag (11, 10) so a young player can add a hand up.
- **The back** is the sunset-shield crest (`art/app/crest.png`) on a blue weave.
- In your hand the cards of your scoring suit glow; your score and its suit show under the hand.

## The look

No green card table (Josh: keep the game's own look). The table sits over a full-screen campfire: for now Ashfall Camp's fire ring set into Stargazer's Rest at dusk (Josh found the camp itself a bit spooky; cozy campsite scenes are requested in `docs/ART-REQUESTS-CARDS.md`), made darker and punchier, a faint flicker around the fire, slow sparks that drift side to side, a few stars. The seats and your hand float on dark glass. On a phone held upright the picture runs along the bottom with the fire in the middle; wider screens fill with it. All effects are CSS.

## Rules (classic Thirty-One)

- 3 cards each, 3 lives each, one card face up on the pile.
- Your turn: take the deck's top card or the pile's, then let one card go onto the pile. A card taken from the pile can't go straight back.
- Score: your best suit added up. Ace 11, faces 10, the rest their number. Three of a kind is 30.
- **Knock** instead of drawing, once everyone has had a turn: everyone else gets one more turn, then hands are shown.
- Lowest hand loses a life; a knocker who is lowest loses two; ties for lowest all lose.
- **31** (a Blitz) shows at once, dealt or drawn: everyone else loses a life.
- Out of lives is out; the last hero with a life wins. The deck reshuffles the pile when it runs dry.

## How it plays across devices

- One Firestore document per game, `tables/{id}`: seats, lives, the deck, the pile, every hand, whose turn, the knock, a short log. Every move runs the pure rule in a transaction, so two phones can't move at once, and each phone's listener shows the move about a second later.
- A town's page lists its open tables. "Start a table" needs you in that town; family standing in the same town can "Sit down" (up to 3). The host deals once 2 or 3 are seated, and can fill a seat with a bot (the host's device plays it).
- Leaving mid-game folds you (all lives gone) and the game goes on; the host leaving an unstarted table puts it away; a finished game is cleared once everyone has their gold. Tables untouched for 6 hours drop off the list.
- When a move hands you the turn while the table is closed, a toast says so with a Play button.
- **Practice**: 1 or 2 bots, on this device only, no Firestore. Works before the rule is published and in the Test lab.

The bots are plain, decent players: knock on 27 or more, take the pile's card when it helps, let go of the least useful card. A simulated 2,000 bot games run about 5 rounds and 50 turns.

## Hidden hands

Every hand sits in the shared document, so the cards are hidden by the screen, not by the database. Fine for a family prototype; a later pass could keep each hand in its own document readable only by its player.

## Setup

Publish the new `tables` rule in `firestore.rules` (Firebase console, Firestore > Rules, or `firebase deploy --only firestore:rules`). Until then the town section says so and only practice works.

## Gold for family games

Josh, 2026-12-21: gold for family games with a daily cap. Never Stars, and practice pays nothing.

| Admin > Card table | Setting | Start |
| --- | --- | --- |
| Winner, two people at the table | `cardWin2` | 25 |
| Winner, three people at the table | `cardWin3` | 50 |
| Everyone else who played it through | `cardPlayGold` | 3 |
| Family games that pay, per hero per day | `cardGamesDay` | 3 |

- Amounts are before the hero's difficulty, like all gold (Easy 150%: 38, 75 and 5). Josh set the winner's 25 and 50 on 2026-12-23 (it was 10). Quests pay a regular kid about 46 a day before difficulty, so winning all three paid games adds 75 to 150; lower the daily number if that crowds out quests.
- A family game has two or more people at the table; a bot may fill the third seat, but the winner is then paid as for two. If the bot wins, people still get the playing gold.
- Folding pays nothing, and a game folded in its first round pays nobody.
- Each device pays only its own hero, once a table: `state.cards` = `{ day, n, done }` (`STATE_V` 25, in no reset group, so a finished table can't pay twice). A hero who was away at the end is paid the next time they play.
- A finished table stays in Firestore until everyone owed has settled it, then any device clears it. Any table untouched for a week is cleared too.

## Movement

Josh, 2026-12-22: plays well but stiff, and the screen jumping when cards move is disorienting.

- The table's frame is built once and patched in place (`cards-motion.js`). Every part has a fixed height: the hand always has room for four cards, Knock waits greyed in its own row, scores and lives lost sit beside the name.
- `cardPlan(prev, t, me)` in `cards-rules.js` says which cards changed place and which turn over; `glide()` flies each one from where it was seen. The deal goes round the table one card at a time, hands turn over after the last card lands, and a lost heart shrinks away.
- Draws, discards and knocks show at once and reach Firestore behind the scenes; a move Firestore refuses is taken back. Shuffles wait for Firestore.
- With the device's Reduce Motion setting on, cards change place without gliding.

## Not in this pass (open calls)

- More games on the same table: the deck, cards, seats and sync are game-agnostic, so a second game (Crazy Eights-style, Go Fish-style, or one of our own) mostly needs its own rules file.
- Sound, chat or emotes.
