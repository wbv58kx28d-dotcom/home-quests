# 49. A daily Star cap on dailies and repeatables (switch `starcap`)

Josh, 2026-12-21: "Let's put a 10 star cap per day - this is only for dailies and repeatables - larger quests,
special events, and other more unique star sources do not count toward this cap. Extra dailies and repeatables
above the cap should earn extra gold and xp. Check that this meshes with other systems."

## The rule

- **Counted:** tick lists (routines, good-day lists, a family's own), the built-in dailies (Dishes, Daily walk,
  Road quest), dailies someone made, and repeatables (built-in, library, own).
- **Never counted, never capped:** quest chain steps and bosses, one-off quests, reading, lessons, songs,
  recipes and the kitchen helper, paths, Iron Path, rank trials, thank-yous, festival quests and the Good Day
  streak bonus.
- **For every hero**, kid or grown-up: up to `starCap` Stars a day (10) from what is counted. The day turns at
  the reset hour.
- **Past the cap**, each Star a quest would have paid becomes `starCapXP` XP (20) and `starCapGold` gold (10)
  instead, on top of the quest's own XP. The toast says so. A quest that pays no Stars gets no bonus.
- The three numbers are in Admin, Game settings. 0 Stars = no cap.
- The day's count is kept on the log entries (`cs`, the quest's worth), so no new save key and no `STATE_V`
  change. The Today card's badge shows "★ 7 of 10 today".

## How it meshes

| System | What happens |
| --- | --- |
| Grown-up checks (PR 110) | Counted at the quest's worth when it is done, so Stars waiting on Approve fill the cap too. Only the Stars under the cap are held; the bonus XP and gold are paid at once. |
| Difficulty (plan 43) | The bonus XP and gold are scaled by the hero's Easy / Normal / Hard like any other XP and gold. |
| Stars by size (plan 47) | Sizes decide what a quest is worth; the cap counts that worth. A short chore's second go pays no Stars, so it neither fills the cap nor earns the bonus. |
| Kid daily pace (plan 30, `pace`) | With `starcap` on, the pace's own Star count stands aside (one Star cap, not two). Its XP side still halves a kid's XP past 200 a day; the cap's bonus XP is added after that cut, so it is paid in full. Simplest is to leave `pace` off. |
| Good Day streak (plan 36) | The lists' own Stars count; the +1 and +3 streak Stars are a special event and do not. |
| Reading and lessons | Not counted, as Josh asked for the unique sources. They can still pay about 1 Star per 15 minutes read and 1 per subject. |
| XP and gold economy | Each over-cap quest pays about 20 XP and 10 gold more. Ten of those a day is 200 XP and 100 gold, on a day of that size a rise of about a third in XP. Watch it in the playtest; the numbers are in Admin. |
| Treasure prices (plan 42) | The starter prices were set for about 6.5 Stars a day for a kid and 9 for a grown-up. They are now set for 10 a day, the cap: price = 10 × days between uses ÷ 2. Stars from outside the cap (big quests, events, reading, lessons) come on top. Live shelves change only when the owner taps Admin, Treasure Shop, "Update starter treasures". |
| Life stats, weekly summary, family feed | They read what was paid, so they show the capped Stars and the larger XP. |
| Undo | The whole award is undone, the `cs` mark with it. |

## Files

`rules.js` (`STAR_CAP`, `capCfg`, `capUsed`, `capAward`; `tests/plan49.test.js`), `core.js` (`award({capped})`,
`capNow`), `board.js` (the four capped awards, the Today badge), `admin.js` and `index.html` (the three numbers),
`kid.js` (the switch), `questboards.js` (the day line).
